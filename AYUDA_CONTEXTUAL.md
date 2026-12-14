# Ayuda contextual del turnero

Se agregó un botón **?** fijo en la parte inferior derecha de cada pantalla del sistema. Al presionarlo, se abre una ventana breve con instrucciones específicas de la sección. Se cierra con **Cerrar**, **Esc** o tocando fuera de la tarjeta.

También se puede usar **F1** cuando el navegador lo permite. En las vistas con `frameset`, el botón aparece en el contenido central y el atajo funciona también desde el menú lateral.

La implementación es compartida: `frontend/js/ayuda.js`. Cada página carga ese archivo con `<script src="../js/ayuda.js"></script>` y el script identifica la página por su ruta. Si se agrega una sección nueva, basta con incorporar sus textos al objeto `ayudas` de ese archivo.

No se modificaron las rutas de Express, los modelos, la base de datos ni el sistema de permisos. Solo se agregó una ayuda visual en el frontend.

Para probarlo, abrí `frontend/html/inicio_sesion.html` con Live Server y navegá por las secciones de los seis roles. Es posible que algunos navegadores reserven F1 para su ayuda interna; por eso siempre queda disponible el botón ?.
