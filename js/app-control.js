// app-control.js
const API_URL = "https://68bb0de484055bce63f104c1.mockapi.io/api/v1/extractor_IoT";

// DOM
const devicesContainer = document.getElementById("devicesContainer");

// Trae dispositivos y renderiza
async function fetchDevices() {
  try {
    const res = await fetch(API_URL);
    const devices = await res.json();

    devicesContainer.innerHTML = "";

    devices.forEach(device => {
      // Imagen según estado
      const imgSrc = device.status === "En funcionamiento"
        ? "img/on.png"
        : "img/off.png";

      // Build tarjeta
      const deviceRow = document.createElement("div");
      deviceRow.className = "col-12 mb-3";

      deviceRow.innerHTML = `
        <div class="device-card">
          <div class="row align-items-center">
            <!-- Imagen izquierda -->
            <div class="col-2 text-center">
              <img src="${imgSrc}" alt="device" class="img-fluid" style="max-width:60px;">
            </div>

            <!-- Datos centro -->
            <div class="col-8">
              <h5 class="mb-1">${escapeHtml(device.name)}</h5>
              <p class="mb-1">${escapeHtml(device.descripcion || "")}</p>

              <p class="mb-0">
                <span class="me-2"><strong>Estatus:</strong></span>
                <span class="${device.status === "En funcionamiento" ? "status on" : "status off"}">
                  ${escapeHtml(device.status || "Apagado")}
                </span>
              </p>
            </div>

            <!-- Switch derecha -->
            <div class="col-2 text-center">
              <label class="switch">
                <input type="checkbox" ${device.status === "En funcionamiento" ? "checked" : ""} 
                  onchange="toggleStatus('${device.id}', this.checked)">
                <span class="slider"></span>
              </label>
            </div>
          </div>
        </div>
      `;

      devicesContainer.appendChild(deviceRow);
    });
  } catch (error) {
    console.error("Error obteniendo dispositivos:", error);
    devicesContainer.innerHTML = `<p class="text-danger">Error cargando dispositivos. Revisa la consola.</p>`;
  }
}

// Escapa HTML simple
function escapeHtml(text) {
  if (text === undefined || text === null) return "";
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Alternar status y guardar registro (máx 10)
async function toggleStatus(id, isOn) {
  try {
    const res = await fetch(`${API_URL}/${id}`);
    const device = await res.json();

    const newStatus = isOn ? "En funcionamiento" : "Apagado";

    // Asegurar array 'registro'
    let registros = device.registro || [];
    if (!Array.isArray(registros)) registros = [];

    if (registros.length >= 10) registros.shift();
    registros.push(newStatus);

    // Actualizar dispositivo
    const payload = {
      name: device.name,
      descripcion: device.descripcion,
      ip: device.ip,
      status: newStatus,
      registro: registros
    };

    await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    // Refrescar
    await fetchDevices();
  } catch (error) {
    console.error("Error al cambiar status:", error);
  }
}

// Inicializar
document.addEventListener("DOMContentLoaded", () => {
  fetchDevices();
});
