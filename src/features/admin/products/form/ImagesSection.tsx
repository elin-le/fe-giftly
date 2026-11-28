import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import UploadIcon from '@mui/icons-material/UploadFileOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Radio from '@mui/material/Radio'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useRef, useState } from 'react'
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'
import { toApiError } from '@/api/errors'
import { uploadsApi } from '@/features/products/api/uploadsApi'
import { MAX_IMAGE_BYTES, validateImageFile } from '@/features/products/imageUpload'
import { notify } from '@/lib/notify'
import type { ProductFormInput } from '../productFormSchema'
import { FormSelect } from './FormFields'

const MAX_IMAGES = 10

/** Ảnh sản phẩm: chỉ cho tải từ thiết bị (lên Cloudinary), không nhập đường dẫn tay. */
export function ImagesSection() {
  const { control, setValue, getValues, formState } = useFormContext<ProductFormInput>()
  const { fields, append, remove } = useFieldArray({ control, name: 'images' })
  const images = useWatch({ control, name: 'images' })
  const variants = useWatch({ control, name: 'variants' })
  // Chỉ biến thể đã lưu mới có id để gắn ảnh riêng.
  const savedVariants = variants.flatMap((variant) => (variant.id ? [{ value: variant.id, label: variant.label ? `${variant.label} · ${variant.sku}` : variant.sku }] : []))

  const fileInput = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)

  /** Mỗi tệp thành một dòng ảnh; tệp lỗi được báo riêng, không chặn các tệp còn lại. */
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setIsUploading(true)
    let uploaded = 0
    for (const file of Array.from(files)) {
      if (getValues('images').length >= MAX_IMAGES) {
        notify.warning(`Chỉ được tối đa ${MAX_IMAGES} ảnh`, { description: `Bỏ qua ${file.name} và các tệp sau.` })
        break
      }
      const problem = validateImageFile(file)
      if (problem) { notify.error(`Không dùng được ${file.name}`, { description: problem }); continue }
      try {
        const image = await uploadsApi.image(file)
        append({ imageUrl: image.imageUrl, secureUrl: image.secureUrl, publicId: image.publicId, isThumbnail: false, productVariantId: '' })
        uploaded += 1
      } catch (error) {
        notify.error(`Tải ${file.name} lên thất bại`, { description: toApiError(error).message })
      }
    }
    if (uploaded > 0) notify.success(`Đã tải lên ${uploaded} ảnh`)
    setIsUploading(false)
    if (fileInput.current) fileInput.current.value = ''
  }

  const makeThumbnail = (index: number) =>
    getValues('images').forEach((_image, i) => setValue(`images.${i}.isThumbnail`, i === index, { shouldDirty: true }))

  const imagesError = formState.errors.images
  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        Chỉ nhận ảnh tải từ thiết bị (JPG/PNG/WebP/GIF, tối đa {MAX_IMAGE_BYTES / 1024 / 1024} MB, {MAX_IMAGES} ảnh). Ảnh chung hiển thị cho cả sản phẩm; ảnh riêng gắn với một biến thể đã lưu, ví dụ theo màu.
      </Typography>
      {typeof imagesError?.message === 'string' && <Typography variant="caption" color="error">{imagesError.message}</Typography>}
      {fields.map((field, index) => (
        <Stack key={field.id} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1, alignItems: { sm: 'center' } }}>
          <Box sx={{ width: 64, height: 64, flexShrink: 0, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden' }}>
            {images[index]?.secureUrl && <Box component="img" src={images[index]?.secureUrl} alt={`Ảnh ${index + 1}`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </Box>
          <FormSelect name={`images.${index}.productVariantId`} label="Áp dụng cho" emptyLabel="Cả sản phẩm (ảnh chung)" options={savedVariants} />
          <FormControlLabel
            sx={{ flexShrink: 0 }}
            control={<Radio checked={Boolean(images[index]?.isThumbnail)} onChange={() => makeThumbnail(index)} />}
            label="Ảnh đại diện"
          />
          <IconButton aria-label={`Xoá ảnh ${index + 1}`} onClick={() => remove(index)}>
            <DeleteIcon />
          </IconButton>
        </Stack>
      ))}
      <Box>
        <Button variant="outlined" disabled={isUploading || fields.length >= MAX_IMAGES} startIcon={isUploading ? <CircularProgress size={16} /> : <UploadIcon />} onClick={() => fileInput.current?.click()}>
          {isUploading ? 'Đang tải lên Cloudinary…' : 'Tải ảnh từ thiết bị'}
        </Button>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden aria-label="Chọn ảnh từ thiết bị" onChange={(event) => void handleFiles(event.target.files)} />
      </Box>
    </Stack>
  )
}
