#!/usr/bin/env node
/// <reference types="node" />
import './ts-loader.mjs'

const { evaluatePureSignalSuite, formatEvaluationResults } = await import(
  '../src/features/denoise/evaluation.ts'
)

const args = process.argv.slice(2)
const sigmaArg = args.find((arg) => /^\d+(\.\d+)?$/.test(arg))
const sigma = sigmaArg ? Number(sigmaArg) : 18
const results = evaluatePureSignalSuite(128, 128, sigma, 1337)
console.log(formatEvaluationResults(results, sigma))
if (args.includes('--json')) {
  console.log(JSON.stringify(results, null, 2))
}
