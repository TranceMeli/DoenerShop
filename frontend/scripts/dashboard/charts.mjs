// Inline SVG charts. Every chart carries its numbers as text, so color is never the only information.
import { esc } from './layout.mjs'

const RADIUS = 52
const CIRCLE = 2 * Math.PI * RADIUS

/** A ring split into segments ({ label, value, color }) with a big value in the middle. */
export function donut(segments, center, caption) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1
  let offset = 0
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const length = (s.value / total) * CIRCLE
      const arc = `<circle cx="70" cy="70" r="${RADIUS}" fill="none" stroke="var(${s.color})" stroke-width="18" stroke-dasharray="${length} ${CIRCLE - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"/>`
      offset += length
      return arc
    })
  const label = segments.map((s) => `${s.label} ${s.value}`).join(', ')
  return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${esc(`${caption}: ${label}`)}">
<circle cx="70" cy="70" r="${RADIUS}" fill="none" stroke="var(--color-divider)" stroke-width="18"/>${arcs.join('')}
<text x="70" y="72" class="big">${esc(center)}</text><text x="70" y="90">${esc(caption)}</text></svg>`
}

export const legend = (segments) =>
  `<p class="legend">${segments
    .map((s) => `<span><i style="background:var(${s.color})"></i>${esc(s.label)} ${s.value}</span>`)
    .join('')}</p>`

/** Centered bars from the few end to end tests at the top to the many unit tests at the bottom. */
export function pyramid(layers) {
  const max = Math.max(...layers.map((l) => l.count), 1)
  return layers
    .map((l) => {
      // square root keeps the small layers readable
      const width = Math.max(45, Math.round(Math.sqrt(l.count / max) * 100))
      return `<div class="pyramid ${l.key}" style="width:${width}%"><span>${esc(l.name)} · ${l.count}</span><small>${esc(l.rate)}</small></div>`
    })
    .join('')
}

const WIDTH = 360
const LEFT = 56
const BASE = 112
const anchor = (x) => (x > WIDTH - 45 ? 'end' : x < LEFT + 30 ? 'start' : 'middle')
const frame = (max, format) =>
  [0, max]
    .map((v) => {
      const y = BASE - (v / max) * 86
      return `<line x1="${LEFT}" y1="${y}" x2="${WIDTH}" y2="${y}" class="gridline"/><text x="${LEFT - 5}" y="${y + 3}" style="text-anchor:end">${esc(format(v))}</text>`
    })
    .join('')
// with many runs only the newest one is labelled, the rest is in the tooltip
const labelled = (runs, i) => runs.length <= 5 || i === runs.length - 1
const dates = (runs, x) =>
  runs
    .map((r, i) =>
      (runs.length - 1 - i) % Math.ceil(runs.length / 3) === 0
        ? `<text x="${x(i)}" y="128" style="text-anchor:${anchor(x(i))}">${esc(r.label)}</text>`
        : '',
    )
    .join('')
const svg = (caption, body) =>
  `<svg viewBox="0 0 ${WIDTH} 132" role="img" aria-label="${esc(caption)}">${body}</svg>`

/** One column per run, failed tests are stacked in red on top of the others. */
export function columns(runs, caption) {
  const max = Math.max(...runs.map((r) => r.total), 1)
  const slot = (WIDTH - LEFT) / runs.length
  const x = (i) => LEFT + i * slot + slot / 2
  const bar = Math.min(40, slot * 0.55)
  const bars = runs.map((r, i) => {
    const height = (r.total / max) * 86
    const red = r.failed ? Math.max((r.failed / max) * 86, 3) : 0
    const text = labelled(runs, i)
      ? `<text x="${x(i)}" y="${BASE - height - 5}" class="value">${r.total}</text>`
      : ''
    return `<g><title>${esc(`${r.label}: ${r.passed} of ${r.total} passed, ${r.failed} failed`)}</title>
<rect x="${x(i) - bar / 2}" y="${BASE - height}" width="${bar}" height="${height}" rx="3" fill="var(--color-success)"/>
<rect x="${x(i) - bar / 2}" y="${BASE - height}" width="${bar}" height="${red}" fill="var(--color-primary)"/>${text}</g>`
  })
  return svg(caption, frame(max, String) + bars.join('') + dates(runs, x))
}

/** The duration of each run as a line with a filled area. */
export function area(runs, format, caption) {
  const max = Math.max(...runs.map((r) => r.seconds), 1)
  const slot = (WIDTH - LEFT) / runs.length
  const x = (i) => LEFT + i * slot + slot / 2
  const y = (r) => BASE - (r.seconds / max) * 86
  const line = runs.map((r, i) => `${x(i)},${y(r)}`).join(' ')
  const points = runs.map((r, i) => {
    const text = labelled(runs, i)
      ? `<text x="${x(i)}" y="${y(r) - 8}" class="value" style="text-anchor:${anchor(x(i))}">${esc(format(r.seconds))}</text>`
      : ''
    return `<g><title>${esc(`${r.label}: ${format(r.seconds)}`)}</title><circle cx="${x(i)}" cy="${y(r)}" r="4" class="point"/>${text}</g>`
  })
  return svg(
    caption,
    `${frame(max, format)}<polygon points="${x(0)},${BASE} ${line} ${x(runs.length - 1)},${BASE}" class="area"/><polyline points="${line}" class="line"/>${points.join('')}${dates(runs, x)}`,
  )
}
