// Pasos que comparten los recorridos.

/**
 * Ingresa por el COIPO IAM simulado: «Ingresar con COIPO IAM», usuario y contraseña de la
 * maqueta, y vuelta por /auth/callback. Devuelve true si quedó con sesión.
 */
export async function ingresar(pagina, persona) {
  await pagina.getByRole('button', { name: 'Ingresar con COIPO IAM' }).click()
  await pagina.getByLabel('Usuario institucional').fill(persona.usuario)
  await pagina.getByLabel('Contraseña').fill('maqueta')
  await pagina.getByRole('button', { name: 'Ingresar', exact: true }).click()
  await pagina.waitForURL((u) => !u.pathname.startsWith('/iam/') && !u.pathname.startsWith('/auth/'), { timeout: 3000 }).catch(() => {})
  await pagina.waitForTimeout(300)
  return !new URL(pagina.url()).pathname.match(/^\/(ingreso|iam|auth)/)
}

/**
 * Elige en el calendario la primera llegada libre desde `desde` y la noche libre siguiente como
 * salida. Con el reloj en el 25-11-2026, el 14-12 queda dentro del plazo para desistir sin costo.
 * Si no hay llegada desde esa fecha (otros servicios reservan con 15 días), la primera libre.
 */
export async function elegirFechas(pagina, desde = '2026-12-14') {
  const libres = () =>
    pagina.locator('button[data-dia]:not([aria-disabled="true"])').evaluateAll((bs) => bs.filter((b) => b.offsetParent).map((b) => b.dataset.dia))
  let llegada = (await libres()).find((d) => d >= desde)
  const siguiente = pagina.getByRole('button', { name: 'Mes siguiente' }).first()
  if (!llegada && (await siguiente.isEnabled())) {
    await siguiente.click()
    llegada = (await libres()).find((d) => d >= desde)
  }
  llegada ??= (await libres())[0]
  await pagina.locator(`button[data-dia="${llegada}"]`).click()
  const salida = (await libres()).find((d) => d > llegada)
  await pagina.locator(`button[data-dia="${salida}"]`).click()
}

/** Las personas de la nómina de demostración (datos/usuarios.js). */
export const PERSONAS = {
  afiliada: { usuario: 'mfuentes', rut: '11.111.111-1', nombre: 'María Fuentes Rojas' },
  plazoFijo: { usuario: 'portiz', rut: '22.222.222-2', nombre: 'Paula Ortiz Cárcamo' },
  jubilado: { rut: '33.333.333-3', nombre: 'Hernán Soto Valenzuela' },
  noAfiliado: { usuario: 'jpavez', rut: '44.444.444-4', nombre: 'Jorge Pavez Contreras' },
  encargada: { usuario: 'cnunez', rut: '55.555.555-5', nombre: 'Carolina Núñez Vidal' },
  central: { usuario: 'pherrera', rut: '66.666.666-6', nombre: 'Patricia Herrera Muñoz' },
}
