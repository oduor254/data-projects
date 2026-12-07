// Centred moving average: each point averages `half` points on each side of it.
// Near the ends there are fewer neighbours, so those points average what exists.
export function movingAverage(values: number[], half: number): number[] {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - half), i + half + 1)
    const mean = window.reduce((sum, v) => sum + v, 0) / window.length
    return Math.round(mean * 10) / 10
  })
}
