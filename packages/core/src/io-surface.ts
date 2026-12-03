// Core io domain, split out of the barrel to keep the base small.
export {
  setFileSaveHandler,
  getFileSaveHandler,
  saveFile,
  downloadFile,
  type SaveFilePayload,
  type FileSaveHandler,
} from './file-save'
export {
  setClipboardHandler,
  getClipboardHandler,
  copyText,
  type ClipboardHandler,
} from './clipboard'
