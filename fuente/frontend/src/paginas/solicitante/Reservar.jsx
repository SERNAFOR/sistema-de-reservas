import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { REGIONES } from '../../datos/casas.js'
import { crearReserva, misReservas, obtenerCasa, ocupacionesDe, nochesLiberadas, proximoCodigo, useDatos } from '../../datos/servicio.js'
import { fechaCorta, fechaLarga, nombreMes, primerDiaMes, rangoFechas, sumarMeses } from '../../lib/fechas.js'
import { pesos, plural } from '../../lib/formato.js'
import {
  CALIDADES,
  PARAMETROS,
  PARENTESCOS,
  condicionesDeUso,
  desistimientoConCargo,
  formasDePago,
  glosaTransferencia,
  limiteDesistimiento,
  mesesSinCupo,
  nochesNoDisponibles,
  noches,
  tarifaPara,
  validarFechas,
} from '../../lib/reglas.js'
import { Calendario } from '../../componentes/Calendario.jsx'
import { rutaFoto } from '../../componentes/fotos.js'
import { Aviso, Boton, Campo, Tarjeta, claseEntrada, enfocarPrimerError } from '../../componentes/ui.jsx'
import { useSesion } from '../../componentes/Perfil.jsx'
import { DatosCuenta } from '../../componentes/Transferencia.jsx'
import { FORMALIZACION_VACIA, erroresFormalizacion, pideRespaldo, registroIngreso } from '../../lib/asistida.js'
import { Formalizacion } from '../gestion/Formalizacion.jsx'

const PASOS = ['Fechas', 'Quiénes van', 'Pago y confirmación']
const nombreRegion = (c) => REGIONES.find((r) => r.codigo === c)?.nombre ?? '—'

/** Borrador de la reserva en la pestaña: si la persona sale y vuelve, no pierde lo escrito. */
function leerBorrador(clave) {
  try {
    return JSON.parse(sessionStorage.getItem(clave)) ?? {}
  } catch {
    return {}
  }
}

/**
 * Reserva en tres pasos. La usa el solicitante para sí mismo y, con `titular`
 * y `gestor`, la encargada regional u Oficina Central para registrar la
 * reserva que una persona les pidió (asistida).
 */
export function Reservar({ titular, gestor, casaId, onCambiar }) {
  useDatos()
  const params = useParams()
  const [p, setP] = useSearchParams()
  const navegar = useNavigate()
  const sesion = useSesion()
  const usuario = titular ?? sesion.usuario
  const asistida = Boolean(gestor)
  const casa = obtenerCasa(casaId ?? params.id)

  const entrada = p.get('entrada')
  const salida = p.get('salida')
  const claveBorrador = `coipo_borrador_reserva_${usuario.id}_${casaId ?? params.id}`
  const [borrador] = useState(() => leerBorrador(claveBorrador))
  const [paso, setPaso] = useState(entrada && salida ? 1 : 0)
  const [viaja, setViaja] = useState(borrador.viaja ?? true)
  const [aCargo, setACargo] = useState(borrador.aCargo ?? '')
  const [otros, setOtros] = useState(borrador.otros ?? [])
  const [telefono, setTelefono] = useState(borrador.telefono ?? usuario.telefono ?? '')
  const [correo, setCorreo] = useState(borrador.correo ?? usuario.correo)
  const [perro, setPerro] = useState(false)
  const [credencial, setCredencial] = useState(null)
  const [sanitario, setSanitario] = useState(null)
  const formas = formasDePago(usuario)
  // Si hay transferencia, nada viene marcado: la persona elige y ve ahí mismo los datos de la cuenta.
  const [pago, setPagoBase] = useState(formas.includes(borrador.pago) ? borrador.pago : formas.length === 1 && formas[0] === 'planilla' ? 'planilla' : null)
  const [cuotas, setCuotas] = useState(borrador.cuotas ?? 1)
  const [autoriza, setAutoriza] = useState(false)
  const [acepta, setAcepta] = useState(false)
  const [aceptaCargo, setAceptaCargo] = useState(false)
  const [intento, setIntento] = useState(false)
  const [ocupada, setOcupada] = useState(false)
  const [formal, setFormal] = useState(FORMALIZACION_VACIA)
  // Los errores de un campo se muestran al salir de él (o al intentar avanzar), no mientras se escribe.
  const [tocados, setTocados] = useState({})
  const tocar = (k) => setTocados((t) => (t[k] ? t : { ...t, [k]: true }))
  const formulario = useRef(null)
  const irAlError = useRef(false)

  useEffect(() => {
    sessionStorage.setItem(claveBorrador, JSON.stringify({ viaja, aCargo, otros, telefono, correo, pago, cuotas }))
  }, [claveBorrador, viaja, aCargo, otros, telefono, correo, pago, cuotas])

  useEffect(() => {
    if (!irAlError.current) return
    irAlError.current = false
    enfocarPrimerError(formulario.current)
  })

  if (!casa) return <p>No encontramos esa casa.</p>

  const tarifa = tarifaPara(casa, usuario)
  const noDisponibles = nochesNoDisponibles(ocupacionesDe(casa.id))
  const liberadas = nochesLiberadas(casa.id)
  const mias = misReservas(usuario.id)
  const erroresFechas = validarFechas({ entrada, salida, noDisponibles, reservasUsuario: mias, calidad: usuario.calidad, liberadas })
  const n = noches(entrada, salida)
  const total = tarifa * n

  const personas = (viaja ? 1 : 0) + otros.length
  const excede = personas > casa.capacidad
  const adultos = otros.filter((o) => o.nombre.trim() && Number(o.edad) >= 18)
  const errorGrupo = personas === 0
    ? 'Agregue a las personas que viajan.'
    : !viaja && !adultos.some((o) => o.nombre.trim() === aCargo)
      ? 'Indique qué persona mayor de edad estará a cargo en la casa.'
      : null
  const errorPerro = perro && (!credencial || !sanitario) ? 'Adjunte la credencial y el certificado sanitario del perro de asistencia.' : null
  const errorOtro = (o) => ({
    nombre: o.nombre.trim().split(/\s+/).length < 2 ? 'Escriba nombre y apellido.' : null,
    edad: o.edad === '' || Number(o.edad) < 0 || Number(o.edad) > 110 ? 'Indique la edad.' : null,
  })
  const otrosConError = otros.some((o) => Object.values(errorOtro(o)).some(Boolean))
  const correoError = !/^\S+@\S+\.\S+$/.test(correo) ? 'Escriba un correo válido, por ejemplo nombre@conaf.cl.' : null
  const telefonoError = telefono.replace(/\D/g, '').length < 8 ? `Escriba un teléfono donde ${asistida ? 'ubicar a la persona' : 'ubicarlo'} durante la estadía, con al menos 8 dígitos.` : null
  const mostrar = (k) => intento || tocados[k]

  const pagoValido = pago === 'planilla' ? autoriza || asistida : pago === 'transferencia'
  const sinIngreso = asistida && pideRespaldo(usuario.calidad)
  const erroresFormal = asistida ? erroresFormalizacion(formal, usuario.calidad) : {}
  const formalValida = !Object.values(erroresFormal).some(Boolean)
  const conCargo = desistimientoConCargo(entrada)
  const pasoValido = [erroresFechas.length === 0, !excede && !otrosConError && !correoError && !telefonoError && !errorGrupo && !errorPerro, acepta && (!conCargo || aceptaCargo) && pagoValido && formalValida]
  const glosa = glosaTransferencia(casa, proximoCodigo())
  // Cambiar la forma de pago empieza de nuevo: no se arrastran los errores de la opción anterior.
  const setPago = (v) => {
    setPagoBase(v)
    setIntento(false)
  }
  const limiteDesistir = limiteDesistimiento(entrada ?? '2026-01-01')
  const primeraCuota = salida ? sumarMeses(primerDiaMes(salida), 1) : null
  const mesesCuotas = (c) => {
    const ultima = sumarMeses(primeraCuota, c - 1)
    if (c === 1) return nombreMes(primeraCuota)
    const desde = primeraCuota.slice(0, 4) === ultima.slice(0, 4) ? nombreMes(primeraCuota).replace(/ \d+$/, '') : nombreMes(primeraCuota)
    return `de ${desde} a ${nombreMes(ultima)}`
  }

  function avanzar() {
    setIntento(true)
    if (!pasoValido[paso]) {
      irAlError.current = true
      return
    }
    setIntento(false)
    if (paso < 2) {
      setPaso(paso + 1)
      window.scrollTo({ top: 0 })
      return
    }
    const codigo = crearReserva({
      usuario,
      casa,
      entrada,
      salida,
      tarifa_noche: tarifa,
      ocupantes: [
        ...(viaja ? [{ nombre: usuario.nombre, parentesco: 'titular' }] : []),
        ...otros.map(({ clave: _clave, ...o }) => ({ ...o, nombre: o.nombre.trim(), edad: Number(o.edad) })),
      ],
      contacto: { telefono, correo },
      titular_viaja: viaja,
      a_cargo: viaja ? usuario.nombre : aCargo,
      perro_asistencia: perro ? { credencial: credencial.name, certificado_sanitario: sanitario.name } : false,
      forma_pago:
        pago === 'planilla'
          ? { tipo: 'planilla', cuotas, autorizacion: !asistida }
          : { tipo: 'transferencia', anticipado: true, glosa },
      ...(asistida && { ingreso: registroIngreso(gestor, formal, usuario.calidad) }),
    })
    if (!codigo) {
      setOcupada(true)
      irAlError.current = true
      return
    }
    sessionStorage.removeItem(claveBorrador)
    navegar(asistida ? `/gestion/reserva/${codigo}?nueva=1` : `/reserva/${codigo}?nueva=1`, { replace: !asistida })
  }

  const cambiarFechas = ({ entrada: e, salida: s }) => {
    const q = new URLSearchParams()
    if (e) q.set('entrada', e)
    if (s) q.set('salida', s)
    setP(q, { replace: true })
  }

  return (
    <>
      {asistida ? (
        <button type="button" onClick={onCambiar} className="inline-flex items-center gap-1 text-sm font-medium text-verde-700 hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Cambiar persona o casa
        </button>
      ) : (
        <Link to={`/casa/${casa.id}${entrada && salida ? `?entrada=${entrada}&salida=${salida}` : ''}`} className="inline-flex items-center gap-1 text-sm font-medium text-verde-700 hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Volver a la casa
        </Link>
      )}
      <h1 className="mt-3 text-2xl font-bold text-tinta-900">
        Reservar {casa.nombre}
        {asistida && <span className="block text-lg font-semibold text-tinta-700">a nombre de {usuario.nombre}</span>}
      </h1>

      <ol className="mt-4 flex gap-2" aria-label="Pasos de la reserva">
        {PASOS.map((t, i) => (
          <li key={t} className="flex-1">
            <button type="button" disabled={i > paso} onClick={() => setPaso(i)} aria-current={i === paso ? 'step' : undefined} className="w-full text-left disabled:cursor-default">
              <span className={`block h-1.5 rounded-full ${i <= paso ? 'bg-verde-600' : 'bg-stone-200'}`} />
              <span className={`mt-1.5 block text-[13px] sm:text-sm ${i === paso ? 'font-semibold text-tinta-900' : 'text-tinta-500'}`}>
                {i + 1}. {t}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5" ref={formulario}>
          {paso === 0 && (
            <Tarjeta className="p-5">
              <h2 className="mb-4 text-lg font-semibold">¿Cuándo quiere ir?</h2>
              <Calendario noDisponibles={noDisponibles} entrada={entrada} salida={salida} onCambio={cambiarFechas} calidad={usuario.calidad} liberadas={liberadas} mesesSinCupo={mesesSinCupo(mias)} />
              {entrada && salida && erroresFechas.map((e) => <div key={e} className="mt-3"><Aviso tipo="error">{e}</Aviso></div>)}
            </Tarjeta>
          )}

          {paso === 1 && (
            <>
              <Tarjeta className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">¿Quiénes van?</h2>
                  <span className={`text-[15px] font-semibold ${excede ? 'text-error-700' : 'text-tinta-500'}`}>
                    {personas} de {casa.capacidad} personas
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-tinta-500">Incluya a todas las personas que pernoctarán, también niños y niñas (Art. 14).</p>

                <div className="mt-4 border-t border-borde pt-4">
                  <p className="font-medium">
                    {usuario.nombre} <span className="font-normal text-tinta-500">· usuario/a responsable</span>
                  </p>
                  <p className="text-sm text-tinta-500">
                    {[usuario.rut, usuario.calidad === 'otro_servicio' ? usuario.institucion : usuario.rol, nombreRegion(usuario.region), CALIDADES[usuario.calidad] + (usuario.plazo_fijo ? ', contrato a plazo fijo' : '')].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1 text-[13px] text-tinta-500">
                    {asistida ? `Pide la reserva por medio de ${gestor.nombre}` : 'Hace la solicitud'} y responde por el grupo (Art. 2 a). {origenDatos(usuario, asistida)}
                  </p>
                  <label className="mt-3 flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-5 shrink-0 accent-verde-700" checked={viaja} onChange={(e) => setViaja(e.target.checked)} />
                    <span className="text-[15px]">{asistida ? 'Viaja' : 'Yo también viajo'}</span>
                  </label>
                </div>
                {!viaja && (
                  <div className="mt-3 space-y-3">
                    <Aviso>
                      {asistida ? `${usuario.nombre} sigue siendo el usuario/a responsable:` : 'Usted sigue siendo el usuario/a responsable:'} responde por el grupo, por los daños y por el cumplimiento del reglamento durante toda la estadía, aunque no viaje (Art. 2 a y 22). La reserva no se puede ceder (Art. 8).
                    </Aviso>
                    <Campo etiqueta="Persona a cargo en la casa" ayuda="Debe ser una de las personas que viajan, mayor de edad.">
                      <select className={claseEntrada} value={aCargo} onChange={(e) => setACargo(e.target.value)}>
                        <option value="">{adultos.length ? 'Elija a una persona' : 'Primero agregue a las personas que viajan'}</option>
                        {adultos.map((o, i) => (
                          <option key={i} value={o.nombre.trim()}>
                            {o.nombre.trim()}
                          </option>
                        ))}
                      </select>
                    </Campo>
                  </div>
                )}

                {otros.map((o, i) => {
                  const k = o.clave ?? i
                  const e0 = errorOtro(o)
                  const err = { nombre: mostrar(`${k}-nombre`) && e0.nombre, edad: mostrar(`${k}-edad`) && e0.edad }
                  const cambiar = (c, v) => setOtros(otros.map((x, j) => (j === i ? { ...x, [c]: v } : x)))
                  return (
                    <fieldset key={k} className="mt-5 border-t border-borde pt-4">
                      <legend className="float-left mb-3 w-full text-sm font-semibold text-tinta-700">Acompañante {i + 1}</legend>
                      <div className="clear-both grid gap-3 sm:grid-cols-[1fr_110px_1fr]">
                        <Campo etiqueta="Nombre y apellido" error={err.nombre || null}>
                          <input className={claseEntrada} value={o.nombre} onChange={(e) => cambiar('nombre', e.target.value)} onBlur={() => tocar(`${k}-nombre`)} autoComplete="off" />
                        </Campo>
                        <Campo etiqueta="Edad" error={err.edad || null}>
                          <input className={claseEntrada} type="number" min="0" max="110" value={o.edad} onChange={(e) => cambiar('edad', e.target.value)} onBlur={() => tocar(`${k}-edad`)} />
                        </Campo>
                        <Campo etiqueta="Relación">
                          <select className={claseEntrada} value={o.parentesco} onChange={(e) => cambiar('parentesco', e.target.value)}>
                            {PARENTESCOS.map((x) => (
                              <option key={x.valor} value={x.valor}>
                                {x.etiqueta}
                              </option>
                            ))}
                          </select>
                        </Campo>
                      </div>
                      <button type="button" onClick={() => setOtros(otros.filter((_, j) => j !== i))} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-error-700 hover:underline">
                        <Trash2 className="size-4" aria-hidden /> Quitar a acompañante {i + 1}
                      </button>
                    </fieldset>
                  )
                })}

                <Boton variante="secundario" className="mt-4" disabled={personas >= casa.capacidad} onClick={() => setOtros([...otros, { clave: `${Date.now()}-${otros.length}`, nombre: '', edad: '', parentesco: 'familiar' }])}>
                  <Plus className="size-4" aria-hidden /> Agregar acompañante
                </Boton>
                {excede && <div className="mt-3"><Aviso tipo="error">La casa admite hasta {casa.capacidad} personas. Quite a alguien para continuar.</Aviso></div>}

                {intento && errorGrupo && <div className="mt-3"><Aviso tipo="error">{errorGrupo}</Aviso></div>}

                <label className="mt-5 flex cursor-pointer items-start gap-3">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-verde-700" checked={perro} onChange={(e) => setPerro(e.target.checked)} />
                  <span className="text-[15px]">Viaja un perro de asistencia (Ley 20.422)</span>
                </label>
                {perro && (
                  <div className="mt-3 rounded-lg bg-stone-50 p-4">
                    <p className="text-[15px] text-tinta-700">
                      Las mascotas no pueden ingresar a las casas; los perros de asistencia de personas con discapacidad sí (Art. 15). Para acreditarlo, adjunte:
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-tinta-700">
                      <li>
                        <strong>Credencial de usuario de perro de asistencia</strong>, emitida por la entidad que adiestró al perro, inscrita en el Registro Nacional de la Discapacidad. Incluye la foto de la persona con el perro y sus datos (D.S. N° 223/2006, Art. 6).
                      </li>
                      <li>
                        <strong>Certificado sanitario vigente</strong>, firmado por un médico veterinario, con la vacuna antirrábica del último año (D.S. N° 223/2006, Art. 9).
                      </li>
                    </ul>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Adjunto etiqueta="Credencial del perro de asistencia" archivo={credencial} onCambio={setCredencial} />
                      <Adjunto etiqueta="Certificado sanitario vigente" archivo={sanitario} onCambio={setSanitario} />
                    </div>
                    <p className="mt-2 text-[13px] text-tinta-500">PDF o imagen, hasta 5 MB cada uno. Los revisa la encargada regional.</p>
                    {intento && errorPerro && <p className="mt-2 text-sm text-error-700" role="alert">{errorPerro}</p>}
                  </div>
                )}
              </Tarjeta>

              <Tarjeta className="p-5">
                <h2 className="text-lg font-semibold">Contacto durante la estadía</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta="Teléfono" error={mostrar('telefono') ? telefonoError : null}>
                    <input className={claseEntrada} type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} onBlur={() => tocar('telefono')} autoComplete="tel" />
                  </Campo>
                  <Campo etiqueta="Correo" ayuda={asistida ? 'Aquí se envían la confirmación y los avisos de la reserva.' : 'Aquí le avisaremos la confirmación.'} error={mostrar('correo') ? correoError : null}>
                    <input className={claseEntrada} type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} onBlur={() => tocar('correo')} autoComplete="email" />
                  </Campo>
                </div>
              </Tarjeta>
            </>
          )}

          {paso === 2 && (
            <>
              <Tarjeta className="p-5">
                <h2 className="text-lg font-semibold">¿Cómo pagará?</h2>
                <p className="mt-1 text-[15px] text-tinta-500">
                  Total de la estadía: <strong className="text-tinta-900">{pesos(total)}</strong>
                </p>
                <p className="mt-3 text-[15px] text-tinta-700">
                  {formas.length === 1 && formas[0] === 'transferencia'
                    ? usuario.calidad === 'jubilado'
                      ? 'Por ser afiliado/a jubilado/a, paga por transferencia antes de llegar (Art. 21). Recibirá los datos de la cuenta por correo.'
                      : 'Por ser funcionario/a de otro servicio público, paga por transferencia antes de llegar (Art. 21). Recibirá los datos de la cuenta por correo.'
                    : formas.length > 1
                      ? 'Con contrato a plazo fijo puede elegir descuento por planilla o transferencia.'
                      : 'Como funcionario/a de CONAF, paga con descuento por planilla.'}
                </p>
                <fieldset className="mt-4 grid gap-3">
                  <legend className="sr-only">Forma de pago</legend>
                  {formas.includes('planilla') && (
                    <OpcionPago valor="planilla" activa={pago === 'planilla'} onElegir={setPago} titulo="Descuento por planilla" detalle="Se descuenta de su remuneración.">
                      {pago === 'planilla' && (
                        <div>
                          <fieldset className="mt-3">
                            <legend className="mb-2 text-sm font-medium text-tinta-700">Número de cuotas</legend>
                            <div className="flex flex-wrap gap-2">
                              {Array.from({ length: PARAMETROS.cuotas_maximas_planilla }, (_, i) => i + 1).map((c) => (
                                <label
                                  key={c}
                                  className="relative cursor-pointer rounded-lg bg-white px-3 py-2 text-sm text-tinta-700 ring-1 ring-inset ring-borde hover:bg-stone-50 has-[:checked]:bg-verde-700 has-[:checked]:font-semibold has-[:checked]:text-white has-[:checked]:ring-verde-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-verde-600"
                                >
                                  <input type="radio" name="cuotas" className="absolute inset-0 size-full cursor-pointer appearance-none rounded-lg opacity-0" checked={cuotas === c} onChange={() => setCuotas(c)} />
                                  {c === 1 ? `1 cuota de ${pesos(total)}` : `${c} cuotas de ${pesos(Math.ceil(total / c))}`}
                                </label>
                              ))}
                            </div>
                            {primeraCuota && (
                              <p className="mt-2 text-[13px] text-tinta-500">
                                Se descuenta{cuotas > 1 ? 'n' : ''} {cuotas === 1 ? 'en la remuneración de' : 'en las remuneraciones'} {mesesCuotas(cuotas)}, a partir del mes siguiente a la salida.
                              </p>
                            )}
                          </fieldset>
                          {asistida ? (
                            <p className="mt-3 rounded-lg bg-white p-3 text-[15px]">
                              {usuario.nombre} autorizará el descuento de <strong>{pesos(total)}</strong> en {plural(cuotas, 'cuota', 'cuotas')} con el enlace que recibirá por correo.
                            </p>
                          ) : (
                          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-lg bg-white p-3">
                            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-verde-700" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} aria-invalid={intento && !autoriza ? true : undefined} />
                            <span className="text-[15px]">
                              Autorizo el descuento por planilla de <strong>{pesos(total)}</strong> en {plural(cuotas, 'cuota', 'cuotas')}, más los cargos que correspondan según el reglamento (Anexo A).
                            </span>
                          </label>
                          )}
                          {intento && !autoriza && !asistida && <p className="mt-2 text-sm text-error-700">Debe autorizar el descuento{formas.length > 1 ? ', o elegir la transferencia' : ''}.</p>}
                        </div>
                      )}
                    </OpcionPago>
                  )}
                  {formas.includes('transferencia') && (
                    <OpcionPago valor="transferencia" activa={pago === 'transferencia'} onElegir={setPago} titulo="Transferencia electrónica" detalle="Antes de llegar, a la cuenta corriente de CONAF.">
                      {pago === 'transferencia' && (
                        <div className="mt-3">
                          <p className="mb-2 text-[15px] text-tinta-700">
                            Transfiera <strong>{pesos(total)}</strong> antes de {asistida ? 'la llegada' : 'su llegada'} a esta cuenta. Escriba la glosa tal como aparece: así Bienestar identifica el pago. Los datos también quedan en el comprobante.
                          </p>
                          <DatosCuenta monto={total} glosa={glosa} />
                        </div>
                      )}
                    </OpcionPago>
                  )}
                </fieldset>
                {intento && !pago && <div className="mt-3"><Aviso tipo="error">Elija una forma de pago.</Aviso></div>}
              </Tarjeta>

              {asistida && <Formalizacion valor={formal} onCambio={setFormal} calidad={usuario.calidad} errores={intento ? erroresFormal : {}} />}

              <Tarjeta className="p-5">
                <h2 className="text-lg font-semibold">Antes de enviar</h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-tinta-700">
                  {pago === 'transferencia' ? (
                    <li>
                      Si las fechas siguen disponibles, quedan apartadas y la reserva queda <strong>por confirmar</strong>. Cuando Bienestar compruebe la transferencia, se confirma y {asistida ? 'se envían' : 'le enviamos'} el comprobante y el acta de entrega por correo.
                    </li>
                  ) : (
                    <li>Si las fechas siguen disponibles, la reserva queda <strong>confirmada al instante</strong> y {asistida ? 'se envían' : 'le enviamos'} el comprobante y el acta de entrega por correo.</li>
                  )}
                  {!conCargo && (
                    <li>
                      Si {asistida ? 'la persona desiste' : 'desiste'} <strong>hasta el {fechaCorta(limiteDesistir, true)}</strong> ({PARAMETROS.aviso_desistimiento_dias_habiles} días hábiles antes de la llegada) no tiene costo. Después, o si no se presenta, se paga la estadía completa ({pesos(total)}), salvo fuerza mayor acreditada.
                    </li>
                  )}
                </ul>
                {conCargo && (
                  <div className="mt-3 space-y-3">
                    <Aviso>
                      <strong className="font-semibold">Esta reserva ya no se puede desistir sin costo.</strong> El plazo vencía el {fechaCorta(limiteDesistir, true)} ({PARAMETROS.aviso_desistimiento_dias_habiles} días hábiles antes de la llegada). Si {asistida ? 'la persona desiste' : 'desiste'} o no se presenta, se paga la estadía completa ({pesos(total)}), salvo fuerza mayor acreditada.
                    </Aviso>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-verde-700" checked={aceptaCargo} onChange={(e) => setAceptaCargo(e.target.checked)} aria-invalid={intento && !aceptaCargo ? true : undefined} />
                      <span className="text-[15px]">{asistida ? `${usuario.nombre} sabe que, si desiste o no se presenta, paga ${pesos(total)}.` : `Entiendo que, si desisto o no me presento, pago ${pesos(total)}.`}</span>
                    </label>
                    {intento && !aceptaCargo && <Aviso tipo="error">Confirme que conoce el cargo por desistir para continuar.</Aviso>}
                  </div>
                )}
                <details className="mt-3 rounded-lg bg-stone-50 px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-medium text-verde-800">Condiciones de uso de la casa</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-tinta-700">
                    {condicionesDeUso().map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </details>
                <label className="mt-4 flex cursor-pointer items-start gap-3">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-verde-700" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} aria-invalid={intento && !acepta ? true : undefined} />
                  <span className="text-[15px]">
                    {declaracion({ asistida, sinIngreso, nombre: usuario.nombre, correo, planilla: pago === 'planilla' })}
                  </span>
                </label>
                {intento && !acepta && <div className="mt-3"><Aviso tipo="error">{asistida ? 'Debe declarar que la persona pidió la reserva.' : 'Debe aceptar el reglamento para confirmar la reserva.'}</Aviso></div>}
                {ocupada && <div className="mt-3"><Aviso tipo="error">Otra persona acaba de reservar esas fechas. Vuelva al paso 1 y elija otras.</Aviso></div>}
              </Tarjeta>
            </>
          )}

          <div className="flex flex-wrap justify-between gap-3">
            {paso > 0 ? (
              <Boton variante="secundario" onClick={() => setPaso(paso - 1)}>
                Atrás
              </Boton>
            ) : (
              <span />
            )}
            <Boton onClick={avanzar} disabled={paso === 0 && (!entrada || !salida || erroresFechas.length > 0)}>
              {paso < 2 ? 'Continuar' : 'Confirmar reserva'}
            </Boton>
          </div>
        </div>

        <aside className="order-first lg:sticky lg:top-4 lg:order-none lg:self-start" aria-label="Resumen de la reserva">
          <Tarjeta className="overflow-hidden">
            <img src={rutaFoto(casa.fotos[0])} alt="" className="hidden aspect-[16/9] w-full object-cover lg:block" />
            <div className="p-4">
              <p className="font-semibold">{casa.nombre}</p>
              {entrada && salida ? (
                <dl className="mt-3 space-y-2 text-[15px]">
                  <Dato t="Llegada" v={`${fechaLarga(entrada)}, desde las ${PARAMETROS.hora_ingreso}`} />
                  <Dato t="Salida" v={`${fechaLarga(salida)}, hasta las ${PARAMETROS.hora_salida}`} />
                  {paso > 0 && <Dato t="Personas" v={plural(personas, 'persona', 'personas')} />}
                  <div className="flex justify-between border-t border-borde pt-2 text-[17px] font-bold">
                    <dt>Total</dt>
                    <dd>{pesos(total)}</dd>
                  </div>
                  <p className="text-[13px] text-tinta-500">
                    {rangoFechas(entrada, salida)} · {plural(n, 'noche', 'noches')} × {pesos(tarifa)}
                  </p>
                </dl>
              ) : (
                <p className="mt-2 text-sm text-tinta-500">Elija las fechas en el calendario.</p>
              )}
            </div>
          </Tarjeta>
        </aside>
      </div>
    </>
  )
}

function origenDatos(usuario, asistida) {
  if (usuario.calidad === 'otro_servicio') return 'Datos que la persona entregó al encargado de Bienestar.'
  if (asistida) return 'Datos de la nómina de CONAF y Bienestar.'
  return 'Datos de la nómina de CONAF y Bienestar. Si hay un error, avise a su encargada regional.'
}

/** Lo que declara quien envía: la persona misma, o el encargado que registra a su pedido. */
function declaracion({ asistida, sinIngreso, nombre, correo, planilla }) {
  if (!asistida) return 'Conozco y acepto el Reglamento General de Uso de Casas de Veraneo o Descanso.'
  if (sinIngreso)
    return `Declaro que ${nombre} me pidió esta reserva y que le informé las condiciones de uso y el plazo para desistir. Recibirá en ${correo} los datos para transferir y, cuando se registre el pago, el comprobante y el acta de entrega.`
  return `Declaro que ${nombre} me pidió esta reserva. Recibirá en ${correo} el comprobante, el acta de entrega y un enlace para aceptar el reglamento${planilla ? ' y autorizar el descuento por planilla' : ''}.`
}

function Dato({ t, v }) {
  return (
    <div>
      <dt className="text-[13px] text-tinta-500">{t}</dt>
      <dd className="first-letter:uppercase">{v}</dd>
    </div>
  )
}

/** Una forma de pago: radio nativo (flechas y espacio funcionan solos) y, si está elegida, su detalle. */
function OpcionPago({ valor, activa, onElegir, titulo, detalle, children }) {
  return (
    <div className={`rounded-lg p-4 ring-inset ${activa ? 'bg-verde-50 ring-2 ring-verde-600' : 'bg-white ring-1 ring-borde hover:bg-stone-50'}`}>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="radio" name="forma-pago" value={valor} className="size-5 shrink-0 accent-verde-700" checked={activa} onChange={() => onElegir(valor)} />
        <span>
          <span className="block font-semibold">{titulo}</span>
          <span className="block text-sm text-tinta-500">{detalle}</span>
        </span>
      </label>
      {children}
    </div>
  )
}

function Adjunto({ etiqueta, archivo, onCambio }) {
  const [error, setError] = useState(null)
  return (
    <label className="relative block cursor-pointer rounded-lg border border-dashed border-borde bg-white px-3 py-3 hover:border-verde-600">
      <span className="block text-sm font-medium text-tinta-700">{etiqueta}</span>
      <span className={`mt-1 block truncate text-[13px] ${archivo ? 'text-verde-700' : 'text-tinta-500'}`}>{archivo ? `✓ ${archivo.name}` : 'Seleccionar archivo'}</span>
      {error && <span className="mt-1 block text-[13px] text-error-700">{error}</span>}
      <input
        type="file"
        accept="application/pdf,image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (!f) return
          if (f.size > 5 * 1024 * 1024) {
            setError('El archivo supera 5 MB.')
            return
          }
          setError(null)
          onCambio({ name: f.name })
        }}
      />
    </label>
  )
}
