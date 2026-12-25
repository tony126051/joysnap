/// <reference types="node" />
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  applyMutation,
  classifyRunResult,
  formatMutationSummary,
  runMutationEval,
  type MutantSpec,
  type TestRunResult
} from './mutationEval'

function okRun(): TestRunResult {
  return { exitCode: 0, signal: null, stdout: '', stderr: '' }
}

function failRun(): TestRunResult {
  return { exitCode: 1, signal: null, stdout: '', stderr: 'AssertionError' }
}

describe('applyMutation', () => {
  it('replaces a unique match and preserves CRLF line endings', () => {
    const crlfSource = 'if (!ok) {\r\n  return x\r\n}\r\n'
    const mutated = applyMutation(crlfSource, 'if (!ok) {\n  return x\n}', 'if (ok) {\n  return x\n}')
    expect(mutated).toBe('if (ok) {\r\n  return x\r\n}\r\n')
  })

  it('treats $& and $$ literally in replacement strings', () => {
    const mutated = applyMutation('const s = "a"', '"a"', '"$&$$"')
    expect(mutated).toBe('const s = "$&$$"')
  })

  it('throws when target snippet is missing or ambiguous (matches > 1 time)', () => {
    expect(() => applyMutation('const x = 1', 'const y = 2', 'const y = 3')).toThrow(
      /not found/
    )
    expect(() => applyMutation('a = 1;\na = 1;\n', 'a = 1;', 'a = 2;')).toThrow(
      /multiple times/
    )
  })
})

describe('classifyRunResult', () => {
  it('fails loud on spawn errors, timeouts, signals, or null exitCode instead of returning survived', () => {
    expect(
      classifyRunResult({ exitCode: null, signal: null, error: 'ENOENT', stdout: '', stderr: '' })
    ).toEqual({ outcome: 'error', detail: 'ENOENT' })

    expect(
      classifyRunResult({ exitCode: null, signal: 'SIGTERM', stdout: '', stderr: '' })
    ).toEqual({ outcome: 'error', detail: 'Terminated by signal SIGTERM' })

    expect(classifyRunResult(failRun())).toEqual({ outcome: 'killed' })
    expect(classifyRunResult(okRun()).outcome).toBe('survived')
  })
})

describe('runMutationEval', () => {
  const root = '/virtual-repo'

  it('verifies baseline passes, kills mutants, restores original files, and reports 100%', async () => {
    const files = new Map<string, string>([
      [resolve(root, 'src/a.ts'), 'export const x = 1\n'],
      [resolve(root, 'src/a.test.ts'), '// test']
    ])
    const mutants: MutantSpec[] = [
      { id: 'm1', file: 'src/a.ts', target: 'x = 1', replacement: 'x = 2', testFile: 'src/a.test.ts' }
    ]

    const summary = await runMutationEval(mutants, {
      root,
      fileExists: (p) => files.has(p),
      readFile: (p) => files.get(p) ?? '',
      writeFile: (p, c) => {
        files.set(p, c)
      },
      runTest: async () => (files.get(resolve(root, 'src/a.ts'))?.includes('x = 1') ? okRun() : failRun())
    })

    expect(summary.total).toBe(1)
    expect(summary.killed).toBe(1)
    expect(summary.survived).toBe(0)
    expect(summary.errored).toBe(0)
    expect(summary.scorePercent).toBe(100)
    expect(files.get(resolve(root, 'src/a.ts'))).toBe('export const x = 1\n')
  })

  it('prevents false-positive KILLED when baseline test is already failing or missing', async () => {
    const files = new Map<string, string>([[resolve(root, 'src/a.ts'), 'export const x = 1\n']])
    const mutants: MutantSpec[] = [
      { id: 'm-missing', file: 'src/a.ts', target: 'x = 1', replacement: 'x = 2', testFile: 'src/missing.test.ts' }
    ]

    const summary = await runMutationEval(mutants, {
      root,
      fileExists: (p) => files.has(p),
      readFile: (p) => files.get(p) ?? '',
      writeFile: (p, c) => {
        files.set(p, c)
      },
      runTest: async () => failRun()
    })

    expect(summary.killed).toBe(0)
    expect(summary.errored).toBe(1)
    expect(summary.results[0]?.detail).toMatch(/Test file not found/)
  })

  it('continues past missing targets, uses full mutant count as denominator, and always restores on error', async () => {
    const files = new Map<string, string>([
      [resolve(root, 'src/a.ts'), 'export const x = 1\n'],
      [resolve(root, 'src/b.ts'), 'export const y = 1\n'],
      [resolve(root, 'src/t.test.ts'), '// test']
    ])
    const mutants: MutantSpec[] = [
      { id: 'm-bad', file: 'src/a.ts', target: 'missing', replacement: 'z', testFile: 'src/t.test.ts' },
      { id: 'm-throw', file: 'src/b.ts', target: 'y = 1', replacement: 'y = 2', testFile: 'src/t.test.ts' }
    ]

    let call = 0
    const summary = await runMutationEval(mutants, {
      root,
      fileExists: (p) => files.has(p),
      readFile: (p) => files.get(p) ?? '',
      writeFile: (p, c) => {
        files.set(p, c)
      },
      runTest: async () => {
        call += 1
        if (call === 1) return okRun() // baseline
        throw new Error('runner crashed')
      }
    })

    expect(summary.total).toBe(2)
    expect(summary.killed).toBe(0)
    expect(summary.errored).toBe(2)
    expect(summary.scorePercent).toBe(0)
    // Original file restored even after runTest threw
    expect(files.get(resolve(root, 'src/b.ts'))).toBe('export const y = 1\n')
    expect(formatMutationSummary(summary)).toContain('Mutation Score: 0/2 (0.0%) [survived=0, errored=2]')
  })
})
