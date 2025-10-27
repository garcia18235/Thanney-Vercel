let presupuesto = 0;
let gastos = [];
let gastoEditando = null;

// =========================================================================
// Funciones para Modo Oscuro (Manejan el 'dark' class en <html>)
// =========================================================================

function toggleDarkMode() {
    const htmlElement = document.documentElement;
    const isDarkMode = htmlElement.classList.toggle('dark');

    // Guardar preferencia en localStorage
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');

    // Actualizar icono
    document.getElementById('theme-icon').textContent = isDarkMode ? '🌙' : '☀️';
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    const htmlElement = document.documentElement;

    // Si hay un tema guardado o el sistema prefiere oscuro, activar 'dark'
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        htmlElement.classList.add('dark');
        document.getElementById('theme-icon').textContent = '🌙';
    } else {
        htmlElement.classList.remove('dark');
        document.getElementById('theme-icon').textContent = '☀️';
    }
}

// =========================================================================
// Lógica de Presupuesto
// =========================================================================

// Cargar datos guardados en localStorage al iniciar
document.addEventListener("DOMContentLoaded", () => {
    // 1. Cargar tema y asignar listener al botón de tema
    loadTheme();
    document.getElementById('theme-toggle').addEventListener('click', toggleDarkMode);

    // 2. Establecer fecha de hoy por defecto
    const fecha = new Date().toISOString().split("T")[0];
    document.getElementById("fechaGasto").value = fecha;

    // 3. Cargar configuración y gastos guardados
    const datosGuardados = JSON.parse(localStorage.getItem("presupuestoApp"));
    if (datosGuardados) {
        presupuesto = datosGuardados.presupuesto || 0;
        gastos = datosGuardados.gastos || [];
        document.getElementById("mes").value = datosGuardados.mes || "";
        document.getElementById("presupuesto").value = presupuesto;
        actualizarResumen();
        actualizarLista();
    }
});

// Mostrar mensaje dinámico
function mostrarMensaje(texto, tipo = "ok") {
    const mensaje = document.getElementById("mensaje");
    mensaje.textContent = texto;
    // Remueve las clases dinámicas de Tailwind y añade las clases CSS puras
    mensaje.className = `text-center mt-4 p-3 font-semibold rounded-lg ${tipo}`;
    mensaje.style.display = "block";
    setTimeout(() => (mensaje.style.display = "none"), 2500);
}

// Guardar mes y presupuesto
function guardarConfiguracion() {
    const mes = document.getElementById("mes").value.trim();
    const inputPresupuesto = document.getElementById("presupuesto").value;
    presupuesto = Number(inputPresupuesto) || 0;

    if (!mes || presupuesto <= 0) {
        mostrarMensaje("Ingrese un mes y un presupuesto válido ⚠️", "error");
        return;
    }

    guardarLocalStorage(mes, presupuesto, gastos);
    mostrarMensaje(`Configuración de ${mes} guardada correctamente ✅`, "ok");
    actualizarResumen();
}

// Agregar o editar gasto
function agregarGasto() {
    const nombre = document.getElementById("nombreGasto").value.trim();
    const monto = Number(document.getElementById("montoGasto").value);
    const fecha = document.getElementById("fechaGasto").value;

    if (!nombre || !monto || monto <= 0) {
        mostrarMensaje("Complete los campos correctamente ⚠️", "error");
        return;
    }

    // Calcular total de gastos excluyendo el gasto que estamos editando
    let totalGastos;
    if (gastoEditando !== null) {
        totalGastos = gastos.reduce((acc, g, idx) => acc + (idx === gastoEditando ? 0 : g.monto), 0);
    } else {
        totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
    }
    const disponibleCalculado = presupuesto - totalGastos;

    // Validación de fondos disponibles
    if (monto > disponibleCalculado) {
        mostrarMensaje("Dinero insuficiente para esta operación 💸", "error");
        document.getElementById("disponibleCard").classList.add("rojo");
        return;
    }

    document.getElementById("disponibleCard").classList.remove("rojo");

    if (gastoEditando !== null) {
        // Modo Edición
        gastos[gastoEditando] = { nombre, monto, fecha };
        gastoEditando = null;
        mostrarMensaje("Gasto editado correctamente ✏️", "ok");
    } else {
        // Modo Agregar
        gastos.push({ nombre, monto, fecha });
        mostrarMensaje("Gasto agregado correctamente 💰", "ok");
    }

    guardarLocalStorage(document.getElementById("mes").value, presupuesto, gastos);
    actualizarLista();
    actualizarResumen();
    limpiarCamposGasto();
}

/**
 * Función para ELIMINAR gasto con confirmación.
 * @param {number} index Índice del gasto a eliminar.
 */
function eliminarGasto(index) {
    // Pide confirmación antes de eliminar
    const confirmado = confirm("¿Estás seguro de que deseas eliminar este gasto? 🗑️");

    if (confirmado) {
        gastos.splice(index, 1);
        actualizarLista();
        actualizarResumen();
        guardarLocalStorage(document.getElementById("mes").value, presupuesto, gastos);
        mostrarMensaje("Gasto eliminado 🗑️", "ok");
    } else {
        mostrarMensaje("Eliminación cancelada.", "error");
    }
}

/**
 * Función para EDITAR gasto con confirmación.
 * @param {number} index Índice del gasto a editar.
 */
function editarGasto(index) {
    // Pide confirmación antes de cargar los datos
    const confirmado = confirm("¿Deseas editar este gasto? El formulario se llenará con los datos actuales. ✏️");

    if (confirmado) {
        const gasto = gastos[index];
        document.getElementById("nombreGasto").value = gasto.nombre;
        document.getElementById("montoGasto").value = gasto.monto;
        document.getElementById("fechaGasto").value = gasto.fecha;
        gastoEditando = index;
        mostrarMensaje("Editando gasto seleccionado. Cambia los valores y presiona 'Agregar Gasto' para guardar ✏️", "ok");
    } else {
        mostrarMensaje("Edición cancelada.", "error");
    }
}

// Actualizar lista de gastos en pantalla (Usando clases directas de Tailwind)
function actualizarLista() {
    const lista = document.getElementById("listaGastos");
    lista.innerHTML = "";
    gastos.forEach((gasto, index) => {
        const item = document.createElement("div");

        // Clases de Tailwind CSS para el item de gasto
        item.classList.add(
            "flex", "justify-between", "items-center",
            "bg-white", "dark:bg-gray-700", "p-3", "rounded-xl",
            "border", "border-gray-200", "dark:border-gray-600",
            "shadow-md", "transition", "duration-300", "hover:shadow-lg", "text-sm"
        );

        item.innerHTML = `
            <span class="font-medium text-gray-800 dark:text-gray-200">
                ${gasto.nombre} - $<span class="font-bold">${new Intl.NumberFormat('es-MX').format(gasto.monto)}</span> (${gasto.fecha})
            </span>
            <div class="flex gap-2">
                <button
                    class="py-1 px-3 bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-semibold rounded-lg transition duration-150"
                    onclick="editarGasto(${index})"
                >
                    ✏️ Editar
                </button>
                <button
                    class="py-1 px-3 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg transition duration-150"
                    onclick="eliminarGasto(${index})"
                >
                    🗑️ Eliminar
                </button>
            </div>
        `;
        lista.appendChild(item);
    });
}

// Actualizar resumen de presupuesto, gastos y disponible
function actualizarResumen() {
    const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
    const disponible = presupuesto - totalGastos;

    // Formateo de números a moneda
    const formatter = new Intl.NumberFormat('es-MX');
    document.getElementById("totalPresupuesto").textContent = formatter.format(presupuesto);
    document.getElementById("totalGastos").textContent = formatter.format(totalGastos);
    document.getElementById("totalDisponible").textContent = formatter.format(disponible);

    const disponibleCard = document.getElementById("disponibleCard");
    if (disponible <= 0) {
        disponibleCard.classList.add("rojo");
    } else {
        disponibleCard.classList.remove("rojo");
    }
}

// Limpiar campos de gasto
function limpiarCamposGasto() {
    document.getElementById("nombreGasto").value = "";
    document.getElementById("montoGasto").value = "";
    document.getElementById("fechaGasto").value = new Date().toISOString().split("T")[0]; // Mantener fecha actual
}

// Guardar todo en localStorage
function guardarLocalStorage(mes, presupuesto, gastos) {
    localStorage.setItem(
        "presupuestoApp",
        JSON.stringify({ mes, presupuesto, gastos })
    );
}
