// app.js

const API_URL = "https://68bb0de484055bce63f104c1.mockapi.io/api/v1/extractor_IoT";

let devices = [];
let currentEditId = null;

const deviceList = document.getElementById("device-list");
const addDeviceForm = document.getElementById("addDeviceForm");
const editDeviceForm = document.getElementById("editDeviceForm");
const viewDeviceContent = document.getElementById("viewDeviceContent");

// ---------------------
// Normalizar un dispositivo
// ---------------------
function normalizeDevice(d) {
  return {
    id: d.id,
    name: d.name || "Sin nombre",
    descripcion: d.descripcion || "",
    ip: d.ip || "",
    status: d.status || "Apagado",
    registros: Array.isArray(d.registros)
      ? d.registros
      : (d.registros ? [d.registros] : []),
  };
}

// ---------------------
// Obtener dispositivos
// ---------------------
async function fetchDevices() {
  try {
    const res = await fetch(API_URL);
    const raw = await res.json();
    devices = raw.map(normalizeDevice);
    renderDevices();
  } catch (error) {
    console.error("Error obteniendo dispositivos:", error);
    deviceList.innerHTML = `<p class="text-danger">Error cargando dispositivos. Revisa la consola.</p>`;
  }
}

// ---------------------
// Renderizar lista
// ---------------------
function renderDevices() {
  deviceList.innerHTML = "";

  if (!devices.length) {
    deviceList.innerHTML = `<p class="text-muted text-center">No hay dispositivos registrados.</p>`;
    return;
  }

  devices.forEach((device) => {
    const col = document.createElement("div");
    col.className = "col-md-4";

    let statusClass = "bg-primary";
    const status = String(device.status).toLowerCase();
    if (status === "apagado") statusClass = "bg-secondary";
    else if (status === "en funcionamiento") statusClass = "bg-success";

    col.innerHTML = `
      <div class="card shadow-sm mb-3">
        <div class="card-body">
          <h5 class="card-title">${escapeHtml(device.name)}</h5>
          <p class="card-text">${escapeHtml(device.descripcion)}</p>
          <p class="mb-1"><strong>IP:</strong> ${escapeHtml(device.ip)}</p>
          <span class="badge ${statusClass}">
            ${escapeHtml(device.status)}
          </span>
          <div class="mt-3">
            <button class="btn btn-sm btn-info me-1" onclick="viewDevice('${device.id}')">Ver</button>
            <button class="btn btn-sm btn-warning me-1" onclick="loadEditDevice('${device.id}')">Editar</button>
            <button class="btn btn-sm btn-danger" onclick="deleteDevice('${device.id}')">Eliminar</button>
          </div>
        </div>
      </div>
    `;
    deviceList.appendChild(col);
  });
}

// ---------------------
// Escapar HTML
// ---------------------
function escapeHtml(text) {
  if (text === undefined || text === null) return "";
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------------------
// Agregar dispositivo
// ---------------------
addDeviceForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(addDeviceForm);
  const newDevice = {
    name: fd.get("name"),
    descripcion: fd.get("descripcion"),
    ip: fd.get("ip"),
    status: "Apagado",
    registros: ["Apagado"],
  };

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newDevice),
    });
    const created = normalizeDevice(await res.json());
    devices.push(created);
    renderDevices();
    addDeviceForm.reset();
    bootstrap.Modal.getInstance(document.getElementById("addDeviceModal")).hide();
  } catch (error) {
    console.error("Error al agregar dispositivo:", error);
    alert("Ocurrió un error al crear el dispositivo. Revisa la consola.");
  }
});

// ---------------------
// Cargar datos en modal de edición
// ---------------------
function loadEditDevice(id) {
  const device = devices.find((d) => d.id === id);
  if (!device) return alert("Dispositivo no encontrado.");

  currentEditId = id;
  editDeviceForm.querySelector("input[name='id']").value = device.id;
  editDeviceForm.querySelector("input[name='name']").value = device.name;
  editDeviceForm.querySelector("textarea[name='descripcion']").value = device.descripcion;
  editDeviceForm.querySelector("input[name='ip']").value = device.ip;

  new bootstrap.Modal(document.getElementById("editDeviceModal")).show();
}

// ---------------------
// Actualizar dispositivo
// ---------------------
editDeviceForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentEditId) return;

  const device = devices.find((d) => d.id === currentEditId);
  if (!device) return alert("Dispositivo no encontrado.");

  const fd = new FormData(editDeviceForm);

  let updatedRegistros = Array.isArray(device.registros) ? [...device.registros] : [];
  if (updatedRegistros.length >= 10) updatedRegistros.shift();
  updatedRegistros.push("Apagado");

  const payload = {
    name: fd.get("name"),
    descripcion: fd.get("descripcion"),
    ip: fd.get("ip"),
    status: "Apagado", // Siempre se guarda como Apagado al actualizar
    registros: updatedRegistros,
  };

  try {
    const res = await fetch(`${API_URL}/${currentEditId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const updated = normalizeDevice(await res.json());
    devices = devices.map(d => d.id === currentEditId ? updated : d);
    renderDevices();
    editDeviceForm.reset();
    bootstrap.Modal.getInstance(document.getElementById("editDeviceModal")).hide();
    currentEditId = null;
  } catch (error) {
    console.error("Error al actualizar:", error);
    alert("Ocurrió un error al actualizar el dispositivo. Revisa la consola.");
  }
});

// ---------------------
// Eliminar dispositivo
// ---------------------
async function deleteDevice(id) {
  if (!confirm("¿Seguro que deseas eliminar este dispositivo?")) return;
  try {
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    devices = devices.filter(d => d.id !== id);
    renderDevices();
  } catch (error) {
    console.error("Error al eliminar:", error);
    alert("Ocurrió un error al eliminar. Revisa la consola.");
  }
}

// ---------------------
// Ver detalles
// ---------------------
function viewDevice(id) {
  const device = devices.find((d) => d.id === id);
  if (!device) return alert("Dispositivo no encontrado.");

  viewDeviceContent.innerHTML = `
    <ul class="list-group">
      <li class="list-group-item"><strong>ID:</strong> ${escapeHtml(device.id)}</li>
      <li class="list-group-item"><strong>Nombre:</strong> ${escapeHtml(device.name)}</li>
      <li class="list-group-item"><strong>Descripción:</strong> ${escapeHtml(device.descripcion)}</li>
      <li class="list-group-item"><strong>IP:</strong> ${escapeHtml(device.ip)}</li>
      <li class="list-group-item"><strong>Estado:</strong> ${escapeHtml(device.status)}</li>
    </ul>
  `;
  new bootstrap.Modal(document.getElementById("viewDeviceModal")).show();
}

// ---------------------
// Inicializar
// ---------------------
fetchDevices();
