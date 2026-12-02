/**
 * Configuración de las reglas de Bienestar (decisión de Álvaro Zegers, 02-12-2026): Oficina
 * Central cambia los parámetros del reglamento y de la administración de las casas, cada cambio
 * con fecha de vigencia y respaldo. Revive, adaptada y sin etapas, la de la versión del 25-11
 * (`d0bccf2`), y deja sin efecto la parte de D10 que la retiraba.
 *
 * - Un cambio rige desde su fecha. Las reservas ya registradas conservan las reglas del día en
 *   que se hicieron (`reglaDeReserva` en lib/reglas.js).
 * - Un cambio programado (que todavía no rige) se puede anular. Uno vigente no: se corrige con
 *   otro cambio.
 * - Las tarifas por casa, por grado y el adicional siguen en «Casas y tarifas».
 *
 * Se guarda aparte de los datos de las reservas (su propia clave en localStorage) para no hacer
 * crecer datos/servicio.js. «Reiniciar datos de prueba» también la borra.
 *
 * En el aplicativo: POST /api/parametros, GET /api/parametros/historial,
 * POST /api/parametros/{id}/anular (caso `CambiarParametro` de coipo_reserva_bienestar).
 */
import { useSyncExternalStore } from 'react'
import { GRUPOS_DE_PAGO, GRUPOS_SIN_PLANILLA, aplicarCambiosDeParametros, parametroEn } from '../lib/reglas.js'
import { hoyISO } from '../lib/fechas.js'
import { rutValido } from '../lib/formato.js'

const CLAVE = 'reserva_veraneo_config_v1'

/** Fecha y hora del registro, como en datos/servicio.js. */
const ahora = () => new Date().toISOString().slice(0, 19)

export const SECCIONES = {
  reservas: 'Reservas',
  cobros: 'Desistimiento y cobros',
  temporada: 'Temporada alta',
  asistida: 'Reserva asistida',
}

export const FORMAS = { planilla: 'Descuento por planilla', transferencia: 'Transferencia antes de llegar' }
export const TIPOS_RESPALDO = { correo: 'Correo de la persona', formulario: 'Formulario de solicitud firmado' }
export const CAMPOS_CUENTA = { titular: 'Nombre del titular', rut: 'RUT', banco: 'Banco', tipo: 'Tipo de cuenta', numero: 'N° de cuenta' }

/**
 * Lo que Oficina Central puede cambiar. `tipo`: numero (entero entre min y max), hora (HH:MM),
 * si_no, formas_pago, cuenta o respaldo_tipos.
 */
export const EDITABLES = [
  { clave: 'anticipacion_maxima_dias', seccion: 'reservas', etiqueta: 'Anticipación máxima para reservar', unidad: 'días', tipo: 'numero', min: 15, max: 365, fuente: 'Decisión de Bienestar y UIA (20-10-2026)' },
  { clave: 'anticipacion_maxima_otro_servicio_dias', seccion: 'reservas', etiqueta: 'Anticipación máxima, otros servicios públicos', unidad: 'días', tipo: 'numero', min: 1, max: 90, fuente: 'Art. 9' },
  { clave: 'reservas_por_mes', seccion: 'reservas', etiqueta: 'Reservas por persona en un mes calendario', unidad: 'reservas', tipo: 'numero', min: 1, max: 5, fuente: 'Art. 7' },
  { clave: 'dias_aseo_entre_reservas', seccion: 'reservas', etiqueta: 'Días libres para aseo entre reservas', unidad: 'días', tipo: 'numero', min: 0, max: 3, fuente: 'Decisión de Bienestar' },
  { clave: 'hora_ingreso', seccion: 'reservas', etiqueta: 'Hora de ingreso (check-in)', tipo: 'hora', fuente: 'Art. 12' },
  { clave: 'hora_salida', seccion: 'reservas', etiqueta: 'Hora de salida (check-out)', tipo: 'hora', fuente: 'Art. 12' },
  { clave: 'plazo_observaciones_horas', seccion: 'reservas', etiqueta: 'Plazo para informar daños o faltantes', unidad: 'horas', tipo: 'numero', min: 1, max: 72, fuente: 'Art. 13' },
  { clave: 'noches_beneficio_matrimonio', seccion: 'reservas', etiqueta: 'Noches liberadas por matrimonio o acuerdo de unión civil', unidad: 'noches', tipo: 'numero', min: 0, max: 14, fuente: 'Art. 20' },
  { clave: 'aviso_desistimiento_dias_habiles', seccion: 'cobros', etiqueta: 'Aviso para desistir sin costo', unidad: 'días hábiles antes de la llegada', tipo: 'numero', min: 1, max: 30, fuente: 'Memo 6188/2026 (el Art. 10 a propuesto dice 7 días corridos)' },
  { clave: 'aviso_retiro_anticipado_dias', seccion: 'cobros', etiqueta: 'Aviso de retiro anticipado', unidad: 'días', tipo: 'numero', min: 0, max: 10, fuente: 'Art. 10 e)' },
  { clave: 'cuotas_maximas_planilla', seccion: 'cobros', etiqueta: 'Cuotas máximas por planilla (reserva directa)', unidad: 'cuotas', tipo: 'numero', min: 1, max: 12, fuente: 'Decisión de Bienestar' },
  { clave: 'formas_pago', seccion: 'cobros', etiqueta: 'Formas de pago según la persona', tipo: 'formas_pago', fuente: 'Decisión del 20-10-2026 (ajusta el Art. 21)' },
  { clave: 'cuenta_transferencia', seccion: 'cobros', etiqueta: 'Cuenta de destino de las transferencias', tipo: 'cuenta', fuente: 'Bienestar' },
  { clave: 'noches_turno_temporada_alta', seccion: 'temporada', etiqueta: 'Noches por turno (valor por defecto de cada temporada nueva)', unidad: 'noches', tipo: 'numero', min: 2, max: 14, fuente: 'Memo 6188/2026 (el Art. 6 b propuesto dice máximo 7)' },
  { clave: 'cuotas_temporada_alta', seccion: 'temporada', etiqueta: 'Cuotas por planilla en temporada alta (por defecto)', unidad: 'cuotas', tipo: 'numero', min: 1, max: 12, fuente: 'Memo 6188/2026' },
  { clave: 'respaldo_tipos_aceptados', seccion: 'asistida', etiqueta: 'Respaldo aceptado de la solicitud', tipo: 'respaldo_tipos', fuente: 'Rediseño del 02-12-2026 (pendiente de Bienestar)' },
  { clave: 'respaldo_adjunto_obligatorio', seccion: 'asistida', etiqueta: 'Adjuntar el archivo del respaldo es obligatorio', tipo: 'si_no', fuente: 'Rediseño del 02-12-2026 (pendiente de Bienestar)' },
  { clave: 'vacantes_otro_servicio_respetan_anticipacion', seccion: 'asistida', etiqueta: 'Otros servicios respetan su anticipación también en los turnos vacantes del sorteo', tipo: 'si_no', fuente: 'Art. 9 (pendiente de Bienestar)' },
]

export const definicion = (clave) => EDITABLES.find((d) => d.clave === clave)

/* ---------- Almacenamiento y suscripción ---------- */

let cambios = leer()
let version = 0
const oyentes = new Set()

function leer() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) ?? []
  } catch {
    return []
  }
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(cambios))
  } catch {
    // sin persistencia: el cambio rige hasta recargar
  }
  aplicarCambiosDeParametros(cambios)
  version++
  oyentes.forEach((f) => f())
}

/** Deja en las reglas los valores que rigen hoy. Se llama al iniciar la aplicación. */
export const cargarConfiguracion = () => aplicarCambiosDeParametros(cambios)

/** «Reiniciar datos de prueba»: vuelve a los valores de origen. */
export function reiniciarConfiguracion() {
  cambios = []
  guardar()
}

/** Hook: vuelve a renderizar cuando cambia la configuración. */
export function useConfiguracion() {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => version,
  )
}

/* ---------- Lectura ---------- */

/** Todos los cambios, el más reciente primero. */
export const historial = () => [...cambios].sort((a, b) => (a.en < b.en ? 1 : -1))

/** Los cambios que todavía no rigen, por clave. */
export const programados = (clave, hoy = hoyISO()) => cambios.filter((c) => c.clave === clave && !c.anulado && c.vigente_desde > hoy).sort((a, b) => (a.vigente_desde < b.vigente_desde ? -1 : 1))

const SINGULAR = { días: 'día', hábiles: 'hábil', reservas: 'reserva', horas: 'hora', noches: 'noche', cuotas: 'cuota' }
const enSingular = (unidad) => unidad.replace(/\p{L}+/gu, (p) => SINGULAR[p] ?? p)

/** Texto de un valor para mostrarlo. */
export function mostrarValor(def, v) {
  if (def.tipo === 'hora') return v
  if (def.tipo === 'si_no') return v ? 'Sí' : 'No'
  if (def.tipo === 'numero') return `${v} ${v === 1 ? enSingular(def.unidad) : def.unidad}`
  if (def.tipo === 'respaldo_tipos') return v.map((t) => TIPOS_RESPALDO[t]).join(' o ')
  if (def.tipo === 'cuenta') return `${v.banco}, ${v.tipo.toLowerCase()} N° ${v.numero}, a nombre de ${v.titular} (RUT ${v.rut})`
  return Object.entries(GRUPOS_DE_PAGO)
    .map(([g, nombre]) => `${nombre}: ${v[g].map((f) => FORMAS[f].toLowerCase()).join(' o ')}`)
    .join('. ')
}

/* ---------- Validación y cambios ---------- */

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Un validador por tipo de valor: devuelve el mensaje de error, o null si el valor sirve. */
const VALIDADORES = {
  numero: (v, def) => (Number.isInteger(v) && v >= def.min && v <= def.max ? null : `Un número entero entre ${def.min} y ${def.max}.`),
  hora: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'Use el formato HH:MM, por ejemplo 15:00.'),
  si_no: (v) => (typeof v === 'boolean' ? null : 'Elija sí o no.'),
  respaldo_tipos: (v) => (Array.isArray(v) && v.length > 0 && v.every((t) => t in TIPOS_RESPALDO) ? null : 'Acepte al menos un tipo de respaldo.'),
  cuenta(v) {
    if (Object.keys(CAMPOS_CUENTA).some((k) => !String(v?.[k] ?? '').trim())) return 'Complete todos los datos de la cuenta.'
    return rutValido(v.rut) ? null : 'Revise el RUT del titular: el dígito verificador no corresponde.'
  },
  formas_pago(v) {
    for (const g of Object.keys(GRUPOS_DE_PAGO)) {
      if (!v?.[g]?.length) return `Cada grupo necesita al menos una forma de pago (falta: ${GRUPOS_DE_PAGO[g].toLowerCase()}).`
      if (GRUPOS_SIN_PLANILLA.includes(g) && v[g].includes('planilla')) return `${GRUPOS_DE_PAGO[g]} no está en la planilla de remuneraciones de CONAF: no puede pagar por planilla.`
    }
    return null
  },
}

const errorDelValor = (def, v) => (def ? VALIDADORES[def.tipo](v, def) : 'Parámetro desconocido.')

const fechaValida = (d, hoy) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') && d >= hoy

/** Errores de un cambio propuesto, por campo: valor, vigente_desde y respaldo. */
export function validarCambio({ clave, valor, vigente_desde, respaldo }, hoy = hoyISO()) {
  const e = {}
  const errValor = errorDelValor(definicion(clave), valor)
  if (errValor) e.valor = errValor
  if (!fechaValida(vigente_desde, hoy)) e.vigente_desde = 'Desde hoy o una fecha futura: un cambio no rige hacia atrás.'
  else if (!errValor && igual(valor, parametroEn(clave, vigente_desde))) e.valor = 'Es el mismo valor que regirá ese día.'
  if (String(respaldo ?? '').trim().length < 5) e.respaldo = 'Indique la resolución, memo o acuerdo que respalda el cambio.'
  return e
}

/** Registra un cambio. Devuelve los errores, o null si quedó registrado. */
export function cambiarParametro(datos, actor, hoy = hoyISO()) {
  const e = validarCambio(datos, hoy)
  if (Object.keys(e).length) return e
  const { clave, valor, vigente_desde, respaldo } = datos
  cambios = [
    ...cambios,
    { id: `P-${cambios.length + 1}`, clave, anterior: parametroEn(clave, vigente_desde), valor, vigente_desde, respaldo: respaldo.trim(), por: actor.nombre, en: ahora() },
  ]
  guardar()
  return null
}

/** Anula un cambio programado. Uno que ya rige no se anula: se corrige con otro cambio. */
export function anularCambio(id, actor, hoy = hoyISO()) {
  const c = cambios.find((x) => x.id === id)
  if (!c || c.anulado || c.vigente_desde <= hoy) return false
  cambios = cambios.map((x) => (x.id === id ? { ...x, anulado: true, anulado_por: actor.nombre, anulado_en: ahora() } : x))
  guardar()
  return true
}
