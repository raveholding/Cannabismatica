# Cannabismatica I+D · Sistema VB ONG (versión 3 · con nube)

Sistema de gestión (HTML5, sin instalación) de la **Fundación Cannabismatica Investigación y Desarrollo** (ONG de cannabis medicinal, Salta · Ley N.º 27.350 · REPROCANN).
Adelante está el **menú público** (REPROCANN, talleres, cursos, servicios, club, turnero); detrás de **Acceso del equipo** está el panel de gestión. Los datos viven en la nube (Supabase, región **São Paulo, Brasil**) y, cifrados, en cada equipo.

Sitio: https://raveholding.github.io/Cannabismatica/

## Novedades (2026-12-24) · Mejoras de Vincular Business
- `js/m-vbmejoras.js` (una capa: no cambia datos, permisos ni funciones): barra de arriba con los íconos y tamaños de todos los sistemas VB; menú lateral que se pliega solo, con «Dejar fijo» (por usuario y equipo); y **asistente ✨** escrito o por voz que consulta dispensas, donaciones, caja, stock, REPROCANN, solicitudes, membresías y equipo presente, según los permisos de cada usuario. Sólo lee; no muestra historias clínicas ni responde sobre dosis o tratamientos.
- Corrección: «Donaciones de hoy» del Inicio ya no suma las donaciones quitadas. En el celular, el botón redondo de Dispensa vuelve a mostrar su ícono.
- `clientes/medicinal-terps/`: logos que necesita `tools/build_cliente.py`.

## Novedades (2026-12-19) · Venta de otros rubros (parafernalia)

- **Rubros de venta** (Inventario → pestaña «Venta de otros rubros»): «Nuevo rubro de venta» (p. ej. **Parafernalia**) y «Nuevo producto» con **precio**, unidad, stock inicial, mínimo y código de barras opcional. Cada rubro tiene su **rubro financiero** en la caja (se crea «Venta · Parafernalia» o se elige uno). Si ya existe un rubro de insumos con ese nombre y **sin insumos**, se ofrece **«Convertir en rubro de venta»** (también desde la lista de rubros de insumos; queda en la auditoría).
- **En la Dispensa** los productos aparecen como tarjetas 🛍️ con filtro por rubro (también por código de barras). Se venden **como cualquier producto de mostrador**: **no piden paciente**, descuentan el stock y entran a **la misma caja** de la dispensa. **Los cobra quien dispensa** (permiso de Dispensa «operar», el mismo que para dispensar; no hace falta permiso de Caja). Como las donaciones, la venta entra sola a la caja abierta de ese equipo (o a la próxima que se abra), un ingreso por rubro. F12 «Cobrar venta» con medio, vuelto y ticket opcional.
- **Operación mixta** (cannabis + productos): F12 dispensa como siempre y el modal «Dispensación registrada» (etiqueta con QR, ticket) suma el botón **«Cobrar productos de venta»**; después de cobrar se vuelve a ese modal.
- **Anular venta** (Caja «editar», desde la caja abierta del equipo donde entró): devuelve el stock y la venta sale de la caja, como una donación anulada.
- **Stock rechazado por el servidor**: si dos equipos venden la última unidad a la vez, la nube rechaza la baja de stock del segundo; la venta queda marcada («Stock rechazado por el servidor», visible en la caja) y su anulación no devuelve ese stock. El cobro queda (el dinero se recibió).
- **Cierre por rubro**: Caja, Arqueo y cierre, detalle e impresión A4 del cierre y **«Ticket del cierre»** muestran Ingresos · Egresos · Neto por rubro (🌿 Dispensa · 🛍️ Parafernalia · otros). Las ventas no cuentan como donaciones con o sin Factura C. El sello del cierre no cambia.
- **Datos**: colección nueva **`ventas`** (como `aportes`: N.º `VT-…` con el contador por equipo, equipo, productos, total, medio, estado). Rubros y productos son `irubros`/`insumos` (`venta`, `rf`, `precio`, `codigo`); el stock de cada producto va en `movs` con la clave `VTA:<producto>` (el servidor controla que no quede negativo) y no sale en la trazabilidad ni en la exportación de movimientos de los lotes. Dinero en centavos; todo en la auditoría.
- **Servidor: falta instalar `supabase/10-venta-rubros.sql`** (lo aprueba el dueño). Crea la colección `ventas` (la escriben Dispensa y Caja), deja leer el catálogo a quien dispensa, exige Caja «editar» para anular o cambiar una venta y suma `ventas` a «Empezar de cero». Probado en un banco local con las funciones copiadas de la nube: `bash t/sql_venta_rubros_1219.sh`. Mientras no esté instalado, en la nube el cobro de ventas avisa y no abre (no se pierde nada); los productos ya se pueden cargar.
- Sin rubros de venta cargados todo funciona como antes. Archivos: `js/m-venta.js` (nuevo), `js/m-dispensa.js`, `js/m-gestion.js`, `js/app.js`, `js/m-sistema.js`, `js/m-nube.js`, `js/m-nube2.js`. Prueba: `t/e2e_venta_rubros_1219.py` (80 controles).

## Novedades (2026-12-13)

- **Una sola Dispensa (F1)**: se quitó «Registrar dispensación»; el botón de arriba, F1, la ficha del paciente y Dispensaciones abren la Dispensa (con el paciente si venís de su ficha). La Dispensa tiene **Indicación / posología** y **Observación**; F12 confirma como siempre. Después de dispensar se ofrece **Imprimir ticket (opcional)**.
- **Códigos de barras en los lotes** (como AlmacenRAVE): al crear un lote se escanea o se genera (EAN-13 interno); en Trazabilidad / Stock está la tarjeta «Códigos de barras» para imprimir etiquetas; en la Dispensa se escanea y el lote se agrega solo.
- **El equipo son los usuarios**: cada usuario creado (con su correo) tiene su legajo en Personal y fichaje; los que faltaban se cargan solos con «datos por completar».
- **Tablas que entran**: códigos, fechas, montos y cantidades en una línea, acciones de cada fila juntas (sólo ícono), letra y espacios más compactos en computadora.


- Diseño igual a la demo de ONG de Vincular Business: mismos íconos en todo el menú, barra de arriba con fichas (buscar Ctrl K, avisos, menú público y tema; en el celular ☰, buscar, avisos y tema), barra de abajo flotante (Dispensa · REPROCANN · Pacientes · Historia · Más) y pie del menú como AlmacenRAVE (usuario con «Cerrar sesión» y «Desarrollado por Vincular Business» con WhatsApp y Mi portal), siempre visible.
- Menú público a todo el ancho, botón de WhatsApp como el de la web de VB y una sola línea «Desarrollado por VINCULAR BUSINESS» (sin el cartel del desarrollador).


- Pantalla **Módulos** (Sistema → Módulos): prender y apagar cada módulo con interruptores, como en Vincular Business. No borra datos.
- Barra lateral y de arriba con el diseño VB: tarjeta del usuario abajo (iniciales, nombre, rol y salir), «Desarrollado por Vincular Business», nombre de la fundación arriba y acceso al menú público.
- **Fichaje del equipo con huella** (Personal y fichaje → Terminal): registrar la huella de cada empleado con su consentimiento y «Fichar con huella». El agente se instala una sola vez y arranca solo con Windows.
 · Esencia de Vincular Business y solicitudes al instante
Sin tocar datos ni quitar funciones (`js/m-vb.js`, más ajustes en `js/app.js` y `js/m-movil.js`):
- **Solicitudes del menú público al instante**: el sistema revisa la nube cada 20 s aunque esté minimizado o en otra pestaña, y apenas se vuelve a la pestaña. Antes sólo revisaba con la pestaña a la vista, por eso una solicitud podía tardar 40 minutos en aparecer.
- **Aviso como el de las transferencias de VB**: en pantalla, con sonido, en voz alta y con notificación del navegador. Se configura (y se prueba) en Solicitudes.
- **Historial de dispensas como auditoría**: hora, legajo, donación y medio, quién dispensó, cómo se identificó al paciente (huella o búsqueda) y el detalle completo de cada dispensa (trazabilidad y auditoría). Filtro por usuario.
- **Resumen**: fila «¿Qué querés hacer?» y la fila «Hoy» (donaciones frente a ayer, dispensado, equipo presente y solicitudes), según los permisos de cada usuario.
- **Menú con los íconos de VB** y barra lateral clara en el tema claro (el oscuro queda igual). Paleta de la marca.
- **Celular**: barra de abajo Dispensa · REPROCANN · Pacientes · Historia clínica (Solicitudes) · Más.

## Novedades (2026-12-05, 3.ª parte) · Celular más simple, como el Sistema VB
Sólo cambia en pantallas de menos de 900 px (en la computadora todo queda igual) (`js/m-movil.js`):
- **Barra de abajo fija con 5 botones**: Inicio · Dispensa · Pacientes · Caja · **Más**. Antes era una tira de 25 pantallas para deslizar. «Más» abre todas las pantallas ordenadas por sección, con sus permisos y avisos.
- **Tablas como tarjetas**: cada fila es una tarjeta con sus datos (sin deslizar de costado); tocar la tarjeta abre lo mismo que antes. Las planillas con muchos campos para completar quedan como estaban.
- **Indicadores de a dos por fila**, **ayudas largas plegadas** (se tocan para leer completas) y sin el botón de búsqueda repetido arriba. «Registrar dispensación» sigue flotando, ahora por encima de la barra.
- Corrección: en la Dispensa, la grilla «Más dispensados» quedaba fija al bajar la pantalla y tapaba los lotes.
- Prueba nueva: `t/e2e_movil_1205.py` (17 controles).

## Novedades (2026-12-05, 2.ª parte) · La huella en todos los trámites y el Inicio respeta los permisos
- **Huella en cada visita** (con el lector activo): botón **«☝ Huella»** en la barra de arriba (o **Alt + H**) que identifica al paciente y abre su legajo, desde donde se hace cualquier trámite (dispensa, donación, REPROCANN, documentos, sellos, cupones…). En el Inicio, «Identificar con huella» junto al buscador. Todo campo «Paciente» de una ventana o formulario suma «☝ Identificar con huella» para completarlo. La dispensa conserva su botón (sin duplicar) y la pantalla Dispensa también lo tiene. Si la huella no está en un legajo, se sigue buscando por nombre, legajo o documento. Cada identificación queda en la auditoría (`js/m-huella2.js`).
- **Corrección:** el **resumen del Inicio** (pacientes, dispensaciones del mes, donaciones del mes, REPROCANN de la ONG, gráfico de 14 días y últimas dispensaciones) se mostraba a cualquier rol aunque no tuviera permiso de **Dashboard**. Ahora sólo lo ve quien tiene ese permiso, el importe donado sólo quien tiene permiso de **Donaciones**, y las alertas de stock sólo quien ve **Trazabilidad / Stock**. Sin permiso, el Inicio queda con el buscador de pacientes y las alertas.
- Prueba nueva: `t/e2e_huella_tramites_1205.py` (15 controles).

## Novedades (2026-12-05) · Dispensa con el facturador del Sistema VB, menú ordenado y promociones con deshacer y eliminar
- **Dispensa** (pantalla nueva, segunda del menú): atajos **F1–F12** (medios de donación, Promociones, borrar operación, paciente, cantidad, quitar renglón, buscar y **F12 dispensar**), «⚡ Más dispensados», tarjetas por lote con stock y aporte sugerido, combos de un toque en cada renglón (los que estén cargados en Promociones, p. ej. 10 + 1 y 20 + 2), «☝ Identificar con huella» y barra inferior en el celular. **F12 abre la confirmación de siempre ya completa**: se siguen validando REPROCANN, tope mensual, stock, donación, Factura C y etiqueta con QR. «Registrar dispensación (F1)» y la lista de dispensas (ahora «Historial de dispensas») quedan como estaban.
- **Promociones**: además de crear, editar, pausar y archivar, ahora se pueden **eliminar** (quedan guardadas y se **recuperan** desde «Eliminadas») y **deshacer** el último cambio de cada una (edición, pausa, archivo, eliminación o recuperación). Todo queda en la auditoría; las donaciones viejas conservan el nombre con que se aplicaron.
- **Menú ordenado por secciones** (sin quitar pantallas ni cambiar direcciones ni permisos): Pacientes · Donaciones y caja · Producción y stock · Equipo · Comunidad · Reportes · Sistema (`js/m-orden.js`).
- **Apariencia** en Configuración → Sistema y apariencia: tema con interruptores y **tamaño de letra** Pequeña / Mediana / Grande (por equipo). El botón de tema de arriba sigue cambiando con un toque.
- La caja no se tocó. Prueba nueva: `t/e2e_dispensa_1205.py` (31 controles); el resto de las pruebas sigue igual.

## Novedades (2026-11-21) · Promociones a medida y lector de huellas en el legajo
- **Promociones de la dispensa** (Dispensaciones → «Promociones»): la administración crea, edita, pausa y archiva promociones. Tipos: *cada N, M sin aporte* (la 5+1 de siempre), *porcentaje*, *aporte especial por unidad* y *monto fijo*; condiciones opcionales: cantidad mínima, preparados, genéticas/lotes, vigencia y días de la semana. Al dispensar se aplica sola la que más descuenta (nunca se suman dos); en cada producto se puede elegir otra o «Sin promoción», y el descuento se puede cambiar a mano. La donación guarda qué promoción se aplicó. Mientras no se cargue ninguna, rige la 5+1. En la nube, sólo un administrador puede escribirlas (`supabase/09-promos.sql`, validado en el servidor). Prueba: `t/e2e_promos_1121.py`.
- **Lector de huellas ZKTeco ZK9500** (y ZK4500, SLK20R, Live20R) en cada legajo, **apagado por defecto** (Periféricos → Lector de huellas; se activa confirmando la revisión legal). El navegador no puede manejar un lector USB: en la PC del lector corre el **agente local** `descargas/vbong-huellas.exe` (código en `tools/agente-huellas`, Go, usa la DLL oficial `libzkfp.dll` del software de ZKTeco), que escucha sólo en `127.0.0.1:52181`, se reconoce solo al enchufar el lector, se empareja una vez con un código que aparece en la PC y firma cada pedido y respuesta (HMAC-SHA256). Registro con **consentimiento** y 3 lecturas; la misma huella no se acepta en dos legajos; **identificación en la dispensa** («☝ Identificar con huella»); quitar la huella (revocación). El legajo guarda sólo referencia, hash, dedo, fecha, equipo y consentimiento; la plantilla queda **cifrada con DPAPI** en la PC del lector (nunca la imagen). Sin agente o sin lector se sigue buscando por nombre, legajo o documento. Prueba con agente simulado: `t/e2e_huella_1121.py`. **Pendiente: prueba física con el ZK9500 real y revisión legal de la ONG.** Límite: las huellas quedan en la PC donde se registraron (si hay dos PC con lector, se registra en cada una).

## Novedades (2026-11-13) · Instalar el sistema (sólo equipo)
- Botón **«Instalar el sistema»** para quienes usan el panel: en el menú lateral, un aviso que se puede cerrar en Inicio y una tarjeta en Configuración → Sistema y apariencia.
- Queda como app (ícono propio, ventana sin barra del navegador) y abre directo en el ingreso del equipo (`manifest.webmanifest`, íconos 192/512).
- **No se ofrece a pacientes**: en el menú público no aparece y se bloquea el cartel automático del navegador.
- Chrome/Edge/Android usan el instalador del navegador; iPhone/iPad muestran los pasos (Compartir → Agregar a inicio). Prueba: `t/e2e_instalar_1113.py`.

## Novedades (2026-11-12) · Formularios de Google del sistema anterior → sistema
- Caso real: un paciente completó el «Formulario de Ingreso» de Google (el de AppSheet, que sigue publicado) y no aparecía: esas respuestas van a la planilla de Google de la ONG, que el sistema no leía. Desde el 07/11 había 8 personas en esa situación.
- **Solicitudes → Formularios de Google:** un administrador elige una vez la planilla de respuestas con el selector de Google (cuenta de la ONG conectada). El servidor la **lee** (nunca escribe) y el sistema, cada 10 minutos mientras alguien del equipo lo tenga abierto o con «Traer respuestas ahora»: crea los pacientes nuevos como **solicitud pendiente de verificar** (legajo único, campana y bandeja), no pisa a quien ya tenía ficha (sólo completa datos vacíos) y agrega los **seguimientos médicos** a la ficha. Idempotente; sólo respuestas desde la fecha elegida (por defecto 01/11/2026).
- Función de servidor `drive-legajos`: acción `formularios` (admin, supervisor, mostrador). Pruebas: `node t/drive-oauth.test.ts`, `t/e2e_gform_1112.py`.

## Novedades (2026-11-12) · Portero digital integrado y Editar · agregar · borrar
- **Portero digital:** retirado el 24/12/2026. Se ofrece aparte, dentro del sistema de seguridad integral.
- **Editar · agregar · borrar:** genéticas de un espacio, ciclos de cultivo (editar datos y borrar), lotes (editar nombre, quimiotipo y mínimo; borrar), cupones (editar y borrar) e ítems, frases y fechas del menú público. Borrar = baja con motivo, auditada y **restaurable**; se bloquea con explicación cuando rompería la trazabilidad (lote con dispensaciones, ciclo con registros o lotes, genética con lotes cosechados, leyendas legales obligatorias). Prueba: `t/e2e_crud_1112.py`.
- **Tema oscuro** también cuando el almacenamiento del dominio está lleno (se guarda en una cookie propia).

## Novedades (2026-11-12) · Diseño V27 y Configuración dinámica (como la demo Di Parma)
- **Menú lateral por secciones plegables** (Gestión · Comunidad · Sistema), recordadas en cada equipo; la sección de la pantalla abierta siempre queda desplegada y, plegada, muestra la suma de sus avisos.
- **Avisos en cada entrada del menú** (REPROCANN, stock, caja, RR. HH., solicitudes) y **campana** en la barra con el total; la lista se abre al tocarla (Esc o tocar afuera la cierra).
- **Botón principal «Registrar dispensación» [F1]** arriba del menú (flotante en el celular); desde la ficha abre la dispensación de ese paciente. Respeta los permisos del rol.
- **Configuración dinámica:** buscador «¿Qué querés cambiar?» (tecla /), índice por secciones (La fundación · Dispensa y REPROCANN · Donaciones y facturación · Sistema y apariencia), tarjetas plegables con resumen, «Sin guardar» y barra de Guardar fija, la validación abre la sección del campo con error, atajos a los otros ajustes. No se cambió ningún ajuste ni su guardado.
- **Menú público:** doble clic (o doble toque) sobre el logo abre el acceso del equipo (se apaga con «Acceso oculto» en Menú público → Compartir y acceso). Los enlaces del encabezado ya no quedan debajo del logo.

## Novedades (2026-11-12) · Dispensa con varios productos y REPROCANN desde los documentos
- **Dispensa con 1 o varios productos** («Agregar otro producto», hasta 8): cada producto con su aporte sugerido, su 5+1 y su subtotal; una sola donación, un solo cambio y un solo comprobante. Stock controlado por lote; una etiqueta por producto.
- **Ficha del paciente:** «Carpeta del legajo» y «Documentos y escaneos» quedan al final.
- **REPROCANN desde los documentos del legajo:** REPROCANN → «Completar desde los documentos» (vista previa antes de aplicar). La fecha sale del nombre del documento («activo 2029/03» → 31/03/2029; sólo el año → 31/12); sin fecha queda «Válido · falta fecha». Todo queda «a verificar» hasta que alguien guarde la fecha real; auditoría e historial por paciente.
- **Acceso a la carpeta** en la tarjeta y el formulario del REPROCANN: documentos con «Abrir», «Abrir carpeta del legajo», «Usar esta fecha». Al subir un REPROCANN se pide el vencimiento.

## Novedades (2026-11-11) · Etapas 2 a 4: cultivo por genética, RR. HH. y diseño
- **Cultivo** (`js/m-cultivo2.js`): varias genéticas por sala con trazabilidad propia: «Cosecha → lote» por genética (también en partes), «Genética de un lote» en Trazabilidad / Stock, la dispensación guarda `gen`/`genVar`, «Ver trazabilidad» (sala → genética → lotes → dispensaciones → legajo, CSV). Los registros diarios pueden indicar la genética.
- **RR. HH.** (`js/m-rrhh.js`): permiso nuevo `rrhh`; legajos con jornada, contacto y vacaciones (staff) y datos privados aparte (colección `rhpriv`: CUIL, remuneración, documentos con vencimiento); fichaje con PIN en **modo kiosco** (`#/kiosco`, hash + bloqueo), QR con cámara, NFC real vinculado por número, celular con geocerca (guarda sólo la distancia); carnets firmados con secreto de la fundación; calendario; **pedidos** (colección `rhsol`) con 1 o 2 niveles de aprobación y saldo de vacaciones; **liquidación interna** (colección `rhliq`, versiones selladas) con horas extra, tardanzas, ausencias, adelantos y deducciones configurables [VERIFICAR con el contador]; **Mi portal**.
- **Diseño** (`js/m-ux.js`, `css/ux.css`): tema Claro · Oscuro · Sistema por equipo (sin elección queda claro), «Gestión de caja» con pestañas, buscador **Ctrl + K** tolerante a errores, avisos en la barra, mini gráficos de 14 días, tablas ordenables, transiciones.
- Servidor: `supabase/08-rrhh.sql` (colecciones rhpriv, rhsol, rhliq y permiso rrhh; instalado el 2026-11-11). Pruebas: `t/e2e_cultivo_gen_1111.py` (30), `t/e2e_rrhh_1111.py` (61), `t/e2e_ux_1111.py` (33).

## Novedades (2026-11-11) · Etapa 1: aporte sugerido, 5+1, cambio y caja v2
- **Dispensación**: aporte sugerido por unidad en cada lote (Trazabilidad / Stock → «Aporte sugerido»; un lote nuevo hereda el de la misma genética). Subtotal, descuento **5+1** (cada 5, 1 sin aporte) y total se calculan solos y se pueden cambiar: la donación sigue siendo voluntaria.
- **Recibido y cambio** (dispensación y donación suelta; efectivo, transferencia de más o parte en efectivo de un pago mixto): en la caja entra lo recibido y sale «Cambio entregado» en efectivo.
- **Caja v2** (`js/m-caja2.js`): caja principal opcional, **traspasos** entre cajas (colección `ctransf`, sólo se agregan; se corrigen con traspaso inverso; no son ingresos ni egresos), consolidado de cajas abiertas (pantalla «Cajas y traspasos»), **corte X** (colección `cortesx`) y número **Z** dentro del sello del cierre (los cierres viejos siguen íntegros).
- **Impresora térmica directa** (`js/m-ticket.js`, Periféricos y ticket): USB / serie / Bluetooth, PC850, corte parcial/total, cajón por pin 2/5. Pendiente de prueba física.
- Corregido: la hora de los movimientos de caja mostraba «p. m.» (ahora `CM.fmtHora`).
- Servidor: `supabase/07-caja-traspasos-cortes.sql` (instalado el 2026-11-11). Pruebas: `t/e2e_caja2_1111.py` (75).

## Novedades (2026-11-10) · Empezar de cero conservando pacientes
- **Configuración → Empezar de cero** ofrece dos modos. Por defecto **«Conservar los pacientes, sus legajos y documentos»**: quedan las fichas (datos, historia clínica, REPROCANN, consentimiento, N.º de socio), los documentos del legajo (`legDocs`: consentimiento informado, REPROCANN, escaneos y accesos a Drive del sistema anterior), los seguimientos y las historias clínicas del menú todavía sin revisar. Se retira lo demás: lotes, stock, dispensaciones, donaciones, comprobantes, cajas, sellos, cupones, membresías, inventario, cultivo, tareas, personal, turnos y altas al club pendientes. «Borrar todo» sigue existiendo.
- Servidor: `supabase/06-empezar-de-cero-conservando-pacientes.sql` (función `sync_vaciar_conservar`). Antes de retirar copia todo a `respaldo_registros` (sólo visible desde el SQL Editor). Sin esta actualización instalada el botón avisa y **no borra nada**.
- Pruebas: `supabase/tests/06-pruebas-conservar.sql` (17), `t/e2e_cero_conservar.py` (20, también con `PAGINA=index.html`).

## Novedades (2026-11-08, tarde)
- **Clave olvidada:** se pide a la administración del sistema (Usuarios y permisos → Clave temporal), no al soporte del desarrollador.
- **Donaciones:** la administración puede editar (medio, importe, mixto, con motivo) y quitar/restaurar donaciones; el servidor lo exige (`04-donaciones-admin.sql`). Las 38 donaciones de noviembre migradas de AppSheet quedaron «Quitadas» para volver a cargarlas con el medio correcto (respaldo en `respaldo_aportes_20261108`).
- **Caja:** «Ver» en cada movimiento abre el detalle de la operación (donación y sus medios, dispensación vinculada, correcciones y auditoría), también en cajas cerradas. El contraasiento queda vinculado al original. En la nube la donación mixta entra a la caja un movimiento por medio.
- **Tarjeta del Club** (portado de Vincular Business 1.0): N.º de socio, tarjeta en el celular (`#/mitarjeta`) con QR y código de 4 cifras que cambian cada 2 minutos (un solo uso) y sellos que se actualizan solos (`05-club-tarjeta.sql`, `pub_club_estado`); enlace personal por WhatsApp; reemitir (invalida la anterior) y baja. La tarjeta vieja (firma fija) ya no se acepta.
- **Documentos del sistema anterior (AppSheet):** en Pacientes, la administración abre el selector oficial de Google, elige los archivos de «Documentos_Files_» y el sistema crea un acceso directo en la carpeta de cada legajo (los originales no se mueven). Funciones `picker` y `vincular` en `drive-legajos` (desplegada v5). Google Cloud configurado el 2026-11-08: Picker API habilitada, clave de API «Selector Picker - sistema ONG» restringida a Picker API y a `https://raveholding.github.io/*`, origen JavaScript autorizado en el cliente OAuth, y secretos `GOOGLE_PICKER_API_KEY` y `GOOGLE_PROJECT_NUMBER` cargados en Supabase (verificados por su huella SHA-256).
- Pruebas: `t/e2e_donaciones_1108.py` (16), `t/e2e_club_caja_1108.py` (28), `t/e2e_anteriores.py` (9), `t/drive-oauth.test.ts` (16).

## Novedades (2026-11-08) · Ajustes pedidos por la fundación

- **Membresías**: el campo Paciente lista a los pacientes cargados mientras se escribe (tocar = elegir). **Planes** editables («Plan de Salud», «Consulta Médica» u otros): sólo el administrador, o quien tenga nivel *admin* en Fidelización, puede crearlos, modificarlos o archivarlos (también lo exige el servidor). Al confirmar el pago se carga el importe recibido.
- **Cultivo**: el nombre del espacio (Sala 1, Sala 2, Carpa…) en negrita y el código más chico; **genéticas por espacio** (variedad, tipo, cantidad de plantas, estado y observaciones, con historial de cambios); fases nuevas después de Floración: **Stretching, Engorde, Maduración y Lavado de raíces (washing)**.
- **Dispensación**: el **origen de cultivo sale del lote** (el lote guarda su ciclo; ya no se elige a mano). Botón «Ciclo de un lote» en Trazabilidad / Stock para asignarlo a los lotes existentes.
- **Donación mixta** (varios medios que suman el total) y medios **tarjeta de débito / crédito**. La caja recibe una línea por medio: sólo el efectivo entra al arqueo.
- **Trazabilidad / Stock**: nuevo nombre, el stock por lote va primero y muestra el ciclo de origen.
- **Inicio** sin datos ni números de ejemplo; las donaciones del mes separan lo cargado en el sistema de lo importado del sistema anterior.
- **Tareas**: el responsable se elige entre todo el equipo (personal + usuarios del sistema).
- **Domicilio de cultivo** del paciente (Autocultivo / Cultiva la ONG / A completar) en REPROCANN y en la ficha.
- Con la nube activa ya no se ofrece la **Factura C simulada** (sólo existe en la demo).
- Servidor: `supabase/03-planes-y-equipo.sql` (aplicado). Prueba: `t/e2e_ajustes_1108.py` (56 verificaciones, modo local con datos ficticios).

## Novedades (2026-10-23) · Menú público con los bloques unificados de Sistema VB

- **Tarjeta del Club de ejemplo** («Así se ve tu tarjeta»), con la meta de sellos y el beneficio que se configuran en *Menú público → Club y altas*. Dice «ejemplo»: no es la tarjeta de nadie.
- **Dónde estamos**: mapa de Google dentro del menú (se puede apagar), dirección, WhatsApp, correo y botón «Cómo llegar».
- **Reseñas**: botones «Dejar mi reseña» y «Ver reseñas» con los enlaces que cargue la fundación (sólo https). Nunca se muestran reseñas inventadas.
- **Redes**: grilla con ícono, nombre y usuario de cada red activa.
- **Información legal** (pestaña nueva): privacidad y datos de salud, historia clínica y REPROCANN, donaciones, Club, Wi-Fi y arrepentimiento, editables. Son plantillas: **confirmarlas con el asesor legal** [VERIFICAR].
- **Botón de arrepentimiento**: incluido pero **apagado por defecto** (organización sin fines de lucro). Al encenderlo abre WhatsApp con el pedido redactado.
- Todo pasa por borrador → publicar, como el resto del menú. Prueba: `t/e2e_pubext.py` (22 verificaciones, sin tocar la nube).

## Novedades (2026-10-22)
- **Ficha del paciente: una sola carpeta por legajo** (se abre directo) y **Documentos y escaneos**: subir PDF o fotos, o escanear con la cámara del celular. Cada archivo va a la carpeta del legajo con nombre único (legajo, tipo, fecha, versión y huella SHA-256), nunca reemplaza uno anterior y queda registrado quién lo subió y cuándo. El registro se sincroniza entre equipos (colección `legDocs`).
- **Google Drive**: por ahora la conexión es manual (Client ID OAuth de la ONG, el permiso dura la sesión del equipo). Si Drive no está conectado, el archivo queda guardado **en ese equipo** como «pendiente de subir» y se sube solo al conectar. Pendiente: cuenta de servicio de la ONG para que las carpetas y subidas sean automáticas.

## Cómo se usa (primera vez)

1. Abrí el sitio → **Acceso del equipo** (o tocá 5 veces el logo, o `#/acceso`).
2. Como el sistema está vacío, aparece **Primera configuración**: con el **código de configuración** que entrega Rave Holding (se usa una sola vez) se crea la cuenta de administración (correo + clave de al menos 8 caracteres con letras y números).
3. Desde **Usuarios y permisos** el administrador da de alta a su equipo (supervisor, mostrador, operador). Cada persona recibe una clave temporal y **debe elegir una propia** al entrar. Editando al usuario y desmarcando **Activo**, la persona queda afuera en todos los equipos en la próxima sincronización (hasta 15 s).
4. Cada computadora o celular que entra queda registrado como un **equipo** con su propio número de caja (la caja de cada equipo es independiente).

Sin conexión sigue funcionando (hasta 7 días desde la última conexión) y sube lo pendiente al reconectar. La clave nunca se guarda: de ella se deriva la llave que cifra la base de cada equipo.

## Qué incluye

| Módulo | Qué hace |
|---|---|
| **Búsqueda por documento / ficha del paciente** | Buscador global; ingreso breve; Historia clínica / Solicitud REPROCANN; dispensaciones, donaciones, seguimientos y accesos a Drive. |
| **REPROCANN** | Estado de la ONG y vigencia de cada paciente con alertas. |
| **Dispensaciones y trazabilidad** | Lotes con stock por movimientos (nunca negativo, ni con dos equipos vendiendo a la vez), anulación con motivo, etiqueta con QR, planilla de cultivo, CSV. |
| **Donaciones voluntarias y Factura C** | Factura C **simulada** (sin validez fiscal, sin ARCA). |
| **Caja · Arqueo · Cajas cerradas** | Rubro financiero obligatorio, arqueo, cierre sellado (SHA-256) y congelado en el servidor, historial, ficha A4. |
| **Inventario · Fidelización · Personal · Tareas · Dashboard** | Ver pantallas; todo sincronizado entre equipos. |
| **Menú público** | Se edita en Administración → Menú público (borrador → publicación con versiones). El público lo lee sin iniciar sesión. Los formularios públicos (Historia clínica, turnero, club) llegan al servidor y el equipo los incorpora al sincronizar. |
| **Importar / Exportar · Auditoría · Nube** | Importación CSV/XLSX con modo prueba; auditoría con cadena de hashes por equipo más registro propio del servidor (usuarios, claves, permisos); respaldo cifrado descargable. |

## Seguridad (qué hay y qué no)

- **Contraseñas**: las gestiona Supabase Auth (hash lento). No hay claves en el código ni claves compartidas. Mínimo 8 caracteres con letras y números (cliente, servidor y Auth). Bloqueo temporal tras 5 intentos fallidos. Cierre de sesión por inactividad (15 min). Registro de nuevas cuentas desactivado en Supabase: sólo el administrador crea usuarios.
- **Datos en el equipo**: AES-256-GCM, llave derivada con PBKDF2-SHA256 (200.000 iteraciones) de la clave de la persona; en `localStorage` no se guarda ningún dato personal, clave ni token (el menú público cacheado no contiene datos de pacientes).
- **Servidor**: RLS en todas las tablas; los navegadores no escriben tablas, sólo llaman funciones (`sync_push`, etc.) que validan rol, permisos por módulo, colecciones permitidas, stock no negativo, cajas cerradas congeladas y auditoría sólo-agregar. El público anónimo sólo puede leer el menú publicado y enviar solicitudes (con límite de uso y nonce de un solo uso).
- **Roles**: los permisos se aplican en el servidor; la interfaz sólo oculta lo que no corresponde. Un mostrador no puede crear usuarios, cambiar permisos ni modificar ajustes aunque lo intente por consola (probado).
- **Página**: CSP estricta (`connect-src` sólo al proyecto de Supabase y a Google), sin scripts de terceros. Los encabezados HTTP (HSTS, X-Frame-Options) los manda GitHub Pages; no se pueden personalizar.
- **Sin contraseña no hay datos**: si se pierden todas las claves de administración, `supabase/` incluye `soporte_restablecer_clave` (sólo desde el SQL Editor, por Rave Holding tras verificar la identidad del titular).

## Pruebas realizadas

- Servidor: `supabase/tests/02-pruebas-servidor.sql` → 49/49 (RLS, roles, stock, cierres congelados, auditoría, público, límites).
- Cliente contra un servidor simulado (flujos reales en navegador): alta inicial, ingreso, clave errónea y bloqueo, cifrado en reposo, ingreso sin conexión, sincronización entre dos equipos, ids y cajas sin colisión, stock concurrente (el rechazado se revierte y se avisa), usuarios y roles creados por pantalla, escrituras prohibidas rechazadas y restauradas, baja de usuario que cierra su sesión, cambio obligatorio de clave, formularios públicos de punta a punta con idempotencia, "Empezar de cero" que se propaga, cierre de caja congelado, cierre por inactividad.
- Regresión de las funciones de la versión 2 (suites 2, 3, 4, 6 y 7: 38 + 31 + 41 + 41 + 79 controles) en modo local.
- En vivo (producción, sin credenciales): el sitio carga, el servidor responde, el sistema vacío ofrece la primera configuración, el acceso anónimo a las tablas está denegado y el registro de cuentas está deshabilitado.

## Límites conocidos (decirle al cliente)

- Dos personas que editan **el mismo registro** a la vez: gana la última guardada (no hay fusión de campos).
- Una caja que quedó abierta en un equipo perdido no la puede cerrar otro equipo; hay que resolverla con soporte.
- Deshacer una importación y restaurar un respaldo sobre datos de la nube están desactivados con la nube activa (el respaldo cifrado se descarga y verifica).
- Los datos locales de alguien a quien se le quitó el acceso siguen cifrados en su equipo hasta que borre los datos del navegador.
- Plan gratuito de Supabase: las copias de seguridad automáticas diarias dependen del plan **[VERIFICAR en supabase.com/pricing]**; el proyecto puede pausarse por inactividad. Para producción real conviene un plan con respaldos.
- El texto del menú (precios, textos, leyendas, preguntas frecuentes) es **contenido inicial para que el dueño lo revise**. La normativa (vigencias REPROCANN, exención de la ONG, consentimiento, datos de salud, datos de menores) **[VERIFICAR con asesor legal y fuentes oficiales]**.
- **Factura C simulada**: el CAE real requiere certificado digital y servicios de ARCA **[VERIFICAR en arca.gob.ar]**. Google Drive probado sólo con Google simulado: falta una cuenta real. Pagos, correo, WhatsApp automático, biometría e impresoras no están conectados (la pantalla lo dice).
- La contraseña de la red Wi-Fi de invitados, si se activa el bloque, se publica en el menú público (por diseño: es para clientes).

## Estructura

```
index.html        pantalla principal (CSP)
css/              estilos
js/config.js      URL y clave publicable de Supabase (no hay secretos en el repo)
js/core.js ext.js app.js ui.js m-*.js ident.js   núcleo y módulos
js/m-nube.js      cliente de la nube: cifrado local, sincronización, sesión, formularios públicos
js/m-nube2.js     ingreso, usuarios, permisos, cambio de clave, respaldo, caja por equipo
supabase/01-esquema.sql             esquema, RLS y funciones (idempotente)
supabase/tests/02-pruebas-servidor.sql   pruebas del servidor
supabase/90-reiniciar-para-entrega.sql   borra TODO y genera un código de configuración nuevo
docs/Sistema-VB-ONG.md              prompt maestro para ONG
```

Para reinstalar en otro proyecto de Supabase: crear el proyecto, pegar `01-esquema.sql` en el SQL Editor, correr `90-reiniciar-para-entrega.sql` (muestra el código de configuración), poner la URL y la clave publicable en `js/config.js`, desactivar "Allow new users to sign up" y fijar la clave mínima en 8 con letras y números.

Desarrollado por **VINCULAR BUSINESS** · «Tu idea, en buenas manos.» · WhatsApp (387) 4484132

## Legajo completo (carpeta + hoja + formularios)
- Cada paciente nuevo (formulario público, alta del club, historia clínica o ingreso breve) nace con un **legajo único**.
- Con el **Drive de la ONG conectado** (Client ID de Google cargado y un administrador que autoriza el acceso), el sistema crea solo la carpeta `Legajos/{legajo}_{DNI}` y la fila del legajo en la hoja **«Legajos · {ONG}»** (se crea sola, una fila por legajo, sin duplicar).
- Google obliga a que una persona de la ONG autorice el acceso desde el navegador: si nadie lo hizo, los legajos quedan **pendientes** y se procesan todos con un botón en *Pacientes*.
- La hoja guarda sólo identificación, estado de los formularios («Completo / Sin completar», con lo que falta) y el enlace a la carpeta. **No se copian datos clínicos.**
- En *Pacientes* se puede filtrar por «Formularios sin completar» y «Sin carpeta en Drive»; cada ficha muestra el estado de sus formularios.
- Pendiente: creación 100 % sin intervención (sin que nadie abra el sistema) requiere una cuenta de servicio de Google y un proceso en el servidor.

## Carga más rápida (2026-11-08)
- `index.html` ahora se **genera** con `python3 tools/build.py` a partir de `dev.html` (la fuente, un archivo por módulo): un solo JS minificado (`js/app.min.js`, 25 archivos → 1, ~190 KB comprimido) y un solo CSS (`css/app.min.css`), con el nombre versionado por su contenido. **Editar siempre `dev.html` y los módulos de `js/`, y volver a correr el armado antes de publicar.**
- `sw.js` (service worker, sólo en el sitio publicado): la segunda vez el sistema abre desde el equipo; la página y `config.js` se piden primero a la red (si tarda más de 4 s se usa lo guardado); nunca toca pedidos a Supabase ni a Google.
- Pruebas: las de módulos usan `dev.html`; `t/_bundle_smoke.py` (55) prueba el armado y `t/_sw_check.py` el service worker (también sin red).

## Asistente de Vincular Business (25/12/2026)
- Mismo asistente que Almacén RAVE (núcleo y cambio de precios compartidos): pestañas «Hablar» y «Avisos», voz con Alt + V mantenido o 🎤, y cambio de aportes y precios con confirmación y registro en la auditoría.
- Respeta los permisos de cada usuario, no muestra historias clínicas, no da indicaciones de dosis y los avisos no nombran pacientes. Las respuestas se arman en el equipo; el micrófono usa el servicio de voz del navegador.
- Se genera con `python3 <AlmacenRAVE>/tools/ong/armar.py js/m-asistente.js` y después `python3 tools/build.py`. Los datos se conectan en `js/m-vbmejoras.js`. Prueba: `t/e2e_asistente_1225.py`.

## Control de caja (25/12/2026)
- **Quien no puede cerrar la caja** no ve lo esperado y tiene «🧮 Contar la caja» en Gestión de caja: cuenta billetes, tarjetas y transferencias. Si no coincide cuenta una vez más, sin que se le diga cuánto falta. No cierra la caja: el cierre se hace como siempre.
- **Quien puede cerrarla** tiene «🔎 Control de caja»: operaciones sin terminar por persona (productos quitados, cantidades bajadas, dispensas borradas o en pausa descartadas), conteos contra lo esperado y pérdidas del mes.
- Todo queda en la auditoría («Control: …»); no se modifica ningún dato anterior. El conteo a ciegas se apaga con un botón en la misma pantalla (permiso de Configuración).
- Se genera desde `AlmacenRAVE/tools/control` (`actualizar.sh`).
- Prueba: `python3 t/e2e_control_1225.py`.

## Cartel «Algunos cambios no se guardaron en la nube» (25/12/2026)
- Causa: el equipo de quien no tiene permiso de Menú intentaba subir el borrador del menú en cada sincronización (15 s). No se perdía nada: ese borrador no era suyo.
- Ahora los registros únicos (configuración, organización, menú) se envían sólo con permiso. Un rechazo verdadero avisa una vez y la auditoría dice qué registro fue y por qué. Prueba: `python3 t/e2e_nube_permisos_1225.py`.

## Funciones de Vincular Business 1.0 (29/12/2026) · encendidas en Medicinal Terps, apagadas acá
- `js/m-extras.js`: calendario (Alt + A), consultar aporte y stock sin cargar (Alt + P), motivo si la dispensa entera queda sin entregar, Informes, avisos y sonidos del equipo y versión 1.0 en Configuración. Los recordatorios son tareas con fecha: sin SQL nuevo.
- **En Cannabismática no se ven**: se activan sólo en las copias de `tools/build_cliente.py`. El sistema publicado (`index.html`, `js/app.min.js`) no se volvió a armar.
- Se genera con `AlmacenRAVE/tools/ong/armar-extras.py ong js/m-extras.js`. Prueba: `RAIZ_ONG=../medicinal-terps/equipo INI='#/acceso' python3 t/e2e_extras_1229.py`.
