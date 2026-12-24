import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Lightweight Mutation / Test-Oracle Eval:
 * Injects deterministic single-point faults into core invariants and verifies
 * that targeted Vitest suites kill every mutant (exit code !== 0).
 */
const MUTANTS = [
  {
    id: 'tone-no-op-bypass',
    file: 'src/features/adjustments/tone.ts',
    target: 'if (!hasToneChanges(adjustments)) {\n    return imageData\n  }',
    replacement: 'if (hasToneChanges(adjustments)) {\n    return imageData\n  }',
    testFile: 'src/features/adjustments/imageRegression.test.ts'
  },
  {
    id: 'redeye-threshold-invert',
    file: 'src/features/masks/apply.ts',
    target: 'return r > 90 && r > 1.8 * maxGreenBlue && r - maxGreenBlue > 60',
    replacement: 'return r > 90 && r < 1.8 * maxGreenBlue && r - maxGreenBlue > 60',
    testFile: 'src/features/masks/redeye.test.ts'
  },
  {
    id: 'cutout-white-rgb',
    file: 'src/features/cutout/mask.ts',
    target: 'data[index] = 255',
    replacement: 'data[index] = 0',
    testFile: 'src/features/cutout/mask.test.ts'
  },
  {
    id: 'transform-aspect-4-5',
    file: 'src/features/editor/transform.ts',
    target: "'4:5': 4 / 5,",
    replacement: "'4:5': 5 / 4,",
    testFile: 'src/features/editor/transform.test.ts'
  }
]

const root = process.cwd()
const backups = new Map()

function restoreAll() {
  for (const [filePath, original] of backups.entries()) {
    writeFileSync(filePath, original, 'utf8')
  }
  backups.clear()
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    restoreAll()
    process.exit(130)
  })
}

let killed = 0
let survived = 0

try {
  for (const mutant of MUTANTS) {
    const filePath = resolve(root, mutant.file)
    const original = readFileSync(filePath, 'utf8')
    if (!original.includes(mutant.target)) {
      console.error(`[ERROR] ${mutant.id}: target snippet not found in ${mutant.file}`)
      process.exitCode = 1
      break
    }

    backups.set(filePath, original)
    const mutated = original.replace(mutant.target, mutant.replacement)
    const started = Date.now()
    let status = 0

    try {
      writeFileSync(filePath, mutated, 'utf8')
      const result = spawnSync('npx', ['vitest', 'run', mutant.testFile, '--reporter=dot'], {
        cwd: root,
        encoding: 'utf8',
        timeout: 60_000
      })
      status = result.status ?? 0
    } finally {
      writeFileSync(filePath, original, 'utf8')
      backups.delete(filePath)
    }

    const elapsedMs = Date.now() - started
    if (status !== 0) {
      killed += 1
      console.log(`[KILLED]   ${mutant.id} (${elapsedMs}ms) via ${mutant.testFile}`)
    } else {
      survived += 1
      console.error(`[SURVIVED] ${mutant.id} (${elapsedMs}ms) — ${mutant.testFile} did not fail!`)
    }
  }
} finally {
  restoreAll()
}

const total = killed + survived
const score = total > 0 ? ((killed / total) * 100).toFixed(1) : '0.0'
console.log(`\nMutation Score: ${killed}/${total} (${score}%)`)

if (survived > 0 || total !== MUTANTS.length) {
  process.exit(1)
}
