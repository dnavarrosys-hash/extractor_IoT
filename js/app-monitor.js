// app-monitor.js
const API_URL = "https://68bb0de484055bce63f104c1.mockapi.io/api/v1/extractor_IoT"; // ajusta si hace falta

let devicesMonitor;

// escapar HTML
function escapeHtml(text) {
  if (text === undefined || text === null) return "";
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// normalizar 'registro' (últimos 10)
function normalizeRegistro(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(r => {
      if (r === null || r === undefined) return "";
      if (typeof r === "string" || typeof r === "number" || typeof r === "boolean") return String(r);
      if (typeof r === "object") {
        if (r.estado) return String(r.estado);
        if (r.estadoActual) return String(r.estadoActual);
        if (r.status) return String(r.status);
        try { return JSON.stringify(r); } catch { return String(r); }
      }
      return String(r);
    }).slice(-10);
  }
  return [String(raw)].slice(-10);
}

// clase según status
function statusClassFor(status) {
  if (!status) return "status-off";
  const s = String(status).toLowerCase();
  if (s.includes("en funcionamiento") || s.includes("encendido")) return "status-on";
  if (s.includes("apagado") || s === "off") return "status-off";
  return "status-other";
}

// render
async function fetchAndRender() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const devices = await res.json();

    devicesMonitor.innerHTML = "";

    devices.forEach(device => {
      const status = device.status || "Apagado";
      const registros = normalizeRegistro(device.registro);

      const imgSrc = String(status).toLowerCase().includes("en funcionamiento") || String(status).toLowerCase().includes("encendido")
        ? "img/on.png"
        : "img/off.png";

      const statusCls = statusClassFor(status);

      const registrosReversed = [...registros].reverse();
      const registrosHtml = registrosReversed.length
        ? registrosReversed.map((r, i) => `<tr><td>${i+1}</td><td>${escapeHtml(r)}</td></tr>`).join("")
        : `<tr><td colspan="2" class="text-muted text-center">Sin registros</td></tr>`;

      const row = document.createElement("div");
      row.className = "col-12 mb-3";

      row.innerHTML = `
        <div class="card device-card p-3">
          <div class="row g-3 align-items-center">
            <div class="col-md-4 d-flex align-items-center">
              <img src="${imgSrc}" alt="estado" class="device-img me-3" style="width:100px;height:100px;object-fit:cover;border-radius:8px;">
              <div>
                <h5 class="mb-1">${escapeHtml(device.name)}</h5>
                <p class="mb-1 text-muted">${escapeHtml(device.descripcion || "")}</p>
                <div class="mt-2">
                  <span class="status-text ${statusCls}">${escapeHtml(status)}</span>
                </div>
              </div>
            </div>
            <div class="col-md-8">
              <h6 class="mb-2">Últimos ${registros.length} estados</h6>
              <div class="table-responsive">
                <table class="table table-sm table-striped mb-0">
                  <thead class="table-light">
                    <tr><th style="width:60px">#</th><th>Estatus</th></tr>
                  </thead>
                  <tbody>
                    ${registrosHtml}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      `;

      devicesMonitor.appendChild(row);
    });
  } catch (err) {
    console.error("Error obteniendo dispositivos:", err);
    devicesMonitor.innerHTML = `<p class="text-danger">Error cargando dispositivos. Revisa la consola.</p>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  devicesMonitor = document.getElementById("devicesMonitor");
  if (!devicesMonitor) {
    console.error("No se encontró el contenedor #devicesMonitor en el DOM.");
    return;
  }
  fetchAndRender();
  setInterval(fetchAndRender, 2000);
});
