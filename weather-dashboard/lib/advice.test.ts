// Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adviseFor, type Conditions } from './advice.ts'

const base: Conditions = { feels_like_c: 22, humidity_pct: 50, precipitation_mm: 0, wind_kmh: 10, weather_code: 3, is_day: true }
const texts = (c: Conditions) => adviseFor(c).carry.map((x) => x.text).join(' | ')

test('rain means an umbrella, but a rain jacket when it is too windy', () => {
  assert.match(texts({ ...base, weather_code: 61 }), /umbrella/)
  assert.match(texts({ ...base, weather_code: 61, wind_kmh: 40 }), /hooded rain jacket/)
})

test('clear, warm daytime means sun protection, but not at night', () => {
  assert.match(texts({ ...base, weather_code: 0, feels_like_c: 27 }), /Sunscreen/)
  assert.doesNotMatch(texts({ ...base, weather_code: 0, feels_like_c: 27, is_day: false }), /Sunscreen/)
})

test('clothing follows the feels-like temperature at the boundaries', () => {
  assert.match(adviseFor({ ...base, feels_like_c: -1 }).wear, /winter coat/)
  assert.match(adviseFor({ ...base, feels_like_c: 0 }).wear, /warm coat/)
  assert.match(adviseFor({ ...base, feels_like_c: 32 }).wear, /Very light/)
})

test('settled weather still gives one item, and storms give a warning', () => {
  assert.equal(adviseFor(base).carry.length, 1)
  assert.match(adviseFor({ ...base, weather_code: 95 }).warning ?? '', /Thunderstorms/)
})
