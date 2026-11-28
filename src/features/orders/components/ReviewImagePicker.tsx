import { useState, type ChangeEvent } from 'react'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { uploadsApi } from '@/features/products/api/uploadsApi'
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, validateImageFile } from '@/lib/imageValidation'
import type { ReviewImageInput } from '../types'

const MAX_REVIEW_IMAGES = 3

interface ReviewImagePickerProps {
  images: ReviewImageInput[]
  disabled: boolean
  onUploadingChange: (isUploading: boolean) => void
  onUploaded: (images: ReviewImageInput[]) => void
  onRemove: (publicId: string) => void
}

export function ReviewImagePicker({ images, disabled, onUploadingChange, onUploaded, onRemove }: ReviewImagePickerProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (files.length === 0) return

    const remaining = MAX_REVIEW_IMAGES - images.length
    const messages: string[] = []
    if (files.length > remaining) messages.push(`Mỗi đánh giá chỉ được tải tối đa ${MAX_REVIEW_IMAGES} ảnh.`)
    if (remaining <= 0) {
      setError(messages[0] ?? `Mỗi đánh giá chỉ được tải tối đa ${MAX_REVIEW_IMAGES} ảnh.`)
      return
    }

    const validFiles = files.slice(0, remaining).filter((file) => {
      const validationError = validateImageFile(file)
      if (validationError) messages.push(`${file.name}: ${validationError}`)
      return validationError === null
    })
    setError(messages.join(' · ') || null)
    if (validFiles.length === 0) return

    setIsUploading(true)
    onUploadingChange(true)
    try {
      const uploaded = await Promise.all(
        validFiles.map(async (file) => {
          try {
            const image = await uploadsApi.reviewImage(file)
            return { image: { publicId: image.publicId, secureUrl: image.secureUrl }, error: null }
          } catch (uploadError) {
            return { image: null, error: toApiError(uploadError).message }
          }
        }),
      )
      onUploaded(uploaded.flatMap((result) => (result.image ? [result.image] : [])))
      const uploadErrors = uploaded.flatMap((result) => (result.error ? [result.error] : []))
      if (uploadErrors.length > 0) setError([messages.join(' · '), ...uploadErrors].filter(Boolean).join(' · '))
    } finally {
      setIsUploading(false)
      onUploadingChange(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="review-images">Ảnh đánh giá (tối đa {MAX_REVIEW_IMAGES})</Label>
      <Input
        id="review-images"
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        multiple
        disabled={disabled || isUploading || images.length >= MAX_REVIEW_IMAGES}
        onChange={(event) => void uploadImages(event)}
        aria-describedby="review-images-help"
      />
      <p id="review-images-help" className="text-xs text-muted-foreground">
        JPG, PNG, WebP hoặc GIF; tối đa {MAX_IMAGE_BYTES / 1024 / 1024} MB mỗi ảnh.
        {isUploading && ' Đang tải ảnh lên…'}
      </p>
      {images.length > 0 && (
        <ul aria-label="Ảnh đã tải lên" className="flex flex-wrap gap-3">
          {images.map((image, index) => (
            <li key={image.publicId} className="relative">
              <img src={image.secureUrl} alt={`Ảnh đánh giá ${index + 1}`} className="size-20 rounded-xl object-cover" />
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="absolute -right-2 -top-2 rounded-full p-0"
                aria-label={`Xóa ảnh đánh giá ${index + 1}`}
                disabled={disabled || isUploading}
                onClick={() => onRemove(image.publicId)}
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
