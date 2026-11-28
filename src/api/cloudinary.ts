export interface UploadedImage {
  imageUrl: string
  secureUrl: string
  publicId: string
}

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
const PRODUCT_FOLDER = 'giftly/products'
const REVIEW_FOLDER = 'giftly/reviews'

/** Thông báo cho người dùng/dev khi thiếu cấu hình, thay vì để request lỗi khó hiểu. */
export const CLOUDINARY_NOT_CONFIGURED = 'Chưa cấu hình Cloudinary (VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET).'

interface CloudinaryResponse {
  public_id?: string
  secure_url?: string
  url?: string
  error?: { message?: string }
}

/**
 * Tải ảnh thẳng từ trình duyệt lên Cloudinary bằng *unsigned upload preset* (không có secret ở FE).
 * Ngoại lệ có chủ đích so với quy tắc "chỉ dùng apiClient": đây là dịch vụ bên thứ ba, không được gửi
 * token/cookie của Giftly sang đó nên dùng `fetch` riêng.
 */
export async function uploadToCloudinary(file: File, folder = PRODUCT_FOLDER): Promise<UploadedImage> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) throw new Error(CLOUDINARY_NOT_CONFIGURED)
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', UPLOAD_PRESET)
  form.append('folder', folder)

  let response: Response
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form })
  } catch {
    throw new Error('Không kết nối được Cloudinary. Kiểm tra mạng rồi thử lại.')
  }
  const body = (await response.json().catch(() => ({}))) as CloudinaryResponse
  if (!response.ok || !body.public_id || !body.secure_url) {
    throw new Error(body.error?.message ? `Cloudinary từ chối ảnh: ${body.error.message}` : 'Tải ảnh lên Cloudinary thất bại.')
  }
  return { imageUrl: body.url ?? body.secure_url, secureUrl: body.secure_url, publicId: body.public_id }
}

export const uploadReviewImageToCloudinary = (file: File): Promise<UploadedImage> => uploadToCloudinary(file, REVIEW_FOLDER)
