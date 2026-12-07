// Configuración de las reglas de Bienestar (02-12-2026): vigencia, anulación, validación y efecto
// de los cambios en las reglas. Correr: npm test. En Node no hay localStorage: la configuración
// vive en memoria y se reinicia antes de cada prueba.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { anularCambio, cambiarParametro, definicion, historial, mostrarValor, programados, reiniciarConfiguracion, validarCambio } from '../../src/datos/configuracion.js'
import { PARAMETROS, cargoDesistimiento, condicionesDeUso, formasDePago, limiteDesistimiento, diaDeReserva, parametroEn, validarFechas, valorBase } from '../../src/lib/reglas.js'
import { hoyISO } from '../../src/lib/fechas.js'

const CENTRAL = { id: 6, nombre: 'Patricia Herrera Muñoz', perfil: 'central' }
const HOY = '2026-12-02'
const PLAZO = 'aviso_desistimiento_dias_habiles'
const cambio = (clave, valor, vigente_desde, hoy = HOY) => cambiarParametro({ clave, valor, vigente_desde, respaldo: 'Resolución exenta N° 1 de prueba' }, CENTRAL, hoy)

beforeEach(() => reiniciarConfiguracion())

test('un cambio programado rige desde su fecha, no antes', () => {
  const base = valorBase(PLAZO)
  assert.equal(cambio(PLAZO, 5, '2026-12-10'), null)
  assert.equal(parametroEn(PLAZO, '2026-12-09'), base)
  assert.equal(parametroEn(PLAZO, '2026-12-10'), 5)
  assert.equal(parametroEn(PLAZO, '2027-06-01'), 5)
  assert.equal(programados(PLAZO, HOY).length, 1)
  assert.equal(historial()[0].anterior, base)
})

test('si dos cambios rigen desde el mismo día, vale el registrado después', () => {
  cambio(PLAZO, 5, '2026-12-10')
  cambio(PLAZO, 7, '2026-12-10')
  assert.equal(parametroEn(PLAZO, '2026-12-10'), 7)
})

test('un cambio programado se anula y vuelve a regir el valor anterior; uno vigente no se anula', () => {
  cambio(PLAZO, 5, '2026-12-10')
  const [programado] = programados(PLAZO, HOY)
  assert.equal(anularCambio(programado.id, CENTRAL, HOY), true)
  assert.equal(parametroEn(PLAZO, '2026-12-10'), valorBase(PLAZO))
  assert.equal(historial()[0].anulado_por, CENTRAL.nombre)
  assert.equal(anularCambio(programado.id, CENTRAL, HOY), false, 'ya anulado')

  cambio(PLAZO, 6, HOY)
  const vigente = historial().find((c) => c.valor === 6)
  assert.equal(anularCambio(vigente.id, CENTRAL, HOY), false)
})

test('una reserva conserva el plazo de desistimiento del día en que se registró', () => {
  cambio(PLAZO, 5, '2026-12-10')
  const antigua = { creada_en: '2026-12-05T10:00:00', entrada: '2027-03-15', total: 90000 }
  const nueva = { creada_en: '2026-12-11T10:00:00', entrada: '2027-03-15', total: 90000 }
  assert.equal(diaDeReserva(antigua), '2026-12-05')
  const limiteAntiguo = limiteDesistimiento(antigua.entrada, diaDeReserva(antigua))
  const limiteNuevo = limiteDesistimiento(nueva.entrada, diaDeReserva(nueva))
  assert.ok(limiteAntiguo < limiteNuevo, `${limiteAntiguo} < ${limiteNuevo}`)
  // Un día entre los dos límites: la antigua ya paga, la nueva todavía desiste sin costo.
  const entreMedio = '2027-03-05'
  assert.ok(limiteAntiguo < entreMedio && entreMedio <= limiteNuevo)
  assert.equal(cargoDesistimiento(antigua, entreMedio), 90000)
  assert.equal(cargoDesistimiento(nueva, entreMedio), 0)
})

test('la validación rechaza valores fuera de rango, iguales, fechas pasadas y cambios sin respaldo', () => {
  const ok = { clave: PLAZO, valor: 5, vigente_desde: HOY, respaldo: 'Memo 1/2026' }
  assert.deepEqual(validarCambio(ok, HOY), {})
  assert.ok(validarCambio({ ...ok, valor: 0 }, HOY).valor)
  assert.ok(validarCambio({ ...ok, valor: 2.5 }, HOY).valor)
  assert.match(validarCambio({ ...ok, valor: valorBase(PLAZO) }, HOY).valor, /mismo valor/)
  assert.ok(validarCambio({ ...ok, vigente_desde: '2026-12-01' }, HOY).vigente_desde)
  assert.ok(validarCambio({ ...ok, respaldo: ' ' }, HOY).respaldo)
  assert.ok(validarCambio({ ...ok, clave: 'hora_ingreso', valor: '25:00' }, HOY).valor)
})

test('jubilados y otros servicios no pueden pagar por planilla; la cuenta exige un RUT válido', () => {
  const formas = structuredClone(valorBase('formas_pago'))
  formas.jubilado = ['planilla', 'transferencia']
  assert.match(validarCambio({ clave: 'formas_pago', valor: formas, vigente_desde: HOY, respaldo: 'Memo 1/2026' }, HOY).valor, /planilla/)
  formas.jubilado = []
  assert.match(validarCambio({ clave: 'formas_pago', valor: formas, vigente_desde: HOY, respaldo: 'Memo 1/2026' }, HOY).valor, /al menos una/)

  const cuenta = { ...valorBase('cuenta_transferencia'), rut: '61.313.000-5' }
  assert.match(validarCambio({ clave: 'cuenta_transferencia', valor: cuenta, vigente_desde: HOY, respaldo: 'Memo 1/2026' }, HOY).valor, /RUT/)
  assert.match(validarCambio({ clave: 'cuenta_transferencia', valor: { ...cuenta, banco: '' }, vigente_desde: HOY, respaldo: 'Memo 1/2026' }, HOY).valor, /Complete/)
})

test('las formas de pago siguen la configuración vigente', () => {
  const afiliada = { calidad: 'afiliado', plazo_fijo: false }
  assert.deepEqual(formasDePago(afiliada), ['planilla'])
  const formas = { ...structuredClone(valorBase('formas_pago')), activo: ['planilla', 'transferencia'] }
  assert.equal(cambio('formas_pago', formas, hoyISO(), hoyISO()), null)
  assert.deepEqual(formasDePago(afiliada), ['planilla', 'transferencia'])
  assert.deepEqual(formasDePago({ calidad: 'jubilado' }), ['transferencia'])
})

test('con dos reservas por mes se permite una segunda en el mismo mes', () => {
  const art7 = (reservasUsuario) =>
    validarFechas({ entrada: '2026-04-20', salida: '2026-04-23', noDisponibles: new Set(), reservasUsuario, hoy: '2026-04-01', calidad: 'afiliado' }).filter((e) => e.includes('Art. 7'))
  const una = [{ estado: 'confirmada', entrada: '2026-04-05', salida: '2026-04-08' }]
  assert.equal(art7(una).length, 1)

  assert.equal(cambio('reservas_por_mes', 2, hoyISO(), hoyISO()), null)
  assert.equal(PARAMETROS.reservas_por_mes, 2)
  assert.equal(art7(una).length, 0)
  const dos = [...una, { estado: 'confirmada', entrada: '2026-04-10', salida: '2026-04-12' }]
  assert.match(art7(dos)[0], /Se permiten 2/)
})

test('las condiciones de uso muestran los valores que rigen el día consultado', () => {
  cambio('hora_ingreso', '16:30', '2026-12-20')
  assert.match(condicionesDeUso('2026-12-20')[0], /16:30/)
  assert.match(condicionesDeUso('2026-12-19')[0], new RegExp(valorBase('hora_ingreso')))
})

test('reiniciar vuelve a los valores de origen', () => {
  cambio('reservas_por_mes', 3, hoyISO(), hoyISO())
  reiniciarConfiguracion()
  assert.equal(PARAMETROS.reservas_por_mes, valorBase('reservas_por_mes'))
  assert.equal(historial().length, 0)
})

test('los valores se muestran en singular cuando es uno', () => {
  assert.equal(mostrarValor(definicion('reservas_por_mes'), 1), '1 reserva')
  assert.equal(mostrarValor(definicion('reservas_por_mes'), 2), '2 reservas')
  assert.equal(mostrarValor(definicion(PLAZO), 1), '1 día hábil antes de la llegada')
})
