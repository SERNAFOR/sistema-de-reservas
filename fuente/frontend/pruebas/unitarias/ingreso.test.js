// Ingreso por el COIPO IAM simulado (02-12-2026): quién entra, con qué perfil, y el canje de
// un solo uso. Con la nómina de demostración de la maqueta.
// Correr: npm test  (node --test, sin dependencias)
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { MENSAJE_SIN_ACCESO, perfilDeIngreso } from '../../src/lib/ingreso.js'
import { NOMINA } from '../../src/datos/usuarios.js'
import { CLAVE_MAQUETA, CUENTAS, autenticarEnIam, canjearCodigo, sesionDeClaims, urlDeAutorizacion, urlDeCancelacion } from '../../src/datos/iam.js'

// sessionStorage en memoria: node no lo trae.
const memoria = new Map()
globalThis.sessionStorage = {
  getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: (k) => memoria.delete(k),
}
beforeEach(() => memoria.clear())

const persona = (calidad, perfil = 'solicitante') => NOMINA.find((p) => p.calidad === calidad && p.perfil === perfil)

/** Recorre el flujo completo y devuelve la sesión o el error. */
function entrar(username, password = CLAVE_MAQUETA) {
  const q = new URLSearchParams(urlDeAutorizacion().split('?')[1])
  const r = autenticarEnIam({ username, password, redirect_uri: q.get('redirect_uri'), state: q.get('state') })
  if (r.error) return r
  const vuelta = new URLSearchParams(r.destino.split('?')[1])
  const c = canjearCodigo({ code: vuelta.get('code'), state: vuelta.get('state') })
  return c.claims ? sesionDeClaims(c.claims) : c
}

const idDe = (username) => CUENTAS.find((c) => c.username === username).nomina

test('las tres calidades del personal de CONAF entran como solicitante, sin rol', () => {
  const plazoFijo = NOMINA.find((p) => p.perfil === 'solicitante' && p.plazo_fijo)
  for (const p of [persona('afiliado'), plazoFijo, persona('no_afiliado')]) assert.equal(perfilDeIngreso({ role: null }, p), 'solicitante', p.nombre)
})

test('el perfil de Bienestar y la UIA sale del rol del IAM', () => {
  for (const [role, perfil] of [
    ['encargado_regional', 'encargada'],
    ['encargado_nacional', 'central'],
    ['mantenimiento_uia', 'uia'],
  ]) {
    const p = NOMINA.find((x) => x.perfil === perfil)
    assert.equal(perfilDeIngreso({ role }, p), perfil)
  }
})

test('un rol que no corresponde a la persona, o de otra aplicación, no entra', () => {
  assert.equal(perfilDeIngreso({ role: 'encargado_nacional' }, persona('afiliado')), null)
  assert.equal(perfilDeIngreso({ role: 'otra_aplicacion' }, persona('afiliado')), null)
})

test('un jubilado/a no entra, aunque tuviera cuenta', () => {
  assert.equal(perfilDeIngreso({ role: null }, persona('jubilado')), null)
})

test('una cuenta fuera de la nómina no entra', () => {
  assert.equal(perfilDeIngreso({ role: null }, null), null)
  assert.deepEqual(entrar('rbravo'), { error: 'sin_acceso' })
})

test('cada cuenta de prueba con acceso abre la sesión de su persona', () => {
  for (const u of ['mfuentes', 'portiz', 'jpavez', 'cnunez', 'pherrera', 'dlagos']) assert.equal(entrar(u).id, idDe(u), u)
})

test('contraseña o usuario incorrectos: el mismo error, sin código', () => {
  assert.deepEqual(entrar('mfuentes', 'otra'), { error: 'Usuario o contraseña incorrectos.' })
  assert.deepEqual(entrar('nadie'), { error: 'Usuario o contraseña incorrectos.' })
})

test('el código y el state son de un solo uso', () => {
  const q = new URLSearchParams(urlDeAutorizacion().split('?')[1])
  const r = autenticarEnIam({ username: 'mfuentes', password: CLAVE_MAQUETA, redirect_uri: q.get('redirect_uri'), state: q.get('state') })
  const vuelta = new URLSearchParams(r.destino.split('?')[1])
  const datos = { code: vuelta.get('code'), state: vuelta.get('state') }
  assert.ok(canjearCodigo(datos).claims)
  assert.deepEqual(canjearCodigo(datos), { error: 'estado' })
})

test('un state ajeno no abre sesión', () => {
  urlDeAutorizacion()
  assert.deepEqual(canjearCodigo({ code: 'x', state: 'otro' }), { error: 'estado' })
})

test('cancelar en el IAM vuelve sin sesión', () => {
  const q = new URLSearchParams(urlDeAutorizacion().split('?')[1])
  const vuelta = new URLSearchParams(urlDeCancelacion(q.get('redirect_uri'), q.get('state')).split('?')[1])
  assert.deepEqual(canjearCodigo({ state: vuelta.get('state'), error: vuelta.get('error') }), { error: 'cancelado' })
})

test('las cuentas de prueba son ficticias y el mensaje sin acceso no nombra a nadie', () => {
  for (const c of CUENTAS) assert.match(c.email, /\.invalid$/, c.username)
  assert.match(MENSAJE_SIN_ACCESO, /encargado regional de Bienestar/)
  for (const p of NOMINA) assert.ok(!MENSAJE_SIN_ACCESO.includes(p.nombre))
})
