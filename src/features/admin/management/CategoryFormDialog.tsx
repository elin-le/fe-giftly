import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { toApiError } from '@/api/errors'
import { uploadsApi } from '@/features/products/api/uploadsApi'
import type { Category } from '@/features/products/types'
import { validateCategory } from './categoryRules'
import type { CategoryInput } from './types'

interface CategoryFormDialogProps {
  open: boolean
  category?: Category
  /** Các danh mục khác, dùng kiểm tra trùng tên. */
  others: Category[]
  isSaving: boolean
  onSubmit: (input: CategoryInput) => void
  onClose: () => void
}

export function CategoryFormDialog({ open, category, others, isSaving, onSubmit, onClose }: CategoryFormDialogProps) {
  const [name, setName] = useState(category?.name ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [image, setImage] = useState<CategoryInput['image']>(undefined)
  const [removeImage, setRemoveImage] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    setError(null)
    setIsUploading(true)
    try {
      const uploaded = await uploadsApi.image(file)
      setImage({ publicId: uploaded.publicId, secureUrl: uploaded.secureUrl })
      setRemoveImage(false)
    } catch (uploadError) {
      setError(toApiError(uploadError).message)
    } finally {
      setIsUploading(false)
    }
  }

  const displayedImage = image?.secureUrl ?? (!removeImage ? category?.image?.secureUrl : undefined)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const input: CategoryInput = {
      name: name.trim(),
      description: description.trim() || null,
      ...(image && { image }),
      ...(removeImage && { removeImage: true }),
    }
    const problem = validateCategory(input, others)
    setError(problem)
    if (!problem) onSubmit(input)
  }

  return (
    <Dialog open={open} onClose={isSaving || isUploading ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit} noValidate>
        <DialogTitle>{category ? 'Sửa danh mục' : 'Thêm danh mục'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField required autoFocus label="Tên danh mục" value={name} onChange={(e) => setName(e.target.value)} error={error !== null} helperText={error ?? ' '} />
            <TextField label="Mô tả" value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={2} />
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>Ảnh danh mục</Typography>
              {displayedImage && (
                <Box component="img" src={displayedImage} alt={`Ảnh danh mục ${name || category?.name || ''}`} sx={{ width: 120, height: 88, objectFit: 'cover', borderRadius: 2 }} />
              )}
              <Stack direction="row" spacing={1}>
                <Button component="label" variant="outlined" disabled={isSaving || isUploading}>
                  {isUploading ? 'Đang tải ảnh…' : 'Chọn một ảnh'}
                  <input hidden type="file" accept="image/*" aria-label="Chọn ảnh danh mục" onChange={(event) => void uploadImage(event)} />
                </Button>
                {displayedImage && (
                  <Button
                    variant="text"
                    disabled={isSaving || isUploading}
                    onClick={() => {
                      setImage(undefined)
                      setRemoveImage(category?.image != null)
                    }}
                  >
                    Xoá ảnh
                  </Button>
                )}
              </Stack>
              {error && <Typography role="alert" variant="caption" color="error">{error}</Typography>}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSaving || isUploading}>Huỷ</Button>
          <Button type="submit" variant="contained" disabled={isSaving || isUploading}>{isSaving ? 'Đang lưu…' : 'Lưu'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
