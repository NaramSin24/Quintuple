# Quíntuple

Pronósticos de Quíntuple Plus para el Hipódromo de la Zarzuela (`index.html` + `modelo.js`): nota de cada caballo con su desglose (velocidad, resultados, cuotas anteriores, jinete, entrenador, peso, edad, distancia y pista, descanso), probabilidades de 1º, 2º y 3º, combinación según presupuesto y prueba hacia delante contra los dividendos del público. Los archivos se leen en tu dispositivo y no se envían a ningún sitio.

Aquí solo va el programa: **no subas `carreras.txt` ni datos de carreras** (el `.gitignore` lo evita si se usa git).

Al publicar una versión nueva, sube a la vez `VERSION` en `index.html`, el texto «Versión N» y el `?v=N` de `modelo.js` (la 3.2 es 32): así salta el aviso de actualización. Si cambia cómo se calculan las notas, sube también `VERSION` en `modelo.js`, para que se recalculen.
