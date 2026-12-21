import { app } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const MAX_RECENT_FILES = 8

let cache: string[] = []
let loaded = false

function storePath(): string {
  return join(app.getPath('userData'), 'recent-files.json')
}

export async function initRecentFiles(): Promise<void> {
  if (loaded) {
    return
  }
  loaded = true
  try {
    const parsed: unknown = JSON.parse(await readFile(storePath(), 'utf8'))
    cache = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    cache = []
  }
}

function persist(): void {
  void writeFile(storePath(), JSON.stringify(cache), 'utf8').catch(() => undefined)
}

export function getRecentFiles(): string[] {
  return [...cache]
}

export function addRecentFile(filePath: string): void {
  cache = [filePath, ...cache.filter((item) => item !== filePath)].slice(0, MAX_RECENT_FILES)
  persist()
}

export function removeRecentFile(filePath: string): void {
  cache = cache.filter((item) => item !== filePath)
  persist()
}

export function clearRecentFiles(): void {
  cache = []
  persist()
}
