#!/usr/bin/env node
/// <reference types="node" />
import './ts-loader.mjs'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const {
  DEFAULT_MUTANTS,
  createVitestRunner,
  formatMutationSummary,
  runMutationEval
} = await import('../src/testing/mutationEval.ts')

const root = fileURLToPath(new URL('..', import.meta.url))
const backups = new Map()
let activeChild = null

function restoreAll() {
  for (const [filePath, original] of backups.entries()) {
    writeFileSync(filePath, original, 'utf8')
  }
  backups.clear()
}

for (const [signal, exitCode] of [
  ['SIGINT', 130],
  ['SIGTERM', 143]
]) {
  process.on(signal, () => {
    activeChild?.kill('SIGTERM')
    restoreAll()
    process.exit(exitCode)
  })
}

const runTest = createVitestRunner(root, {
  timeoutMs: 60_000,
  onChild: (child) => {
    activeChild = child
  }
})

try {
  const summary = await runMutationEval(DEFAULT_MUTANTS, {
    root,
    runTest,
    onBackup: (filePath, original) => backups.set(filePath, original),
    onRestore: (filePath) => backups.delete(filePath)
  })

  console.log(formatMutationSummary(summary))
  if (summary.survived > 0 || summary.errored > 0) {
    process.exitCode = 1
  }
} finally {
  restoreAll()
}
