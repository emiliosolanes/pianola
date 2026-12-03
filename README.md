# Pianola

Piano con canciones para niños, sacado del cancionero de un piano de juguete. Web app personal pensada para el iPad.

## Cómo funciona

- Arriba va la canción en un pentagrama con las notas de colores y numeradas, como en el libro del piano de juguete. Abajo, un teclado grande de 14 teclas blancas (1 a 14, de Sol a Fa) y 9 negras.
- Toca la tecla que toca y la nota del pentagrama salta como una palomita; la canción avanza sola a la siguiente. Con la oreja suena la canción entera para escucharla primero, y con las flechas se vuelve a empezar.
- Canciones agrupadas por tipo: infantiles, pasodobles, flamenco, folclore, villancicos, clásica española y canciones en inglés y neerlandés. Se elige tocando el título de arriba, y la última que tocaste se queda guardada en el dispositivo.
- Las melodías españolas son versiones simplificadas para el teclado del juguete, escritas de memoria; alguna puede diferir de la original.
- La tortuga hace que la canción suene más despacio al escucharla. Se puede tocar deslizando el dedo por las teclas.
- Con las flechas de arriba a la izquierda (o tocando el instrumento) se cambia entre pianola, xilófono, batería y guitarra. Cada instrumento tiene sus propias canciones y lo toca un monstruo mientras otros dos bailan con cada nota.
- En el xilófono se puede arrastrar el dedo por las láminas para hacer escalas. En la batería se enciende el tambor que toca y, al acertar, suena la melodía de la canción. En la guitarra se toca el acorde que brilla o se rasguean las cuerdas con el dedo.
- El sonido se genera en el propio navegador con Web Audio, sin archivos de audio. Si no suena, quita el modo silencio del iPad.
- En el iPhone se ajusta a la altura de la pantalla y, si lo tienes en vertical, pide girarlo.
- Instalada en la pantalla de inicio (Compartir, Añadir a pantalla de inicio) se abre a pantalla completa y funciona sin conexión.

## Archivos

- `index.html`: la app y la pianola.
- `instrumentos.js` y `instrumentos.css`: xilófono, batería, guitarra y los monstruos.
- `fonts/`: Baloo 2 (SIL Open Font License).
- `img/`: iconos.
- `sw.js` y `manifest.webmanifest`: lo necesario para instalarla y abrirla sin conexión.

## Licencia

El código de Pianola se publica con licencia MIT (ver `LICENSE`). La tipografía mantiene la suya, recogida en `THIRD_PARTY_NOTICES.md`.
