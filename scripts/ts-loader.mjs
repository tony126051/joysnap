/// <reference types="node" />
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const candidates = []

function addCandidate(specifier, parentURL) {
  if (specifier.startsWith('@/')) {
    candidates.push(new URL(`src/${specifier.slice(2)}.ts`, root))
    candidates.push(new URL(`src/${specifier.slice(2)}/index.ts`, root))
    return
  }
  if (specifier.startsWith('.') && !specifier.endsWith('.ts')) {
    candidates.push(new URL(`${specifier}.ts`, parentURL))
    candidates.push(new URL(`${specifier}/index.ts`, parentURL))
  }
}

/** 讓 Node 直接執行專案的 TS imports（無副檔名與 @/ alias），不新增依賴。 */
registerHooks({
  resolve(specifier, context, nextResolve) {
    candidates.length = 0
    addCandidate(specifier, context.parentURL)
    for (const candidate of candidates) {
      if (existsSync(fileURLToPath(candidate))) {
        return { url: candidate.href, shortCircuit: true }
      }
    }
    return nextResolve(specifier, context)
  }
})
