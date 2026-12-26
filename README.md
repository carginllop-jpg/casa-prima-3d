# Casa en 3D

Visor 3D interactivo de una vivienda de 3 habitaciones, 2 baños y terraza cubierta (73,6 m² útiles), con una propuesta de interiorismo **nórdica, japandi y mid-century**: maderas cálidas, lino, plantas y luz de 2700 K.

- **Casa de muñecas**: la vivienda sin techo; al pulsar una estancia, la cámara se acerca.
- **Recorrido a pie** a la altura de los ojos, con joystick en el móvil.
- Ambientes de atardecer, noche, mañana y mediodía, con el sol simulado según la orientación del plano.
- Ficha, medidas y lista de muebles de cada estancia.
- [Plano acotado](public/plano-acotado.pdf) en A3, generado con los mismos datos que el 3D.

## De dónde salen las medidas

Se han tomado sobre la imagen del plano comercial, con su escala gráfica, y se han ajustado unos centímetros para que cuadren con los m² de cada estancia.

| Estancia | Plano (m²) | Modelo (m²) |
|---|---|---|
| Salón comedor cocina | 21,7 | 21,69 |
| Habitación 1 | 13,2 | 13,05 |
| Habitación 2 | 11,8 | 11,69 |
| Habitación 3 | 10,4 | 10,22 |
| Baño 1 | 3,5 | 3,50 |
| Baño 2 | 3,7 | 3,70 |
| Pasillo | 6,4 | 6,32 |
| Recibidor | 2,0 | 2,06 |
| Lavadero | 1,1 | 1,09 |
| **Total interior** | **73,62** | **73,32** |
| Terraza cubierta | 16,9 | 16,80 |

**Supuesto, porque el plano no lo indica:** altura libre (2,50 m; 2,40 m en baños y pasillo), alturas de puertas y ventanas, altura de la planta sobre la calle y todos los acabados.

**Cambios respecto al plano:** la cocina gana una península con barra, la mesa del comedor es redonda y la terraza lleva la mesa en la parte ancha y las butacas ante el ventanal; en la habitación 3 se propone una cama de 1,35 y un escritorio en lugar de dos camas, y el lavadero se ve abierto, sin su puerta plegable.

Antes de encargar muebles a medida, hay que medir en la vivienda.

## Publicación

Cada cambio en `main` pasa las pruebas, se compila y se sube a la rama `gh-pages` (ver `.github/workflows/publicar.yml`). Para que GitHub la sirva como web, el repositorio tiene que ser público y tener activado *Settings → Pages → Deploy from a branch → gh-pages / (root)*.

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # medidas, muebles, puertas y accesibilidad del recorrido
npm run build
npx tsx scripts/plano-acotado.ts > public/plano-acotado.svg   # rehace el plano acotado
```

| Carpeta | Contenido |
|---|---|
| `src/data/casa/` | Muros, huecos, estancias, muebles y cocina. Para corregir una medida basta con cambiarla aquí |
| `src/three/` | Escena 3D: arquitectura, mobiliario, luces y cámara |
| `src/ui/` | Interfaz |
| `src/lib/` | Geometría, sol y texturas procedurales |

Hecho con React, Three.js, React Three Fiber y Vite. No descarga modelos ni texturas externas.
