/* Ayuda contextual reutilizable para todas las pantallas del turnero.
   No modifica los datos ni llama al backend. */
(() => {
    "use strict";

    // Cada página tiene una explicación breve de sus funciones principales.
    const ayudas = {
        "inicio_sesion.html": ["Iniciar sesión", "Ingresá tu usuario y contraseña para acceder al sistema.", "Si todavía no tenés una cuenta de paciente, usá «Registrarse». El sistema abre el panel correspondiente a tu rol."],
        "registro.html": ["Registro de paciente", "Completá tus datos personales y presioná «Continuar».", "Luego vas a crear tu usuario y contraseña. El registro público es únicamente para pacientes."],
        "cuenta.html": ["Crear cuenta", "Elegí un nombre de usuario y una contraseña, y confirmala.", "La cuenta se vincula con los datos personales que cargaste en el paso anterior."],
        "paciente/principal3.html": ["Inicio del paciente", "Desde el menú podés solicitar turnos, revisar tus reservas y consultar tus atenciones.", "También podés revisar tus datos personales en «Mis datos»."],
        "paciente/sacar_turno.html": ["Elegir profesional", "Seleccioná la especialidad y el profesional con el que querés atenderte.", "Después vas a ver las fechas y los turnos habilitados por el personal administrativo."],
        "paciente/sacatturno.html": ["Solicitar turno", "Seleccioná la especialidad y el profesional disponible.", "Revisá las opciones y continuá hasta confirmar la reserva."],
        "paciente/turnos.html": ["Turnos disponibles", "Cada tarjeta representa un horario de atención en una fecha habilitada.", "Los turnos verdes pueden reservarse; los ocupados no. Las reservas nuevas se habilitan desde el día siguiente."],
        "paciente/mis_turnos.html": ["Mis turnos", "Acá podés consultar tus reservas y el estado de cada turno.", "Cuando esté permitido, también podés cancelar un turno que ya no necesites."],
        "paciente/mis_atenciones.html": ["Mis atenciones", "Consultá las atenciones médicas que ya tenés registradas.", "«Ver detalles» muestra diagnóstico e indicaciones; «Ver control de enfermería» despliega las mediciones de esa consulta."],
        "paciente/mis_datos.html": ["Mis datos", "En esta sección se muestra la información personal vinculada a tu cuenta.", "Revisá que tus datos de contacto sean correctos."],
        "profesional/principal2.html": ["Inicio del profesional", "Ingresá a «Agenda y turnos» para consultar los horarios asignados y las reservas de tus pacientes.", "Las fechas de atención las configura el personal administrativo."],
        "profesional/asistencia.html": ["Agenda y turnos", "Consultá tus horarios asignados y los turnos pendientes o finalizados.", "Para iniciar una consulta, el paciente debe tener registrado el control previo de enfermería. Luego podés guardar su atención médica."],
        "profesional/horarios.html": ["Horarios del profesional", "Los horarios de atención son configurados por el personal administrativo.", "Podés consultarlos desde «Agenda y turnos»."],
        "administrativo/principal.html": ["Inicio administrativo", "Este rol organiza la agenda de atención de los profesionales.", "Entrá a programación para habilitar fechas y generar turnos disponibles."],
        "administrativo/agenda.html": ["Programar agenda", "Seleccioná al profesional, una fecha futura, las horas de inicio y fin, y la cantidad de turnos.", "El sistema distribuye los horarios y los publica para que los pacientes puedan reservarlos. La fecha debe ser desde mañana."],
        "enfermeria/principal.html": ["Inicio de enfermería", "Desde «Control de pacientes» podés registrar las mediciones previas a una consulta.", "Solo se muestran los turnos reservados que corresponden al control de enfermería."],
        "enfermeria/control.html": ["Control de enfermería", "Seleccioná un turno reservado y completá peso, altura en centímetros, temperatura corporal, presión arterial y frecuencia cardíaca.", "Guardá el control para que el profesional pueda iniciar la consulta."],
        "admin/panel_administrador.html": ["Panel de administración", "Consultá el estado de las cuentas y las estadísticas de los seis roles.", "Root gestiona cuentas privilegiadas; el Administrador general administra usuarios comunes y especialidades."],
        "admin/usuarios.html": ["Usuarios y roles", "Desde acá se pueden crear usuarios, editar datos, cambiar roles y habilitar o deshabilitar cuentas según tus permisos.", "Para eliminar una cuenta, seguí la confirmación. Las cuentas con información médica relacionada pueden estar protegidas contra el borrado."],
        "admin/reporte_mensual.html": ["Reporte mensual", "Seleccioná el mes y presioná «Consultar» para ver las atenciones y turnos registrados.", "El botón «Imprimir / Guardar PDF» prepara un informe sin menú ni botones. Solo el Administrador general puede abrir este reporte."],
        "admin/especialidades.html": ["Especialidades", "El Administrador general puede consultar y registrar especialidades médicas.", "Estas especialidades se utilizan al asignar profesionales y al buscar un médico."],
    };

    const nombre = location.pathname.split("/").pop().toLowerCase();
    const partes = location.pathname.toLowerCase().split("/");
    const carpeta = partes[partes.length - 2] || "";
    const clave = `${carpeta}/${nombre}`;
    const info = ayudas[clave] || ayudas[nombre] || ["Ayuda del sistema", "Usá las opciones de esta pantalla para realizar las tareas de tu rol.", "Cada usuario tiene acceso solamente a las funciones que le corresponden."];
    const esMarcoAuxiliar = carpeta === "html" && (nombre.startsWith("menu_") || nombre === "banner.html");

    function abrirAyuda() {
        const modal = document.getElementById("turnero-ayuda-modal");
        if (!modal) return;
        modal.hidden = false;
        document.getElementById("turnero-ayuda-cerrar").focus();
    }
    function cerrarAyuda() {
        const modal = document.getElementById("turnero-ayuda-modal");
        if (!modal) return;
        modal.hidden = true;
        const boton = document.getElementById("turnero-ayuda-boton");
        if (boton) boton.focus();
    }

    // F1 abre la ayuda de la sección en uso, incluso si el foco está en el menú.
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "F1") {
            evento.preventDefault();
            if (esMarcoAuxiliar && window.parent !== window) {
                try { window.parent.frames["contenido"].postMessage("turnero:abrir-ayuda", location.origin); } catch (_) {}
            } else {
                abrirAyuda();
            }
        } else if (evento.key === "Escape") {
            cerrarAyuda();
        }
    });
    window.addEventListener("message", (evento) => {
        if (evento.origin === location.origin && evento.data === "turnero:abrir-ayuda") abrirAyuda();
    });

    if (esMarcoAuxiliar) return;
    const iniciar = () => {
        if (document.getElementById("turnero-ayuda-boton")) return;

        const estilos = document.createElement("style");
        estilos.textContent = `
          #turnero-ayuda-boton { position:fixed; right:22px; bottom:22px; width:56px; height:56px; border-radius:50%; border:2px solid #a9cfff; background:#2563eb; color:white; font:bold 30px Arial,sans-serif; cursor:pointer; z-index:2147483000; box-shadow:0 8px 24px #0008; }
          #turnero-ayuda-boton:hover, #turnero-ayuda-boton:focus-visible { background:#1d4ed8; outline:2px solid #93c5fd; outline-offset:2px; }
          #turnero-ayuda-modal[hidden] { display:none !important; }
          #turnero-ayuda-modal { position:fixed; inset:0; background:rgba(2,6,23,.78); display:flex; justify-content:center; align-items:center; padding:20px; z-index:2147483001; font-family:Arial,sans-serif; box-sizing:border-box; }
          .turnero-ayuda-caja { background:#1e293b; border:1px solid #60a5fa; border-radius:17px; color:#f8fafc; width:min(100%,540px); padding:26px; box-shadow:0 16px 55px #000a; box-sizing:border-box; text-align:left; line-height:1.55; }
          .turnero-ayuda-caja h2 { margin:0 0 15px; font-size:25px; color:#60a5fa; }
          .turnero-ayuda-caja p { margin:12px 0; font-size:16px; color:#f1f5f9; }
          #turnero-ayuda-cerrar { margin-top:16px; border:0; background:#2563eb; border-radius:9px; color:white; font-size:16px; font-weight:600; padding:11px 22px; cursor:pointer; }
          #turnero-ayuda-cerrar:hover { background:#1d4ed8; }
        `;
        document.head.appendChild(estilos);
        const boton = document.createElement("button");
        boton.type = "button";
        boton.id = "turnero-ayuda-boton";
        boton.textContent = "?";
        boton.title = "Ayuda de esta sección (F1)";
        boton.setAttribute("aria-label", "Abrir ayuda de esta sección");
        boton.addEventListener("click", abrirAyuda);
        const modal = document.createElement("div");
        modal.id = "turnero-ayuda-modal";
        modal.hidden = true;
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-labelledby", "turnero-ayuda-titulo");
        const caja = document.createElement("section");
        caja.className = "turnero-ayuda-caja";
        const titulo = document.createElement("h2");
        titulo.id = "turnero-ayuda-titulo";
        titulo.textContent = `❔ ${info[0]}`;
        caja.appendChild(titulo);
        for (const texto of info.slice(1)) {
            const p = document.createElement("p");
            p.textContent = texto;
            caja.appendChild(p);
        }
        const cerrar = document.createElement("button");
        cerrar.id = "turnero-ayuda-cerrar";
        cerrar.type = "button";
        cerrar.textContent = "Cerrar";
        cerrar.addEventListener("click", cerrarAyuda);
        caja.appendChild(cerrar);
        modal.appendChild(caja);
        modal.addEventListener("click", (evento) => { if (evento.target === modal) cerrarAyuda(); });
        document.body.append(boton, modal);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
})();
