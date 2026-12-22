// Shared frame of all pages: header, navigation and styles. The colors come from the design tokens
// of the app, so the dashboard has no color values of its own.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const PAGES = [
  { key: 'dashboard', file: 'index.html', name: 'Dashboard' },
  { key: 'tests', file: 'tests.html', name: 'Tests' },
  { key: 'coverage', file: 'coverage.html', name: 'Coverage' },
  { key: 'runs', file: 'runs.html', name: 'Runs' },
]

const tokens = readFileSync(
  join(import.meta.dirname, '..', '..', 'src', 'styles', 'tokens.css'),
  'utf8',
)

export const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
export const percent = (n) => (n === null ? 'n/a' : `${Number(n.toFixed(1))} %`)
export const duration = (s) =>
  s >= 60
    ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s`
    : `${s.toFixed(s < 10 ? 1 : 0)} s`
export const date = (ms) =>
  new Date(ms).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

const STYLES = `
${tokens.slice(tokens.indexOf(':root'), tokens.indexOf('.kitchen-theme'))}
* { box-sizing: border-box; }
body { margin: 0; background: var(--color-bg); color: var(--color-text); font: 15px/1.5 system-ui, "Segoe UI", sans-serif; }
a { color: var(--color-text); }
:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 2px; }
header { background: var(--color-surface); padding: 14px 24px; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
h1 { margin: 0; font-size: 20px; }
header .meta { flex: 1; font-size: 13px; }
nav { flex-basis: 100%; display: flex; gap: 6px; flex-wrap: wrap; }
nav a { padding: 6px 14px; border-radius: 8px; text-decoration: none; }
nav a[aria-current="page"] { background: var(--color-pressed); color: var(--color-on-primary); font-weight: 600; }
main { max-width: 1100px; margin: 0 auto; padding: 20px 16px 32px; display: grid; gap: 14px; }
h2 { margin: 0 0 10px; font-size: 14px; text-transform: uppercase; letter-spacing: .05em; color: var(--color-text-muted); }
.card { background: var(--color-on-primary); border: 1px solid var(--color-divider); border-radius: 12px; padding: 14px 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
.kpis div { background: var(--color-on-primary); border: 1px solid var(--color-divider); border-left: 5px solid var(--color-border-strong); border-radius: 10px; padding: 10px 14px; }
.kpis small { display: block; text-transform: uppercase; font-size: 11px; color: var(--color-text-muted); }
.kpis strong { font-size: 26px; }
.status { padding: 14px 18px; border-radius: 12px; border: 2px solid; font-size: 18px; font-weight: 700; }
.status.ok { background: var(--color-selected-bg); border-color: var(--color-success); }
.status.warn { background: var(--color-surface); border-color: var(--color-border-strong); }
.status.bad { background: var(--color-primary); border-color: var(--color-primary); color: var(--color-on-primary); }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--color-divider); vertical-align: top; }
td:first-child { overflow-wrap: anywhere; }
.num { text-align: right; white-space: nowrap; }
pre { white-space: pre-wrap; font-size: 12px; background: var(--color-divider); padding: 8px; border-radius: 6px; margin: 6px 0 0; }
.row { display: grid; grid-template-columns: 160px 1fr 90px; gap: 10px; align-items: center; margin: 6px 0; font-size: 13px; }
.row b { text-align: right; }
.bar { background: var(--color-divider); border-radius: 5px; height: 10px; overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--color-success); }
.bar i.low { background: var(--color-border-strong); }
.tag { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid var(--color-success); }
.tag.failed { background: var(--color-primary); border-color: var(--color-primary); color: var(--color-on-primary); }
.tag.skipped { border-color: var(--color-border-strong); }
.filter { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.filter input, .filter select { height: 38px; border: 1.5px solid var(--color-border-strong); border-radius: 8px; padding: 0 10px; font: inherit; background: var(--color-bg); }
.filter input { flex: 1; min-width: 180px; }
.donut { display: block; width: 100%; max-width: 200px; margin: 0 auto; }
svg text { text-anchor: middle; font-size: 11px; fill: var(--color-text); }
svg text.big { font-size: 22px; font-weight: 700; }
.rings { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.rings .donut { max-width: 130px; }
.legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; font-size: 13px; }
.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
.pyramid { margin: 0 auto 6px; padding: 10px; border-radius: 6px; text-align: center; font-size: 13px; background: var(--color-surface); border: 1px solid var(--color-border-strong); }
.hint { font-size: 12px; color: var(--color-text-muted); margin: 8px 0 0; }
`

export function page(data, active, content, script = '') {
  const { branch, commit, dirty, created } = data.info
  const links = PAGES.map(
    (p) => `<a href="${p.file}"${p.key === active ? ' aria-current="page"' : ''}>${p.name}</a>`,
  ).join('')
  const title = PAGES.find((p) => p.key === active).name
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DönerCrime test dashboard, ${title}</title>
<style>${STYLES}</style>
</head>
<body>
<header>
<h1>DönerCrime · Test dashboard</h1>
<span class="meta">${esc(branch)} @ ${esc(commit)}${dirty ? ' with uncommitted changes' : ''} · ${esc(date(created))}</span>
<nav aria-label="Pages">${links}</nav>
</header>
<main>
${content}
</main>
${script ? `<script>${script}</script>` : ''}
</body>
</html>
`
}
