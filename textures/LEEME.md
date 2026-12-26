# Texturas fotográficas (opcional)

Por defecto, todos los acabados usan texturas **procedurales** generadas en el navegador, sin imágenes externas.

Si tienes fotos de los acabados reales con permiso de uso (por ejemplo, del fabricante de la piedra o del suelo):

1. Prepara una imagen **repetible sin costuras**, en JPG o WebP de 1024 px como máximo.
2. Guárdala aquí, por ejemplo `public/textures/piedra-bano.jpg`.
3. En `src/data/materials.ts`, rellena `photo: '/textures/piedra-bano.jpg'` en el acabado y ajusta `tile` a los metros reales que abarca la imagen.

Si la imagen no carga, se mantiene la textura procedural.
