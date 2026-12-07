import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock } from 'lucide-react'
import { EDITABLES, SECCIONES, anularCambio, definicion, historial, mostrarValor, programados, useConfiguracion } from '../../datos/configuracion.js'
import { condicionesDeUso, parametroEn } from '../../lib/reglas.js'
import { fechaCorta, hoyISO } from '../../lib/fechas.js'
import { useSesion } from '../../componentes/Perfil.jsx'
import { Aviso, Boton, Tarjeta, claseEntrada } from '../../componentes/ui.jsx'
import { Dialogo } from '../encargada/comun.jsx'
import { EditarParametro } from './config/EditarParametro.jsx'

const PESTANAS = [...Object.entries(SECCIONES), ['condiciones', 'Condiciones de uso'], ['historial', 'Historial']]

/**
 * Configuración de las reglas de Bienestar (02-12-2026): Oficina Central cambia los parámetros
 * del reglamento y de la administración de las casas, con vigencia y respaldo
 * (datos/configuracion.js). Las tarifas siguen en «Casas y tarifas».
 */
export function Configuracion() {
  useConfiguracion()
  const [pestana, setPestana] = useState('reservas')
  const [hecho, setHecho] = useState(null)

  return (
    <>
      <h1 className="text-2xl font-bold">Configuración</h1>
      <p className="mt-1 max-w-prose text-[15px] text-tinta-500">
        Las reglas con que funcionan las reservas. Cada cambio pide desde cuándo rige y qué lo respalda; las reservas ya registradas conservan las reglas del día en que se hicieron.
      </p>
      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-borde" role="tablist">
        {PESTANAS.map(([k, t]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={pestana === k}
            onClick={() => (setPestana(k), setHecho(null))}
            className={`-mb-px shrink-0 border-b-2 px-2 py-2.5 text-[15px] font-medium sm:px-3 ${pestana === k ? 'border-verde-700 text-verde-800' : 'border-transparent text-tinta-500 hover:text-tinta-900'}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-5" role="tabpanel">
        {hecho && (
          <div className="mb-4">
            <Aviso tipo="info">Cambio registrado. {hecho}</Aviso>
          </div>
        )}
        {pestana in SECCIONES && <Seccion seccion={pestana} onHecho={setHecho} />}
        {pestana === 'condiciones' && <Condiciones />}
        {pestana === 'historial' && <Historial />}
      </div>
    </>
  )
}

function Seccion({ seccion, onHecho }) {
  const [editar, setEditar] = useState(null)
  const [anular, setAnular] = useState(null)
  return (
    <div className="space-y-3">
      {seccion === 'cobros' && <AvisoTarifas />}
      {EDITABLES.filter((d) => d.seccion === seccion).map((d) => (
        <Parametro key={d.clave} def={d} onCambiar={() => (setEditar(d), onHecho(null))} onAnular={setAnular} />
      ))}
      {editar && (
        <EditarParametro
          def={editar}
          onCerrar={() => setEditar(null)}
          onHecho={(texto) => {
            setEditar(null)
            onHecho(texto)
          }}
        />
      )}
      {anular && <AnularCambio cambio={anular} onCerrar={() => setAnular(null)} />}
    </div>
  )
}

function Parametro({ def, onCambiar, onAnular }) {
  const futuros = programados(def.clave)
  return (
    <Tarjeta className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-tinta-900">{def.etiqueta}</h2>
          <p className="mt-0.5 text-[15px] text-tinta-700">{mostrarValor(def, parametroEn(def.clave))}</p>
          <p className="mt-0.5 text-[13px] text-tinta-500">Fuente: {def.fuente}</p>
        </div>
        <Boton variante="secundario" className="shrink-0" onClick={onCambiar} aria-label={`Cambiar: ${def.etiqueta}`}>
          Cambiar
        </Boton>
      </div>
      {futuros.map((c) => (
        <div key={c.id} className="mt-3 flex flex-col gap-2 rounded-lg bg-alerta-50 px-3 py-2 text-[14px] text-alerta-700 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Desde el {fechaCorta(c.vigente_desde, true)}: <strong className="font-semibold">{mostrarValor(def, c.valor)}</strong> · {c.respaldo}
            </span>
          </p>
          <Boton variante="textoPeligro" className="shrink-0" onClick={() => onAnular(c)} aria-label={`Anular el cambio del ${fechaCorta(c.vigente_desde, true)}`}>
            Anular
          </Boton>
        </div>
      ))}
    </Tarjeta>
  )
}

function AnularCambio({ cambio, onCerrar }) {
  const { usuario } = useSesion()
  const def = definicion(cambio.clave)
  return (
    <Dialogo titulo="Anular el cambio programado" onCerrar={onCerrar}>
      <p className="mt-2 text-[15px] text-tinta-700">
        {def.etiqueta}: {mostrarValor(def, cambio.valor)}, desde el {fechaCorta(cambio.vigente_desde, true)}. Al anularlo sigue rigiendo el valor actual. Queda registrado en el historial.
      </p>
      <div className="mt-5 flex justify-end gap-3">
        <Boton variante="secundario" onClick={onCerrar}>
          Volver
        </Boton>
        <Boton
          variante="peligro"
          onClick={() => {
            anularCambio(cambio.id, usuario)
            onCerrar()
          }}
        >
          Anular el cambio
        </Boton>
      </div>
    </Dialogo>
  )
}

function AvisoTarifas() {
  return (
    <p className="rounded-lg bg-verde-50 px-4 py-3 text-[15px] text-verde-800">
      Las tarifas por casa y por grado, y el adicional para no afiliados y otros servicios, se administran en{' '}
      <Link to="/central/casas" className="font-semibold underline underline-offset-2">
        Casas y tarifas
      </Link>
      .
    </p>
  )
}

function Condiciones() {
  const hoy = hoyISO()
  const [dia, setDia] = useState(hoy)
  return (
    <Tarjeta className="p-5">
      <h2 className="font-semibold">Lo que acepta la persona al reservar</h2>
      <p className="mt-1 text-sm text-tinta-500">El texto se arma con los parámetros que rigen el día elegido. Para ver un cambio programado, elija una fecha desde la que rija.</p>
      <label className="mt-3 block max-w-xs">
        <span className="mb-1 block text-sm font-medium text-tinta-700">Condiciones vigentes el</span>
        <input type="date" min={hoy} className={claseEntrada} value={dia} onChange={(e) => setDia(e.target.value || hoy)} />
      </label>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[15px] text-tinta-700">
        {condicionesDeUso(dia).map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </Tarjeta>
  )
}

function estadoDe(c, hoy) {
  if (c.anulado) return `Anulado por ${c.anulado_por}`
  return c.vigente_desde > hoy ? 'Programado' : 'Rige'
}

function Historial() {
  const hoy = hoyISO()
  const filas = historial()
  if (!filas.length) return <p className="text-[15px] text-tinta-500">Todavía no hay cambios: rigen los valores de origen del reglamento y de las decisiones de Bienestar.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-borde bg-white">
      <table className="w-full min-w-[44rem] text-left text-[14px]">
        <thead className="bg-stone-50 text-[13px] text-tinta-500">
          <tr>
            <th className="px-3 py-2 font-medium">Parámetro</th>
            <th className="px-3 py-2 font-medium">Antes</th>
            <th className="px-3 py-2 font-medium">Después</th>
            <th className="px-3 py-2 font-medium">Rige desde</th>
            <th className="px-3 py-2 font-medium">Respaldo</th>
            <th className="px-3 py-2 font-medium">Registró</th>
            <th className="px-3 py-2 font-medium">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {filas.map((c) => {
            const def = definicion(c.clave)
            const celda = `px-3 py-2 ${c.anulado ? 'line-through decoration-1' : ''}`
            return (
              <tr key={c.id} className={c.anulado ? 'text-tinta-500' : ''}>
                <td className={`${celda} font-medium`}>{def.etiqueta}</td>
                <td className={celda}>{mostrarValor(def, c.anterior)}</td>
                <td className={celda}>{mostrarValor(def, c.valor)}</td>
                <td className={`${celda} whitespace-nowrap`}>{fechaCorta(c.vigente_desde, true)}</td>
                <td className={celda}>{c.respaldo}</td>
                <td className={celda}>
                  {c.por}, {fechaCorta(c.en.slice(0, 10), true)}
                </td>
                <td className="px-3 py-2">{estadoDe(c, hoy)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
