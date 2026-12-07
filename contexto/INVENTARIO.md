# Inventario (2026-12-02)

Para quien abra este repositorio después. Reconstruido desde el árbol y la configuración de
GitHub, no desde los nombres de carpeta. Estados según `AGENTS.md` de `coipo_master_produccion`.

## Qué es

Maqueta **solo frontend** del sistema de reservas de las 22 casas de veraneo del Servicio de
Bienestar CONAF. Sin backend, sin base de datos y sin correo: el estado vive en el
`localStorage` del navegador. Es la especificación del aplicativo definitivo,
`coipo_reserva_bienestar` (repositorio privado aparte).

## Arquitectura real

| Área | Qué hay | Estado |
|---|---|---|
| Punto de entrada | `fuente/frontend/src/main.jsx` → `App.jsx` (React Router). `index.html` aplica el tema antes de pintar | VERIFICADO |
| Capas | `lib/` reglas puras (reglamento, sorteo, reserva asistida, indicadores, fechas); `datos/servicio.js` imita la futura API sobre `localStorage`; `paginas/` por perfil; `componentes/` comunes. Sin capas hexagonales ni TypeScript | VERIFICADO |
| Configuración | ninguna variable de entorno. `npm run build:pagina` (`vite.config.js`, modo `pagina`) incrusta imágenes y código, y `scripts/pagina.mjs` lo junta en un único HTML | VERIFICADO |
| Esquema y migraciones | no hay. Clave de datos `reserva_veraneo_v15`; configuración de reglas `reserva_veraneo_config_v1` (`datos/configuracion.js`, desde el 02-12-2026); sesión `reserva_veraneo_sesion_v3`; tema `coipo_tema` | VERIFICADO |
| Autenticación | COIPO IAM **simulado** en el navegador (`datos/iam.js`, `paginas/iam/`): `state` y `code` de un solo uso, perfil por `role` o por la nómina (`lib/ingreso.js`). Sesión `{ id }` en `localStorage`; el `state` y los códigos, en `sessionStorage`. Jubilados/as y funcionarios/as de otros servicios no ingresan (reserva asistida) | VERIFICADO |
| Auditoría | no hay registro de auditoría general. Los cambios de reglas de Configuración guardan quién, cuándo, valor anterior y respaldo | VERIFICADO |
| Docker y despliegue | no hay compose ni Dockerfile. Se publica en **GitHub Pages**, modo `legacy`, rama `main`, carpeta `/`: lo que se publica es el `index.html` de la raíz, generado con `npm run build:pagina` | VERIFICADO (API de GitHub, 2026-12-02) |
| CI/CD | no hay `.github/`. Ningún workflow corre pruebas, lint ni el gate | VERIFICADO |
| Pruebas | `npm test` (49, `node --test`) y `npm run e2e` (108 comprobaciones, Chrome instalado vía `playwright-core`, fecha fija 25-11-2026). Se corren a mano | VERIFICADO |
| Integraciones externas | ninguna en ejecución. Fotos de stock incrustadas | VERIFICADO |
| Tareas programadas | ninguna | VERIFICADO |

## Lo que no se ve desde el árbol

- **Ramas.** `main` es la única que publica. `respaldo/main-con-etapas` (remota) es un respaldo
  de la versión del 25-11; Pages no la lee. Locales sin remoto: `rediseno-desde-0611` (ya en
  `main`) y `alinear-fabrica-2026-12-02` (esta alineación).
- **Etiquetas.** `version-con-etapas-2026-11-25` y `pre-alineacion-2026-12-02` (ancla de
  reversión de esta alineación, sobre `c5141fa`).
- **Visibilidad.** El repositorio es **público** (requisito de Pages gratuito).
- **Archivos versionados que no deberían estarlo:** ninguno encontrado (sin `.env`, sin
  `__pycache__`, sin notas de agente).

## Qué hay fuera del repositorio que depende de esto

- La configuración de Pages (rama `main`, raíz). Un push a `main` **publica**.
- El `localStorage` de quien ya probó la maqueta: cambiar la clave de datos reinicia su
  demostración; cambiar `coipo_tema` le pierde la elección de tema.
- Los enlaces ya compartidos a la maqueta y al manual (`manual-usuario.pdf` de la raíz).
- `coipo_reserva_bienestar`, que toma esta maqueta como especificación.
