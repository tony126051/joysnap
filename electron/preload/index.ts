import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  IPC,
  type JoySnapAPI,
  type MenuAction,
  type SaveImageRequest
} from '../../src/types/ipc'

const api: JoySnapAPI = {
  ping: () => ipcRenderer.invoke(IPC.ping),
  getVersion: () => ipcRenderer.invoke(IPC.getVersion),
  setLanguage: (language: string) => ipcRenderer.send(IPC.setLanguage, language),
  openImageDialog: () => ipcRenderer.invoke(IPC.openImageDialog),
  saveImageDialog: (request: SaveImageRequest) =>
    ipcRenderer.invoke(IPC.saveImageDialog, request),
  onMenuAction: (callback: (action: MenuAction) => void) => {
    const listener = (_event: IpcRendererEvent, action: MenuAction): void => {
      callback(action)
    }
    ipcRenderer.on(IPC.menuAction, listener)
    return () => {
      ipcRenderer.removeListener(IPC.menuAction, listener)
    }
  }
}

contextBridge.exposeInMainWorld('joysnap', api)
