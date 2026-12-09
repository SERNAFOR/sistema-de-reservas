import { Link, useSearchParams } from 'react-router-dom'
import { Users } from 'lucide-react'
import { REGIONES } from '../../datos/casas.js'
import { listarCasas, misReservas, nochesLiberadas, ocupacionesDe, postulacionAbierta, postulacionDe, sorteoVigente, useDatos } from '../../datos/servicio.js'
import { inicioTemporada, puedePostular } from '../../lib/sorteo.js'
import { fechaLarga, hoyISO, rangoFechas, sumarDias } from '../../lib/fechas.js'
import { pesos, plural } from '../../lib/formato.js'
import { PARAMETROS, fraseTemporada, limiteReserva, nochesNoDisponibles, noches, tarifaPara, validarFechas } from '../../lib/reglas.js'
import { rutaFoto } from '../../componentes/fotos.js'
import { Aviso, Campo, claseEntrada } from '../../componentes/ui.jsx'
import { useSesion } from '../../componentes/Perfil.jsx'

const nombreRegion = (c) => REGIONES.find((r) => r.codigo === c)?.nombre ?? ''

export function Buscar() {
  useDatos()
  const { usuario } = useSesion()
  const [p, setP] = useSearchParams()
  const region = p.get('region') ?? ''
  const entrada = p.get('entrada') ?? ''
  const salida = p.get('salida') ?? ''
  const hoy = hoyISO()

  const fijar = (clave, v) => {
    const n = new URLSearchParams(p)
    if (v) n.set(clave, v)
    else n.delete(clave)
    // Una salida que ya no queda después de la llegada se descarta.
    if (clave === 'entrada' && v && n.get('salida') && n.get('salida') <= v) n.delete('salida')
    setP(n, { replace: true })
  }

  // Con llegada y salida, cada casa dice si está libre. Las reglas que no dependen de la casa
  // (anticipación, mes con reserva, temporada alta) se avisan una vez, arriba.
  const mias = misReservas(usuario.id)
  const conFechas = Boolean(entrada && salida)
  const generales = conFechas ? validarFechas({ entrada, salida, noDisponibles: new Set(), reservasUsuario: mias, calidad: usuario.calidad }) : []
  const libre = (c) =>
    validarFechas({ entrada, salida, noDisponibles: nochesNoDisponibles(ocupacionesDe(c.id)), reservasUsuario: mias, calidad: usuario.calidad, liberadas: nochesLiberadas(c.id) }).length === 0
  const marcar = conFechas && generales.length === 0
  const casas = listarCasas()
    .filter((c) => !region || c.region === region)
    .map((c) => ({ ...c, libre: marcar ? libre(c) : null }))
  // Las libres primero; dentro de cada grupo se mantiene el orden de siempre.
  const resultados = marcar ? [...casas.filter((c) => c.libre), ...casas.filter((c) => !c.libre)] : casas
  const libres = casas.filter((c) => c.libre).length
  const destino = (c) => `/casa/${c.id}` + (conFechas ? `?${new URLSearchParams({ entrada, salida })}` : '')

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta-900 sm:text-[28px]">
        Hola, {usuario.nombre.split(' ')[0]}. ¿Dónde quiere descansar?
      </h1>
      <p className="mt-1 max-w-prose text-[15px] text-tinta-500">
        {`Reserve una casa de veraneo de Bienestar con hasta ${PARAMETROS.anticipacion_maxima_dias} días de anticipación. Si las fechas están libres, la reserva se confirma al instante; si paga por transferencia, cuando Bienestar compruebe el pago.`}
      </p>
      <AvisoSorteo usuario={usuario} />

      <div className="mt-5 rounded-xl border border-borde bg-white p-4" role="search">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Campo etiqueta="Región">
            <select className={claseEntrada} value={region} onChange={(e) => fijar('region', e.target.value)}>
              <option value="">Todas las regiones</option>
              {REGIONES.filter((r) => listarCasas().some((c) => c.region === r.codigo)).map((r) => (
                <option key={r.codigo} value={r.codigo}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Llegada (opcional)">
            <input type="date" className={claseEntrada} min={sumarDias(hoy, 1)} max={limiteReserva(hoy, usuario.calidad)} value={entrada} onChange={(e) => fijar('entrada', e.target.value)} />
          </Campo>
          <Campo etiqueta="Salida (opcional)">
            <input type="date" className={claseEntrada} min={entrada ? sumarDias(entrada, 1) : sumarDias(hoy, 2)} value={salida} onChange={(e) => fijar('salida', e.target.value)} />
          </Campo>
        </div>
        <p className="mt-2 text-[13px] text-tinta-500">
          {conFechas
            ? `${rangoFechas(entrada, salida)}, ${plural(noches(entrada, salida), 'noche', 'noches')}. Las casas libres en esas fechas aparecen primero.`
            : 'Con llegada y salida le mostramos qué casas están libres. Sin fechas, elija una casa para ver su calendario.'}
        </p>
        {generales.length > 0 && (
          <div className="mt-3">
            <Aviso>{generales.join(' ')}</Aviso>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-tinta-900">
          {plural(resultados.length, 'casa', 'casas')}
          {marcar && <span className="font-normal text-tinta-500"> · {libres === 1 ? '1 libre' : `${libres} libres`} en esas fechas</span>}
        </h2>
        {(region || entrada || salida) && (
          <button type="button" className="text-sm font-medium text-verde-700 hover:underline" onClick={() => setP({}, { replace: true })}>
            Ver todas
          </button>
        )}
      </div>

      {resultados.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-borde bg-white p-8 text-center text-tinta-500">
          No hay casas en esa región.
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {resultados.map((c) => (
            <li key={c.id}>
              <Link to={destino(c)} className="group block overflow-hidden rounded-xl border border-borde bg-white transition-shadow hover:shadow-md">
                <div className="aspect-[16/10] overflow-hidden bg-stone-200">
                  <img src={rutaFoto(c.fotos[0])} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                </div>
                <div className="p-4">
                  <h3 className="text-[17px] font-semibold text-tinta-900">{c.nombre}</h3>
                  <p className="text-sm text-tinta-500">{nombreRegion(c.region)}</p>
                  {c.libre !== null && (
                    <p className={`mt-2 text-sm font-medium ${c.libre ? 'text-verde-700' : 'text-tinta-500'}`}>
                      {c.libre ? 'Libre en esas fechas' : 'Ocupada en esas fechas: vea su calendario'}
                    </p>
                  )}
                  <div className="mt-3 flex items-end justify-between">
                    <span className="flex items-center gap-1.5 text-sm text-tinta-500">
                      <Users className="size-4" aria-hidden /> Hasta {c.capacidad}
                    </span>
                    <span className="text-right">
                      <span className="text-[17px] font-bold text-tinta-900">{pesos(tarifaPara(c, usuario))}</span>
                      <span className="text-[13px] text-tinta-500"> / noche</span>
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Invitación a postular al sorteo de temporada alta, o acceso a la postulación hecha. */
function AvisoSorteo({ usuario }) {
  const s = sorteoVigente()
  if (!s || !puedePostular(usuario)) return null
  const mia = postulacionDe(usuario.id)
  if (!postulacionAbierta() && !mia && s.estado !== 'sorteado') return null
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-verde-200 bg-verde-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[15px] text-verde-800">
        {mia
          ? `Usted postuló al sorteo de ${fraseTemporada(s.temporada)}.`
          : s.estado === 'sorteado'
            ? `El sorteo de ${fraseTemporada(s.temporada)} ya se realizó: revise los turnos que quedaron vacantes.`
            : `${s.nombre} (${rangoFechas(inicioTemporada(s.temporada), s.temporada.hasta)}) se asigna por sorteo. Postule hasta el ${fechaLarga(s.postulacion.hasta)}.`}
      </p>
      <Link to={mia ? '/mis-reservas' : '/sorteo'} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-verde-700 px-4 text-[15px] font-semibold text-white hover:bg-verde-800">
        {mia ? 'Ver mi postulación' : s.estado === 'sorteado' ? 'Ver vacantes' : 'Postular al sorteo'}
      </Link>
    </div>
  )
}
