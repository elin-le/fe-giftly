import axios from 'axios'
import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { gatewayAdapter } from './gateway'
import { beHttp } from './http'
import { clearCatalogCache } from './catalogIndex'

const envelope = (data: unknown): [number, unknown] => [200, { success: true, message: 'ok', data, timestamp: 't' }]
const client = axios.create({ adapter: gatewayAdapter })
let be: MockAdapter

const product = (id: string, extra = {}) => ({
  id, name: `SP ${id}`, description: null, productType: 'REGULAR', status: 'AVAILABLE', isCustomBoxEligible: true,
  category: { id: 'c1', name: 'Hoa' }, images: [{ id: 'i1', imageUrl: 'u', secureUrl: 's', publicId: 'p', isPrimary: true, displayOrder: 0 }],
  variants: [{ id: `v-${id}`, sku: 'SKU', price: 100, stockQuantity: 5, status: 'AVAILABLE', images: [] }], averageRating: 4.5, reviewCount: 2, ...extra,
})

beforeEach(() => {
  be = new MockAdapter(beHttp)
  clearCatalogCache()
})
afterEach(() => be.restore())

describe('gateway: auth', () => {
  it('đăng nhập: dựng user từ /users/me, vai trò lấy từ roles của BE (ADMIN → ROLE_ADMIN)', async () => {
    be.onPost('/auth/login').reply(() => envelope({ accessToken: 'tok' }))
    be.onGet('/users/me').reply(() => envelope({ id: 'u1', fullName: 'A', phone: '0901234567', status: 'ACTIVE', roles: ['ADMIN', 'USER'] }))
    const { data } = await client.post('/auth/login', { phone: '0901234567', password: 'x' })
    expect(data).toMatchObject({ accessToken: 'tok', user: { id: 'u1', email: '', phone: '0901234567', roles: ['ROLE_ADMIN', 'ROLE_USER'] } })
    expect(JSON.parse(be.history.post[0]?.data as string)).toEqual({ phone: '0901234567', password: 'x' })
    expect(be.history.get.find((r) => r.url === '/users/me')?.headers?.Authorization).toBe('Bearer tok')
    expect(be.history.get.some((r) => r.url === '/admin/dashboard/stats')).toBe(false)
  })

  it('khách thường: roles ["USER"] → chỉ ROLE_USER; thiếu roles cũng coi là khách', async () => {
    be.onPost('/auth/register').reply(() => envelope({ accessToken: 'tok' }))
    be.onGet('/users/me').replyOnce(() => envelope({ id: 'u2', fullName: 'B', phone: '0901234567', status: 'ACTIVE', roles: ['USER'] }))
    be.onGet('/users/me').replyOnce(() => envelope({ id: 'u2', fullName: 'B', phone: '0901234567', status: 'ACTIVE' }))
    const payload = { phone: '0901234567', password: 'x', fullName: 'B' }
    expect((await client.post('/auth/register', payload)).data.user.roles).toEqual(['ROLE_USER'])
    expect(JSON.parse(be.history.post[0]?.data as string)).toEqual(payload)
    expect((await client.post('/auth/register', payload)).data.user.roles).toEqual(['ROLE_USER'])
  })

  it('ưu tiên roles do BE trả (ADMIN → ROLE_ADMIN)', async () => {
    be.onPost('/auth/login').reply(() => envelope({ accessToken: 't' }))
    be.onGet('/users/me').reply(() => envelope({ id: 'u', email: 'e', fullName: 'F', status: 'ACTIVE', roles: ['ADMIN'] }))
    expect((await client.post('/auth/login', {})).data.user.roles).toEqual(['ROLE_ADMIN'])
  })

  it('hồ sơ và đổi mật khẩu chuyển đúng endpoint, payload và map user response', async () => {
    be.onGet('/users/me').reply(() => envelope({
      id: 'u1',
      email: 'an@example.com',
      fullName: 'Nguyễn An',
      phone: '0901234567',
      status: 'ACTIVE',
      roles: ['USER'],
    }))
    be.onPut('/users/me').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ fullName: 'An mới', email: 'new@example.com' })
      return envelope({
        id: 'u1',
        email: 'new@example.com',
        fullName: 'An mới',
        phone: '0901234567',
        status: 'ACTIVE',
        roles: ['USER'],
      })
    })
    be.onPost('/users/me/password-change/verification-code').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({
        currentPassword: 'current-password',
        newPassword: 'new-password-123',
      })
      return envelope(null)
    })
    be.onPost('/users/me/password-change/confirm').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ code: '042731' })
      return envelope(null)
    })

    expect((await client.get('/users/me')).data).toMatchObject({ email: 'an@example.com', roles: ['ROLE_USER'] })
    expect((await client.put('/users/me', { fullName: 'An mới', email: 'new@example.com' })).data).toMatchObject({
      fullName: 'An mới',
      email: 'new@example.com',
    })
    await client.post('/users/me/password-change/verification-code', {
      currentPassword: 'current-password',
      newPassword: 'new-password-123',
    })
    await client.post('/users/me/password-change/confirm', { code: '042731' })
  })
})

describe('gateway: catalog', () => {
  it('duyệt hết các trang cursor và map sang Product của FE', async () => {
    be.onGet('/products').replyOnce(() => envelope({ products: [product('p1')], nextCursor: 'n', hasMore: true, totalSize: 2 }))
    be.onGet('/products').replyOnce(() => envelope({ products: [product('p2')], nextCursor: null, hasMore: false, totalSize: 2 }))
    const { data } = await client.get('/products', { params: { search: 'hoa' } })
    expect(data.map((p: { id: string }) => p.id)).toEqual(['p1', 'p2'])
    expect(data[0]).toMatchObject({ categoryId: 'c1', ratingAverage: 4.5, images: [{ isThumbnail: true }], variants: [{ productId: 'p1', price: 100 }] })
    expect(be.history.get[0]?.params).toMatchObject({ keyword: 'hoa' })
    expect(be.history.get[1]?.params).toMatchObject({ cursor: 'n' })
  })

  it('chuyển lọc component custom và alias CUSTOM thành query của BE', async () => {
    be.onGet('/products').reply(() => envelope({
      products: [product('ribbon', { productType: 'PACKAGING_ACCESSORY', customComponentType: 'RIBBON', isCustomBoxEligible: false })],
      nextCursor: null,
      hasMore: false,
    }))
    const { data } = await client.get('/products', { params: { customComponentType: 'RIBBON' } })
    expect(data[0]).toMatchObject({ customComponentType: 'RIBBON', productType: 'PACKAGING_ACCESSORY' })
    expect(be.history.get[0]?.params).toMatchObject({ customComponentType: 'RIBBON' })

    be.resetHistory()
    be.onGet('/products').reply(() => envelope({ products: [product('gift')], nextCursor: null, hasMore: false }))
    await client.get('/products', { params: { customOnly: true } })
    expect(be.history.get[0]?.params).toMatchObject({ type: 'CUSTOM' })
  })

  it('chi tiết: GET /products/{id}, giá hiển thị là finalPrice, giá gốc giữ ở basePrice, kèm tuỳ chọn và chính sách', async () => {
    const detail = product('p1', { variants: [{ id: 'v1', sku: 'S', price: 100, finalPrice: 150, stockQuantity: 5, status: 'AVAILABLE', images: [], optionValues: [{ optionValueId: 'ov1', optionName: 'Size', value: 'L' }] }] })
    be.onGet('/products').reply(() => envelope({ products: [detail], nextCursor: null, hasMore: false }))
    be.onGet('/products/p1').reply(() => envelope(detail))
    be.onGet('/products/p1/options').reply(() => envelope([{ id: 'o1', name: 'Size', displayOrder: 0, values: [{ id: 'ov1', value: 'L', colorHex: null, priceAdjustment: 50 }] }]))
    be.onGet(/\/bundles\/variants\/.+\/policy/).reply(() => envelope({ isPerishable: false, shelfLifeHours: null, returnPolicy: 'RETURNABLE', advancePaymentPercent: null }))
    const { data } = await client.get('/products/p1')
    expect(data.variants[0]).toMatchObject({ price: 150, basePrice: 100, optionValueIds: ['ov1'], policy: { returnPolicy: 'RETURNABLE' } })
    expect(data.options[0].values[0]).toMatchObject({ value: 'L', priceAdjustment: 50 })
  })

  it('chi tiết: sản phẩm không tồn tại thì giữ nguyên lỗi 404 của BE', async () => {
    be.onGet('/products').reply(() => envelope({ products: [], nextCursor: null, hasMore: false }))
    be.onGet('/products/zzz').reply(404, { status: 404, message: 'Product not found' })
    await expect(client.get('/products/zzz')).rejects.toMatchObject({ response: { status: 404 } })
  })
})

describe('gateway: giỏ hàng, đơn, địa chỉ', () => {
  it('đơn của tôi giữ phân trang/filter và map tên component theo DTO backend', async () => {
    be.onGet('/orders').reply((config) => {
      expect(config.params).toEqual({
        cursor: '2026-11-20T08:00:00Z',
        pageSize: 20,
        keyword: 'Nến',
        fromDate: '2026-11-01',
        toDate: '2026-11-30',
        minAmount: 100000,
        maxAmount: 500000,
      })
      return envelope({
        orders: [{
          id: 'o1',
          orderNumber: 'GFT-001',
          subtotal: 100000,
          shippingFee: 0,
          totalAmount: 100000,
          status: 'PROCESSING',
          orderedAt: '2026-11-20T08:00:00Z',
          address: { id: 'a1', recipientName: 'An', phone: '0900000000', addressLine: '12 Lê Lợi' },
          items: [{
            id: 'oi1',
            giftBoxConfigId: 'gb1',
            productName: 'Hộp quà',
            sku: 'BOX-1',
            unitPrice: 100000,
            quantity: 1,
            subtotal: 100000,
            components: [{
              id: 'component-1',
              productVariantId: 'v1',
              productName: 'Nến thơm',
              sku: 'CANDLE-1',
              quantity: 1,
              unitPrice: 50000,
              isComplimentary: false,
            }],
          }],
        }],
        nextCursor: null,
        hasMore: false,
        totalSize: 1,
      })
    })
    be.onGet('/payments/order/o1').reply(() => envelope([]))

    const { data } = await client.get('/orders/mine', {
      params: {
        cursor: '2026-11-20T08:00:00Z',
        pageSize: 20,
        keyword: 'Nến',
        fromDate: '2026-11-01',
        toDate: '2026-11-30',
        minAmount: 100000,
        maxAmount: 500000,
      },
    })

    expect(data).toMatchObject({
      hasMore: false,
      orders: [{
        items: [{
          itemNameSnapshot: 'Hộp quà',
          skuSnapshot: 'BOX-1',
          components: [{ productNameSnapshot: 'Nến thơm', skuSnapshot: 'CANDLE-1' }],
        }],
      }],
    })
    expect(be.history.get.filter((request) => request.url === '/orders')).toHaveLength(1)
  })

  it('giỏ: gắn productId/tồn kho từ danh mục, đổi PATCH → PUT', async () => {
    be.onGet('/products').reply(() => envelope({ products: [product('p1')], nextCursor: null, hasMore: false }))
    be.onPut('/cart/items/ci1').reply(() => envelope({ id: 'cart', subtotal: 200, totalItems: 2, items: [{ id: 'ci1', productVariantId: 'v-p1', productName: 'SP p1', price: 100, thumbnailUrl: null, quantity: 2 }] }))
    const { data } = await client.patch('/cart/items/ci1', { quantity: 2 })
    expect(data.items[0]).toMatchObject({ subtotal: 200, variant: { productId: 'p1', stockQuantity: 5, sku: 'SKU' } })
    expect(data.totalAmount).toBe(200)
  })

  it('thêm hộp quà tùy chỉnh vào giỏ: báo BE chưa hỗ trợ', async () => {
    await expect(client.post('/cart/items', { giftBoxConfigId: 'g', quantity: 1 })).rejects.toMatchObject({ status: 501 })
  })

  it('yêu cầu hộp quà admin: ánh xạ trang và CRUD/review theo API mới', async () => {
    be.onGet('/products').reply(() => envelope({ products: [product('p1'), product('box')], nextCursor: null, hasMore: false }))
    const request = {
      id: 'r1',
      customerId: 'u1',
      customerEmail: 'lan@giftly.vn',
      reviewStatus: 'PENDING',
      reviewNote: null,
      createdAt: '2026-11-28T10:00:00',
      updatedAt: '2026-11-28T10:00:00',
      configuration: {
        id: 'cfg1',
        boxProduct: { variantId: 'v-box', name: 'Hộp quà', sku: 'BOX-01', price: 50000, images: [] },
        components: [],
        items: [{ id: 'i1', variantId: 'v-p1', name: 'SP p1', sku: 'SKU', price: 100, quantity: 2, subtotal: 200 }],
        totalPrice: 250,
      },
    }
    be.onGet('/admin/gift-box-requests').reply((config) => {
      expect(config.params).toEqual({ page: 0, size: 20, status: 'PENDING' })
      return envelope({ content: [request], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true })
    })
    be.onPost('/admin/gift-box-requests').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({
        customerId: 'u1',
        boxVariantId: 'v-box',
        components: [{ productVariantId: 'v-p1' }],
        items: [{ productVariantId: 'v-p1', quantity: 2 }],
      })
      return envelope(request)
    })
    be.onGet('/admin/gift-box-requests/r1').reply(() => envelope(request))
    be.onPut('/admin/gift-box-requests/r1').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ boxVariantId: 'v-box', components: [], items: [] })
      return envelope(request)
    })
    be.onPatch('/admin/gift-box-requests/r1/review').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ status: 'REVISION_REQUIRED', note: 'Đổi hộp lớn hơn' })
      return envelope(request)
    })
    be.onDelete('/admin/gift-box-requests/r1').reply(() => envelope(null))

    const listed = await client.get('/admin/gift-box-requests', { params: { page: 0, size: 20, status: 'PENDING' } })
    expect(listed.data).toMatchObject({
      totalElements: 1,
      content: [{ id: 'r1', customer: { id: 'u1', fullName: 'lan' }, view: { reviewStatus: 'PENDING', price: 250 } }],
    })
    await client.post('/admin/gift-box-requests', {
      customerId: 'u1',
      boxVariantId: 'v-box',
      components: [{ productVariantId: 'v-p1' }],
      items: [{ productVariantId: 'v-p1', quantity: 2 }],
    })
    await client.get('/admin/gift-box-requests/r1')
    await client.put('/admin/gift-box-requests/r1', { boxVariantId: 'v-box', components: [], items: [] })
    await client.patch('/admin/gift-box-requests/r1/review', { status: 'REVISION_REQUIRED', note: 'Đổi hộp lớn hơn' })
    await client.delete('/admin/gift-box-requests/r1')
  })

  it('mua hộp custom gọi endpoint độc lập và map snapshot thành phần đơn hàng', async () => {
    be.onPost('/gift-boxes/gb1/purchase').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ addressId: 'a1', quantity: 1 })
      return envelope({
        id: 'o1',
        orderNumber: 'GFT-001',
        subtotal: 250000,
        shippingFee: 0,
        totalAmount: 250000,
        status: 'PENDING_CONFIRMATION',
        orderedAt: '2026-11-27T00:00:00Z',
        address: { id: 'a1', recipientName: 'An', phone: '0901234567', addressLine: '12 Lê Lợi' },
        items: [{
          id: 'oi1',
          productVariantId: null,
          giftBoxConfigId: 'gb1',
          itemName: 'Hộp quà tùy chỉnh',
          unitPrice: 250000,
          quantity: 1,
          subtotal: 250000,
          components: [{
            id: 'c1',
            productVariantId: 'v1',
            componentRole: 'PRODUCT',
            productNameSnapshot: 'Trà thảo mộc',
            skuSnapshot: 'TEA-1',
            quantity: 1,
            unitPrice: 80000,
            isComplimentary: false,
          }],
        }],
      })
    })

    const { data } = await client.post('/gift-boxes/gb1/purchase', { addressId: 'a1', quantity: 1 })
    expect(data.items[0]).toMatchObject({
      giftBoxConfigId: 'gb1',
      components: [{ productNameSnapshot: 'Trà thảo mộc', skuSnapshot: 'TEA-1', unitPrice: 80000 }],
    })
  })

  it('xóa món thường bằng id dòng của gift box và trả cấu hình đã cập nhật', async () => {
    be.onGet('/products').reply(() => envelope({ products: [product('p1')], nextCursor: null, hasMore: false }))
    be.onDelete('/gift-boxes/gb1/items/item-1').reply(() => envelope({
      id: 'gb1',
      boxProduct: { variantId: 'v-box', name: 'Hộp quà', price: 279000, images: [] },
      components: [],
      items: [],
      totalPrice: 279000,
    }))

    const { data } = await client.delete('/gift-boxes/gb1/items/item-1')

    expect(data).toMatchObject({ id: 'gb1', items: [], price: 279000 })
    expect(be.history.delete[0]?.url).toBe('/gift-boxes/gb1/items/item-1')
    expect(be.history.delete[0]?.data).toBeUndefined()
  })

  it('xóa component theo componentType mà không gửi body', async () => {
    be.onDelete('/gift-boxes/gb1/components/WRAPPING').reply(() => envelope(null))

    await client.delete('/gift-boxes/gb1/components/WRAPPING')

    expect(be.history.delete[0]?.url).toBe('/gift-boxes/gb1/components/WRAPPING')
    expect(be.history.delete[0]?.data).toBeUndefined()
  })

  it('tạo hộp custom tách sản phẩm thành items và component, giữ lời nhắn thiệp', async () => {
    be.onGet('/products').reply(() => envelope({
      products: [
        product('gift', { productType: 'REGULAR', isCustomBoxEligible: true }),
        product('ribbon', { productType: 'PACKAGING_ACCESSORY', customComponentType: 'RIBBON', isCustomBoxEligible: false }),
        product('card', { productType: 'GREETING_CARD', customComponentType: 'GREETING_CARD', isCustomBoxEligible: false }),
      ],
      nextCursor: null,
      hasMore: false,
    }))
    be.onPost('/gift-boxes').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({
        boxVariantId: 'box-v',
        components: [
          { productVariantId: 'v-ribbon' },
          { productVariantId: 'v-card', messageText: 'Chúc mừng', messageRenderingMethod: 'HANDWRITTEN' },
        ],
        items: [{ productVariantId: 'v-gift', quantity: 2 }],
      })
      return envelope({
        id: 'gb1',
        boxProduct: { variantId: 'box-v', name: 'Hộp', price: 20000 },
        components: [
          { variantId: 'v-ribbon', componentType: 'RIBBON', name: 'Ruy-băng', price: 0 },
          { variantId: 'v-card', componentType: 'GREETING_CARD', name: 'Thiệp', price: 5000, messageText: 'Chúc mừng', messageRenderingMethod: 'HANDWRITTEN' },
        ],
        items: [{ id: 'i1', variantId: 'v-gift', name: 'Trà', sku: 'TEA', price: 80000, quantity: 2, subtotal: 160000 }],
        totalPrice: 185000,
      })
    })

    const { data } = await client.post('/gift-box-configs', {
      boxVariantId: 'box-v',
      items: [
        { productVariantId: 'v-gift', quantity: 2 },
        { productVariantId: 'v-ribbon', quantity: 1 },
        { productVariantId: 'v-card', quantity: 1, messageText: 'Chúc mừng', messageRenderingMethod: 'HANDWRITTEN' },
      ],
    })
    expect(data).toMatchObject({ id: 'gb1', items: [{ variantId: 'v-gift' }, { variantId: 'v-ribbon' }, { variantId: 'v-card', messageText: 'Chúc mừng' }] })
  })

  it('cập nhật hộp custom thay toàn bộ items và components qua PUT /gift-boxes/{id}', async () => {
    be.onGet('/products').reply(() => envelope({
      products: [
        product('gift'),
        product('ribbon', { productType: 'PACKAGING_ACCESSORY', customComponentType: 'RIBBON', isCustomBoxEligible: false }),
      ],
      nextCursor: null,
      hasMore: false,
    }))
    be.onPut('/gift-boxes/gb1').reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({
        boxVariantId: 'box-v',
        components: [{ productVariantId: 'v-ribbon' }],
        items: [{ productVariantId: 'v-gift', quantity: 3 }],
      })
      return envelope({
        id: 'gb1',
        boxProduct: { variantId: 'box-v', name: 'Hộp', price: 20000 },
        components: [{ variantId: 'v-ribbon', componentType: 'RIBBON', name: 'Ruy-băng', price: 0 }],
        items: [{ id: 'i1', variantId: 'v-gift', name: 'Trà', sku: 'TEA', price: 80000, quantity: 3, subtotal: 240000 }],
        totalPrice: 260000,
      })
    })

    const { data } = await client.put('/gift-box-configs/gb1', {
      boxVariantId: 'box-v',
      items: [
        { productVariantId: 'v-gift', quantity: 3 },
        { productVariantId: 'v-ribbon', quantity: 1 },
      ],
    })
    expect(data).toMatchObject({ id: 'gb1', price: 260000, items: [{ variantId: 'v-gift', quantity: 3 }, { variantId: 'v-ribbon' }] })
  })

  it('đặt hàng: POST /orders chỉ gửi addressId rồi POST /payments', async () => {
    const address = { id: 'a1', recipientName: 'R', phone: '1', addressLine: 'L', city: 'HCM' }
    be.onPost('/orders').reply(() => envelope({ id: 'o1', orderNumber: 'ORD-1', subtotal: 100, shippingFee: 30, totalAmount: 130, status: 'PENDING_CONFIRMATION', orderedAt: '2026-01-01T00:00:00', address, items: [{ id: 'oi', productVariantId: 'v', itemName: 'SP', unitPrice: 100, quantity: 1, subtotal: 100 }] }))
    be.onPost('/payments').reply(() => envelope({ id: 'pay', orderId: 'o1', paymentMethod: 'ZALOPAY', paymentStatus: 'PENDING', paymentStage: 'FULL_PAYMENT', amount: 130, paidAt: null, checkoutUrl: '/pay' }))
    const { data } = await client.post('/orders', { addressId: 'a1', paymentMethod: 'ZALOPAY' })
    expect(JSON.parse(be.history.post[0]!.data as string)).toEqual({ addressId: 'a1' })
    expect(JSON.parse(be.history.post[1]!.data as string)).toEqual({ orderId: 'o1', paymentMethod: 'ZALOPAY' })
    expect(data).toMatchObject({ orderNumber: 'ORD-1', items: [{ itemNameSnapshot: 'SP' }], payments: [{ checkoutUrl: '/pay' }] })
  })

  it('chỉ gửi phương thức thanh toán BE chấp nhận (ZALOPAY)', async () => {
    be.onPost('/orders').reply(() => envelope({ id: 'o1', orderNumber: 'ORD-1', subtotal: 1, shippingFee: 0, totalAmount: 1, status: 'PENDING_CONFIRMATION', orderedAt: '2026-01-01T00:00:00', address: { id: 'a', recipientName: 'R', phone: '1', addressLine: 'L' }, items: [] }))
    be.onPost('/payments').reply(() => envelope({ id: 'p', orderId: 'o1', paymentMethod: 'ZALOPAY', paymentStatus: 'PENDING', paymentStage: 'FULL_PAYMENT', amount: 1, paidAt: null, checkoutUrl: null }))
    const { data } = await client.post('/orders', { addressId: 'a', paymentMethod: 'ZALOPAY' })
    expect(JSON.parse(be.history.post[1]!.data as string)).toEqual({ orderId: 'o1', paymentMethod: 'ZALOPAY' })
    expect(data.payments[0].paymentMethod).toBe('ZALOPAY')
  })

  it('địa chỉ: đọc từ /addresses, giữ isDefault', async () => {
    be.onGet('/addresses').reply(() => envelope([{ id: 'a1', recipientName: 'R', phone: '1', addressLine: 'L', city: 'HCM', isDefault: true }]))
    expect((await client.get('/addresses')).data[0]).toMatchObject({ id: 'a1', isDefault: true, ward: null })
  })
})

describe('gateway: refresh, phân trang admin, tạo sản phẩm', () => {
  it('refresh: đọc cookie phía BE, dựng lại phiên bằng access token mới', async () => {
    be.onPost('/auth/refresh').reply(() => envelope({ accessToken: 'new', email: 'a@x.vn', fullName: 'A' }))
    be.onGet('/users/me').reply(() => envelope({ id: 'u1', email: 'a@x.vn', fullName: 'A', status: 'ACTIVE' }))
    const { data } = await client.post('/auth/refresh')
    expect(data).toMatchObject({ accessToken: 'new', user: { id: 'u1' } })
  })

  it('danh sách admin dựa vào totalPages (BE không trả `last`) và đọc hết các trang', async () => {
    be.onGet('/admin/users').replyOnce(() => envelope({ content: [{ id: 'u1', email: 'a', fullName: 'A', status: 'ACTIVE' }], totalPages: 2, number: 0 }))
    be.onGet('/admin/users').replyOnce(() => envelope({ content: [{ id: 'u2', email: 'b', fullName: 'B', status: 'ACTIVE' }], totalPages: 2, number: 1 }))
    be.onGet('/admin/orders').reply(() => envelope({ content: [], totalPages: 1 }))
    const { data } = await client.get('/admin/customers')
    expect(data).toHaveLength(2)
  })

  it('ánh xạ tiền cọc và các khoản thanh toán trong response đơn admin', async () => {
    be.onGet('/admin/orders').reply(() => envelope({
      content: [{
        id: 'o1',
        userId: 'u1',
        userEmail: 'a@example.com',
        userFullName: 'An',
        orderNumber: 'GFT-1',
        subtotal: 100,
        shippingFee: 20,
        totalAmount: 120,
        requiredAdvanceAmount: 50,
        status: 'PENDING_CONFIRMATION',
        orderedAt: '2026-01-01T00:00:00',
        address: { id: 'a1', recipientName: 'An', phone: '0900000000', addressLine: 'Lê Lợi' },
        items: [],
        payments: [{ id: 'pay1', orderId: 'o1', paymentMethod: 'ZALOPAY', paymentStatus: 'PAID', paymentStage: 'ADVANCE_PAYMENT', amount: 50, paidAt: '2026-01-01T01:00:00', checkoutUrl: null }],
      }],
      totalPages: 1,
    }))

    const { data } = await client.get('/orders')
    expect(data[0]).toMatchObject({
      requiredAdvanceAmount: 50,
      payments: [{ paymentMethod: 'ZALOPAY', paymentStatus: 'PAID', amount: 50 }],
    })
  })

  it('lấy analytics theo from/to từ hai endpoint chính thức của BE', async () => {
    be.onGet('/admin/analytics/overview').reply((config) => {
      expect(config.params).toEqual({ from: '2026-11-01', to: '2026-11-28' })
      return envelope({ from: '2026-11-01', to: '2026-11-28', totalRevenue: 500, averageOrderValue: 250, paidOrderCount: 2, totalOrderCount: 4, customerCount: 3 })
    })
    be.onGet('/admin/analytics/revenue/daily').reply((config) => {
      expect(config.params).toEqual({ from: '2026-11-01', to: '2026-11-28' })
      return envelope([{ date: '2026-11-01', revenue: 500, paymentCount: 2, paidOrderCount: 2 }])
    })

    const { data } = await client.get('/admin/analytics', { params: { from: '2026-11-01', to: '2026-11-28' } })
    expect(data).toMatchObject({
      overview: { totalRevenue: 500, averageOrderValue: 250, paidOrderCount: 2, totalOrderCount: 4, customerCount: 3 },
      dailyRevenue: [{ date: '2026-11-01', paymentCount: 2 }],
    })
  })

  const variant = { sku: 'SKU', price: 50000, stockQuantity: 5, status: 'AVAILABLE', optionValueIds: [], dimensions: { length: 3, width: 2, height: 1, unit: 'CM' }, weight: { value: 1, unit: 'KG' }, policy: { isPerishable: false, shelfLifeHours: null, returnPolicy: 'RETURNABLE', advancePaymentPercent: null }, giftBoxDetail: null, bundle: null }
  const image = { imageUrl: 'http://c/a.jpg', secureUrl: 'https://c/a.jpg', publicId: 'giftly/a', isThumbnail: true, productVariantId: null }
  const input = { categoryId: 'c1', name: 'Gấu', description: null, productType: 'REGULAR', status: 'AVAILABLE', isCustomBoxEligible: true, images: [image], options: [], variants: [variant] }

  const mockDetail = (id: string, extra = {}) => {
    be.onGet('/products').reply(() => envelope({ products: [product(id, extra)], nextCursor: null, hasMore: false }))
    be.onGet(`/products/${id}`).reply(() => envelope(product(id, extra)))
    be.onGet(/\/bundles\/variants\/.+\/policy/).reply(() => envelope({ isPerishable: false, shelfLifeHours: null, returnPolicy: 'RETURNABLE', advancePaymentPercent: null }))
  }
  const calls = (method: 'post' | 'put' | 'delete') => be.history[method].map((request) => `${request.url}`)

  it('tạo sản phẩm: ảnh chung vào commonImages, ảnh biến thể vào variants[].images (publicId + secureUrl), đơn vị chữ thường', async () => {
    mockDetail('p9')
    be.onPost('/admin/products').reply(() => envelope(product('p9')))
    be.onGet('/products/p9/options').reply(() => envelope([]))
    const own = { ...image, publicId: 'giftly/own', productVariantId: 'tmp-1' }
    await client.post('/products', { ...input, images: [image, own], variants: [{ ...variant, id: 'tmp-1' }] })
    const body = JSON.parse(be.history.post[0]!.data as string)
    expect(body.commonImages).toEqual([{ imageUrl: 'http://c/a.jpg', secureUrl: 'https://c/a.jpg', publicId: 'giftly/a', isPrimary: true, displayOrder: 0 }])
    expect(body.variants[0]).toMatchObject({
      sku: 'SKU', price: 50000, stockQuantity: 5, status: 'AVAILABLE',
      length: 3, width: 2, height: 1, dimensionUnit: 'cm', weight: 1, weightUnit: 'kg',
      variantPolicy: { returnPolicy: 'RETURNABLE' },
    })
    expect(body.variants[0]).not.toHaveProperty('optionValueIds')
    expect(body.variants[0].images).toEqual([expect.objectContaining({ publicId: 'giftly/own', displayOrder: 0 })])
  })

  it('tạo hộp quà có tải trọng nhưng không có kích thước lòng hộp vẫn gửi giftBoxDetail', async () => {
    mockDetail('p9', { productType: 'READY_MADE_GIFT_BOX' })
    be.onPost('/admin/products').reply(() => envelope(product('p9')))
    be.onGet('/products/p9/options').reply(() => envelope([]))
    await client.post('/products', {
      ...input,
      productType: 'READY_MADE_GIFT_BOX',
      variants: [{
        ...variant,
        dimensions: null,
        giftBoxDetail: { inner: null, maxWeight: { value: 2, unit: 'KG' } },
      }],
    })

    const body = JSON.parse(be.history.post[0]!.data as string)
    expect(body.variants[0].giftBoxDetail).toEqual({
      innerLength: null, innerWidth: null, innerHeight: null, dimensionUnit: null, maxWeight: 2, weightUnit: 'kg',
    })
  })

  it('tạo sản phẩm có tuỳ chọn: tạo sản phẩm → tạo tuỳ chọn (kèm priceAdjustment) → gắn giá trị thật cho biến thể', async () => {
    mockDetail('p9')
    be.onPost('/admin/products').reply(() => envelope(product('p9', { variants: [{ id: 'real-v', sku: 'SKU', price: 50000, stockQuantity: 5, status: 'AVAILABLE' }] })))
    be.onPost('/admin/products/p9/options').reply(() => envelope({ id: 'o-real' }))
    be.onGet('/products/p9/options').reply(() => envelope([{ id: 'o-real', name: 'Màu', displayOrder: 0, values: [{ id: 'ov-real', value: 'Hồng', colorHex: '#FFC0CB', priceAdjustment: 5000 }] }]))
    be.onPut('/admin/variants/real-v').reply(() => envelope({}))
    const options = [{ id: 'tmp-o', name: 'Màu', values: [{ id: 'tmp-ov', value: 'Hồng', colorHex: '#FFC0CB', priceAdjustment: 5000 }] }]
    await client.post('/products', { ...input, options, variants: [{ ...variant, optionValueIds: ['tmp-ov'] }] })
    expect(JSON.parse(be.history.post[1]!.data as string)).toEqual({ name: 'Màu', displayOrder: 0, values: [{ value: 'Hồng', colorHex: '#FFC0CB', priceAdjustment: 5000 }] })
    expect(JSON.parse(be.history.put[0]!.data as string)).toEqual({ optionValueIds: ['ov-real'] })
  })

  it('tạo set quà: thêm thành phần và nhóm lựa chọn bằng API bundle với bundleVariantId thật', async () => {
    mockDetail('p9', { productType: 'READY_MADE_GIFT_SET' })
    be.onPost('/admin/products').reply(() => envelope(product('p9', { variants: [{ id: 'real-v', sku: 'SKU', price: 50000, stockQuantity: 5, status: 'AVAILABLE' }] })))
    be.onPost('/admin/bundle/components').reply(() => envelope({}))
    be.onPost('/admin/bundle/option-groups').reply(() => envelope({}))
    const bundle = {
      components: [{ componentVariantId: 'cv1', componentRole: 'BOX', quantity: 1, isRequired: true }],
      optionGroups: [{ name: 'Thiệp', groupType: 'GREETING_CARD', selectionType: 'SINGLE', minSelections: 1, maxSelections: 1, isRequired: true, options: [{ productVariantId: 'cv2', pricingMode: 'FIXED_PRICE', fixedPrice: 15000 }] }],
    }
    await client.post('/products', { ...input, productType: 'READY_MADE_GIFT_SET', variants: [{ ...variant, bundle }] })
    expect(JSON.parse(be.history.post[1]!.data as string)).toEqual({ bundleVariantId: 'real-v', componentVariantId: 'cv1', componentRole: 'BOX', quantity: 1, isRequired: true })
    expect(JSON.parse(be.history.post[2]!.data as string)).toMatchObject({ bundleVariantId: 'real-v', name: 'Thiệp', displayOrder: 0, options: [{ productVariantId: 'cv2', pricingMode: 'FIXED_PRICE', fixedPrice: 15000 }] })
  })

  it('sửa sản phẩm: PUT gửi variants (có id) + commonImages; xoá biến thể bị bỏ; không đụng tuỳ chọn khi không đổi', async () => {
    const extra = {
      variants: [
        { id: 'v1', sku: 'A', price: 100, stockQuantity: 5, status: 'AVAILABLE', images: [] },
        { id: 'v2', sku: 'B', price: 100, stockQuantity: 5, status: 'AVAILABLE', images: [] },
      ],
    }
    mockDetail('p1', extra)
    be.onGet('/products/p1/options').reply(() => envelope([]))
    be.onPut('/admin/products/p1').reply(() => envelope(product('p1', extra)))
    be.onDelete('/admin/products/p1/variants/v2').reply(() => envelope(null))
    await client.put('/products/p1', { ...input, variants: [{ ...variant, id: 'v1', sku: 'A', price: 999 }] })
    const body = JSON.parse(be.history.put[0]!.data as string)
    expect(body.variants).toHaveLength(1)
    expect(body.variants[0]).toMatchObject({
      id: 'v1', sku: 'A', price: 999, stockQuantity: 5, status: 'AVAILABLE',
      length: 3, width: 2, height: 1, dimensionUnit: 'cm', weight: 1, weightUnit: 'kg',
    })
    expect(body.commonImages).toHaveLength(1)
    expect(calls('delete')).toEqual(['/admin/products/p1/variants/v2'])
    expect(calls('put')).toEqual(['/admin/products/p1'])
    expect(calls('post')).toEqual([])
  })

  it('sửa set quà: PUT từng thành phần (giữ id), xoá nhóm bị bỏ, thêm nhóm mới — không xoá cả bundle', async () => {
    const set = product('p1', { productType: 'READY_MADE_GIFT_SET' })
    be.onGet('/products').reply(() => envelope({ products: [set, product('p2')], nextCursor: null, hasMore: false }))
    be.onGet('/products/p1').reply(() => envelope(set))
    be.onGet(/\/bundles\/variants\/.+\/policy/).reply(() => envelope({ isPerishable: false, shelfLifeHours: null, returnPolicy: 'RETURNABLE', advancePaymentPercent: null }))
    be.onGet('/bundles/variants/v-p1/components').reply(() => envelope([{ id: 'c1', componentVariantId: 'v-p2', componentRole: 'PRODUCT', quantity: 1, isRequired: true }]))
    be.onGet('/bundles/variants/v-p1/option-groups').reply(() => envelope([{ id: 'g1', name: 'Thiệp', groupType: 'GREETING_CARD', selectionType: 'SINGLE', minSelections: 1, maxSelections: 1, isRequired: true, displayOrder: 0, options: [{ id: 'o1', productVariantId: 'v-p2', pricingMode: 'FREE', fixedPrice: null }] }]))
    be.onGet('/products/p1/options').reply(() => envelope([]))
    be.onPut('/admin/products/p1').reply(() => envelope(set))
    be.onPut('/admin/bundle/components/c1').reply(() => envelope({}))
    be.onDelete('/admin/bundle/option-groups/g1').reply(() => envelope(null))
    be.onPost('/admin/bundle/option-groups').reply(() => envelope({}))
    const bundle = {
      components: [{ id: 'c1', componentVariantId: 'v-p2', componentRole: 'ACCESSORY', quantity: 3, isRequired: true }],
      optionGroups: [{ name: 'Phụ kiện', groupType: 'PACKAGING_ACCESSORY', selectionType: 'SINGLE', minSelections: 0, maxSelections: 1, isRequired: false, options: [{ productVariantId: 'v-p2', pricingMode: 'FREE', fixedPrice: null }] }],
    }
    await client.put('/products/p1', { ...input, productType: 'READY_MADE_GIFT_SET', variants: [{ ...variant, id: 'v-p1', bundle }] })
    expect(calls('put')).toEqual(['/admin/products/p1', '/admin/bundle/components/c1'])
    expect(JSON.parse(be.history.put[1]!.data as string)).toEqual({ role: 'ACCESSORY', quantity: 3 })
    expect(calls('delete')).toEqual(['/admin/bundle/option-groups/g1'])
    expect(calls('post')).toEqual(['/admin/bundle/option-groups'])
  })

  it('lỗi giữa chừng: báo rõ bước bị lỗi (các bước trước đã lưu)', async () => {
    mockDetail('p9')
    be.onPost('/admin/products').reply(() => envelope(product('p9')))
    be.onPost('/admin/products/p9/options').reply(400, { status: 400, message: 'Giá trị đã tồn tại' })
    const options = [{ id: 'o', name: 'Màu', values: [{ id: 'ov', value: 'Đỏ', colorHex: null, priceAdjustment: 0 }] }]
    await expect(client.post('/products', { ...input, options })).rejects.toMatchObject({ message: expect.stringContaining('tạo tuỳ chọn "Màu"') })
  })
})

describe('toApiError: validation của BE', () => {
  it('ghép fieldErrors thành thông điệp từng trường', async () => {
    be.onPost('/auth/register').reply(400, { status: 400, message: 'One or more fields failed validation', fieldErrors: { phone: 'Phone is required' } })
    await expect(client.post('/auth/register', {})).rejects.toMatchObject({ response: { status: 400 } })
    const { toApiError } = await import('../errors')
    const error = await client.post('/auth/register', {}).catch((e: unknown) => toApiError(e))
    expect(error).toMatchObject({ status: 400, message: 'phone: Phone is required', fieldErrors: { phone: 'Phone is required' } })
  })
})

describe('gateway: lỗi và admin', () => {
  it('lỗi từ BE giữ nguyên status/message để interceptor xử lý', async () => {
    be.onGet('/cart').reply(401, { status: 401, message: 'Authentication required' })
    await expect(client.get('/cart')).rejects.toMatchObject({ response: { status: 401 }, config: { url: '/cart' } })
  })

  it('khách hàng admin: gộp số đơn và tổng chi tiêu (bỏ đơn huỷ)', async () => {
    const order = (id: string, status: string, total: number) => ({ id, orderNumber: id, userId: 'u1', userEmail: 'e', userFullName: 'F', subtotal: total, shippingFee: 0, totalAmount: total, status, orderedAt: '2026-01-01T00:00:00', address: { id: 'a', recipientName: 'R', phone: '1', addressLine: 'L' }, items: [] })
    be.onGet('/admin/users').reply(() => envelope({ content: [{ id: 'u1', email: 'e', fullName: 'F', status: 'ACTIVE' }], last: true }))
    be.onGet('/admin/orders').reply(() => envelope({ content: [order('o1', 'DELIVERED', 300), order('o2', 'CANCELLED', 999)], last: true }))
    const { data } = await client.get('/admin/customers')
    expect(data[0]).toMatchObject({ orderCount: 2, totalSpent: 300 })
  })

})

describe('gateway: review có phân trang và ảnh', () => {
  it('chuyển query phân trang/lọc sao và map ảnh từ response BE', async () => {
    be.onGet('/reviews/product/p1').reply((config) => {
      expect(config.params).toMatchObject({ page: 1, size: 6, sort: 'createdAt,desc', rating: 5 })
      return envelope({
        content: [{
          id: 'r1',
          rating: 5,
          title: 'Đẹp',
          comment: 'Rất thích',
          imageUrls: ['https://cdn.example/review.jpg'],
          createdAt: '2026-01-01T00:00:00.000Z',
        }],
        page: 1,
        size: 6,
        totalElements: 7,
        totalPages: 2,
        first: false,
        last: true,
      })
    })

    const { data } = await client.get('/products/p1/reviews', { params: { page: 1, size: 6, sort: 'createdAt,desc', rating: 5 } })
    expect(data).toMatchObject({
      page: 1,
      totalPages: 2,
      content: [{ productId: 'p1', imageUrls: ['https://cdn.example/review.jpg'], userName: 'Khách hàng', userId: null }],
    })
  })

  it('gửi review JSON kèm metadata Cloudinary, không dựng multipart body', async () => {
    const reviewPayload = {
      orderItemId: 'oi1',
      rating: 5,
      images: [{ publicId: 'giftly/reviews/photo', secureUrl: 'https://cdn.example/photo.jpg' }],
    }
    be.onPost('/reviews').reply((config) => {
      expect(JSON.parse(config.data as string)).toEqual(reviewPayload)
      return envelope({
        id: 'r1',
        userId: 'u1',
        userEmail: 'an@example.com',
        product: { id: 'p1', name: 'Nến thơm' },
        productVariantId: 'v1',
        rating: 5,
        title: null,
        comment: null,
        imageUrls: ['https://cdn.example/photo.jpg'],
        createdAt: '2026-01-01T00:00:00.000Z',
      })
    })

    const { data } = await client.post('/reviews', reviewPayload)
    expect(data).toMatchObject({ imageUrls: ['https://cdn.example/photo.jpg'] })
  })
})

describe('gateway: phân trang review admin', () => {
  it('chuyển query phân trang và giữ ảnh cùng tổng số trang', async () => {
    be.onGet('/admin/reviews').reply((config) => {
      expect(config.params).toMatchObject({ page: 1, size: 20, sort: 'createdAt,desc' })
      return envelope({
        content: [{
          id: 'r-admin',
          product: { id: 'p1', name: 'Nến thơm' },
          userEmail: 'lan@example.com',
          rating: 4,
          title: 'Tốt',
          comment: 'Đẹp',
          imageUrls: ['https://cdn.example/admin-review.jpg'],
          createdAt: '2026-01-01T00:00:00.000Z',
        }],
        page: 1,
        size: 20,
        totalElements: 21,
        totalPages: 2,
        first: false,
        last: true,
      })
    })

    const { data } = await client.get('/admin/reviews', { params: { page: 1, size: 20, sort: 'createdAt,desc' } })
    expect(data).toMatchObject({
      page: 1,
      totalPages: 2,
      content: [{ productName: 'Nến thơm', userName: 'lan', imageUrls: ['https://cdn.example/admin-review.jpg'] }],
    })
  })
})
