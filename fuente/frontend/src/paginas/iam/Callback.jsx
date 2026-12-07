import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Banner } from '../../componentes/Banner.jsx'
import { AvisoDemostracion } from '../../componentes/AvisoDemostracion.jsx'
import { canjearCodigo, sesionDeClaims } from '../../datos/iam.js'
import { MENSAJE_SIN_ACCESO } from '../../lib/ingreso.js'
import { INICIO, useSesion } from '../../componentes/Perfil.jsx'
import { Aviso } from '../../componentes/ui.jsx'

const MENSAJES = {
  sin_acceso: { titulo: 'Su cuenta no tiene acceso a esta aplicación', texto: MENSAJE_SIN_ACCESO },
  cancelado: { titulo: 'Ingreso cancelado', texto: 'Volvió del COIPO IAM sin iniciar sesión.' },
  estado: { titulo: 'No pudimos completar el ingreso', texto: 'La respuesta del COIPO IAM no corresponde a esta solicitud o ya se usó. Vuelva a intentarlo desde el inicio.' },
  codigo: { titulo: 'No pudimos completar el ingreso', texto: 'El código del COIPO IAM no es válido o ya se usó. Vuelva a intentarlo desde el inicio.' },
}

/**
 * Vuelta desde el COIPO IAM (simulado). Canjea el código una sola vez y abre la sesión si la
 * cuenta tiene acceso (lib/ingreso.js); si no, explica por qué no entra y ofrece volver, sin
 * reintentar solo (la guarda anti-bucle de la semilla de la fábrica sigue la misma idea).
 */
export function Callback() {
  const { search } = useLocation()
  const { usuario, ingresar } = useSesion()
  const [resultado, setResultado] = useState(null)
  const canjeado = useRef(false)

  useEffect(() => {
    // Una sola vez, también con el doble montaje de StrictMode en desarrollo: el código y el
    // state se consumen al canjearlos.
    if (canjeado.current) return
    canjeado.current = true
    const q = new URLSearchParams(search)
    const r = canjearCodigo({ code: q.get('code'), state: q.get('state'), error: q.get('error') })
    if (!r.claims) return setResultado(r)
    const sesion = sesionDeClaims(r.claims)
    if (sesion.error) return setResultado(sesion)
    ingresar(sesion)
    setResultado({ ok: true })
  }, [search, ingresar])

  if (usuario) return <Navigate to={INICIO[usuario.perfil]} replace />
  if (!resultado || resultado.ok) return <p className="p-6 text-[15px] text-tinta-500">Completando el ingreso…</p>

  const m = MENSAJES[resultado.error] ?? MENSAJES.estado
  return (
    <div className="flex min-h-dvh flex-col bg-fondo">
      <a href="#contenido" className="salto-al-contenido no-imprimir">
        Saltar al contenido
      </a>
      <Banner />
      <AvisoDemostracion />
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
        <h1 className="sr-only">Ingreso</h1>
        <Aviso tipo={resultado.error === 'cancelado' ? 'info' : 'error'}>
          <strong className="block font-semibold">{m.titulo}</strong>
          {m.texto}
        </Aviso>
        <Link to="/ingreso" replace className="mt-4 inline-flex min-h-11 items-center font-medium text-verde-700 underline underline-offset-2">
          Volver al ingreso
        </Link>
      </main>
    </div>
  )
}
