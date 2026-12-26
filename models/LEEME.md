# Modelos 3D definitivos (opcional)

Coloca aquí los `.glb` que sustituyan a los modelos provisionales.

1. Optimiza el modelo (sin instalar nada en el proyecto):

   ```bash
   npx @gltf-transform/cli optimize original.glb sofa.glb --compress meshopt --texture-compress webp --texture-size 1024
   ```

   - Usa **meshopt** y no Draco: el decodificador de meshopt ya va incluido y no depende de ningún CDN.
   - Texturas en WebP de 1024 px como máximo.
   - Escala en metros, con el origen en el centro de la base y el frente mirando a **+Z**.

2. En `src/data/furniture.ts`, añade `model` al objeto que quieras sustituir:

   ```ts
   { id: 'sofa', type: 'sofa', room: 'salon', x: 5.3, y: 1.85, rot: 90, w: 2.2, d: 0.92, solid: true,
     model: { url: '/models/sofa.glb', scale: 1, rotationY: 0 } },
   ```

El modelo se carga en diferido. Si el archivo no existe o falla, se sigue viendo el provisional.

Usa solo modelos con licencia compatible (CC0, CC-BY con atribución, modelos propios o del fabricante con permiso) y anota su procedencia en el README.
