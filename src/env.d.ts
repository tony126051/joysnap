/// <reference types="vite/client" />

import type { JoySnapAPI } from './types/ipc'

declare global {
  interface Window {
    joysnap: JoySnapAPI
  }
}

export {}
