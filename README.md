# 🇦🇷 La Previa — Sistema Interno de Bar & Bolsa de Tragos

Aplicación web interna diseñada para la gestión operativa de **La Previa**, integrando punto de venta, control de inventario en tiempo real, un motor de precios dinámicos estilo bolsa de valores y una estación interactiva de pedidos musicales.

**🔗 Demo en vivo:** https://miro0292.github.io/Laprevia/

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

### 4. 🎵 Música (Pedidos de Canciones)
- Formulario para solicitar canciones por título y artista, y buscador sobre la cola.
- Cola interactiva de pedidos de la noche con sistema de votación para priorizar temas y control de canciones ya reproducidas. Pedir un tema que ya está en cola le suma un voto.

---

## 🛠️ Arquitectura y Persistencia
- **100% Frontend Estático:** `index.html`, `styles.css` y `app.js`, sin dependencias ni build. Compatible de forma nativa con **GitHub Pages**.
- **Persistencia Local:** Todos los datos (inventario, historial de ventas, precios fluctuantes y lista de canciones) se guardan automáticamente en el `localStorage` del navegador.
- **Sincronización entre pestañas:** si la caja y la bolsa están abiertas en pestañas distintas **del mismo navegador**, la bolsa se actualiza sola con cada venta.

> ⚠️ Como los datos viven en el navegador, cada dispositivo tiene su propia copia: una venta hecha en la compu de la caja no aparece en el celular de otra persona. Borrar los datos del navegador borra la noche.

Para probarlo localmente, abrí `index.html` con doble clic.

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
