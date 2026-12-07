// Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { movingAverage } from './trend.ts'

test('averages each point with its neighbours on both sides', () => {
  assert.deepEqual(movingAverage([1, 2, 3, 4, 5], 1), [1.5, 2, 3, 4, 4.5])
})

test('a flat series stays flat, and the output keeps the input length', () => {
  const out = movingAverage([20, 20, 20, 20], 15)
  assert.deepEqual(out, [20, 20, 20, 20])
})

test('rounds to one decimal place', () => {
  assert.deepEqual(movingAverage([1, 2], 1), [1.5, 1.5])
  assert.deepEqual(movingAverage([1, 1, 2], 1), [1, 1.3, 1.5])
})
