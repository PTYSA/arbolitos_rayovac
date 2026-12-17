# Fotos del arbolito Rayovac

Página web (GitHub Pages) para que los repositores suban las fotos del lado de pilas y el lado de focos/linternas del arbolito por punto de venta, con un autocontrol de carga y planograma, y una página de revisión para supervisores.

Flujo del repositor: nombre → código del cliente (se completan los datos) → **Confirmar datos** → fotos del lado pilas, lado focos/linternas y otras fotos → **autocontrol por lado** (carga completa, ganchos vacíos y cuántos, productos faltantes elegidos de la lista de ese lado, respeta el planograma, con botón para ver el planograma) → Enviar. No deja enviar sin responder el autocontrol.

## Configurar
1. Creá una planilla de Google nueva → Extensiones → Apps Script → pegá `apps-script/Code.gs` (y, si querés probar la IA, `apps-script/PrefiltroIA.gs` como segundo archivo).
2. Implementar → Nueva implementación → Aplicación web → "Ejecutar como: yo", "Acceso: cualquier persona" → copiá la URL `/exec`.
3. Pegala en `config.js` (`ENDPOINT`).
4. Configuración del proyecto → Propiedades del script → `CLAVE_SUPERVISOR` = la clave que van a usar los supervisores en `revision.html`.

**Al actualizar el código ya publicado:** pegá el `Code.gs` nuevo y hacé Implementar → Administrar implementaciones → editar → Versión: nueva. Así la URL `/exec` no cambia.

Las fotos quedan en Drive: carpeta "Fotos Arbolito Rayovac" → una subcarpeta por cliente. La hoja "Fotos" registra cada envío con los links, las respuestas del autocontrol y el estado de revisión. Si la hoja ya existía, las columnas nuevas se agregan al final y los envíos viejos quedan como "Pendiente".

## Planogramas
- En `clientes.js` cada cliente tiene `plano`: `"P1"` (Planograma 1, generales), `"P2"` (Planograma 2, Stock San Lorenzo) o `""` si todavía no tiene asignado (el repositor no ve la pregunta del planograma y se guarda "SIN PLANOGRAMA").
- Un lado del arbolito lleva solo pilas y el otro solo focos/linternas (cada uno con su parte A y B en el PDF). En la app, el "Lado pilas" usa las columnas A_ de la hoja y el "Lado focos/linternas" las B_.
- Las imágenes están en `planogramas/planograma1.jpg` y `planogramas/planograma2.jpg` (pilas arriba, focos/linternas abajo), sacadas del PDF "Planograma Arbolito actualizado" del 16/12/2026.
- Según ese PDF: Planograma 1 para los 19 Stock de su lista (Terminal = Rca. Argentina, PJ Caballero = Retail S.A. PJC) y Planograma 2 para Stock San Lorenzo (14306).
- Pendientes de asignar (no figuran en el PDF): Cooperativa Chortitzer, Davida Maxi Central, Davida SM Maxi I, Venturio PJC y Venturio CDE.

## Revisión de supervisores
`revision.html` (misma página publicada, agregando `/revision.html`): clave, nombre del revisor, filtro por supervisor y estado. Muestra cada envío con las fotos al lado del planograma y las respuestas del autocontrol (en rojo lo que está mal). Botones **Aprobado** / **Observado** (Observado pide comentario). Se guarda en la hoja: estado, quién, cuándo y comentario.

## Prefiltro con IA (prueba, opcional)
`apps-script/PrefiltroIA.gs` compara las fotos con el planograma y deja una sugerencia en la columna `ia_sugerencia`, que la página de revisión muestra como ayuda. No aprueba ni observa nada. Está apagado: solo funciona si se carga la propiedad `ANTHROPIC_API_KEY` y se ejecuta a mano la función `prefiltroIA()` (hasta 5 envíos por vez, 2 fotos por lado). Cada análisis tiene costo en la API de Claude. Si el modelo principal rechaza una consulta, la API puede responder con otro modelo (fallback activado).

## Clientes
Editá `clientes.js` (cod, nombre, razon, zona (ciudad), supervisor, coordinador, direccion, plano; se generó del Maestro de Clientes filtrando ARBOLITO = SI).
