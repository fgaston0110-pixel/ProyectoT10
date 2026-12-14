// JAVASCRIPT COMPARTIDO: funciones reutilizables del frontend.
// Se utiliza para gestionar datos de sesión y permisos en la interfaz; el backend valida los permisos reales.
// Sesión compartida por las páginas y frames de Live Server.
// Agrega Bearer JWT a las llamadas de nuestra API sin modificar cada fetch.
// Encapsula el código para evitar crear variables globales innecesarias.
(function () {
    // Lee la ruta de la página abierta para reconocer a qué panel pertenece.
    const ruta = location.pathname.toLowerCase();
    // Comprueba si la página corresponde al sector administrador.
    const admin = ruta.includes('/admin/') || ruta.endsWith('/html/admin.html') || ruta.endsWith('/html/root.html') || ruta.endsWith('/html/menu_administrador.html');
    // Comprueba si la página corresponde al sector profesional.
    const profesional = ruta.includes('/profesional/') || ruta.endsWith('/html/panel_profesional.html') || ruta.endsWith('/html/menu_profesional.html');
    // Comprueba si la página corresponde al sector paciente.
    const administrativo = ruta.includes('/administrativo/') || ruta.endsWith('/html/panel_administrativo.html') || ruta.endsWith('/html/menu_administrativo.html');
    const enfermeria = ruta.includes('/enfermeria/') || ruta.endsWith('/html/panel_enfermeria.html') || ruta.endsWith('/html/menu_enfermeria.html');
    const paciente = ruta.includes('/paciente/') || ruta.endsWith('/html/panel_paciente.html') || ruta.endsWith('/html/menu_paciente.html');
    // Lee el rol mostrado por la interfaz; el permiso real se comprueba en el backend.
    const rol = localStorage.getItem('rol');
    // Recupera el JWT guardado al iniciar sesión.
    const token = sessionStorage.getItem('token_turnero');
    // Si la sesión o el rol visible no coinciden, vuelve al formulario de login.
    if ((admin || profesional || paciente || administrativo || enfermeria) && (!token || (admin && !['Root', 'Administrador general'].includes(rol)) || (profesional && rol !== 'Profesional') || (paciente && rol !== 'Paciente') || (administrativo && rol !== 'Administrativo') || (enfermeria && rol !== 'Enfermería'))) {
        window.top.location.replace(new URL('../html/inicio_sesion.html', location.href));
        return;
    }
    // Conserva el fetch original antes de interceptar solicitudes de la API.
    const original = window.fetch.bind(window);
    // Envuelve fetch para agregar automáticamente el token en peticiones al backend.
    window.fetch = (entrada, opciones = {}) => {
        const url = typeof entrada === 'string' ? entrada : entrada.url;
        // Agrega Authorization a las peticiones dirigidas al backend local o a Render.
        if (/^https?:\/\/(?:localhost|127\.0\.0\.1):3001(?:\/|$)/i.test(url) ||
            /^https:\/\/proyectot10-61f8\.onrender\.com(?:\/|$)/i.test(url)) {
            // Prepara las cabeceras HTTP de la solicitud.
            const headers = new Headers(opciones.headers || (entrada instanceof Request ? entrada.headers : undefined));
            // Si hay token, agrega Authorization: Bearer para que Express lo verifique.
            if (sessionStorage.getItem('token_turnero'))
                headers.set('Authorization', 'Bearer ' + sessionStorage.getItem('token_turnero'));
            return original(entrada, { ...opciones, headers });
        }
        return original(entrada, opciones);
    };
    // Define la función compartida para cerrar sesión.
    window.cerrarSesionTurnero = function () {
        // Elimina el JWT para que el navegador deje de enviarlo.
        sessionStorage.removeItem('token_turnero');
        ['rol', 'persona', 'id_paciente', 'id_profesional'].forEach(x => localStorage.removeItem(x));
        window.top.location.href = new URL('../html/inicio_sesion.html', location.href);
    };
})();
