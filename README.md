# Fotos del arbolito Rayovac

Página web (GitHub Pages) para que los repositores suban la foto del Lado A y Lado B del arbolito por punto de venta.

Flujo: nombre del repositor → código del cliente (se completan los datos) → **Confirmar datos** → foto Lado A y Lado B → Enviar.

## Configurar
1. Creá una planilla de Google nueva → Extensiones → Apps Script → pegá `apps-script/Code.gs`.
2. Implementar → Nueva implementación → Aplicación web → "Ejecutar como: yo", "Acceso: cualquier persona" → copiá la URL `/exec`.
3. Pegala en `config.js` (`ENDPOINT`).
Las fotos quedan en Drive: carpeta "Fotos Arbolito Rayovac" → una subcarpeta por cliente. La planilla registra cada envío con los links.

## Clientes
Editá `clientes.js` (cod, nombre, razon, zona (ciudad), supervisor, coordinador, direccion; se generó del Maestro de Clientes filtrando ARBOLITO = SI).
