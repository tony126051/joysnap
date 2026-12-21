export const IPC = {
  ping: 'app:ping',
  getVersion: 'app:get-version',
  setLanguage: 'app:set-language',
  openImageDialog: 'dialog:open-image',
  saveImageDialog: 'dialog:save-image',
  saveBatchImages: 'dialog:save-batch-images',
  menuAction: 'menu:action',
  openRecentFile: 'menu:open-recent-file'
} as const

export type MenuAction = 'open-image' | 'save-image'

export type ImageMimeType = 'image/png' | 'image/jpeg' | 'image/webp'

export interface OpenedImageFile {
  path: string
  name: string
  mimeType: string
  data: Uint8Array
}

export interface SaveImageRequest {
  defaultName: string
  mimeType: ImageMimeType
  data: Uint8Array
}

export interface BatchImageFile {
  name: string
  data: Uint8Array
}

export interface SaveBatchImagesRequest {
  files: BatchImageFile[]
}

export interface JoySnapAPI {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
  setLanguage: (language: string) => void
  openImageDialog: () => Promise<OpenedImageFile | null>
  saveImageDialog: (request: SaveImageRequest) => Promise<string | null>
  saveBatchImages: (request: SaveBatchImagesRequest) => Promise<string[] | null>
  onMenuAction: (callback: (action: MenuAction) => void) => () => void
  onRecentFile: (callback: (file: OpenedImageFile) => void) => () => void
}
