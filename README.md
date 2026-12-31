# Quíntuple

Pronósticos de Quíntuple Plus para los hipódromos españoles (`index.html` + `modelo.js`): nota de cada caballo con su desglose (velocidad, resultados, jinete, entrenador, peso, edad, distancia y pista, descanso y opinión de los expertos), probabilidades de 1º, 2º y 3º, combinación según presupuesto prueba hacia delante contra los dividendos del público y marcador (`registro.js`), que guarda cada pronóstico antes de la carrera y lo compara con el resultado. Los archivos se leen en tu dispositivo y no se envían a ningún sitio.

Qué se puede cargar:

- **Revista A Galopar en PDF** (`revista.js`): programa de las próximas jornadas con la opinión de sus expertos, y resultados de la última.
- **Programa de mano en PDF** de lascarreras.com (`programa.js`): participantes, pesos reales, cajones y últimas carreras.
- **`carreras.txt`** del atajo, con páginas de la web de la Zarzuela.
- **Archivo del Mac** con el historial completo.
- **Nota de premios de la Quíntuple Plus** en PDF (`premios.js`), de Loterías y Apuestas del Estado: para saber cuánto habría cobrado cada combinación.

`pdfjs/` es la biblioteca [PDF.js](https://mozilla.github.io/pdf.js/) de Mozilla (licencia Apache 2.0, en `pdfjs/LICENSE`), sin modificar salvo el nombre de los archivos.

Aquí solo va el programa: **no subas carreras, revistas ni programas** (el `.gitignore` lo evita si se usa git).

Al publicar una versión nueva, sube a la vez `VERSION` en `index.html`, el texto «Versión N» y el `?v=N` de los `.js` (la 4.2 es 42): así salta el aviso de actualización. Si cambia cómo se calculan las notas, sube también `VERSION` en `modelo.js`, para que se recalculen.
