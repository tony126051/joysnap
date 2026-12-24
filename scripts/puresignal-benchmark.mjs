#!/usr/bin/env node
/// <reference types="node" />
import './ts-loader.mjs'

const { checkBenchmarkBudgets, formatBenchmarkResults, measureBenchmark } = await import(
  '../src/features/denoise/benchmark.ts'
)

const args = process.argv.slice(2)
const jsonMode = args.includes('--json')
const checkMode = args.includes('--check')
const sizeArg = args.find((arg) => /^\d+$/.test(arg))
const sizes = sizeArg ? [Number(sizeArg)] : [256, 512, 1024, 2048]
const warmup = 1
const iterations = 3

const allResults = []
for (const size of sizes) {
  const results = measureBenchmark({
    width: size,
    height: size,
    seed: 2026,
    warmup,
    iterations
  })
  allResults.push(...results)
}

if (jsonMode) {
  console.log(JSON.stringify(allResults, null, 2))
} else {
  console.log(`PureSignal benchmark (warmup=${warmup}, iterations=${iterations})`)
  console.log(formatBenchmarkResults(allResults))
}

if (checkMode) {
  const checks = checkBenchmarkBudgets(allResults)
  if (checks.length === 0) {
    console.error('沒有符合預算條件的 2048×2048 結果；請勿搭配尺寸參數使用 --check')
    process.exitCode = 1
  } else {
    const failures = checks.filter((check) => !check.timeOk || !check.memoryOk)
    if (failures.length > 0) {
      for (const failure of failures) {
        console.error(
          `超出預算: ${failure.name} @ ${failure.size} — ` +
            `${failure.medianMs.toFixed(1)}ms / ${failure.maxMedianMs}ms, ` +
            `RSS ${failure.peakRssBytes === null ? 'n/a' : `${(failure.peakRssBytes / 1024 ** 2).toFixed(1)} MB`} / ` +
            `${(failure.maxPeakRssBytes / 1024 ** 2).toFixed(1)} MB`
        )
      }
      process.exitCode = 1
    } else {
      console.log(`所有 ${checks.length} 項效能／記憶體預算通過`)
    }
  }
}
