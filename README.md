# Cereza Club

Arcade de lanzamiento para el navegador. Node 24, npm y Chrome para las pruebas visuales.

- `npm ci` instala las versiones del archivo de bloqueo.
- `npm run dev` abre el servidor de desarrollo. Arrastra la cereza y suéltala. Toca durante el vuelo para activar Doble, Helada o Explosiva. También puedes usar flechas y espacio o stick y A.
- `npm test` comprueba la campaña, la física y los minijuegos.
- `npm run solve` busca secuencias nuevas al modificar la campaña. Solo reemplaza las soluciones si encuentra una para cada nivel.
- `npm run build` genera la PWA en `dist/`.
- `npm run preview -- --port 4217` permite probar la compilación. En otra terminal, `URL=http://localhost:4217 OFFLINE=1 npm run browser` ejecuta las pruebas con Chrome y desconecta el contexto de prueba tras precargar la aplicación.

## Campaña y simulación

`src/catalog.ts` contiene el esquema JSON v1 y los catálogos. En `src/levels.ts`, cada fila de planos representa un mundo, cada palabra un nivel y cada letra una construcción. Las minúsculas protegen al enemigo dentro de la planta baja. Una segunda tabla distribuye defensas delante de las construcciones. El editor permite probar niveles independientes y exportarlos en el mismo formato.

Phaser representa la escena y controla la cámara y la entrada. `src/physics.ts` usa Matter.js como motor independiente dentro de la escena para poder ejecutarlo también en Node. La simulación avanza en pasos de 1/120 s. Se calculan 240 pasos de asentamiento antes de habilitar los controles. El validador parte de la geometría original, busca intersecciones y simula 1200 pasos por frecuencia. Rechaza daño, traslación de 4 px, giro de 0,08 rad, valores no finitos o falta de reposo.

`tests/solutions.json` guarda por nivel una lista de triples con velocidades horizontal y vertical en unidades de Matter y paso de activación de la habilidad. `tests/check.ts` reproduce la lista con dos esperas iniciales. La prueba acredita una victoria posible con la munición disponible. No mide la dificultad humana ni garantiza tres estrellas.

## Publicación

El flujo de GitHub Actions compila y publica al enviar cambios a master si el repositorio tiene habilitado Pages con GitHub Actions. El dominio previsto es cerezaclub.alon.one. Comprueba el dominio personalizado y el DNS antes de publicar. El service worker espera al cierre de las pestañas de la versión anterior. Los datos se guardan por origen en IndexedDB mediante Dexie y el editor conserva un nivel local. Exporta los demás a JSON.
