// Auditoría de interfaz: axe-core (WCAG 2.0/2.1/2.2 A y AA) en 19 pantallas, tema claro y oscuro,
// a 1366 px, más el desborde horizontal a 320 px y una captura por pantalla y tema.
// axe-core no es dependencia del proyecto: se pasa la ruta de su axe.min.js.
//   npm run build && node scripts/auditar.mjs <ruta/axe.min.js> <carpeta de capturas>
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const [AXE, OUT] = process.argv.slice(2)
const axe = readFileSync(AXE, 'utf8')
const s = await preview({ preview: { port: 4194, strictPort: true }, logLevel: 'warn' })
const B = 'http://localhost:4194'
const b = await chromium.launch({ channel: 'chrome' })
const PANT = [
  [null, '/ingreso'], [null, '/iam/autorizar?client_id=reservas-casas-veraneo&redirect_uri=%2Fauth%2Fcallback&state=x'], [null, '/auth/callback?code=x&state=y'], [2, '/'], [2, '/casa/1'], [1, '/mis-reservas'], [2, '/sorteo'],
  [5, '/encargada'], [5, '/encargada/reservas'], [5, '/encargada/inventario'], [5, '/gestion/reservar'], [5, '/gestion/postular?rut=33.333.333-3'], [5, '/gestion/ingresadas'],
  [6, '/central'], [6, '/central/cobros'], [6, '/central/casas'], [6, '/central/sorteo'], [6, '/central/dashboard'], [6, '/central/configuracion'],
]
let total = 0, desbordes = 0, errores = []
for (const tema of ['claro', 'oscuro']) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, colorScheme: tema === 'oscuro' ? 'dark' : 'light' })
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date('2026-11-25T10:00:00-03:00'))
  p.on('pageerror', (e) => errores.push(String(e)))
  await p.goto(B + '/ingreso'); await p.evaluate((t) => { localStorage.clear(); localStorage.setItem('coipo_tema', t) }, tema)
  for (const [id, ruta] of PANT) {
    await p.evaluate((id) => id ? localStorage.setItem('reserva_veraneo_sesion_v3', JSON.stringify({ id })) : localStorage.removeItem('reserva_veraneo_sesion_v3'), id)
    await p.setViewportSize({ width: 1366, height: 900 })
    await p.goto(B + ruta); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300)
    await p.evaluate(axe)
    const r = await p.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
    const v = r.violations.map((x) => `${x.id}×${x.nodes.length}${x.id === 'color-contrast' ? ' [' + x.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.data?.contrastRatio ?? '')).join(' | ') + ']' : ''}`)
    total += r.violations.length
    const nombre = `${tema}${ruta.split('?')[0].replace(/[/.]/g, '_')}`
    await p.screenshot({ path: join(OUT, nombre + '.png') })
    await p.setViewportSize({ width: 320, height: 800 }); await p.waitForTimeout(200)
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (sobra > 0) desbordes++
    console.log(tema.padEnd(6), ruta.padEnd(36), v.length ? v.join('; ') : 'axe OK', sobra > 0 ? `| DESBORDA ${sobra}px a 320` : '')
  }
  await ctx.close()
}
console.log(`violaciones: ${total} · desbordes a 320 px: ${desbordes} · errores de página: ${errores.length} ${errores[0] ?? ''}`)
await b.close(); await s.close()
