import { FIELD, SHAPES } from './art'

/** Aura tokens. Yellow stands in for amber, the accent closest in hue. */
export const INK = '#0A0A14'
export const PAPER = '#F4F2EE'
export const YELLOW = '#FFD23F'
const ACCENTS = ['#6C5CFF', '#38D9FF', '#C6FF3A', '#FF5E5B'] as const

type Rgb = readonly [number, number, number]

const rgb = (hex: string): Rgb => {
  const value = Number.parseInt(hex.slice(1), 16)

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] * (1 - t) + b[0] * t,
  a[1] * (1 - t) + b[1] * t,
  a[2] * (1 - t) + b[2] * t,
]

const hash = (text: string): number => {
  let sum = 2166136261
  for (const char of text) {
    sum = Math.imul(sum ^ (char.codePointAt(0) ?? 0), 16777619)
  }

  return (sum ^ (sum >>> 15)) >>> 0
}

const NAMES = Object.keys(SHAPES)
const LOOKS = NAMES.length * ACCENTS.length

/**
 * Gives each new project a look nobody holds, starting from its name's own; a
 * held one never changes. Past the last free look, two projects share one.
 */
export const assignLooks = (
  held: Readonly<Record<string, number>>,
  projects: readonly string[],
): Record<string, number> => {
  const looks = { ...held }
  const taken = new Set(Object.values(looks))

  for (const project of [...new Set(projects)].sort()) {
    if (looks[project] !== undefined) continue
    let pick = hash(project) % LOOKS
    for (let tries = 0; taken.has(pick) && tries < LOOKS; tries++) {
      pick = (pick + 11) % LOOKS
    }
    looks[project] = pick
    taken.add(pick)
  }

  return looks
}

const lookAt = (pick: number): { shape: string; accent: string } => ({
  shape: NAMES[pick % NAMES.length] ?? 'blob',
  accent: ACCENTS[Math.floor(pick / NAMES.length)] ?? ACCENTS[0],
})

/** A project's Aura object on an ink tile; it floats while its chat works. */
export const objectSvg = (look: number, isMoving: boolean): string => {
  const { shape, accent } = lookAt(look)
  const art = SHAPES[shape]
  if (!art) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>`

  const [x, y, side] = art.box
  const pad = side * 0.17
  const full = side + pad * 2
  const tint = rgb(accent)
  const dark: Rgb = [30, 30, 46]
  const mid = mix(tint, rgb(INK), 0.5)
  const light = mix(tint, [255, 255, 255], 0.67)
  const paths = art.tones
    .map(([m, a, l, path]) => {
      const rest = 10 - m - a - l
      const color = [0, 1, 2].map(i => {
        const sum =
          dark[i as 0] * rest + mid[i as 0] * m + tint[i as 0] * a + light[i as 0] * l

        return Math.max(0, Math.min(255, Math.round(sum / 10)))
      })

      return `<path fill="rgb(${color.join(',')})" d="${path}"/>`
    })
    .join('')
  const motion = isMoving
    ? `<style>@media (prefers-reduced-motion: no-preference){.o{animation:f 1.6s steps(4) infinite alternate}@keyframes f{from{transform:translateY(${(side * 0.05).toFixed(2)}px)}to{transform:translateY(-${(side * 0.05).toFixed(2)}px)}}}</style>`
    : ''

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - pad} ${y - pad} ${full} ${full}">${motion}` +
    `<rect x="${x - pad}" y="${y - pad}" width="${full}" height="${full}" rx="${full * 0.24}" fill="${INK}"/>` +
    `<g class="o" shape-rendering="crispEdges">${paths}</g></svg>`
  )
}

/** One still frame of the dithered field, for behind the header. */
export const fieldSvg = (): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FIELD.w} ${FIELD.h}" shape-rendering="crispEdges">` +
  `<rect width="${FIELD.w}" height="${FIELD.h}" fill="${FIELD.base}"/>` +
  FIELD.tones.map(([color, path]) => `<path fill="${color}" d="${path}"/>`).join('') +
  '</svg>'
