# PROJECT SNAPSHOT — Giftly Frontend

> Tự động sinh bởi `scripts/snapshot.sh`. **Không sửa tay** — chạy lại `npm run snapshot` khi cần.
> Nguyên tắc làm việc: xem `AGENTS.md`.

- Thời điểm tạo: 2026-12-06 16:25:59 +0700
- Git branch: `main`
- Commit gần nhất: `c0612b9 repair: restore old commit to github`
- File đang thay đổi chưa commit: 14

## Stack & phiên bản

**dependencies**

| Package | Version |
|---|---|
| `@emotion/react` | ^11.14.0 |
| `@emotion/styled` | ^11.14.1 |
| `@fontsource-variable/lora` | ^5.3.0 |
| `@fontsource-variable/playfair-display` | ^5.3.0 |
| `@hookform/resolvers` | ^7.0.6 |
| `@mui/icons-material` | ^9.5.0 |
| `@mui/material` | ^9.5.0 |
| `@mui/x-data-grid` | ^9.17.0 |
| `@radix-ui/react-dialog` | ^1.3.1 |
| `@radix-ui/react-dropdown-menu` | ^2.2.1 |
| `@radix-ui/react-label` | ^2.1.17 |
| `@radix-ui/react-select` | ^2.4.1 |
| `@radix-ui/react-slot` | ^1.5.0 |
| `@radix-ui/react-switch` | ^1.4.1 |
| `@radix-ui/react-tabs` | ^1.2.1 |
| `@tailwindcss/vite` | ^4.3.5 |
| `axios` | ^1.21.1 |
| `class-variance-authority` | ^0.7.1 |
| `clsx` | ^2.1.1 |
| `lucide-react` | ^1.72.0 |
| `motion` | ^14.12.0 |
| `react` | ^19.3.1 |
| `react-dom` | ^19.3.1 |
| `react-hook-form` | ^7.92.0 |
| `react-router-dom` | ^7.18.5 |
| `sonner` | ^2.0.8 |
| `tailwind-merge` | ^3.7.0 |
| `tailwindcss` | ^4.3.5 |
| `tw-animate-css` | ^1.4.0 |
| `zod` | ^4.6.7 |
| `zustand` | ^5.1.0 |

**devDependencies**

| Package | Version |
|---|---|
| `@testing-library/jest-dom` | ^7.0.1 |
| `@testing-library/react` | ^16.3.3 |
| `@testing-library/user-event` | ^14.6.10 |
| `@types/node` | ^24.19.2 |
| `@types/react` | ^19.3.0 |
| `@types/react-dom` | ^19.3.0 |
| `@vitejs/plugin-react` | ^6.1.2 |
| `@vitest/coverage-v8` | ^5.1.0 |
| `axios-mock-adapter` | ^2.1.0 |
| `jsdom` | ^31.0.0 |
| `oxlint` | ^1.90.0 |
| `typescript` | ~7.0.2 |
| `vite` | ^8.3.6 |
| `vitest` | ^5.1.0 |


## Scripts

- `npm run dev` → `vite`
- `npm run build` → `tsc -b && vite build`
- `npm run lint` → `oxlint`
- `npm run preview` → `vite preview`
- `npm run test` → `vitest run`
- `npm run test:watch` → `vitest`
- `npm run test:coverage` → `vitest run --coverage`
- `npm run typecheck` → `tsc -b`
- `npm run snapshot` → `bash scripts/snapshot.sh`

## Cấu trúc thư mục

```
docs
  api
    api-specification.md
    backend-integration.md
  architecture
    database-design.md
    diagrams
      checkout-flow.md
    system-architecture.md
  development
    setup-guide.md
  requirements
    SRS.md
    use-cases.md
scripts
  snapshot.sh
src
  api
    be
      adminGiftBoxRequestMapper.ts
      adminStats.ts
      bundleMapper.ts
      cartMapper.ts
      catalogIndex.ts
      enrich.ts
      gateway.test.ts
      gateway.ts
      giftBoxMapper.test.ts
      giftBoxMapper.ts
      http.ts
      orderMapper.ts
      paymentMapper.ts
      productMapper.test.ts
      productMapper.ts
      productRequest.ts
      productSync.ts
      reviewMapper.ts
      routes
        admin.ts
        auth.ts
        catalog.ts
        commerce.ts
        profile.ts
        types.ts
      unsupported.ts
      userMapper.ts
    client.test.ts
    client.ts
    cloudinary.ts
    ensureArray.test.ts
    ensureArray.ts
    ensureObject.test.ts
    ensureObject.ts
    errors.test.ts
    errors.ts
  app
    AppRoot.tsx
    router.test.tsx
    router.tsx
  assets
    gift-box.png
    home-delivery.svg
    home-gift.svg
    home-hero-night.svg
    home-letter.svg
  components
    layout
      ContactLinks.test.tsx
      ContactLinks.tsx
      FloatingZaloButton.test.tsx
      FloatingZaloButton.tsx
      Logo.tsx
      MobileTabBar.tsx
      PageTransition.tsx
      StoreHeader.test.tsx
      StoreHeader.tsx
      StoreLayout.test.tsx
      StoreLayout.tsx
      ThemeToggle.test.tsx
      ThemeToggle.tsx
    ui
      badge.tsx
      button.tsx
      dialog.tsx
      dropdown-menu.tsx
      form-field.tsx
      input.tsx
      label.tsx
      quantity-stepper.tsx
      toaster.test.tsx
      toaster.tsx
  features
    addresses
      addressSchema.test.ts
      addressSchema.ts
      api
        addressesApi.ts
      components
        AddressForm.tsx
        AddressPicker.test.tsx
        AddressPicker.tsx
      formatAddress.test.ts
      formatAddress.ts
      hooks
        useAddresses.ts
      types.ts
    admin
      analytics
        AnalyticsPage.test.tsx
        AnalyticsPage.tsx
        types.ts
      api
        adminApi.ts
      components
        ConfirmDialog.tsx
        DataTable.tsx
        KpiCard.tsx
        Money.tsx
        PageHeader.tsx
        Panel.tsx
        StockChip.tsx
        charts
          AreaChart.tsx
          BarList.tsx
          ColumnChart.tsx
          DonutChart.tsx
          chartMath.test.ts
          chartMath.ts
          useChartColors.ts
      dashboard
        AttentionStrip.tsx
        DashboardPage.tsx
        LowStockList.tsx
        RecentOrders.tsx
      gift-box-requests
        GiftBoxRequestFormDialog.test.tsx
        GiftBoxRequestFormDialog.tsx
        GiftBoxRequestLines.tsx
        GiftBoxRequestsPage.test.tsx
        GiftBoxRequestsPage.tsx
        GiftBoxVariantRow.tsx
        RejectDialog.tsx
        RequestDetail.tsx
        SearchSelect.tsx
        giftBoxRequestFormRules.ts
        productMedia.test.tsx
        productMedia.tsx
        requestRules.test.ts
        requestRules.ts
      hooks
        useAdminAction.ts
        useNotice.test.ts
        useNotice.ts
      layout
        AdminLayout.tsx
      management
        CategoriesPage.tsx
        CategoryFormDialog.test.tsx
        CategoryFormDialog.tsx
        CustomersAndReviewsPages.test.tsx
        CustomersPage.tsx
        ReviewsPage.tsx
        categoryRules.test.ts
        categoryRules.ts
        customerRules.test.ts
        customerRules.ts
        types.ts
      orders
        AdminOrdersPage.test.tsx
        AdminOrdersPage.tsx
        OrderDetailDialog.test.tsx
        OrderDetailDialog.tsx
        OrderStatusBadge.tsx
        OrderStatusDialog.test.tsx
        OrderStatusDialog.tsx
        orderProducts.tsx
        orderStatusColor.test.ts
        orderStatusColor.ts
      products
        AdminProductsPage.test.tsx
        AdminProductsPage.tsx
        ConfirmDeleteDialog.tsx
        ProductFormDialog.test.tsx
        ProductFormDialog.tsx
        ProductRow.tsx
        ProductToolbar.tsx
        ProductsTable.tsx
        VariantDetailTable.tsx
        form
          BundleEditor.tsx
          FormFields.tsx
          FormSection.tsx
          GeneralSection.tsx
          ImagesSection.tsx
          OptionsSection.tsx
          VariantCard.tsx
          VariantsSection.tsx
          bundleCandidates.test.ts
          bundleCandidates.ts
          formIssues.test.ts
          formIssues.ts
        productFormSchema.test.ts
        productFormSchema.ts
        productTableRules.test.ts
        productTableRules.ts
      theme
        muiTheme.ts
    auth
      api
        authApi.ts
      authSchemas.test.ts
      authSchemas.ts
      components
        AuthBackground.tsx
        AuthCard.tsx
        AuthSplitLayout.tsx
        PasswordInput.tsx
        RequireAuth.test.tsx
        RequireAuth.tsx
        UserMenu.test.tsx
        UserMenu.tsx
      hooks
        useAuthDestination.ts
        useAuthGate.test.tsx
        useAuthGate.ts
      pages
        ForbiddenPage.tsx
        RegisterPage.test.tsx
        RegisterPage.tsx
        SignInPage.test.tsx
        SignInPage.tsx
      redirectState.test.ts
      redirectState.ts
      types.ts
    cart
      api
        cartApi.ts
      cartItemName.test.ts
      cartItemName.ts
      cartStore.test.ts
      cartStore.ts
      components
        CartBadgeLink.tsx
        CartItemThumb.tsx
        CartLine.test.tsx
        CartLine.tsx
        CartTotals.test.tsx
        CartTotals.tsx
      hooks
        useCartActions.test.tsx
        useCartActions.ts
        useCartSync.test.tsx
        useCartSync.ts
      pages
        CartPage.test.tsx
        CartPage.tsx
      testUtils.ts
      types.ts
    checkout
      components
        ConfirmOrderDialog.tsx
        OrderSuccess.tsx
        OrderSummary.tsx
        PaymentPicker.tsx
      hooks
        useCheckout.ts
      pages
        CheckoutPage.test.tsx
        CheckoutPage.tsx
    gift-builder
      GiftBuilderActionsContext.tsx
      api
        giftBoxApi.ts
      builderSteps.test.ts
      builderSteps.ts
      catalog.test.ts
      catalog.ts
      catalogFiltering.test.ts
      catalogFiltering.ts
      catalogPagination.test.ts
      catalogPagination.ts
      componentRole.test.ts
      componentRole.ts
      components
        BoxPreview.tsx
        BoxStep.test.tsx
        BoxStep.tsx
        BuilderEntryCard.tsx
        BuilderStepper.tsx
        CardMessageEditor.tsx
        CatalogFilters.test.tsx
        CatalogFilters.tsx
        CatalogPagination.tsx
        CustomBoxDraftLink.tsx
        DecorStep.test.tsx
        DecorStep.tsx
        DraftOverview.test.tsx
        DraftOverview.tsx
        EditBanner.tsx
        FitMeter.test.tsx
        FitMeter.tsx
        GiftBoxContents.test.tsx
        GiftBoxContents.tsx
        ItemsStep.test.tsx
        ItemsStep.tsx
        OptionPicker.test.tsx
        OptionPicker.tsx
        PolicyNotes.tsx
        ReviewStatusBadge.tsx
        ReviewStep.tsx
      constants.ts
      fit.test.ts
      fit.ts
      giftBox.test.ts
      giftBox.ts
      giftBuilderPersistence.test.ts
      giftBuilderPersistence.ts
      giftBuilderStore.test.ts
      giftBuilderStore.ts
      hooks
        useBuilderCatalog.ts
        useEditGiftBox.ts
        useGiftBuilderPersistence.test.ts
        useGiftBuilderPersistence.ts
        usePurchaseGiftBox.ts
      pages
        GiftBuilderPage.test.tsx
        GiftBuilderPage.tsx
      testUtils.ts
      types.ts
    home
      HomePage.test.tsx
      HomePage.tsx
      NotFoundPage.tsx
      components
        CategoryShowcase.test.tsx
        CategoryShowcase.tsx
        HomeHero.test.tsx
        HomeHero.tsx
        HotProducts.tsx
        Reveal.tsx
        SectionHeading.tsx
        StoreIntroCarousel.test.tsx
        StoreIntroCarousel.tsx
        ThemedBackdrop.tsx
    orders
      api
        ordersApi.ts
        reviewsApi.ts
      components
        OrderCard.tsx
        OrderFilters.tsx
        OrderItemList.tsx
        OrderStatusBadge.tsx
        PaymentList.tsx
        ReviewDialog.test.tsx
        ReviewDialog.tsx
        ReviewImagePicker.tsx
      hooks
        useMyOrders.test.ts
        useMyOrders.ts
      orderFilters.test.ts
      orderFilters.ts
      orderRules.ts
      orderStatus.test.ts
      orderStatus.ts
      pages
        OrdersPage.test.tsx
        OrdersPage.tsx
      types.ts
    products
      api
        productsApi.ts
        uploadsApi.ts
      bundleSelection.ts
      components
        BundleOptionPicker.tsx
        ContactToOrderButton.tsx
        CustomBoxDraftSummary.tsx
        ProductCard.test.tsx
        ProductCard.tsx
        ProductFilters.tsx
        ProductGallery.test.tsx
        ProductGallery.tsx
        ProductGrid.tsx
        ProductImage.tsx
        ProductReviews.tsx
        PurchasePanel.tsx
        RatingStars.test.tsx
        RatingStars.tsx
        ReviewImages.tsx
        ReviewList.test.tsx
        ReviewList.tsx
        SimilarProducts.tsx
        VariantPicker.test.tsx
        VariantPicker.tsx
        VariantSpecs.test.tsx
        VariantSpecs.tsx
      hooks
        useCustomBoxActions.ts
        useDebouncedValue.test.ts
        useDebouncedValue.ts
        useProductReviews.ts
        useProducts.test.ts
        useProducts.ts
        useQuickAdd.ts
      imageUpload.test.ts
      imageUpload.ts
      pages
        ProductDetailPage.test.tsx
        ProductDetailPage.tsx
        ProductsPage.tsx
      policy.test.ts
      policy.ts
      productInputRules.test.ts
      productInputRules.ts
      productRules.test.ts
      productRules.ts
      testUtils.ts
      types.ts
    profile
      api
        profileApi.ts
      components
        PasswordChangeForm.tsx
        ProfileDetailsForm.tsx
      pages
        ProfilePage.test.tsx
        ProfilePage.tsx
      profileSchemas.test.ts
      profileSchemas.ts
      types.ts
  lib
    cn.test.ts
    cn.ts
    flyToCart.test.ts
    flyToCart.ts
    format.test.ts
    format.ts
    imageValidation.ts
    notify.ts
    phone.test.ts
    phone.ts
    shopContact.ts
    useAsync.test.ts
    useAsync.ts
    visitor.ts
  main.tsx
  stores
    authStore.test.ts
    authStore.ts
    themeStore.test.ts
    themeStore.ts
  styles
    fonts.css
    index.css
  test
    fixtures
      catalog.ts
      seedData.ts
    setup.ts
  vite-env.d.ts
```

## Routes (src/app/router.tsx)

```
L53      element: <AppRoot />,
L56          element: <StoreLayout />,
L58            { index: true, element: <HomePage /> },
L59            { path: 'products', element: <ProductsPage /> },
L60            { path: 'products/:id', element: <ProductDetailPage /> },
L61            { path: 'signin', element: <SignInPage /> },
L62            { path: 'register', element: <RegisterPage /> },
L65              element: <RequireAuth reason="Vui lòng đăng nhập để tiếp tục." />,
L67                { path: 'builder', element: <GiftBuilderPage /> },
L68                { path: 'cart', element: <CartPage /> },
L69                { path: 'checkout', element: <CheckoutPage /> },
L70                { path: 'orders', element: <OrdersPage /> },
L71                { path: 'profile', element: <ProfilePage /> },
L74            { path: '*', element: <NotFoundPage /> },
L78          path: 'admin',
L79          element: (
L87            { index: true, element: <Navigate to="dashboard" replace /> },
L88            { path: 'dashboard', element: <Suspense fallback={null}><AdminDashboard /></Suspense> },
L89            { path: 'analytics', element: <Suspense fallback={null}><AdminAnalytics /></Suspense> },
L90            { path: 'categories', element: <Suspense fallback={null}><AdminCategories /></Suspense> },
L91            { path: 'customers', element: <Suspense fallback={null}><AdminCustomers /></Suspense> },
L92            { path: 'reviews', element: <Suspense fallback={null}><AdminReviews /></Suspense> },
L93            { path: 'gift-box-requests', element: <Suspense fallback={null}><AdminGiftBoxRequests /></Suspense> },
L94            { path: 'products', element: <Suspense fallback={null}><AdminProductsPage /></Suspense> },
L95            { path: 'orders', element: <Suspense fallback={null}><AdminOrdersPage /></Suspense> },
```

## Features

| Feature | Source | Test | Store | Có pages |
|---|---|---|---|---|
| `addresses` | 7 | 3 | — | không |
| `admin` | 66 | 21 | — | không |
| `auth` | 15 | 7 | — | có |
| `cart` | 12 | 7 | cartStore.ts | có |
| `checkout` | 6 | 1 | — | có |
| `gift-builder` | 37 | 19 | giftBuilderStore.ts | có |
| `home` | 9 | 4 | — | không |
| `orders` | 15 | 5 | — | có |
| `products` | 32 | 13 | — | có |
| `profile` | 6 | 2 | — | có |

## Thống kê

- File mã nguồn (không tính test): 264
- File test: 103
- Số dòng mã nguồn: 17544

**File nguồn chưa có test đi kèm** (logic nên có test):

- `src/features/addresses/hooks/useAddresses.ts`
- `src/features/admin/hooks/useAdminAction.ts`
- `src/features/auth/hooks/useAuthDestination.ts`
- `src/features/checkout/hooks/useCheckout.ts`
- `src/features/gift-builder/hooks/useBuilderCatalog.ts`
- `src/features/gift-builder/hooks/useEditGiftBox.ts`
- `src/features/gift-builder/hooks/usePurchaseGiftBox.ts`
- `src/features/products/hooks/useCustomBoxActions.ts`
- `src/features/products/hooks/useProductReviews.ts`
- `src/features/products/hooks/useQuickAdd.ts`
- `src/lib/imageValidation.ts`
- `src/lib/notify.ts`
- `src/lib/shopContact.ts`
- `src/lib/visitor.ts`

## TODO / FIXME

- _(không có)_

## Biến môi trường (.env.example)

```
# URL của backend Spring Boot (mặc định '/api' nếu không khai báo)
VITE_API_BASE_URL=http://localhost:8080/api

# Cloudinary: tải ảnh trực tiếp từ trình duyệt bằng unsigned upload preset (tạo trong Cloudinary → Settings → Upload)
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

## Tài liệu (docs/)

| File | Số dòng |
|---|---|
| `docs/api/api-specification.md` | 364 |
| `docs/api/backend-integration.md` | 86 |
| `docs/architecture/database-design.md` | 108 |
| `docs/architecture/diagrams/checkout-flow.md` | 59 |
| `docs/architecture/system-architecture.md` | 101 |
| `docs/development/setup-guide.md` | 69 |
| `docs/requirements/SRS.md` | 104 |
| `docs/requirements/use-cases.md` | 111 |
