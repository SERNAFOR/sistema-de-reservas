// Etapa 1 · Ingreso por el COIPO IAM simulado (02-12-2026): el personal de CONAF y los perfiles
// de Bienestar y la UIA entran; una cuenta fuera de la nómina no; ya no hay ingreso con RUT.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const SIN_ACCESO = /Su cuenta no tiene acceso a esta aplicación/

/** Espera hasta 5 s a que aparezca: tras cambiar de dirección, la pantalla tarda en pintar. */
const visible = (l) => l.first().waitFor({ timeout: 5000 }).then(() => true, () => false)

export default async function ({ BASE, paginaNueva, comprobar }) {
  let p = await paginaNueva()
  comprobar(!(await p.getByLabel('RUT').isVisible()), 'el ingreso ya no pide RUT')
  comprobar(await p.getByRole('button', { name: 'Ingresar con COIPO IAM' }).isVisible(), 'el ingreso ofrece «Ingresar con COIPO IAM»')
  comprobar(await p.getByText(/jubilado\/a o trabaja en otro servicio público, pida su reserva al encargado regional/).isVisible(), 'orienta a jubilados/as y otros servicios al encargado regional')

  await p.getByRole('button', { name: 'Ingresar con COIPO IAM' }).click()
  const iam = new URL(p.url())
  comprobar(iam.pathname === '/iam/autorizar' && iam.searchParams.get('client_id') === 'reservas-casas-veraneo' && !!iam.searchParams.get('state'), 'va al IAM con client_id y state')
  comprobar(await p.getByText('Simulado en la maqueta').isVisible(), 'el IAM se rotula como simulado')
  comprobar(await p.getByText('Maqueta de demostración.').isVisible(), 'el IAM lleva la franja de maqueta')

  await p.getByLabel('Usuario institucional').fill('mfuentes')
  await p.getByLabel('Contraseña').fill('otra')
  await p.getByRole('button', { name: 'Ingresar', exact: true }).click()
  comprobar(await p.getByText('Usuario o contraseña incorrectos.').isVisible(), 'una contraseña incorrecta se rechaza en el IAM')

  await p.getByRole('button', { name: 'Cancelar y volver' }).click()
  await p.waitForURL(/\/auth\/callback/)
  comprobar(await visible(p.getByText('Ingreso cancelado')), 'cancelar en el IAM vuelve sin sesión')

  p = await paginaNueva()
  const entroSinAcceso = await ingresar(p, PERSONAS.sinAcceso)
  comprobar(!entroSinAcceso && (await visible(p.getByText(SIN_ACCESO))), 'una cuenta fuera de la nómina no entra y lo sabe')
  comprobar(await p.getByText(/pídasela al encargado regional de Bienestar/).isVisible(), 'el mensaje orienta al encargado regional')

  p = await paginaNueva()
  await p.goto(BASE + '/auth/callback?code=x&state=y')
  comprobar(await visible(p.getByText('No pudimos completar el ingreso')), 'una vuelta con state ajeno no abre sesión')
  comprobar(p.errores.length === 0, 'sin errores de página en el ingreso rechazado')

  for (const [quien, destino, texto] of [
    ['afiliada', '/', /Hola, María/],
    ['plazoFijo', '/', /Hola, Paula/],
    ['noAfiliado', '/', /Hola, Jorge/],
    ['encargada', '/encargada', /Región de/],
    ['central', '/central', /Panel nacional/],
    ['uia', '/uia', /Diego Lagos Mena/],
  ]) {
    p = await paginaNueva()
    await ingresar(p, PERSONAS[quien])
    const enDestino = new URL(p.url()).pathname === destino
    comprobar(enDestino && (await p.getByText(texto).first().isVisible()), `${quien} ingresa por el IAM y llega a ${destino}`)
    comprobar(p.errores.length === 0, `${quien}: sin errores de página`)
  }

  // Una sesión de jubilado/a guardada antes del cambio no conserva el acceso.
  p = await paginaNueva()
  await p.evaluate(() => localStorage.setItem('reserva_veraneo_sesion_v3', JSON.stringify({ id: 3 })))
  await p.goto(BASE + '/mis-reservas')
  await p.waitForTimeout(400)
  comprobar(new URL(p.url()).pathname === '/ingreso', 'una sesión de jubilado/a guardada vuelve al ingreso')
}
