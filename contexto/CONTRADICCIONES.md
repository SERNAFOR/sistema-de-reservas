# Contradicciones detectadas (2026-12-02)

| Dónde | Qué decía | Qué es cierto | Qué se hizo |
|---|---|---|---|
| `fuente/docs/CUMPLIMIENTO-FABRICA.md` | describía la maqueta del 25-11: tema oscuro, foco como token, ingreso por COIPO IAM, `datos/servicio.js` en 551 líneas, clave `reserva_veraneo_v24` | el 02-12 la maqueta volvió al diseño del 06-11 (`2e92240`): sin tema oscuro hasta esta alineación, ingreso con RUT, `servicio.js` en 1.190 líneas, clave `reserva_veraneo_v15` | reescrito: §0 es el estado actual; lo anterior queda como historia con su fecha |
| `componentes/AvisoDemostracion.jsx` | «para publicar esta maqueta en https://reserva-bienestar.conaf.cl» | esa publicación no ocurrió: el PR #5 de `coipo_cabania` se cerró sin merge el 02-12. Esta maqueta se publica en GitHub Pages | comentario corregido |
| manual, §3 | «un calendario de dos meses» | desde esta alineación, en la columna de la casa (escritorio) el calendario muestra un mes, para que cada día mida al menos 24 px (WCAG 2.5.8); donde hay ancho, siguen siendo dos | texto corregido y capturas regeneradas |
| `j16` de `coipo_jueces` | `COD-2`, `COD-3` y `COD-5`: `NO_APLICA` («no hay `frontend/package.json`») | hay frontend, en `fuente/frontend/`; no cumple `COD-2` ni `COD-3`, y el lint da 70 errores | declarado en `DEUDA.md`. No se corrigió el juez: la decisión fue no tocar la fábrica ni los jueces en esta alineación |
