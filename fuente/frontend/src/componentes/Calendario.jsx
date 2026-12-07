import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { diaSemana, diasDelMes, fechaLarga, hoyISO, mesDe, nombreMes, primerDiaMes, rangoFechas, sumarDias, sumarMeses } from '../lib/fechas.js'
import { plural } from '../lib/formato.js'
import { estadoNoche, limiteReserva, noches } from '../lib/reglas.js'

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const SIN_MESES = new Set()
/** Flechas, Inicio/Fin y RePág/AvPág mueven el foco entre días (patrón de calendario de la APG). */
const SALTO = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/** Día al que lleva una tecla desde `d`, o null si la tecla no mueve el foco. */
function destinoTecla(d, tecla) {
  if (tecla in SALTO) return sumarDias(d, SALTO[tecla])
  if (tecla === 'Home') return sumarDias(d, -diaSemana(d))
  if (tecla === 'End') return sumarDias(d, 6 - diaSemana(d))
  if (tecla === 'PageUp') return sumarMeses(d, -1)
  if (tecla === 'PageDown') return sumarMeses(d, 1)
  return null
}

/** Lo que el calendario pide o confirma, leído también por el lector de pantalla. */
function indicacion(entrada, salida) {
  if (!entrada) return 'Elija el día de llegada'
  if (!salida) return 'Ahora elija el día de salida'
  return `${rangoFechas(entrada, salida)}, ${plural(noches(entrada, salida), 'noche', 'noches')}`
}

/** Lo que el nombre accesible de un día agrega a su fecha. */
function detalleDia({ esLlegada, esSalida, enRango, estado, mesLleno }) {
  if (esLlegada) return ', llegada'
  if (esSalida) return ', salida'
  if (enRango) return ', dentro de su estadía'
  if (estado === 'ocupado') return ', no disponible'
  if (estado === 'temporada_alta') return ', temporada alta'
  if (mesLleno) return ', ya tiene una reserva este mes'
  return ''
}

/**
 * Calendario de disponibilidad que sirve, a la vez, para elegir las fechas.
 * Primer clic: llegada. Segundo clic: salida. Muestra dos meses en
 * pantallas anchas y uno en el celular. `mesesSinCupo` son los meses en que la
 * persona ya tiene su reserva del mes (Art. 7): no puede llegar en ellos.
 */
export function Calendario({ noDisponibles, entrada, salida, onCambio, calidad, liberadas, mesesSinCupo = SIN_MESES }) {
  const hoy = hoyISO()
  const primerMes = primerDiaMes(sumarDias(hoy, 1))
  const ultimoMes = primerDiaMes(limiteReserva(hoy, calidad))
  const estado = (d) => estadoNoche(d, noDisponibles, hoy, calidad, liberadas)
  const puedeLlegar = (d) => estado(d) === 'disponible' && !mesesSinCupo.has(mesDe(d))
  // Abre en el primer mes con al menos dos días de llegada posibles: abrir en un mes casi
  // terminado o lleno daba la impresión de que no había fechas.
  const [mes, setMes] = useState(() => {
    if (entrada) return primerDiaMes(entrada)
    for (let m = primerMes; m <= ultimoMes; m = sumarMeses(m, 1)) {
      if (Array.from({ length: diasDelMes(m) }, (_, i) => sumarDias(m, i)).filter(puedeLlegar).length >= 2) return m
    }
    return primerMes
  })
  const [foco, setFoco] = useState(null)
  const raiz = useRef(null)
  const pendiente = useRef(null)

  // Con la llegada elegida, la salida puede ir hasta la primera noche no disponible.
  let salidaMaxima = null
  if (entrada && !salida) {
    let d = entrada
    while (estado(d) === 'disponible') d = sumarDias(d, 1)
    salidaMaxima = d
  }
  const salidaPosible = (d) => entrada && !salida && d > entrada && d <= salidaMaxima
  const clicable = (d) => puedeLlegar(d) || salidaPosible(d)

  function elegir(d) {
    if (salidaPosible(d)) return onCambio({ entrada, salida: d })
    if (puedeLlegar(d)) onCambio({ entrada: d, salida: null })
  }

  // El día que recibe el Tab: el que tuvo el foco, o la llegada, o el primer día elegible del mes.
  const enMes = (d) => d && mesDe(d) >= mesDe(mes) && mesDe(d) <= mesDe(sumarMeses(mes, 1))
  const diasMes = Array.from({ length: diasDelMes(mes) }, (_, i) => sumarDias(mes, i))
  const tabulable = [foco, salida, entrada].find(enMes) ?? diasMes.find(clicable) ?? mes

  const visible = (d) => {
    const b = raiz.current?.querySelector(`[data-dia="${d}"]`)
    return b && b.offsetParent !== null ? b : null
  }
  useEffect(() => {
    if (!pendiente.current) return
    visible(pendiente.current)?.focus()
    pendiente.current = null
  })

  function teclas(e) {
    const d = e.target.dataset?.dia
    let destino = d && destinoTecla(d, e.key)
    if (!destino) return
    e.preventDefault()
    const fin = sumarDias(sumarMeses(ultimoMes, 1), -1)
    if (destino < primerMes) destino = primerMes
    if (destino > fin) destino = fin
    setFoco(destino)
    const b = visible(destino)
    if (b) return b.focus()
    pendiente.current = destino
    setMes(primerDiaMes(destino))
  }

  const meses = [mes, sumarMeses(mes, 1)]
  const sinCupo = meses.filter((m) => mesesSinCupo.has(mesDe(m)))

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMes(sumarMeses(mes, -1))}
          disabled={mes <= primerMes}
          className="grid size-10 place-items-center rounded-full text-tinta-700 hover:bg-stone-100 disabled:opacity-30"
          aria-label="Mes anterior"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-sm text-tinta-500" aria-live="polite">
          {indicacion(entrada, salida)}
        </p>
        <button
          type="button"
          onClick={() => setMes(sumarMeses(mes, 1))}
          disabled={mes >= ultimoMes}
          className="grid size-10 place-items-center rounded-full text-tinta-700 hover:bg-stone-100 disabled:opacity-30"
          aria-label="Mes siguiente"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {/* Dos meses solo si caben con días de 44 px: en la columna lateral de la casa va uno (WCAG 2.5.8). */}
      <div className="@container" ref={raiz} onKeyDown={teclas}>
        <div className="grid gap-6 @lg:grid-cols-2">
          {meses.map((m, i) => (
            <Mes
              key={m}
              mes={m}
              oculto={i === 1}
              sinCupo={mesesSinCupo.has(mesDe(m))}
              estado={estado}
              entrada={entrada}
              salida={salida}
              salidaPosible={salidaPosible}
              clicable={clicable}
              tabulable={tabulable}
              elegir={elegir}
              onFoco={setFoco}
            />
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-tinta-500">
        <li className="flex items-center gap-2">
          <span className="size-4 rounded border border-borde bg-white" /> Disponible
        </li>
        <li className="flex items-center gap-2">
          <span className="size-4 rounded bg-stone-200" /> No disponible
        </li>
        <li className="flex items-center gap-2">
          <span className="size-4 rounded bg-alerta-50 ring-1 ring-alerta-700/30" /> Temporada alta (por sorteo)
        </li>
        {sinCupo.length > 0 && (
          <li className="flex items-center gap-2">
            <span className="size-4 rounded bg-stone-100" /> Mes en que ya tiene reserva
          </li>
        )}
      </ul>
    </div>
  )
}

function Mes({ mes, oculto, sinCupo, estado, entrada, salida, salidaPosible, clicable, tabulable, elegir, onFoco }) {
  const total = diasDelMes(mes)
  const vacios = diaSemana(mes)
  const dias = Array.from({ length: total }, (_, i) => sumarDias(mes, i))

  return (
    <div className={oculto ? 'hidden @lg:block' : ''} role="group" aria-label={nombreMes(mes)}>
      <p className="text-center text-[15px] font-semibold capitalize text-tinta-900">{nombreMes(mes)}</p>
      <p className={`mb-2 text-center text-[13px] ${sinCupo ? 'text-alerta-700' : 'invisible'}`} aria-hidden={!sinCupo}>
        Ya tiene una reserva este mes
      </p>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-tinta-400" aria-hidden>
        {DIAS.map((d, i) => (
          <span key={i} className="pb-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: vacios }, (_, i) => (
          <span key={'v' + i} />
        ))}
        {dias.map((d) => {
          const e = estado(d)
          const esLlegada = d === entrada
          const esSalida = d === salida
          const enRango = entrada && salida && d > entrada && d < salida
          const posibleSalida = salidaPosible(d)
          const activo = clicable(d)
          const mesLleno = sinCupo && e === 'disponible' && !posibleSalida
          let clase = 'text-tinta-900 hover:bg-verde-50'
          if (esLlegada || esSalida) clase = 'bg-verde-700 text-white font-semibold'
          else if (enRango) clase = 'bg-verde-100 text-verde-800'
          else if (posibleSalida) clase = 'text-tinta-900 ring-1 ring-inset ring-verde-200 hover:bg-verde-50'
          else if (e === 'ocupado') clase = 'bg-stone-200 text-tinta-400 line-through'
          else if (e === 'temporada_alta') clase = 'bg-alerta-50 text-alerta-700'
          else if (mesLleno) clase = 'bg-stone-100 text-tinta-400'
          else if (e !== 'disponible') clase = 'text-stone-300'
          const detalle = detalleDia({ esLlegada, esSalida, enRango, estado: e, mesLleno })
          return (
            <button
              key={d}
              type="button"
              data-dia={d}
              tabIndex={d === tabulable ? 0 : -1}
              aria-disabled={!activo}
              onClick={() => activo && elegir(d)}
              onFocus={() => onFoco(d)}
              aria-pressed={esLlegada || esSalida}
              aria-label={`${fechaLarga(d)}${detalle}`}
              className={`mx-auto grid h-10 w-full max-w-11 place-items-center rounded-lg text-sm tabular-nums transition-colors aria-disabled:cursor-default ${clase}`}
            >
              {Number(d.slice(8, 10))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
