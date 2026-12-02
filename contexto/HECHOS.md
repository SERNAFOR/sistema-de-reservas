# Registro de hechos verificados (2026-12-02)

Cada hecho con cómo se comprobó. Lo que no se pudo comprobar está al final.

| Hecho | Cómo se comprobó |
|---|---|
| El gate pasó de 5 comprobaciones, 1 bloqueante (`G8-8`), 0 avisos a 10 comprobaciones, 0 bloqueantes, 4 avisos, 1 supresión | `coipo_jueces` v2.0.27 (`7e89a13`), `correr.py --repo . --modo advisory --perfil aplicacion`, antes y después |
| `j13` (interfaz) da OK en 3 comprobaciones: foco, tema oscuro y movimiento reducido | la misma corrida |
| axe-core 4.10.2 (WCAG 2.0, 2.1 y 2.2, niveles A y AA) da 0 violaciones en 16 pantallas de los 4 perfiles, en tema claro y oscuro, a 1366 px | `scripts/auditar.mjs`. Antes de los arreglos: 4 (27 días del calendario bajo 24 px en la columna de la casa, ×2 temas; un contador con `opacity-70` a 3,26:1 en oscuro, ×2 pantallas) |
| Ninguna de esas 16 pantallas desborda a 320 px | el mismo script. Antes: Cobros, 1 px (sus pestañas) |
| En tema oscuro el título del banner quedaba casi invisible y ni `j13` ni axe-core lo marcaron | mirando las capturas; corregido con `text-sobre-banner` |
| 33 pruebas unitarias y 88 comprobaciones e2e en verde | `npm test`, `npm run build && npm run e2e`. Una e2e («desde la lista se abre la reserva para gestionarla») falló una vez de tres por carrera; se le dio espera de 5 s y pasó |
| `npm run lint` da 70 errores, igual que antes de la alineación (el tope acordado es 73) | `oxlint src`, contando líneas `: error `, sobre el árbol actual y sobre `pre-alineacion-2026-12-02` |
| Pages publica `main`, carpeta `/`, modo `legacy`; el repositorio es público | API de GitHub (`/repos/.../pages` y `/repos/...`) |
| Los datos de prueba cumplen `docs/DATOS_DE_PRUEBA.md` de la fábrica: RUT de Clave Única 11.111.111-1 a 88.888.888-8, correos `.invalid`, teléfonos `+56 9 0000 NNNN` | lectura de `datos/usuarios.js` y las semillas |

| Configuración (02-12-2026): 49 pruebas unitarias y 108 comprobaciones e2e en verde; lint en 70 errores; axe-core da 0 violaciones en 19 pantallas, tema claro y oscuro, y ninguna desborda a 320 px | `npm test`, `npm run build && npm run e2e`, `npm run lint`, `scripts/auditar.mjs` |
| Las 6 pestañas de Configuración y sus diálogos (formas de pago, cuenta, sí/no, anular), con cambios vigentes, programados y anulados, dan 0 violaciones de axe-core en ambos temas | un recorrido ad hoc con axe-core, más las capturas mirando el tema oscuro |

## Lo que no se comprobó

- **Lectores de pantalla.** axe-core no reemplaza una prueba con NVDA o VoiceOver.
- **Pantallas fuera de las 16.** Los pasos intermedios (quiénes van, pago, comprobante,
  diálogos) se recorren en e2e y en las capturas del manual, pero no pasaron por axe-core.
- **El sitio publicado** tras esta alineación: se verifica después del push a `main`.
- **UI-18** (área de toque de 44 px con puntero grueso) no se volvió a medir en esta pasada.
