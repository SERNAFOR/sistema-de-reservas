// Critique de Impeccable (07-12-2026): las reglas se muestran antes de elegir, no como error
// después. Mes con reserva marcado en el calendario (F2), calendario que abre en un mes con
// fechas (F5), aviso del cobro cuando ya pasó el plazo para desistir (F1, F3) y calendario
// recorrible con flechas (F7). Reloj fijo en el 25-11-2026.
import { PERSONAS, elegirFechas, ingresar } from '../ayudas.mjs'

const enFoco = (p) => p.evaluate(() => document.activeElement?.dataset?.dia ?? null)

export default async function ({ BASE, paginaNueva, comprobar }) {
  // María ya tiene una reserva en diciembre.
  let p = await paginaNueva()
  await ingresar(p, PERSONAS.afiliada)
  await p.goto(BASE + '/casa/1')
  comprobar(await p.getByText(/Ya tiene una reserva en diciembre 2026/).first().isVisible(), 'F2: la casa avisa el mes en que ya tiene reserva, antes de elegir')
  const dic = p.locator('button[data-dia="2026-12-15"]')
  comprobar((await dic.getAttribute('aria-disabled')) === 'true' && /ya tiene una reserva este mes/.test(await dic.getAttribute('aria-label')), 'F2: los días de ese mes no se pueden elegir como llegada y lo dicen')
  comprobar(p.errores.length === 0, 'mes con reserva: sin errores de página')

  // F4: en la portada, el mes con reserva se avisa una vez al buscar por fechas.
  await p.goto(BASE + '/')
  await p.getByLabel('Llegada (opcional)').fill('2026-12-14')
  await p.getByLabel('Salida (opcional)').fill('2026-12-16')
  comprobar(await p.getByText(/Ya tiene una reserva en diciembre 2026/).first().isVisible(), 'F4: la búsqueda por fechas avisa la regla del mes antes de abrir una casa')

  // F23 y F9: desistir usa un diálogo nativo y, al terminar, un aviso dice qué pasó.
  await p.goto(BASE + '/mis-reservas')
  const desistir = p.getByRole('button', { name: 'Desistir', exact: true }).first()
  await desistir.click()
  const dialogo = p.getByRole('dialog', { name: '¿Desistir de la reserva?' })
  comprobar(await p.evaluate(() => document.querySelector('dialog')?.open === true), 'F23: el diálogo de desistir es un <dialog> modal')
  await p.keyboard.press('Escape')
  comprobar(!(await dialogo.isVisible()) && (await p.evaluate(() => document.activeElement?.textContent?.trim())) === 'Desistir', 'F23: Escape cierra y el foco vuelve al botón Desistir')
  await desistir.click()
  await p.getByRole('button', { name: 'Sí, desistir' }).click()
  comprobar(await p.getByText(/^Desistió de la reserva/).isVisible(), 'F9: después de desistir, un aviso confirma lo que pasó')

  // Paula no tiene reservas: el calendario abre en diciembre, no en el noviembre casi terminado.
  p = await paginaNueva()
  await ingresar(p, PERSONAS.plazoFijo)

  // F4: buscar por fechas marca las casas libres y lleva las fechas a la ficha.
  await p.getByLabel('Llegada (opcional)').fill('2026-12-14')
  await p.getByLabel('Salida (opcional)').fill('2026-12-16')
  comprobar(await p.getByText(/libres? en esas fechas/).first().isVisible(), 'F4: la portada dice cuántas casas están libres en esas fechas')
  const primera = p.locator('main a[href*="/casa/"]').first()
  comprobar(/Libre en esas fechas/.test(await primera.innerText()), 'F4: las casas libres aparecen primero')
  await primera.click()
  await p.waitForURL(/entrada=2026-12-14/, { timeout: 5000 }).catch(() => {})
  comprobar(/entrada=2026-12-14&salida=2026-12-16/.test(p.url()) && (await p.getByRole('button', { name: 'Reservar estas fechas' }).isEnabled()), 'F4: la ficha abre con las fechas elegidas, lista para reservar')
  await p.goto(BASE + '/casa/1')
  comprobar(await p.getByRole('group', { name: /diciembre 2026/i }).first().isVisible(), 'F5: el calendario abre en el primer mes con fechas')

  // Teclado: un solo día con Tab y las flechas lo mueven.
  const tab = p.locator('button[data-dia][tabindex="0"]')
  comprobar((await tab.count()) === 1, 'F7: el calendario tiene una sola parada de Tab')
  await tab.focus()
  const desde = await enFoco(p)
  await p.keyboard.press('ArrowRight')
  const derecha = await enFoco(p)
  await p.keyboard.press('ArrowDown')
  const abajo = await enFoco(p)
  const mas = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)
  comprobar(derecha === mas(desde, 1) && abajo === mas(desde, 8), 'F7: flecha derecha avanza un día y flecha abajo una semana')

  // A pocos días de la llegada: aviso en la casa y reconocimiento obligatorio al confirmar.
  await elegirFechas(p, '2026-11-26')
  comprobar(await p.getByText(/ya pasó el plazo para desistir sin costo/).isVisible(), 'F3: la casa avisa que esas fechas ya no se pueden desistir sin costo')
  await p.getByRole('button', { name: 'Reservar estas fechas' }).click()
  await p.getByRole('button', { name: 'Continuar' }).click()
  await p.getByRole('radio', { name: /Descuento por planilla/ }).click()
  await p.getByRole('checkbox', { name: /Autorizo el descuento/ }).check()
  await p.getByRole('checkbox', { name: /Conozco y acepto/ }).check()
  comprobar(await p.getByText('Esta reserva ya no se puede desistir sin costo.').isVisible(), 'F1: antes de confirmar se dice que ya no se puede desistir sin costo')
  comprobar(!(await p.getByText(/no tiene costo/).isVisible()), 'F1: no se ofrece un plazo sin costo que ya venció')
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  comprobar(await p.getByText('Confirme que conoce el cargo por desistir para continuar.').isVisible(), 'F1: sin reconocer el cargo no se confirma')
  await p.getByRole('checkbox', { name: /Entiendo que, si desisto/ }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  await p.waitForURL(/\/reserva\//, { timeout: 5000 }).catch(() => {})
  comprobar(/\/reserva\//.test(p.url()), 'F1: con el cargo reconocido, la reserva se confirma')
  comprobar(p.errores.length === 0, 'reglas antes del error: sin errores de página')
}
