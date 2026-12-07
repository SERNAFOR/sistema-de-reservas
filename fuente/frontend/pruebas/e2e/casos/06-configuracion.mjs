// Configuración de las reglas de Bienestar (02-12-2026): Oficina Central cambia un parámetro con
// vigencia y respaldo, programa y anula otro, y lo ve en el historial; otros perfiles no entran;
// una reserva ya registrada conserva el plazo de desistimiento del día en que se hizo.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const visible = (l) => l.first().waitFor({ timeout: 5000 }).then(() => true, () => false)

export default async function ({ BASE, paginaNueva, comprobar }) {
  const p = await paginaNueva()
  await ingresar(p, PERSONAS.central)
  await p.getByRole('link', { name: 'Configuración' }).first().click()
  comprobar(await visible(p.getByRole('heading', { name: 'Configuración', level: 1 })), 'Oficina Central tiene la pestaña Configuración')

  // Cambio que rige desde hoy, con respaldo.
  await p.getByRole('tab', { name: 'Desistimiento y cobros' }).click()
  comprobar(await p.getByRole('main').getByRole('link', { name: 'Casas y tarifas' }).isVisible(), 'las tarifas remiten a «Casas y tarifas»')
  await p.getByRole('button', { name: 'Cambiar: Aviso para desistir sin costo' }).click()
  await p.getByLabel(/Valor nuevo/).fill('5')
  await p.getByRole('button', { name: 'Registrar el cambio' }).click()
  comprobar(await visible(p.getByText('Indique la resolución, memo o acuerdo que respalda el cambio.')), 'un cambio sin respaldo no se registra')
  await p.getByLabel('Respaldo').fill('Memo de prueba N° 1/2026')
  await p.getByRole('button', { name: 'Registrar el cambio' }).click()
  comprobar(await visible(p.getByText(/Cambio registrado\. Aviso para desistir sin costo: 5 días hábiles/)), 'el cambio queda registrado desde hoy')

  // Cambio programado y su anulación.
  await p.getByRole('tab', { name: 'Reservas', exact: true }).click()
  await p.getByRole('button', { name: 'Cambiar: Hora de ingreso (check-in)' }).click()
  await p.getByLabel(/Valor nuevo/).fill('16:30')
  await p.getByLabel('Rige desde').fill('2026-12-15')
  await p.getByLabel('Respaldo').fill('Memo de prueba N° 2/2026')
  await p.getByRole('button', { name: 'Registrar el cambio' }).click()
  const anular = p.getByRole('button', { name: /Anular el cambio del/ })
  comprobar(await visible(anular), 'un cambio con fecha futura queda programado y se puede anular')
  await anular.click()
  await p.getByRole('button', { name: 'Anular el cambio', exact: true }).click()
  comprobar(!(await anular.isVisible()), 'anulado, deja de aparecer como programado')

  await p.getByRole('tab', { name: 'Condiciones de uso' }).click()
  comprobar(await visible(p.getByText(/Ingreso desde las 15:00/)), 'las condiciones de uso siguen con la hora vigente')

  await p.getByRole('tab', { name: 'Historial' }).click()
  const filas = p.getByRole('row')
  comprobar(await visible(filas.filter({ hasText: 'Aviso para desistir sin costo' }).filter({ hasText: 'Rige' })), 'el historial muestra el cambio vigente')
  comprobar(await filas.filter({ hasText: 'Hora de ingreso' }).filter({ hasText: 'Anulado por' }).isVisible(), 'el historial muestra el cambio anulado y quién lo anuló')
  comprobar(p.errores.length === 0, 'configuración: sin errores de página')

  // La reserva de la afiliada se registró antes del cambio: conserva los 10 días hábiles.
  await p.getByRole('button', { name: 'Cerrar sesión' }).click()
  await ingresar(p, PERSONAS.afiliada)
  await p.goto(BASE + '/mis-reservas')
  await p.getByRole('button', { name: 'Desistir' }).first().click()
  comprobar(await visible(p.getByRole('dialog').getByText(/10 días hábiles antes de la llegada/)), 'una reserva anterior al cambio conserva su plazo de desistimiento')

  // Otro perfil no entra.
  const e = await paginaNueva()
  await ingresar(e, PERSONAS.encargada)
  comprobar(!(await e.getByRole('link', { name: 'Configuración' }).isVisible()), 'la encargada regional no ve Configuración')
  await e.goto(BASE + '/central/configuracion')
  await e.waitForTimeout(300)
  comprobar(!new URL(e.url()).pathname.startsWith('/central/configuracion'), 'la encargada regional no entra por la dirección')
}
