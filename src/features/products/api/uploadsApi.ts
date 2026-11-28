import { uploadReviewImageToCloudinary, uploadToCloudinary, type UploadedImage } from '@/api/cloudinary'

export type { UploadedImage }

export const uploadsApi = {
  /** Ảnh được tải thẳng lên Cloudinary; BE chỉ nhận `publicId` + `secureUrl` kết quả. */
  image: (file: File): Promise<UploadedImage> => uploadToCloudinary(file),
  reviewImage: (file: File): Promise<UploadedImage> => uploadReviewImageToCloudinary(file),
}
