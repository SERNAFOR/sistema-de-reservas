# Fuente de coipo_sistema-de-reservas — Reservas de Casas de Veraneo · Bienestar CONAF

Maqueta funcional del sistema de reservas de las casas de veraneo del Servicio de
Bienestar de CONAF, desarrollada por la Unidad de Información y Análisis (UIA).

Reemplaza a la maqueta anterior (`coipo_cabania`), que se usó solo como referencia
de datos, fotos y reglas. Rige el **Reglamento General de Uso de Casas de Veraneo o
Descanso (propuesta de actualización, octubre 2026)**.

## Estado

| Paso | Perfil | Estado |
|---|---|---|
| 0 | Ingreso por el COIPO IAM (simulado en la maqueta, desde el 02-12-2026) | Construido |
| 1 | Solicitante (afiliado, plazo fijo, no afiliado); jubilados/as y otros servicios, por reserva asistida | Construido |
| 2 | Encargada regional: inicio, reservas e inventario | Construido |
| 3 | Oficina Central: inicio nacional, cobros (la transferencia registrada confirma la reserva), casas (retiro), tarifas (pantalla o planilla Excel/CSV), bloqueos, dashboard | Construido |
| 3b | Oficina Central: temporadas altas (verano e invierno), habilitación de la postulación y sorteo de cada una | Construido |
| 3c | Oficina Central: Configuración de las reglas de Bienestar, con vigencia, respaldo, anulación de cambios programados e historial (02-12-2026) | Construido |
| 4 | Mantenimiento UIA | Pendiente |

## Cómo ejecutarla

Requiere Node.js 20 o superior.

```powershell
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173. En la pantalla de ingreso, el recuadro **"Maqueta · probar
como"** carga una persona ficticia de cada perfil; el código de verificación se muestra en
pantalla porque la maqueta no envía correos. **"Reiniciar datos de prueba"**, en el pie,
vuelve los datos al estado inicial.

## Estructura

```
frontend/src/
  datos/        casas.js, usuarios.js (nómina ficticia), inventarios.js y servicio.js (imita la futura API)
  lib/          reglas.js (reglamento y parámetros), sorteo.js, asistida.js, indicadores.js (dashboard), acta.js (PDF), tema.js, csv.js, fechas.js, formato.js
  componentes/  plantilla, banner, franja de maqueta, botón de tema, calendario y elementos comunes
  paginas/      Ingreso.jsx, solicitante/, encargada/, central/, gestion/ (reserva asistida) y otros/
  index.css     tokens de color de los temas claro y oscuro, foco, movimiento reducido
frontend/pruebas/   unitarias/ (npm test) y e2e/ (npm run e2e, Chrome instalado, fecha fija 25-11-2026)
frontend/scripts/   pagina.mjs (página única), manual/ (capturas y PDF), auditar.mjs (axe-core y 320 px)
docs/DECISIONES.md  alcance, decisiones tomadas y puntos por confirmar
docs/CUMPLIMIENTO-FABRICA.md  estado frente al estándar de coipo_master_produccion
```

El tema (Sistema, Claro u Oscuro) se elige con el botón del pie y se guarda en `localStorage`
(`coipo_tema`, la misma clave que la semilla de la fábrica). `index.html` lo aplica antes de
pintar.

Todos los datos son de demostración: personas y RUT ficticios, fotos de stock,
tarifas referenciales. Nada sale del navegador.
