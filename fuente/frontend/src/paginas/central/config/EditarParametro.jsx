import { useState } from 'react'
import { CAMPOS_CUENTA, FORMAS, TIPOS_RESPALDO, cambiarParametro, mostrarValor } from '../../../datos/configuracion.js'
import { GRUPOS_DE_PAGO, GRUPOS_SIN_PLANILLA, parametroEn } from '../../../lib/reglas.js'
import { fechaCorta, hoyISO } from '../../../lib/fechas.js'
import { useSesion } from '../../../componentes/Perfil.jsx'
import { Aviso, Boton, Campo, claseEntrada } from '../../../componentes/ui.jsx'
import { Dialogo } from '../../encargada/comun.jsx'

/* Un campo por tipo de valor. Cada uno recibe el valor y `cambiar(nuevo)`. */

function EntradaNumero({ def, valor, cambiar }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={def.min}
      max={def.max}
      className={claseEntrada}
      value={Number.isNaN(valor) ? '' : valor}
      onChange={(e) => cambiar(e.target.value === '' ? Number.NaN : Number(e.target.value))}
    />
  )
}

const EntradaHora = ({ valor, cambiar }) => <input type="time" className={claseEntrada} value={valor} onChange={(e) => cambiar(e.target.value)} />

function EntradaSiNo({ def, valor, cambiar }) {
  return (
    <div className="flex gap-4" role="radiogroup" aria-label={def.etiqueta}>
      {[
        [true, 'Sí'],
        [false, 'No'],
      ].map(([v, t]) => (
        <label key={t} className="flex min-h-11 items-center gap-2 text-[15px]">
          <input type="radio" name={def.clave} checked={valor === v} onChange={() => cambiar(v)} className="size-4 accent-verde-700" />
          {t}
        </label>
      ))}
    </div>
  )
}

const alternar = (lista, item) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item])

function EntradaRespaldo({ valor, cambiar }) {
  return (
    <div className="space-y-1">
      {Object.entries(TIPOS_RESPALDO).map(([k, t]) => (
        <label key={k} className="flex min-h-11 items-center gap-2 text-[15px]">
          <input type="checkbox" checked={valor.includes(k)} onChange={() => cambiar(alternar(valor, k))} className="size-4 accent-verde-700" />
          {t}
        </label>
      ))}
    </div>
  )
}

function EntradaCuenta({ valor, cambiar }) {
  return (
    <div className="space-y-2">
      {Object.entries(CAMPOS_CUENTA).map(([k, t]) => (
        <Campo key={k} etiqueta={t}>
          <input className={claseEntrada} value={valor[k]} onChange={(e) => cambiar({ ...valor, [k]: e.target.value })} />
        </Campo>
      ))}
    </div>
  )
}

function EntradaFormasPago({ valor, cambiar }) {
  return (
    <div className="space-y-3">
      {Object.entries(GRUPOS_DE_PAGO).map(([g, nombre]) => (
        <fieldset key={g} className="rounded-lg border border-borde px-3 py-2">
          <legend className="px-1 text-sm font-medium text-tinta-700">{nombre}</legend>
          {Object.entries(FORMAS).map(([f, t]) => {
            const bloqueada = f === 'planilla' && GRUPOS_SIN_PLANILLA.includes(g)
            return (
              <label key={f} className={`flex min-h-11 items-center gap-2 text-[15px] ${bloqueada ? 'text-tinta-400' : ''}`}>
                <input type="checkbox" disabled={bloqueada} checked={valor[g].includes(f)} onChange={() => cambiar({ ...valor, [g]: alternar(valor[g], f) })} className="size-4 accent-verde-700" />
                {t}
                {bloqueada && <span className="text-[13px]">(no está en la planilla de CONAF)</span>}
              </label>
            )
          })}
        </fieldset>
      ))}
    </div>
  )
}

/** Un valor simple va en su etiqueta; uno compuesto (casillas, varios campos), en un fieldset con leyenda. */
function ValorNuevo({ def, error, children }) {
  if (def.tipo === 'numero' || def.tipo === 'hora')
    return (
      <Campo etiqueta={def.unidad ? `Valor nuevo (${def.unidad})` : 'Valor nuevo'} error={error}>
        {children}
      </Campo>
    )
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-tinta-700">Valor nuevo</legend>
      {children}
      {error && <span className="mt-1 block text-sm text-error-700">{error}</span>}
    </fieldset>
  )
}

const ENTRADAS = { numero: EntradaNumero, hora: EntradaHora, si_no: EntradaSiNo, respaldo_tipos: EntradaRespaldo, cuenta: EntradaCuenta, formas_pago: EntradaFormasPago }

/**
 * Diálogo para cambiar un parámetro: el valor nuevo, desde cuándo rige y qué lo respalda.
 * Devuelve por `onHecho` el texto que confirma el cambio.
 */
export function EditarParametro({ def, onCerrar, onHecho }) {
  const { usuario } = useSesion()
  const hoy = hoyISO()
  const [valor, setValor] = useState(() => structuredClone(parametroEn(def.clave, hoy)))
  const [vigente_desde, setDesde] = useState(hoy)
  const [respaldo, setRespaldo] = useState('')
  const [errores, setErrores] = useState({})
  const Entrada = ENTRADAS[def.tipo]

  function guardar(e) {
    e.preventDefault()
    const err = cambiarParametro({ clave: def.clave, valor, vigente_desde, respaldo }, usuario)
    if (err) return setErrores(err)
    const cuando = vigente_desde === hoy ? 'desde hoy' : `desde el ${fechaCorta(vigente_desde, true)}`
    onHecho(`${def.etiqueta}: ${mostrarValor(def, valor)}, ${cuando}.`)
  }

  return (
    <Dialogo titulo={`Cambiar: ${def.etiqueta}`} onCerrar={onCerrar}>
      <form onSubmit={guardar} noValidate className="mt-3 space-y-4">
        <p className="text-[15px] text-tinta-700">
          Hoy rige: <strong className="font-semibold">{mostrarValor(def, parametroEn(def.clave, hoy))}</strong>. Fuente: {def.fuente}.
        </p>
        <ValorNuevo def={def} error={errores.valor}>
          <Entrada def={def} valor={valor} cambiar={(v) => (setValor(v), setErrores({}))} />
        </ValorNuevo>
        <Campo etiqueta="Rige desde" error={errores.vigente_desde} ayuda="Las reservas registradas antes conservan el valor anterior.">
          <input type="date" min={hoy} className={claseEntrada} value={vigente_desde} onChange={(e) => (setDesde(e.target.value), setErrores({}))} />
        </Campo>
        <Campo etiqueta="Respaldo" error={errores.respaldo} ayuda="Resolución, memo o acuerdo. Por ejemplo: «Resolución exenta N° 123 del 01-12-2026».">
          <input className={claseEntrada} value={respaldo} onChange={(e) => (setRespaldo(e.target.value), setErrores({}))} />
        </Campo>
        {Object.keys(errores).length > 0 && <Aviso tipo="error">Revise los datos marcados.</Aviso>}
        <div className="flex justify-end gap-3">
          <Boton type="button" variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit">Registrar el cambio</Boton>
        </div>
      </form>
    </Dialogo>
  )
}
