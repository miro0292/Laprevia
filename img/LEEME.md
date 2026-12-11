# Fotos de la página inicial

Copiá en esta carpeta las fotos con **estos nombres exactos**. Cuando el archivo existe, la foto reemplaza a la ilustración; si falta, se sigue viendo la ilustración (camiseta, sol, estrella o pelota).

| Archivo           | Dónde aparece                              | Formato sugerido            |
|-------------------|--------------------------------------------|-----------------------------|
| `messi-hero.jpg`  | Portada, en lugar de la camiseta           | cuadrada, 900 × 900 px      |
| `messi-1.jpg`     | El rincón del 10 · "El 10"                 | vertical 3:4, 900 × 1200 px |
| `messi-2.jpg`     | El rincón del 10 · "Qatar 2022"            | vertical 3:4                |
| `messi-3.jpg`     | El rincón del 10 · "Campeones del mundo 2022" | vertical 3:4             |
| `messi-4.jpg`     | El rincón del 10 · "Gracias, Leo"          | vertical 3:4                |

Los epígrafes y los textos alternativos se editan en `index.html` (sección `id="el-10"`).

## ⚠️ Nombres: todo en minúscula y terminado en `.jpg`

GitHub Pages distingue mayúsculas y minúsculas; Windows no. Por eso una foto mal nombrada **se ve bien en tu compu pero no en la página publicada**, y no aparece ningún error: simplemente se sigue viendo la ilustración.

- Bien: `messi-1.jpg`
- Mal: `Messi-1.jpg`, `messi-1.JPG`, `messi-1.jpeg`, `messi-1.png`, `messi-1.heic`, `messi-1.jpg.jpg`
- En el Explorador de Windows activá **Vista → Mostrar → Extensiones de nombre de archivo** para ver la extensión real.
- Si ya subiste un archivo con mayúsculas, renombralo con git (si no, git no registra el cambio):
  `git mv -f img/Messi-1.JPG img/messi-1.jpg`
- Después de subir, revisá la página **publicada**, no solo la copia local.

## ⚠️ Derechos de imagen: leé esto antes de subir fotos de Messi

Hay dos permisos distintos y hacen falta **los dos**:

1. **Derecho de autor de la foto** (de quien la sacó: fotógrafo, agencia, club).
2. **Derecho a la propia imagen de Messi** (Código Civil y Comercial, art. 53). Usar su cara para promocionar un comercio requiere **su autorización o la de sus representantes**, aunque la foto la hayas sacado vos o la hayas comprado.

Las fotos de jugadores famosos en los bancos de imágenes suelen venir con licencia **"editorial"**, que **no** sirve para publicidad. No copies fotos de Google o Instagram.

**Recomendación:** dejá las ilustraciones (ya están pensadas para verse bien sin fotos) o usá fotos propias **del bar y de la hinchada** en las que Messi no aparezca.

Comprimí las fotos antes de subirlas (por ejemplo con squoosh.app) para que la página cargue rápido: idealmente menos de 300 KB cada una.
