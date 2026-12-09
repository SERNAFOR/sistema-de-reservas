import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { PARAMETROS } from '../lib/reglas.js'
import { pesos } from '../lib/formato.js'

/** Filas de datos de la cuenta de destino, con botón para copiar cada valor. */
export function DatosCuenta({ monto, glosa }) {
  const d = PARAMETROS.cuenta_transferencia
  const filas = [
    ['Nombre', d.titular],
    ['RUT', d.rut],
    ['Banco', d.banco],
    ['Tipo de cuenta', d.tipo],
    ['N° de cuenta', d.numero],
    ...(monto ? [['Monto', pesos(monto)]] : []),
    ['Glosa', glosa],
  ]
  return (
    <dl className="divide-y divide-borde rounded-lg border border-borde">
      {filas.map(([t, v]) => (
        <div key={t} className={`grid grid-cols-[7.5rem_1fr_auto] items-center gap-2 px-3 py-2 ${t === 'Glosa' ? 'bg-verde-50' : ''}`}>
          <dt className="text-[13px] text-tinta-500">{t}</dt>
          <dd className={`min-w-0 break-words text-[15px] ${t === 'Glosa' ? 'font-semibold text-verde-800' : 'font-medium'}`}>{v}</dd>
          <Copiar valor={t === 'Monto' ? String(monto) : v} etiqueta={t} />
        </div>
      ))}
    </dl>
  )
}

function Copiar({ valor, etiqueta }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor)
      setOk(true)
      setTimeout(() => setOk(false), 1500)
    } catch {
      // Sin acceso al portapapeles: el valor queda visible para copiarlo a mano.
    }
  }
  return (
    <button
      type="button"
      onClick={copiar}
      className="grid size-9 place-items-center rounded-md text-tinta-400 hover:bg-stone-100 hover:text-tinta-900"
      aria-label={ok ? `${etiqueta} copiado` : `Copiar ${etiqueta.toLowerCase()}`}
      title={ok ? 'Copiado' : 'Copiar'}
    >
      {ok ? <Check className="size-4 text-verde-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
    </button>
  )
}
