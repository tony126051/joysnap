import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const MAX_ENTRY_GZIP_BYTES = 300 * 1024 // AC-6: Renderer entry JS <= 300 KB gzip
const rendererDir = resolve(process.cwd(), 'out/renderer')
const indexHtml = readFileSync(resolve(rendererDir, 'index.html'), 'utf8')

const scriptMatches = [...indexHtml.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)]
if (scriptMatches.length === 0) {
  console.error('AC-6 FAIL: No module entry <script> found in out/renderer/index.html')
  process.exit(1)
}

let totalGzipBytes = 0
for (const match of scriptMatches) {
  const src = match[1].replace(/^\.\//, '')
  const filePath = resolve(rendererDir, src)
  const raw = readFileSync(filePath)
  const gzipBytes = gzipSync(raw, { level: 9 }).length
  totalGzipBytes += gzipBytes
  console.log(
    `${src}: raw=${(raw.length / 1024).toFixed(2)} KB, gzip=${(gzipBytes / 1024).toFixed(2)} KB`
  )
}

console.log(
  `AC-6 Renderer entry JS total gzip: ${(totalGzipBytes / 1024).toFixed(2)} KB / ${(MAX_ENTRY_GZIP_BYTES / 1024).toFixed(0)} KB`
)

if (totalGzipBytes > MAX_ENTRY_GZIP_BYTES) {
  console.error(
    `AC-6 FAIL: Renderer entry JS gzip (${totalGzipBytes} B) exceeds ${MAX_ENTRY_GZIP_BYTES} B`
  )
  process.exit(1)
}

console.log('AC-6 PASS')
