// Rule-of-thumb clothing and packing advice from live conditions.

export type Conditions = {
  feels_like_c: number
  humidity_pct: number
  precipitation_mm: number
  wind_kmh: number
  weather_code: number // WMO code from Open-Meteo
  is_day: boolean
}

export type Advice = {
  wear: string
  carry: { icon: string; text: string }[]
  warning?: string
}

const isRainCode = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95
const isSnowCode = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86

export function adviseFor(now: Conditions): Advice {
  const t = now.feels_like_c // feels-like, because wind and humidity change how warm it feels
  const wear =
    t < 0 ? 'A heavy winter coat, hat, gloves and scarf.'
    : t < 10 ? 'A warm coat over layers. Long trousers and closed shoes.'
    : t < 18 ? 'A light jacket or sweater over a long-sleeved top.'
    : t < 25 ? 'Light layers: a t-shirt, with a light top for later in the day.'
    : t < 32 ? 'Light, breathable clothing such as cotton or linen, shorts or a light dress.'
    : 'Very light, loose clothing in light colours. Stay in the shade when you can.'

  const carry: Advice['carry'] = []
  const raining = isRainCode(now.weather_code) || now.precipitation_mm > 0
  const windy = now.wind_kmh >= 30

  if (raining) {
    carry.push(windy
      ? { icon: '🧥', text: 'A hooded rain jacket (too windy for an umbrella)' }
      : { icon: '☂️', text: 'An umbrella or rain jacket' })
    carry.push({ icon: '👟', text: 'Waterproof shoes' })
  }
  if (isSnowCode(now.weather_code)) carry.push({ icon: '🥾', text: 'Waterproof boots with good grip' })
  if (windy && !raining) carry.push({ icon: '🧥', text: 'A windproof layer' })
  if (now.is_day && now.weather_code <= 1 && t >= 20) {
    carry.push({ icon: '🕶️', text: 'Sunglasses' })
    carry.push({ icon: '🧴', text: 'Sunscreen' })
  }
  if (t >= 30) carry.push({ icon: '💧', text: 'A water bottle: drink often' })
  else if (t >= 25 && now.humidity_pct >= 80) carry.push({ icon: '💧', text: 'Water: it is hot and humid' })
  if (now.weather_code === 45 || now.weather_code === 48) {
    carry.push({ icon: '🔦', text: 'Something bright or reflective to stay visible in fog' })
  }
  if (carry.length === 0) carry.push({ icon: '👍', text: 'Nothing special: conditions are settled' })

  const warning = now.weather_code >= 95 ? 'Thunderstorms: avoid open ground and tall isolated trees.'
    : t >= 35 ? 'Extreme heat: limit time outdoors around midday.'
    : t <= -10 ? 'Severe cold: cover exposed skin.'
    : undefined

  return { wear, carry, warning }
}
