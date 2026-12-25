/// <reference types="node" />
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

export interface MutantSpec {
  id: string
  file: string
  target: string
  replacement: string
  testFile: string
}

export interface TestRunResult {
  exitCode: number | null
  signal: NodeJS.Signals | null
  error?: string
  stderr: string
  stdout: string
}

export type MutantOutcome = 'killed' | 'survived' | 'error'

export interface MutantResult {
  id: string
  file: string
  testFile: string
  outcome: MutantOutcome
  elapsedMs: number
  detail?: string
}

export interface MutationEvalSummary {
  results: MutantResult[]
  total: number
  killed: number
  survived: number
  errored: number
  scorePercent: number
}

export interface MutationEvalDeps {
  root: string
  readFile?: (filePath: string) => string
  writeFile?: (filePath: string, content: string) => void
  fileExists?: (filePath: string) => boolean
  runTest: (testFile: string) => Promise<TestRunResult>
  now?: () => number
  onBackup?: (filePath: string, original: string) => void
  onRestore?: (filePath: string) => void
}

export const DEFAULT_MUTANTS: MutantSpec[] = [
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

/**
 * Applies a single-site mutation safely:
 * - Supports both LF and CRLF source files while preserving original line endings.
 * - Requires an exact unique match (0 matches or >1 matches throws).
 * - Uses index slicing so `$&` / `$$` in replacement are treated literally.
 */
export function applyMutation(source: string, target: string, replacement: string): string {
  const usesCrlf = source.includes('\r\n')
  const normalizedTarget = usesCrlf ? target.replace(/\r?\n/g, '\r\n') : target.replace(/\r\n/g, '\n')
  const normalizedReplacement = usesCrlf
    ? replacement.replace(/\r?\n/g, '\r\n')
    : replacement.replace(/\r\n/g, '\n')

  const firstIndex = source.indexOf(normalizedTarget)
  if (firstIndex === -1) {
    throw new Error('Target snippet not found')
  }
  const secondIndex = source.indexOf(normalizedTarget, firstIndex + 1)
  if (secondIndex !== -1) {
    throw new Error('Target snippet matched multiple times; expected a unique match')
  }

  return (
    source.slice(0, firstIndex) +
    normalizedReplacement +
    source.slice(firstIndex + normalizedTarget.length)
  )
}

/** Classifies a test run result without silently swallowing spawn errors or signals. */
export function classifyRunResult(run: TestRunResult): { outcome: MutantOutcome; detail?: string } {
  if (run.error) {
    return { outcome: 'error', detail: run.error }
  }
  if (run.signal) {
    return { outcome: 'error', detail: `Terminated by signal ${run.signal}` }
  }
  if (run.exitCode === null) {
    return { outcome: 'error', detail: 'Test runner exited without an exit code' }
  }
  if (run.exitCode !== 0) {
    return { outcome: 'killed' }
  }
  return { outcome: 'survived', detail: 'Test suite passed despite injected fault' }
}

/**
 * Runs a single Vitest file via `process.execPath` + local `vitest.mjs` (offline, cross-platform,
 * non-blocking async spawn so SIGINT/SIGTERM can interrupt and restore files immediately).
 */
export function createVitestRunner(
  root: string,
  options: { timeoutMs?: number; onChild?: (child: ChildProcess | null) => void } = {}
): (testFile: string) => Promise<TestRunResult> {
  const timeoutMs = options.timeoutMs ?? 60_000
  const vitestBin = resolve(root, 'node_modules/vitest/vitest.mjs')

  return (testFile: string) =>
    new Promise((resolveRun) => {
      if (!existsSync(vitestBin)) {
        resolveRun({
          exitCode: null,
          signal: null,
          error: `Local Vitest entrypoint not found: ${vitestBin}`,
          stdout: '',
          stderr: ''
        })
        return
      }

      const child = spawn(process.execPath, [vitestBin, 'run', testFile, '--reporter=dot'], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'pipe']
      })
      options.onChild?.(child)

      let stdout = ''
      let stderr = ''
      let settled = false
      let timedOut = false

      child.stdout?.on('data', (chunk: Buffer) => {
        stdout += chunk.toString('utf8')
      })
      child.stderr?.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf8')
      })

      const timer = setTimeout(() => {
        timedOut = true
        child.kill('SIGTERM')
      }, timeoutMs)

      function finish(result: TestRunResult): void {
        if (settled) return
        settled = true
        clearTimeout(timer)
        options.onChild?.(null)
        resolveRun(result)
      }

      child.on('error', (err) => {
        finish({ exitCode: null, signal: null, error: err.message, stdout, stderr })
      })

      child.on('close', (code, signal) => {
        if (timedOut) {
          finish({
            exitCode: code,
            signal,
            error: `Timed out after ${timeoutMs}ms`,
            stdout,
            stderr
          })
          return
        }
        finish({ exitCode: code, signal, stdout, stderr })
      })
    })
}

/**
 * Runs baseline checks per unique testFile (preventing false-positive KILLED when a test file is
 * missing or already broken), then evaluates every mutant and guarantees file restoration.
 */
export async function runMutationEval(
  mutants: MutantSpec[],
  deps: MutationEvalDeps
): Promise<MutationEvalSummary> {
  const read = deps.readFile ?? ((p: string) => readFileSync(p, 'utf8'))
  const write = deps.writeFile ?? ((p: string, c: string) => writeFileSync(p, c, 'utf8'))
  const exists = deps.fileExists ?? ((p: string) => existsSync(p))
  const now = deps.now ?? (() => Date.now())

  const baselineErrors = new Map<string, string>()
  const uniqueTestFiles = [...new Set(mutants.map((m) => m.testFile))]
  for (const testFile of uniqueTestFiles) {
    const testPath = resolve(deps.root, testFile)
    if (!exists(testPath)) {
      baselineErrors.set(testFile, `Test file not found: ${testFile}`)
      continue
    }
    const baseline = await deps.runTest(testFile)
    if (baseline.error) {
      baselineErrors.set(testFile, `Baseline runner error: ${baseline.error}`)
    } else if (baseline.signal) {
      baselineErrors.set(testFile, `Baseline terminated by signal ${baseline.signal}`)
    } else if (baseline.exitCode !== 0) {
      baselineErrors.set(
        testFile,
        `Baseline test failed (exit ${baseline.exitCode ?? 'null'}); fix baseline before mutation eval`
      )
    }
  }

  const results: MutantResult[] = []

  for (const mutant of mutants) {
    const started = now()
    const baselineError = baselineErrors.get(mutant.testFile)
    if (baselineError) {
      results.push({
        id: mutant.id,
        file: mutant.file,
        testFile: mutant.testFile,
        outcome: 'error',
        elapsedMs: now() - started,
        detail: baselineError
      })
      continue
    }

    const filePath = resolve(deps.root, mutant.file)
    if (!exists(filePath)) {
      results.push({
        id: mutant.id,
        file: mutant.file,
        testFile: mutant.testFile,
        outcome: 'error',
        elapsedMs: now() - started,
        detail: `Source file not found: ${mutant.file}`
      })
      continue
    }

    const original = read(filePath)
    let mutated: string
    try {
      mutated = applyMutation(original, mutant.target, mutant.replacement)
    } catch (err) {
      results.push({
        id: mutant.id,
        file: mutant.file,
        testFile: mutant.testFile,
        outcome: 'error',
        elapsedMs: now() - started,
        detail: err instanceof Error ? err.message : String(err)
      })
      continue
    }

    let run: TestRunResult
    deps.onBackup?.(filePath, original)
    try {
      write(filePath, mutated)
      run = await deps.runTest(mutant.testFile)
    } catch (err) {
      run = {
        exitCode: null,
        signal: null,
        error: err instanceof Error ? err.message : String(err),
        stdout: '',
        stderr: ''
      }
    } finally {
      write(filePath, original)
      deps.onRestore?.(filePath)
    }

    const classified = classifyRunResult(run)
    const detail =
      classified.outcome === 'error' && run.stderr.trim()
        ? `${classified.detail ?? 'Error'} | stderr: ${run.stderr.trim().slice(0, 200)}`
        : classified.detail

    results.push({
      id: mutant.id,
      file: mutant.file,
      testFile: mutant.testFile,
      outcome: classified.outcome,
      elapsedMs: now() - started,
      detail
    })
  }

  const total = mutants.length
  const killed = results.filter((r) => r.outcome === 'killed').length
  const survived = results.filter((r) => r.outcome === 'survived').length
  const errored = results.filter((r) => r.outcome === 'error').length
  const scorePercent = total > 0 ? (killed / total) * 100 : 0

  return { results, total, killed, survived, errored, scorePercent }
}

export function formatMutationSummary(summary: MutationEvalSummary): string {
  const lines = summary.results.map((r) => {
    const tag =
      r.outcome === 'killed' ? '[KILLED]  ' : r.outcome === 'survived' ? '[SURVIVED]' : '[ERROR]   '
    const suffix = r.detail ? ` — ${r.detail}` : ''
    return `${tag} ${r.id} (${r.elapsedMs}ms) via ${r.testFile}${suffix}`
  })
  lines.push(
    `\nMutation Score: ${summary.killed}/${summary.total} (${summary.scorePercent.toFixed(1)}%)` +
      (summary.survived > 0 || summary.errored > 0
        ? ` [survived=${summary.survived}, errored=${summary.errored}]`
        : '')
  )
  return lines.join('\n')
}
