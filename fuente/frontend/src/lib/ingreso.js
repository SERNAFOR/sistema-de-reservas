/**
 * Quién entra y con qué perfil, a partir de lo que devuelve el COIPO IAM.
 *
 * Desde el 02-12-2026 (Álvaro Zegers, UIA) la maqueta se ingresa como el aplicativo: con la
 * cuenta institucional del COIPO IAM (D9), ya no con RUT, nombre y código. El simulador del
 * IAM está en `datos/iam.js`; aquí solo la regla, pura.
 *
 * - El perfil de Bienestar y la UIA sale SOLO del `role` que el IAM asignó para esta aplicación.
 * - Sin rol, entra como solicitante quien la nómina dice que es personal de CONAF: afiliado/a
 *   activo/a, a plazo fijo o trabajador/a no afiliado/a.
 * - Jubilados/as y funcionarios/as de otros servicios públicos no tienen cuenta institucional:
 *   sus reservas las registra el encargado regional o el encargado nacional (reserva asistida).
 *
 * [PENDIENTE] Los nombres de los roles se fijan al registrar la aplicación en el IAM
 * (prompts/15-registrar-en-el-iam.md de coipo_master_produccion), con Luis Monsalve.
 */

/** Calidades de la nómina que ingresan como solicitante (plazo fijo es un afiliado con `plazo_fijo`). */
export const CALIDADES_CON_INGRESO = ['afiliado', 'no_afiliado']

/** Rol del IAM → perfil de la aplicación. */
export const PERFIL_POR_ROL = {
  encargado_regional: 'encargada',
  encargado_nacional: 'central',
  mantenimiento_uia: 'uia',
}

export const MENSAJE_SIN_ACCESO =
  'Ingresó al COIPO IAM, pero su cuenta no tiene acceso a Casas de Veraneo: no figura en la nómina del ' +
  'personal de CONAF ni tiene un rol de Bienestar en esta aplicación. Si necesita una reserva, pídasela al ' +
  'encargado regional de Bienestar.'

/**
 * El perfil con que entra una cuenta del IAM, o null si no entra.
 * @param {{ role?: string | null } | null} claims  lo que devolvió el IAM
 * @param {object | null} persona  la persona de la nómina que corresponde a la cuenta
 */
export function perfilDeIngreso(claims, persona) {
  if (!claims || !persona) return null
  const porRol = PERFIL_POR_ROL[claims.role]
  if (porRol) return persona.perfil === porRol ? porRol : null
  if (claims.role) return null
  return persona.perfil === 'solicitante' && CALIDADES_CON_INGRESO.includes(persona.calidad) ? 'solicitante' : null
}
