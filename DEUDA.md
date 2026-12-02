# Deuda declarada frente a la fábrica

Lo que el gate de `coipo_jueces` avisa sobre este repositorio y por qué sigue así. Un aviso con su
razón escrita vale más que un verde comprado (`prompts/50-alinear-un-repositorio.md` de
`coipo_master_produccion`). Medido el 2026-12-02 con `coipo_jueces` v2.0.27 (`7e89a13`),
`correr.py --repo . --modo advisory --perfil aplicacion`: **0 bloqueantes, 4 avisos, 1 supresión.**

| Código | Dónde | Qué dice el juez | Por qué sigue así | Qué lo cierra |
|---|---|---|---|---|
| supresión `j12` | `.semilla:12` | `adopta: interfaz` sin `semilla`: las piezas congeladas no se comparan | el repositorio no se sembró: es una maqueta solo frontend, sin ninguna pieza de la semilla | nada: es la declaración correcta. Deja de serlo si algún día se siembra |
| `FAB-8` | `docs/CONSTRUCCION.md` | no existe | la maqueta se construyó antes de declarar el estándar, conversando con Bienestar; su rastro está en `fuente/docs/DECISIONES.md` y en `insumos/`, no en IGNUS | lo hereda `coipo_reserva_bienestar`, el aplicativo definitivo, que sí debe construirse con `prompts/05-consultar-la-fabrica.md` |
| `COD-1` | `fuente/frontend/src/datos/servicio.js` | 1.190 líneas, sobre el techo de 1.000 (solo aviso: `.semilla` sin `fabrica:`) | imita la API completa sobre `localStorage`. Partirlo en la maqueta duplicaría el trabajo del aplicativo, donde nace en puertos y adaptadores | partirlo por recurso al portarlo (ver `fuente/docs/CUMPLIMIENTO-FABRICA.md`, §3). Mientras tanto, **no crece** |
| `COD-1` | `fuente/frontend/src/datos/casas.js` | 972 líneas, sobre 800 | es **dato** (las 22 casas del llamado de verano 2027), no lógica | va a `datos_prueba/` o a una migración SQL del aplicativo |
| `COD-1` | `fuente/frontend/src/paginas/central/Casas.jsx` | 837 líneas, sobre 800 | la pantalla de casas y tarifas de Oficina Central con sus formularios | partirla por pestaña si vuelve a crecer |

## Lo que ningún juez ve

- **`j16` no mide el frontend.** Busca `frontend/package.json` en la raíz, y aquí vive en
  `fuente/frontend/`. `COD-2` (TypeScript), `COD-3` (capas) y `COD-5` (lint) salen `NO_APLICA`,
  y eso **no** significa que se cumplan: no hay TypeScript ni capas, y `npm run lint` da 70
  errores (medido el 2026-12-02). Ver `fuente/docs/CUMPLIMIENTO-FABRICA.md`, §3.
- **`j01`, `j06` y `j11` salen SIN_EVALUAR**: no hay compose, Dockerfile ni `/health`. Es una
  maqueta publicada como página estática en GitHub Pages. No es un aprobado.
- **El color del texto sobre el banner.** `j13` lee CSS y axe-core no ve el contraste de un texto
  sobre una imagen. El 2026-12-02 el título del banner usaba `text-white`, que el tema oscuro
  redefine como superficie oscura: en oscuro quedaba casi invisible y ninguna de las dos
  herramientas lo marcó. Se vio en las capturas. Desde ese día usa `text-sobre-banner`, que no
  cambia con el tema.
- **`UI-7` y `UI-17`** (literales de tamaño y cortes de Tailwind) son avisos del estándar que
  `j13` no comprueba. Siguen abiertos; ver `fuente/docs/CUMPLIMIENTO-FABRICA.md`, §2.
