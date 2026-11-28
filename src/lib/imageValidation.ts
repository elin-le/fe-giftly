export const MAX_IMAGE_BYTES = 2 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const

export function validateImageFile(file: Pick<File, 'type' | 'size'>): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) return 'Chỉ nhận ảnh JPG, PNG, WebP hoặc GIF'
  if (file.size === 0) return 'Tệp ảnh trống'
  if (file.size > MAX_IMAGE_BYTES) return `Ảnh quá lớn (tối đa ${MAX_IMAGE_BYTES / 1024 / 1024} MB)`
  return null
}
