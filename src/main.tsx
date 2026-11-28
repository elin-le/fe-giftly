import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { installBeGateway } from '@/api/be/gateway'
import { apiClient, restoreSession } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import { router } from '@/app/router'
import '@/styles/index.css'
// Import để store khởi tạo & áp dụng theme (sáng/tối) ngay khi ứng dụng chạy
import '@/stores/themeStore'

async function bootstrap() {
  // Luôn gọi Spring Boot thật; gateway dịch giữa hợp đồng FE và API của BE (src/api/be).
  installBeGateway(apiClient)

  // Đặt cờ trước khi render để route bảo vệ không đá về /signin trong lúc chờ refresh token.
  useAuthStore.getState().setRestoring(true)
  void restoreSession()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}

void bootstrap()
