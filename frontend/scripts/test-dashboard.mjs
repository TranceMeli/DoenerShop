// Builds the test dashboard from the results of the last `npm run test:report`: four self contained
// HTML pages in ../test-report/. With --record the run is added to the history (done by test:report).
//   npm run test:dashboard
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { collect } from './dashboard/data.mjs'
import { PAGES } from './dashboard/layout.mjs'
import { renderers } from './dashboard/pages.mjs'

const data = collect({ record: process.argv.includes('--record') })
for (const page of PAGES) {
  writeFileSync(join(data.outDir, page.file), renderers[page.key](data))
}
console.log(`Dashboard: ${join(data.outDir, PAGES[0].file)}`)
