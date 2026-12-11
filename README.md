# 🇦🇷 La Previa — Bar futbolero & Sistema Interno

Sitio de **La Previa** con dos partes:

| Página | Para quién | Link |
|---|---|---|
| **Página inicial** (`index.html`) | Clientes: promos, carta, partidos, rincón del 10 y reservas por WhatsApp | https://miro0292.github.io/Laprevia/ |
| **Sistema interno** (`sistema.html`) | Staff: caja, inventario, bolsa de tragos, apuestas y pedidos musicales | https://miro0292.github.io/Laprevia/sistema.html |

## ⚽ Página inicial (bar futbolero)

- Portada **modo bandera argentina** (franjas celeste y blanca, Sol de Mayo, camiseta 10), cinta de promos y menú adaptado a celular.
- Menú desplegable **Sistema** en la barra de arriba con acceso directo a **Ventas, Admin, Bolsa, Apuestas y Música**. Los links viejos tipo `/Laprevia/#bolsa` redirigen solos al sistema.
- **Promos** de fernet, choripán, cerveza y cócteles. Las que valen solo algunos días muestran la etiqueta **HOY** automáticamente.
- **Carta** por categorías, **partidos** que se pasan y explicación de la **bolsa de tragos**.
- **El rincón del 10**: galería homenaje con lugares para fotos (ver [`img/LEEME.md`](img/LEEME.md)). Sin fotos, muestra ilustraciones.
- **Reservas por WhatsApp**: el formulario arma el mensaje y abre WhatsApp, sin servidor.

### Personalizar
- **Datos del bar** (WhatsApp, Instagram, dirección, horarios): al principio de `landing.js`, en `CONFIG`.
- **Promos, precios y textos**: directamente en `index.html`.
- **Fotos**: copiarlas en `img/` con los nombres indicados en [`img/LEEME.md`](img/LEEME.md). Ojo: cualquier foto donde aparezca Messi necesita autorización de él o sus representantes para usarse en publicidad, aunque la foto sea propia.

---

# 🛠️ Sistema Interno de Bar & Bolsa de Tragos

Aplicación web interna diseñada para la gestión operativa de **La Previa**, integrando punto de venta, control de inventario en tiempo real, un motor de precios dinámicos estilo bolsa de valores y una estación interactiva de pedidos musicales. Se abre desde **Acceso staff** en el pie de la página inicial.

## ✨ Características Principales

### 1. 🧾 Ventas (Punto de Venta / Caja)
- Registro rápido de ventas por categoría (**Tragos, Alcohol, Cócteles, Fernet y Cerveza**).
- Cálculo automático del total de la orden y acumulación de ingresos totales de la noche.
- Descuento automático de stock en inventario tras cada venta.
- Historial detallado de todas las transacciones de la noche (hora, producto, cantidad y precio dinámico aplicado).

### 2. 🛠️ Administrador (Control de Inventario)
- Gestión completa del catálogo (crear, editar y eliminar productos) y reposición rápida de stock.
- Control de stock actual y alertas visuales cuando un producto cae por debajo del umbral mínimo.
- Panel de métricas generales de la noche y botones **Reiniciar Noche** (borra ventas y canciones, precios al base, conserva stock) y **Restaurar Demo** (vuelve todo al estado inicial de ejemplo).
- Reglas de la bolsa editables.

### 3. 📈 Bolsa de Tragos (Precios Dinámicos en Tiempo Real)
- Tablero estilo mercado de valores con indicadores visuales de alza y baja, mini-gráfico por producto, ticker animado y modo pantalla completa para proyectar en una TV.
- **Regla de subida:** Por cada **0.5%** de cuota de ventas por encima de la cuota media (100% ÷ cantidad de productos), el precio del producto sube **$1,000**.
- **Regla de bajada:** Los productos con menor rotación bajan **$1,000** por cada 0.5% por debajo de la media, hasta su **precio piso**.
- **Apertura:** los precios se empiezan a mover recién a partir de 10 unidades vendidas en la noche, y tienen un **techo** de 2× el precio base (ambos configurables).
- Ranking en vivo de los tragos más vendidos y los de menor demanda.

### 4. ⚽ Apuestas (Polla futbolera + mejor y peor bebida)
- **Mejor y peor bebida, como en la bolsa:** podio con la de *mayor alza* (la más vendida, que cuesta más) y la de *mayor baja* (la menos vendida, que cuesta menos), con variación, gráfico y cuota. También aparece arriba del tablero de la Bolsa.
- **Polla futbolera:** se crean partidos con premio; el staff carga los pronósticos de cada cliente o mesa, cierra los pronósticos cuando arranca el partido y carga el resultado.
- **Puntos:** resultado exacto = 3, acertar ganador o empate = 1. Ranking de la noche acumulado.
- **Sin dinero:** el premio es un trago de la casa. Cobrar por participar o apostar plata en Colombia requiere autorización de Coljuegos.

### 5. 🎵 Música (Pedidos de Canciones)
- Formulario para solicitar canciones por título y artista, y buscador sobre la cola.
- Cola interactiva de pedidos de la noche con sistema de votación para priorizar temas y control de canciones ya reproducidas. Pedir un tema que ya está en cola le suma un voto.

---

## 🛠️ Arquitectura y Persistencia
- **100% Frontend Estático:** página inicial (`index.html`, `landing.css`, `landing.js`) y sistema interno (`sistema.html`, `styles.css`, `app.js`), sin dependencias ni build. Compatible de forma nativa con **GitHub Pages**.
- **Persistencia Local:** Todos los datos (inventario, historial de ventas, precios fluctuantes y lista de canciones) se guardan automáticamente en el `localStorage` del navegador.
- **Sincronización entre pestañas:** si la caja y la bolsa están abiertas en pestañas distintas **del mismo navegador**, la bolsa se actualiza sola con cada venta.

> ⚠️ Como los datos viven en el navegador, cada dispositivo tiene su propia copia: una venta hecha en la compu de la caja no aparece en el celular de otra persona. Borrar los datos del navegador borra la noche.

Para probarlo localmente, abrí `index.html` (página inicial) o `sistema.html` (sistema interno) con doble clic.

---

## 🚀 Cómo publicar la demo en GitHub Pages

### Paso 1: Crear el repositorio en GitHub
1. Ingresá a [GitHub](https://github.com) e iniciá sesión.
2. Hacé clic en el botón **+** (arriba a la derecha) y seleccioná **New repository**.
3. Asigná el nombre `la-previa-bar` (o el que prefieras), dejalo en **Public** y hacé clic en **Create repository**.

### Paso 2: Subir los archivos del proyecto
Abrí una terminal en la carpeta del proyecto (donde está `index.html`) y ejecutá:

```bash
git init
git add .
git commit -m "Versión inicial demo La Previa"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/la-previa-bar.git
git push -u origin main
```

### Paso 3: Activar GitHub Pages
1. En el repositorio, andá a **Settings → Pages**.
2. En **Build and deployment → Source** elegí **Deploy from a branch**.
3. Seleccioná la rama **main** y la carpeta **/ (root)**, y hacé clic en **Save**.
4. En uno o dos minutos la demo queda publicada en `https://TU-USUARIO.github.io/la-previa-bar/`.

Cada `git push` a `main` vuelve a publicar la página automáticamente.
