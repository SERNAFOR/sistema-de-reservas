import { Navigate, useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { Banner } from '../componentes/Banner.jsx'
import { urlDeAutorizacion } from '../datos/iam.js'
import { INICIO, useSesion } from '../componentes/Perfil.jsx'
import { MANUAL } from '../componentes/Plantilla.jsx'
import { AvisoDemostracion } from '../componentes/AvisoDemostracion.jsx'
import { BotonTema } from '../componentes/BotonTema.jsx'
import { Boton } from '../componentes/ui.jsx'

/**
 * Ingreso con la cuenta institucional del COIPO IAM (simulado en la maqueta, datos/iam.js).
 * Desde el 02-12-2026 reemplaza el ingreso con RUT, nombre y código. Quién entra y con qué
 * perfil lo decide lib/ingreso.js: el personal de CONAF de la nómina y los perfiles de
 * Bienestar y la UIA. Jubilados/as y otros servicios públicos piden su reserva al encargado.
 */
export function Ingreso() {
  const { usuario } = useSesion()
  const navegar = useNavigate()

  if (usuario) return <Navigate to={INICIO[usuario.perfil]} replace />

  return (
    <div className="flex min-h-dvh flex-col bg-fondo">
      <a href="#contenido" className="salto-al-contenido no-imprimir">
        Saltar al contenido
      </a>
      <Banner />
      <AvisoDemostracion />

      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-verde-700">Servicio de Bienestar · CONAF</p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight text-tinta-900">Casas de Veraneo</h1>

        <div className="mt-6 rounded-2xl border border-borde bg-white p-5 sm:p-6">
          <h2 className="text-[17px] font-semibold text-tinta-900">Ingrese con su cuenta institucional</h2>
          <p className="mt-1 text-[15px] text-tinta-700">Para el personal de CONAF y los encargados de Bienestar. El acceso lo administra el COIPO IAM.</p>
          <Boton className="mt-4 w-full" onClick={() => navegar(urlDeAutorizacion())}>
            <LogIn className="size-4" aria-hidden /> Ingresar con COIPO IAM
          </Boton>
          <p className="mt-3 text-[13px] text-tinta-500">
            Si es afiliado/a jubilado/a o trabaja en otro servicio público, pida su reserva al encargado regional de Bienestar.
          </p>
        </div>

        <p className="mt-4 text-[13px] leading-snug text-tinta-500">
          Sus datos se usan solo para gestionar el beneficio de alojamiento, conforme a las Leyes 19.628 y 21.719 (Art. 25 del reglamento).
        </p>

        <p className="mt-6 text-center text-sm">
          <a href={MANUAL} target="_blank" rel="noreferrer" className="font-medium text-verde-700 underline underline-offset-2 hover:text-verde-800">
            Manual de usuario (PDF)
          </a>
          <span className="mx-2 text-tinta-400" aria-hidden="true">·</span>
          <BotonTema />
        </p>
      </main>
    </div>
  )
}
