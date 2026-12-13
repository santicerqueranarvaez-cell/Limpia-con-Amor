# Limpia con Amor — versión con backend y frontend

Se conserva el diseño existente (`index.html` y `styles.css`). `app.js` ahora consulta la API para mostrar el catálogo, guardar pedidos y administrar el catálogo desde una sesión protegida.

## Ejecutar para pruebas en tu computador

1. Instala Node.js 20 o superior.
2. Abre esta carpeta en VS Code y ejecuta `npm install`.
3. Copia `.env.example` como `.env` y configura `ADMIN_USER`, `ADMIN_PASSWORD` y `JWT_SECRET` con valores propios.
4. Ejecuta `npm start`.
5. Abre `http://localhost:3000`.

Esto solo sirve para probar. Para que el público la vea 24/7, el proyecto debe estar publicado en un hosting; no debes dejar tu computador encendido.

## Publicar 24/7 en la nube (Render)

1. Crea un repositorio privado en GitHub y sube el contenido de esta carpeta. No subas `.env` ni contraseñas.
2. En Render, crea un servicio Web desde ese repositorio.
3. Render puede detectar `render.yaml` (Blueprint). Usa un plan con servicio siempre activo y disco persistente.
4. En las variables de entorno configura `ADMIN_USER` y `ADMIN_PASSWORD`. Render generará `JWT_SECRET`.
5. Espera el despliegue y abre la URL HTTPS que Render te entregue. Esa es la dirección pública para compartir.
6. Comprueba `https://TU-DOMINIO/api/health`.

**Importante:** no uses un plan gratuito que suspenda el servicio si necesitas disponibilidad 24/7. El servicio web y el disco persistente pueden tener costo; revisa los precios vigentes de Render antes de contratar. El disco es necesario porque esta versión guarda catálogo y pedidos en un archivo JSON. Para tráfico grande o múltiples administradores simultáneos conviene migrar a PostgreSQL.

## Seguridad

- El usuario y la contraseña del administrador se definen en variables de entorno, no en el JavaScript público.
- Cambia las credenciales de ejemplo antes de publicar y usa una contraseña única y larga.
- El inicio de sesión tiene límite de intentos y usa token de sesión.
- No compartas el acceso administrador con los visitantes de la tienda.

## Rutas de API

- `GET /api/health` — estado del servicio.
- `GET /api/store` — catálogo y correo público.
- `POST /api/orders` — registrar un pedido.
- `POST /api/auth/login` — iniciar sesión de administrador.
- `GET /api/admin/data` y `PUT /api/admin/data` — datos privados del administrador.
