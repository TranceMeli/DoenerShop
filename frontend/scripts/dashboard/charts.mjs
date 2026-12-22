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
      const width = Math.max(40, Math.round(Math.sqrt(l.count / max) * 100))
      return `<div class="pyramid" style="width:${width}%">${esc(l.name)} · ${l.count}</div>`
    })
    .join('')
}

/** Vertical columns, one per run. Failed tests are stacked on top of the passed ones. */
export function columns(runs, value, format, caption) {
  const max = Math.max(...runs.map((r) => value(r).total), 1)
  const width = 360
  const slot = width / runs.length
  const bars = runs
    .map((r, i) => {
      const { total, failed = 0 } = value(r)
      const height = (total / max) * 90
      const red = (failed / max) * 90
      const bar = Math.min(34, slot * 0.6)
      const x = i * slot + (slot - bar) / 2
      const last = i === runs.length - 1
      // with many runs only the newest one is labelled, the rest is in the tooltip
      const text =
        runs.length <= 6 || last
          ? `<text x="${x + bar / 2}" y="${105 - height}">${esc(format(total))}</text>`
          : ''
      return `<g><title>${esc(`${r.label}: ${format(total)}${failed ? `, ${failed} failed` : ''}`)}</title>
<rect x="${x}" y="${110 - height}" width="${bar}" height="${height}" rx="3" fill="var(--color-success)"/>
${failed ? `<rect x="${x}" y="${110 - height}" width="${bar}" height="${Math.max(red, 3)}" fill="var(--color-primary)"/>` : ''}${text}</g>`
    })
    .join('')
  return `<svg viewBox="0 0 ${width} 116" role="img" aria-label="${esc(caption)}">${bars}<line x1="0" y1="110" x2="${width}" y2="110" stroke="var(--color-border-strong)"/></svg>`
}
