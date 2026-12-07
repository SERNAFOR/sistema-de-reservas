# coipo_sistema-de-reservas — Maqueta del sistema de reservas de casas de veraneo

Maqueta de validación del sistema de reservas de las casas de veraneo del Servicio de
Bienestar de CONAF, elaborada por la Unidad de Información y Análisis (UIA).

**Ver la maqueta:** https://alvarozvprofile.github.io/coipo_sistema-de-reservas/

**Manual de usuario (PDF):** https://alvarozvprofile.github.io/coipo_sistema-de-reservas/manual-usuario.pdf

> Demostración no operacional. Personas, RUT, tarifas, reservas y fotografías son
> ficticios. Lo que se haga en la maqueta se guarda solo en el navegador de quien la usa.

**Vista celular:** en computador, el botón flotante «Vista celular», abajo a la izquierda muestra la maqueta dentro de un marco de teléfono de 390 × 844 px, para presentarla sin abrir las herramientas del navegador. Se cierra con «Cerrar» o Esc. En un teléfono real el botón no aparece.

## Cómo probarla

Se ingresa como en el aplicativo: **«Ingresar con COIPO IAM»** lleva a la pantalla del IAM de
CONAF, que en la maqueta está **simulada**. Ahí el recuadro «Maqueta · cuentas de prueba»
completa el usuario de cada perfil; la contraseña de todas es `maqueta`.

| Usuario | Persona ficticia | Perfil |
|---|---|---|
| `mfuentes` | María Fuentes Rojas | Afiliada: reserva y postula al sorteo |
| `portiz` | Paula Ortiz Cárcamo | Afiliada a plazo fijo: reserva (planilla o transferencia) y postula |
| `jpavez` | Jorge Pavez Contreras | Trabajador no afiliado: reserva y postula |
| `cnunez` | Carolina Núñez Vidal | Encargada regional de Valparaíso |
| `pherrera` | Patricia Herrera Muñoz | Oficina Central; la única que ve «Configuración» |

La maqueta no tiene cuenta de prueba para Mantenimiento UIA (en construcción) ni para una cuenta
sin acceso: un usuario que no esté en la tabla ve «Usuario o contraseña incorrectos».

Jubilados/as y funcionarios/as de otros servicios públicos no tienen cuenta institucional: sus
reservas las registra la encargada regional u Oficina Central («Reservar para otra persona»).

| Perfil | Qué se puede probar |
|---|---|
| Afiliada, afiliada a plazo fijo, no afiliado | Buscar casa, reservar (con planilla se confirma al instante; con transferencia queda «por confirmar» hasta que Oficina Central registra el pago), acta de entrega, mis reservas, desistimiento y postulación al sorteo en «Temporadas» (verano o invierno, cuando Oficina Central la habilita) |
| Encargada regional | Llegadas y salidas, ocupación, reservas de la región, inventario, acta de entrega y reserva a nombre de otra persona |
| Oficina Central | Alertas, nómina de descuentos, registro de transferencias (confirma la reserva), casas (retiro y reincorporación), tarifas (digitadas o por planilla Excel/CSV), bloqueos de fechas, temporadas altas (habilitar la postulación de verano o invierno) y sorteo de cada una, reserva a nombre de otra persona, dashboard y **Configuración** de las reglas de Bienestar (anticipación, reservas por mes, horarios, plazo para desistir, formas de pago, cuenta de transferencia y otras), cada cambio con fecha de vigencia y respaldo; las reservas ya hechas conservan las reglas del día en que se registraron |

**Sorteo de temporada alta:** la postulación de verano 2027 está abierta y la de invierno
2027 todavía no se habilita. Postule como afiliada en «Temporadas»; luego, como Oficina
Central, entre a «Temporadas»: ahí puede habilitar la postulación de invierno y usar
«Realizar sorteo» (en la maqueta se puede adelantar). Desde ahí también se registra un
desistimiento para ver cómo el cupo se ofrece a la lista de espera.

**Reiniciar datos de prueba**, en el pie de página, vuelve todo al estado inicial.

## Ingreso por el COIPO IAM

Desde el 02-12-2026 la maqueta se ingresa como lo hará el aplicativo: con la cuenta
institucional del **COIPO IAM**, el servicio de identidades de CONAF. Reemplaza el ingreso
anterior con RUT, nombre y código al correo. La fábrica lo pide para los funcionarios
(`capacidades/clave-unica/ARQUITECTURA.md` de `coipo_master_produccion`).

**El recorrido**

1. «Ingresar con COIPO IAM» lleva a la pantalla del IAM con la aplicación de origen
   (`client_id=reservas-casas-veraneo`), la dirección de vuelta (`/auth/callback`) y un `state`
   de un solo uso.
2. En el IAM la persona escribe su usuario institucional y su contraseña. El IAM vuelve a la
   aplicación con un `code` de un solo uso.
3. La aplicación valida el `state`, canjea el `code` y recibe los datos de la cuenta: `sub`,
   `username`, `email`, `role` y `region_id`. Abre la sesión en el inicio del perfil.

**Quién entra y con qué perfil** (`fuente/frontend/src/lib/ingreso.js`)

| La cuenta del IAM | Entra como |
|---|---|
| rol `encargado_regional` | encargada regional |
| rol `encargado_nacional` | Oficina Central |
| rol `mantenimiento_uia` | Mantenimiento UIA |
| sin rol, y la nómina dice que es personal de CONAF (afiliado/a activo/a, a plazo fijo o no afiliado/a) | solicitante: reserva y postula |
| cualquier otra | no entra: ve «Su cuenta no tiene acceso a esta aplicación» y se le orienta al encargado regional |

Cancelar en el IAM, una vuelta con un `state` ajeno o un `code` ya usado terminan sin sesión.

**Qué es simulado.** En la maqueta el IAM es una pantalla más de la propia página
(`fuente/frontend/src/datos/iam.js` y `src/paginas/iam/`), rotulada «Simulado en la maqueta»:
las cuentas son ficticias, todas con la contraseña `maqueta`, y no valida cuentas reales. Todo
ocurre en el navegador, sin seguridad real. En el aplicativo (`coipo_reserva_bienestar`) el
canje lo hace el backend (patrón BFF) contra el IAM real, y el token no llega al navegador.

**Pendiente con Luis Monsalve:** los nombres definitivos de los roles y del atributo
`region_id` se fijan al registrar la aplicación en el IAM (`prompts/15-registrar-en-el-iam.md`
de la fábrica). Detalle de la decisión en `fuente/docs/DECISIONES.md`, «Ingreso por el COIPO
IAM».

## Contenido del repositorio

- `insumos/`: problema, solución, rastro y entrega de la iniciativa CON001 según la
  metodología UIA del tramo previo a la fábrica (`00-PROBLEMA.md`, `01-SOLUCION.md`,
  `02-RASTRO.md`, `03-ENTREGA.md`).
- `manual-usuario.pdf`: manual de usuario por perfil, con capturas y diagramas de flujo.
- `index.html`: la maqueta completa en un solo archivo (código, estilos e imágenes
  incluidos). Se genera desde `fuente/` con `npm run build:pagina` (archivo
  `fuente/frontend/dist-pagina/github-pages/index.html`).
- `fuente/`: código fuente de la maqueta (React 19 + Vite + Tailwind 4, sin backend) y
  `fuente/docs/DECISIONES.md` con las decisiones y los pendientes con Bienestar.
- `.semilla`, `DEUDA.md` y `contexto/`: la alineación con `coipo_master_produccion` del
  02-12-2026. El repositorio no se sembró; declara solo el estándar de interfaz (tema claro y
  oscuro, foco visible, movimiento reducido). El detalle está en
  `fuente/docs/CUMPLIMIENTO-FABRICA.md`.

## Cómo actualizar la maqueta publicada

```powershell
cd fuente/frontend
npm install
npm run dev            # para trabajar: http://localhost:5173
npm run build:pagina   # genera la página única
copy dist-pagina\github-pages\index.html ..\..\index.html
copy public\manual-usuario.pdf ..\..\manual-usuario.pdf
```

Luego se hace commit y push a `main`; GitHub Pages publica en uno o dos minutos.

Norma de referencia: Reglamento General de Uso de Casas de Veraneo o Descanso (propuesta
de actualización, octubre 2026). Las decisiones de diseño están en
`fuente/docs/DECISIONES.md`.
