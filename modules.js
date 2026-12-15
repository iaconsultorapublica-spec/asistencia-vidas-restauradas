// =============================================================================
// VIDAS RESTAURADAS TABIO - MÓDULOS UNIFICADOS v4.0
// Portal de Roles (Servicio / Consolidación / Pastor) + Integración + Informes
// =============================================================================

let currentRole = null; // 'servicio' | 'consolidacion' | 'pastor'
let consolidacionRecords = [];
let integracionRecords = [];
let pastorCharts = { attendance: null, groups: null, situacion: null, consolidadores: null };

const MESES_ES_UPPER = ["", "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
const MESES_ES_SHORT = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

// Cargar caché local de consolidación e integración al iniciar
(function initModulesCache() {
  try {
    const sc = localStorage.getItem("church_consolidacion_records");
    if (sc) consolidacionRecords = JSON.parse(sc);
  } catch (e) {}
  try {
    const si = localStorage.getItem("church_integracion_records");
    if (si) integracionRecords = JSON.parse(si);
  } catch (e) {}
})();

function saveConsolidacionLocal() {
  try { localStorage.setItem("church_consolidacion_records", JSON.stringify(consolidacionRecords)); } catch (e) {}
}

function saveIntegracionLocal() {
  try { localStorage.setItem("church_integracion_records", JSON.stringify(integracionRecords)); } catch (e) {}
}

function applyCloudConsolidacion(list) {
  consolidacionRecords = Array.isArray(list) ? list : [];
  saveConsolidacionLocal();
}

function applyCloudIntegracion(list) {
  integracionRecords = Array.isArray(list) ? list : [];
  saveIntegracionLocal();
}

function onCloudDataUpdated() {
  const statusEl = document.getElementById("portalSyncStatus");
  if (statusEl) {
    statusEl.innerHTML = `<span>✅</span><span>Drive sincronizado · ${members.length} miembros · ${consolidacionRecords.length} consolidación · v4.0</span>`;
  }
  if (currentRole === "consolidacion") {
    renderConsolidacion();
    renderIntegracion();
  } else if (currentRole === "pastor") {
    renderPastorDashboard();
  }
}

// =============================================================================
// 1. PORTAL DE ROLES (1 TOQUE, SIN CLAVES)
// =============================================================================
function enterRole(role) {
  currentRole = role;
  document.getElementById("rolePortal").classList.add("hidden");
  const shell = document.getElementById("appShell");
  shell.classList.remove("hidden");
  shell.classList.add("flex");

  // Ocultar todas las vistas y barras específicas
  document.getElementById("viewServicio").classList.add("hidden");
  document.getElementById("viewConsolidacion").classList.add("hidden");
  document.getElementById("viewPastor").classList.add("hidden");
  document.getElementById("servicioSundayBar").classList.add("hidden");
  document.getElementById("servicioKpiBar").classList.add("hidden");
  document.getElementById("servicioBottomBar").classList.add("hidden");
  document.getElementById("consolidacionBottomBar").classList.add("hidden");

  const badge = document.getElementById("currentRoleBadge");
  if (role === "servicio") {
    badge.textContent = "Servicio";
    document.getElementById("viewServicio").classList.remove("hidden");
    document.getElementById("servicioSundayBar").classList.remove("hidden");
    document.getElementById("servicioKpiBar").classList.remove("hidden");
    document.getElementById("servicioBottomBar").classList.remove("hidden");
    renderApp();
  } else if (role === "consolidacion") {
    badge.textContent = "Consolidación";
    document.getElementById("viewConsolidacion").classList.remove("hidden");
    document.getElementById("consolidacionBottomBar").classList.remove("hidden");
    renderConsolidacion();
    renderIntegracion();
  } else if (role === "pastor") {
    badge.textContent = "Pastor";
    document.getElementById("viewPastor").classList.remove("hidden");
    renderPastorDashboard();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showRolePortal() {
  currentRole = null;
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("appShell").classList.remove("flex");
  document.getElementById("rolePortal").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =============================================================================
// CRUCE AUTOMÁTICO DE ASISTENCIA (SERVICIO <-> CONSOLIDACIÓN)
// =============================================================================
function getSortedRecordedSundays() {
  return Object.keys(attendance || {})
    .filter(d => attendance[d] && Object.keys(attendance[d]).some(k => attendance[d][k]))
    .sort(); // ascendente YYYY-MM-DD
}

function findMatchingMemberByName(rawName) {
  const target = normalizeText(rawName);
  if (!target) return null;
  // 1. Coincidencia exacta
  let found = members.find(m => normalizeText(m.nombre) === target);
  if (found) return found;
  // 2. Coincidencia por primeros 2 tokens (ej. "ADRIANA CASTRO" vs "ADRIANA CASTRO TRIANA")
  const tokens = target.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const prefix = tokens[0] + " " + tokens[1];
    found = members.find(m => normalizeText(m.nombre).startsWith(prefix));
  }
  return found || null;
}

function getAttendanceCrossInfo(rawName) {
  const member = findMatchingMemberByName(rawName);
  const recordedSundays = getSortedRecordedSundays();
  if (!member || recordedSundays.length === 0) {
    return { inDirectory: !!member, lastSeen: null, missedRecent: 0, totalSeen: 0 };
  }
  let lastSeen = null;
  let totalSeen = 0;
  recordedSundays.forEach(d => {
    if (attendance[d] && attendance[d][member.id]) {
      lastSeen = d;
      totalSeen++;
    }
  });
  let missedRecent = 0;
  for (let i = recordedSundays.length - 1; i >= 0; i--) {
    const d = recordedSundays[i];
    if (attendance[d] && attendance[d][member.id]) break;
    missedRecent++;
  }
  return { inDirectory: true, lastSeen, missedRecent, totalSeen };
}

function formatDateShortES(isoDate) {
  if (!isoDate) return "";
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${parseInt(m[3], 10)}-${MESES_ES_SHORT[parseInt(m[2], 10)]}`;
}

function postToBackend(payload) {
  return fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).then(r => r.json()).catch(() => {
    return fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload)
    }).then(() => ({ success: true }));
  });
}

// =============================================================================
// 2. MÓDULO DE CONSOLIDACIÓN (SEGUIMIENTO + NUEVOS + INTEGRACIÓN)
// =============================================================================
function switchConsolTab(tab) {
  const tSeg = document.getElementById("tabConsolSeguimiento");
  const tInt = document.getElementById("tabConsolIntegracion");
  const vSeg = document.getElementById("consolSubSeguimiento");
  const vInt = document.getElementById("consolSubIntegracion");
  const bottomBar = document.getElementById("consolidacionBottomBar");

  if (tab === "seguimiento") {
    vSeg.classList.remove("hidden");
    vInt.classList.add("hidden");
    if (bottomBar) bottomBar.classList.remove("hidden");
    tSeg.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-purple-700 text-white shadow tap-effect";
    tInt.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-600 hover:bg-gray-100 tap-effect";
    renderConsolidacion();
  } else {
    vSeg.classList.add("hidden");
    vInt.classList.remove("hidden");
    if (bottomBar) bottomBar.classList.add("hidden");
    tInt.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-purple-700 text-white shadow tap-effect";
    tSeg.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-600 hover:bg-gray-100 tap-effect";
    renderIntegracion();
  }
}

function isVisitaPendiente(visitaStr, segStr) {
  const combined = normalizeText((visitaStr || "") + " " + (segStr || ""));
  if (!combined) return false;
  if (combined.includes("realizo") || combined.includes("realizada") || combined.includes("cancelada")) return false;
  return combined.includes("pendiente") || combined.includes("programar") || combined.includes("visita pastoral");
}

function renderConsolidacion() {
  const q = normalizeText(document.getElementById("consolSearchInput")?.value || "");
  const anio = document.getElementById("consolFilterAnio")?.value || "2026";
  const cons = document.getElementById("consolFilterConsolidador")?.value || "TODOS";
  const sit = document.getElementById("consolFilterSituacion")?.value || "ACTIVOS";

  const filtered = consolidacionRecords.filter(r => {
    if (anio !== "TODOS" && String(r.anio) !== anio) return false;
    if (cons !== "TODOS" && String(r.consolidador || "").toUpperCase() !== cons) return false;
    const s = String(r.situacion || "").toUpperCase();
    if (sit === "ACTIVOS") {
      if (s.includes("CIERRE") || s.includes("HISTÓRICO") || s.includes("HISTORICO")) return false;
    } else if (sit !== "TODOS") {
      if (s !== sit) return false;
    }
    if (q) {
      const hay = normalizeText(`${r.nombre} ${r.telefono} ${r.peticion_oracion} ${r.seguimiento} ${r.consolidador}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // KPIs
  const total = filtered.length;
  const asistentes = filtered.filter(r => String(r.situacion).includes("ASISTENTE")).length;
  const avance = filtered.filter(r => r.situacion === "ESTUDIANTE 1N" || r.situacion === "MIEMBRO").length;
  const visitasPend = filtered.filter(r => isVisitaPendiente(r.visita, r.seguimiento)).length;

  document.getElementById("kpiConsolTotal").textContent = total;
  document.getElementById("kpiConsolAsistentes").textContent = asistentes;
  document.getElementById("kpiConsolAvance").textContent = avance;
  document.getElementById("kpiConsolVisitas").textContent = visitasPend;

  const container = document.getElementById("consolListContainer");
  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-gray-200">No hay registros con los filtros seleccionados.</div>`;
    return;
  }

  // Ordenar más recientes primero
  const sorted = [...filtered].sort((a, b) => Number(b.id) - Number(a.id));

  container.innerHTML = sorted.map(r => {
    const s = String(r.situacion || "ASISTENTE").toUpperCase();
    let sitClass = "bg-emerald-100 text-emerald-800";
    if (s.includes("OCASIONAL") || s.includes("OCACIONAL")) sitClass = "bg-amber-100 text-amber-800";
    else if (s.includes("ESTUDIANTE")) sitClass = "bg-blue-100 text-blue-800";
    else if (s.includes("MIEMBRO")) sitClass = "bg-purple-100 text-purple-800";
    else if (s.includes("CIERRE") || s.includes("HIST")) sitClass = "bg-gray-200 text-gray-600";

    const cross = getAttendanceCrossInfo(r.nombre);
    let attBadge = "";
    if (!s.includes("CIERRE")) {
      if (cross.lastSeen && cross.missedRecent === 0) {
        attBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">✅ Asistió ${formatDateShortES(cross.lastSeen)}</span>`;
      } else if (cross.lastSeen && cross.missedRecent >= 2) {
        attBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-50 text-red-700 border border-red-200">⚠️ ${cross.missedRecent} dom. sin asistir (últ: ${formatDateShortES(cross.lastSeen)})</span>`;
      } else if (cross.lastSeen) {
        attBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">Últ. asist: ${formatDateShortES(cross.lastSeen)}</span>`;
      }
    }

    const phoneClean = formatColombiaWhatsAppPhone(r.telefono);
    const waMsg = encodeURIComponent(`Hola ${getFirstNameCapitalized(r.nombre)}, ¡Dios te bendiga! 🙏 Te saludamos desde tu familia en la Iglesia Cristiana Vidas Restauradas – Sede Tabio. ¿Cómo has estado esta semana? Estamos orando por ti.`);
    const waBtn = phoneClean
      ? `<a href="https://wa.me/${phoneClean}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="tap-effect px-2.5 py-1.5 rounded-xl bg-[#25D366] text-white font-black text-[11px] shadow-sm">💬 WhatsApp</a>`
      : "";

    const visitaTag = isVisitaPendiente(r.visita, r.seguimiento)
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-orange-100 text-orange-800">🏠 Visita Pend.</span>`
      : "";

    return `
      <div class="bg-white rounded-2xl p-3.5 border border-gray-200 shadow-sm space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1 mb-1">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${sitClass}">${s}</span>
              ${r.consolidador ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">👤 ${r.consolidador}</span>` : ""}
              <span class="text-[10px] font-bold text-gray-400">${r.mes || ""} ${r.anio || ""}</span>
              ${visitaTag}
            </div>
            <h3 class="font-black text-base text-gray-900 leading-tight">${r.nombre}</h3>
            <p class="text-xs text-gray-500 mt-0.5">
              ${r.telefono ? `📱 ${r.telefono}` : "Sin teléfono"}
              ${r.municipio ? ` · 📍 ${r.municipio}` : ""}
              ${r.horario ? ` · 🕒 ${r.horario}` : ""}
            </p>
            ${attBadge ? `<div class="mt-1">${attBadge}</div>` : ""}
          </div>
          <div class="flex flex-col space-y-1.5 flex-shrink-0 items-end">
            ${waBtn}
            <button onclick="openEditConsolidacionModal(${r.id})" class="tap-effect px-2.5 py-1.5 rounded-xl bg-vr-blue/10 hover:bg-vr-blue/20 text-vr-blue font-black text-[11px]">✏️ Seguimiento</button>
          </div>
        </div>
        ${r.peticion_oracion && r.peticion_oracion !== "N/A" && r.peticion_oracion !== "NINGUNA" ? `<div class="bg-purple-50/70 border border-purple-100 rounded-xl px-2.5 py-1.5 text-xs text-purple-900"><strong class="font-black">🙏 Oración:</strong> ${r.peticion_oracion}</div>` : ""}
        ${r.seguimiento ? `<div class="bg-gray-50 border border-gray-100 rounded-xl px-2.5 py-1.5 text-xs text-gray-700"><strong class="font-bold">📝 Seguimiento${r.fecha_seguimiento ? ` (${r.fecha_seguimiento})` : ""}:</strong> ${r.seguimiento}</div>` : ""}
      </div>
    `;
  }).join("");
}

function openNewConsolidacionModal() {
  document.getElementById("formNewConsolidacion").reset();
  document.getElementById("ncMunicipio").value = "TABIO";
  document.getElementById("newConsolidacionModal").classList.remove("hidden");
}

function closeNewConsolidacionModal() {
  document.getElementById("newConsolidacionModal").classList.add("hidden");
}

function saveNewConsolidacion(e) {
  e.preventDefault();
  const nombre = document.getElementById("ncNombre").value.trim().toUpperCase();
  if (!nombre) return;

  const now = new Date();
  const anio = String(now.getFullYear());
  const mes = MESES_ES_UPPER[now.getMonth() + 1];
  const todayISO = getTodayDateKey();
  const fechaNac = document.getElementById("ncFechaNac").value;
  const { age, group } = getAgeAndGroupFromBirthDate(fechaNac);
  const telefono = document.getElementById("ncTelefono").value.trim();

  const nextConsolId = consolidacionRecords.length > 0 ? Math.max(...consolidacionRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  const record = {
    id: nextConsolId,
    anio,
    mes,
    nombre,
    telefono,
    horario: document.getElementById("ncHorario").value,
    direccion: document.getElementById("ncDireccion").value.trim(),
    municipio: document.getElementById("ncMunicipio").value.trim().toUpperCase() || "TABIO",
    genero: document.getElementById("ncGenero").value,
    fecha_nacimiento: fechaNac,
    edad: age ? String(age) : "",
    estado_civil: document.getElementById("ncEstadoCivil").value,
    consolidador: document.getElementById("ncConsolidador").value,
    motivo_llegada: document.getElementById("ncMotivo").value,
    quien_invita: document.getElementById("ncQuienInvita").value.trim(),
    peticion_oracion: document.getElementById("ncPeticion").value.trim(),
    seguimiento: "PRIMERA VISITA REGISTRADA",
    fecha_seguimiento: todayISO,
    visita: "N/A",
    situacion: "ASISTENTE"
  };

  // 1. Agregar a Consolidación local
  consolidacionRecords.push(record);
  saveConsolidacionLocal();

  // 2. Agregar automáticamente al Padrón de Servicio si no existe y marcar Presente hoy
  let existingMember = findMatchingMemberByName(nombre);
  if (!existingMember) {
    const nextMemberId = members.length > 0 ? Math.max(...members.map(m => Number(m.id) || 0)) + 1 : 1;
    existingMember = {
      id: nextMemberId,
      nombre,
      genero: record.genero === "FEMENINO" ? "F" : "M",
      fecha_nacimiento: fechaNac,
      edad: age || "",
      grupo: group,
      telefono
    };
    members.push(existingMember);
    saveMembers();
  }
  if (!attendance[currentSundayId]) attendance[currentSundayId] = {};
  attendance[currentSundayId][existingMember.id] = true;
  saveAttendance();

  // Calcular monthDay para marcar P en Drive
  const parts = (currentSundayId || todayISO).split("-");
  const y = parseInt(parts[0], 10);
  const mo = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const monthDay = (d < 10 ? "0" + d : d) + "-" + MESES_ES_SHORT[mo];

  closeNewConsolidacionModal();
  document.getElementById("consolFilterAnio").value = anio;
  renderConsolidacion();
  updateKPIs();

  postToBackend({
    action: "add_consolidacion",
    record,
    year: y,
    monthDay
  });

  alert(`✅ ¡${nombre} registrado(a) con éxito!\n\n• Guardado en Consolidación (Consolidador: ${record.consolidador})\n• Agregado al Padrón de Servicio\n• Marcado(a) PRESENTE hoy automáticamente`);
}

function openEditConsolidacionModal(id) {
  const rec = consolidacionRecords.find(r => Number(r.id) === Number(id));
  if (!rec) return;
  document.getElementById("ecId").value = rec.id;
  document.getElementById("ecTitleName").textContent = rec.nombre;
  document.getElementById("ecSituacion").value = rec.situacion || "ASISTENTE";
  document.getElementById("ecConsolidador").value = rec.consolidador || "ANA";
  document.getElementById("ecTelefono").value = rec.telefono || "";
  document.getElementById("ecFechaSeg").value = rec.fecha_seguimiento || getTodayDateKey();
  document.getElementById("ecSeguimiento").value = rec.seguimiento || "";
  document.getElementById("ecVisita").value = rec.visita || "N/A";
  document.getElementById("ecPeticion").value = rec.peticion_oracion || "";
  document.getElementById("editConsolidacionModal").classList.remove("hidden");
}

function closeEditConsolidacionModal() {
  document.getElementById("editConsolidacionModal").classList.add("hidden");
}

function saveEditConsolidacion(e) {
  e.preventDefault();
  const id = Number(document.getElementById("ecId").value);
  const rec = consolidacionRecords.find(r => Number(r.id) === id);
  if (!rec) return;

  rec.situacion = document.getElementById("ecSituacion").value;
  rec.consolidador = document.getElementById("ecConsolidador").value;
  rec.telefono = document.getElementById("ecTelefono").value.trim();
  rec.fecha_seguimiento = document.getElementById("ecFechaSeg").value || getTodayDateKey();
  rec.seguimiento = document.getElementById("ecSeguimiento").value.trim();
  rec.visita = document.getElementById("ecVisita").value.trim() || "N/A";
  rec.peticion_oracion = document.getElementById("ecPeticion").value.trim();

  saveConsolidacionLocal();
  closeEditConsolidacionModal();
  renderConsolidacion();

  postToBackend({ action: "update_consolidacion", record: rec });
  alert(`✅ Seguimiento de "${rec.nombre}" actualizado y guardado en Google Drive.`);
}

// --- SUB-MÓDULO ACTIVIDADES DE INTEGRACIÓN ---
function renderIntegracion() {
  const resp = document.getElementById("intFilterResp")?.value || "TODOS";
  const conf = document.getElementById("intFilterConf")?.value || "TODOS";

  const filtered = integracionRecords.filter(r => {
    if (resp !== "TODOS" && String(r.responsable || "").toUpperCase() !== resp) return false;
    if (conf !== "TODOS" && String(r.confirmacion || "").toUpperCase() !== conf) return false;
    return true;
  });

  document.getElementById("kpiIntTotal").textContent = filtered.length;
  document.getElementById("kpiIntConf").textContent = filtered.filter(r => r.confirmacion === "ASISTIRA").length;
  document.getElementById("kpiIntNinos").textContent = filtered.reduce((acc, r) => acc + (Number(r.cant_ninos) || 0), 0);
  document.getElementById("kpiIntAsist").textContent = filtered.filter(r => r.asistencia).length;

  const container = document.getElementById("integracionListContainer");
  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border">No hay invitados con esos filtros.</div>`;
    return;
  }

  container.innerHTML = filtered.map(r => {
    const confBadge = r.confirmacion === "ASISTIRA"
      ? "bg-emerald-100 text-emerald-800"
      : (r.confirmacion === "NO ASISTIRA" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800");
    return `
      <div class="bg-white rounded-2xl p-3 border border-gray-200 shadow-sm flex items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1 mb-0.5">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${confBadge}">${r.confirmacion}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">👤 ${r.responsable}</span>
            ${r.cant_ninos > 0 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">👶 ${r.cant_ninos} niño(s) ${r.edades_ninos ? `(${r.edades_ninos})` : ""}</span>` : ""}
          </div>
          <p class="font-black text-sm text-gray-900 truncate">${r.invitado}</p>
          ${r.telefono ? `<p class="text-[11px] text-gray-500">📱 ${r.telefono}</p>` : ""}
        </div>
        <button onclick="toggleIntegracionAsistencia(${r.id})" class="tap-effect px-3 py-2 rounded-xl font-black text-xs flex-shrink-0 ${r.asistencia ? 'bg-vr-green text-white shadow' : 'bg-gray-100 text-gray-600 border border-gray-300'}">
          ${r.asistencia ? "✓ Asistió" : "○ Marcar"}
        </button>
      </div>
    `;
  }).join("");
}

function toggleIntegracionAsistencia(id) {
  const rec = integracionRecords.find(r => Number(r.id) === Number(id));
  if (!rec) return;
  rec.asistencia = !rec.asistencia;
  saveIntegracionLocal();
  renderIntegracion();
  postToBackend({ action: "update_integracion", record: rec });
}

function openNewIntegracionModal() {
  document.getElementById("formNewIntegracion").reset();
  document.getElementById("newIntegracionModal").classList.remove("hidden");
}

function closeNewIntegracionModal() {
  document.getElementById("newIntegracionModal").classList.add("hidden");
}

function saveNewIntegracion(e) {
  e.preventDefault();
  const invitado = document.getElementById("niInvitado").value.trim().toUpperCase();
  if (!invitado) return;
  const now = new Date();
  const nextId = integracionRecords.length > 0 ? Math.max(...integracionRecords.map(r => Number(r.id) || 0)) + 1 : 1;
  const rec = {
    id: nextId,
    evento: "INTEGRACIÓN " + MESES_ES_SHORT[now.getMonth() + 1].toUpperCase() + " " + now.getFullYear(),
    anio: String(now.getFullYear()),
    mes: MESES_ES_UPPER[now.getMonth() + 1],
    invitado,
    telefono: document.getElementById("niTelefono").value.trim(),
    responsable: document.getElementById("niResp").value,
    confirmacion: document.getElementById("niConf").value,
    cant_ninos: Number(document.getElementById("niNinos").value || 0),
    edades_ninos: document.getElementById("niEdades").value.trim(),
    asistencia: false
  };
  integracionRecords.push(rec);
  saveIntegracionLocal();
  closeNewIntegracionModal();
  renderIntegracion();
  postToBackend({ action: "add_integracion", record: rec });
}

// =============================================================================
// 3. PANEL EJECUTIVO MENSUAL DEL PASTOR
// =============================================================================
function getPastorFilterScope() {
  const val = document.getElementById("pastorMonthSelect")?.value || "2026-12";
  const [yearStr, monthPart] = val.split("-");
  const isAllYear = monthPart === "ALL";
  const monthNum = isAllYear ? null : parseInt(monthPart, 10);
  const monthName = isAllYear ? null : MESES_ES_UPPER[monthNum];
  return { val, yearStr, isAllYear, monthNum, monthName };
}

function renderPastorDashboard() {
  const scope = getPastorFilterScope();
  const totalPadron = members.length;

  // 1. Filtrar domingos de Servicio del periodo seleccionado
  const recordedSundays = getSortedRecordedSundays().filter(d => {
    if (!d.startsWith(scope.yearStr + "-")) return false;
    if (!scope.isAllYear && !d.startsWith(scope.val + "-")) return false;
    return true;
  });

  const sundayCounts = recordedSundays.map(d => {
    const map = attendance[d] || {};
    let c = 0;
    members.forEach(m => { if (map[m.id]) c++; });
    return { dateId: d, label: formatDateShortES(d), count: c };
  });

  const avgAtt = sundayCounts.length > 0
    ? Math.round(sundayCounts.reduce((a, b) => a + b.count, 0) / sundayCounts.length)
    : 0;
  const avgPct = totalPadron > 0 ? ((avgAtt / totalPadron) * 100).toFixed(1) : "0.0";

  // 2. Filtrar Consolidación del periodo (y del año)
  const consolYear = consolidacionRecords.filter(r => String(r.anio) === scope.yearStr);
  const consolPeriod = scope.isAllYear
    ? consolYear
    : consolYear.filter(r => String(r.mes || "").toUpperCase() === scope.monthName);

  const consolActiveYear = consolYear.filter(r => {
    const s = String(r.situacion || "").toUpperCase();
    return s && !s.includes("CIERRE") && !s.includes("HIST");
  });

  const visitasPendientes = consolidacionRecords.filter(r =>
    !String(r.situacion || "").includes("CIERRE") && isVisitaPendiente(r.visita, r.seguimiento)
  );
  const peticionesActivas = consolActiveYear.filter(r => {
    const p = String(r.peticion_oracion || "").trim().toUpperCase();
    return p && p !== "N/A" && p !== "NINGUNA" && p !== "SIN PETICIÓN" && p !== "-";
  });

  // Actualizar KPIs Pastorales
  document.getElementById("pastorKpiAvgAtt").textContent = avgAtt;
  document.getElementById("pastorKpiAvgPct").textContent = `${avgPct}% del padrón`;
  document.getElementById("pastorKpiPadron").textContent = totalPadron;
  document.getElementById("pastorKpiSundays").textContent = `${sundayCounts.length} domingo(s) con datos`;
  document.getElementById("pastorKpiNewConsol").textContent = consolPeriod.length;
  document.getElementById("pastorKpiRetencion").textContent = `${consolActiveYear.length} activos en ${scope.yearStr}`;
  document.getElementById("pastorKpiVisitas").textContent = visitasPendientes.length;
  document.getElementById("pastorKpiOracion").textContent = `visitas · ${peticionesActivas.length} peticiones`;

  // --- GRÁFICA 1: Asistencia Dominical ---
  if (typeof Chart !== "undefined") {
    if (pastorCharts.attendance) pastorCharts.attendance.destroy();
    pastorCharts.attendance = new Chart(document.getElementById("chartPastorAttendance"), {
      type: "bar",
      data: {
        labels: sundayCounts.length > 0 ? sundayCounts.map(s => s.label) : ["Sin registros"],
        datasets: [{
          label: "Presentes",
          data: sundayCounts.length > 0 ? sundayCounts.map(s => s.count) : [0],
          backgroundColor: "#236B2B",
          borderRadius: 8
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    // --- GRÁFICA 2: Grupos Etarios ---
    const groupCounts = { "Niños": 0, "Jóvenes": 0, "Adultos": 0, "Mayores": 0 };
    members.forEach(m => {
      const g = m.grupo || "";
      if (g.includes("Niños")) groupCounts["Niños"]++;
      else if (g.includes("Jóvenes")) groupCounts["Jóvenes"]++;
      else if (g.includes("Mayores")) groupCounts["Mayores"]++;
      else groupCounts["Adultos"]++;
    });
    if (pastorCharts.groups) pastorCharts.groups.destroy();
    pastorCharts.groups = new Chart(document.getElementById("chartPastorGroups"), {
      type: "doughnut",
      data: {
        labels: Object.keys(groupCounts),
        datasets: [{
          data: Object.values(groupCounts),
          backgroundColor: ["#F59E0B", "#3B82F6", "#10B981", "#8B5CF6"]
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });

    // --- GRÁFICA 3: Situación Consolidación ---
    const sitCounts = { "ASISTENTE": 0, "OCASIONAL": 0, "ESTUDIANTE 1N": 0, "MIEMBRO": 0, "CIERRE": 0 };
    consolYear.forEach(r => {
      const s = String(r.situacion || "").toUpperCase();
      if (s === "ASISTENTE") sitCounts["ASISTENTE"]++;
      else if (s.includes("OCASIONAL") || s.includes("OCACIONAL")) sitCounts["OCASIONAL"]++;
      else if (s.includes("ESTUDIANTE")) sitCounts["ESTUDIANTE 1N"]++;
      else if (s.includes("MIEMBRO")) sitCounts["MIEMBRO"]++;
      else if (s.includes("CIERRE")) sitCounts["CIERRE"]++;
    });
    if (pastorCharts.situacion) pastorCharts.situacion.destroy();
    pastorCharts.situacion = new Chart(document.getElementById("chartPastorSituacion"), {
      type: "bar",
      data: {
        labels: Object.keys(sitCounts),
        datasets: [{
          label: "Personas",
          data: Object.values(sitCounts),
          backgroundColor: ["#10B981", "#F59E0B", "#3B82F6", "#7C3AED", "#9CA3AF"],
          borderRadius: 6
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    // --- GRÁFICA 4: Activos por Consolidador ---
    const consMap = { ANA: 0, EDUARDO: 0, LIZ: 0, SARA: 0, YANETH: 0, YENNIFER: 0 };
    consolActiveYear.forEach(r => {
      const c = String(r.consolidador || "").toUpperCase();
      if (c) consMap[c] = (consMap[c] || 0) + 1;
    });
    if (pastorCharts.consolidadores) pastorCharts.consolidadores.destroy();
    pastorCharts.consolidadores = new Chart(document.getElementById("chartPastorConsolidadores"), {
      type: "bar",
      data: {
        labels: Object.keys(consMap),
        datasets: [{
          label: "Activos",
          data: Object.values(consMap),
          backgroundColor: "#6D28D9",
          borderRadius: 6
        }]
      },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    });
  }

  // --- LISTAS PASTORALES ---
  const visitasEl = document.getElementById("pastorVisitasList");
  visitasEl.innerHTML = visitasPendientes.length === 0
    ? `<p class="text-xs text-gray-500">No hay visitas pastorales pendientes.</p>`
    : visitasPendientes.map(r => `
      <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
        <div class="flex justify-between font-black text-gray-900"><span>${r.nombre}</span><span class="text-amber-800">👤 ${r.consolidador}</span></div>
        <p class="text-gray-600 mt-0.5">📱 ${r.telefono || "Sin tel."} ${r.direccion ? `· 📍 ${r.direccion}` : ""}</p>
        <p class="text-amber-900 mt-0.5 font-semibold">${r.visita !== "N/A" ? r.visita : r.seguimiento}</p>
      </div>
    `).join("");

  const petEl = document.getElementById("pastorPeticionesList");
  petEl.innerHTML = peticionesActivas.length === 0
    ? `<p class="text-xs text-gray-500">No hay peticiones registradas en este periodo.</p>`
    : peticionesActivas.slice(0, 25).map(r => `
      <div class="p-2.5 rounded-xl bg-purple-50 border border-purple-100 text-xs">
        <div class="flex justify-between font-black text-purple-900"><span>${r.nombre}</span><span class="text-[10px] font-bold text-purple-600">${r.mes} ${r.anio}</span></div>
        <p class="text-gray-700 mt-0.5">🙏 ${r.peticion_oracion}</p>
      </div>
    `).join("");

  // --- ALERTAS DE AUSENCIA ---
  const ausentes = consolActiveYear.filter(r => {
    const info = getAttendanceCrossInfo(r.nombre);
    return info.inDirectory && info.missedRecent >= 2;
  });
  const ausEl = document.getElementById("pastorAlertasAusencia");
  ausEl.innerHTML = ausentes.length === 0
    ? `<p class="text-xs text-gray-500 col-span-2">¡Excelente! No hay alertas de consolidados activos con 2+ domingos sin asistir.</p>`
    : ausentes.map(r => {
      const info = getAttendanceCrossInfo(r.nombre);
      return `
        <div class="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs flex justify-between items-center gap-2">
          <div class="min-w-0">
            <p class="font-black text-gray-900 truncate">${r.nombre}</p>
            <p class="text-red-700 font-semibold">${info.missedRecent} dom. ausente · 👤 ${r.consolidador}</p>
          </div>
          ${r.telefono ? `<a href="https://wa.me/${formatColombiaWhatsAppPhone(r.telefono)}" target="_blank" class="px-2 py-1 rounded-lg bg-[#25D366] text-white font-black text-[10px] flex-shrink-0">💬</a>` : ""}
        </div>
      `;
    }).join("");
}

function exportPastorMonthlyExcel() {
  const scope = getPastorFilterScope();
  const recordedSundays = getSortedRecordedSundays().filter(d =>
    d.startsWith(scope.yearStr + "-") && (scope.isAllYear || d.startsWith(scope.val + "-"))
  );

  const wb = XLSX.utils.book_new();

  // Hoja 1: Resumen Ejecutivo
  const resumenRows = [
    ["IGLESIA CRISTIANA VIDAS RESTAURADAS - SEDE TABIO"],
    ["INFORME EJECUTIVO PASTORAL MENSUAL (SERVICIO + CONSOLIDACIÓN)"],
    ["Periodo:", scope.val, "Generado:", new Date().toLocaleString()],
    [],
    ["RESUMEN MINISTERIO DE SERVICIO"],
    ["Domingo", "Presentes", "Padrón Total", "% Asistencia"]
  ];
  recordedSundays.forEach(d => {
    const map = attendance[d] || {};
    let c = 0;
    members.forEach(m => { if (map[m.id]) c++; });
    const pct = members.length > 0 ? ((c / members.length) * 100).toFixed(1) + "%" : "0%";
    resumenRows.push([d, c, members.length, pct]);
  });

  const consolYear = consolidacionRecords.filter(r => String(r.anio) === scope.yearStr);
  resumenRows.push([], ["RESUMEN MINISTERIO DE CONSOLIDACIÓN (" + scope.yearStr + ")"]);
  resumenRows.push(["Situación", "Cantidad"]);
  const sitCountMap = {};
  consolYear.forEach(r => {
    const s = r.situacion || "SIN ESTADO";
    sitCountMap[s] = (sitCountMap[s] || 0) + 1;
  });
  Object.keys(sitCountMap).forEach(k => resumenRows.push([k, sitCountMap[k]]));

  const wsResumen = XLSX.utils.aoa_to_sheet(resumenRows);
  XLSX.utils.book_append_sheet(wb, wsResumen, "Resumen_Pastoral");

  // Hoja 2: Detalle Consolidación
  const consolRows = [
    ["Año", "Mes", "Nombre", "Teléfono", "Consolidador", "Situación", "Petición de Oración", "Seguimiento", "Fecha Seg.", "Visita"]
  ];
  consolYear.forEach(r => {
    consolRows.push([r.anio, r.mes, r.nombre, r.telefono, r.consolidador, r.situacion, r.peticion_oracion, r.seguimiento, r.fecha_seguimiento, r.visita]);
  });
  const wsConsol = XLSX.utils.aoa_to_sheet(consolRows);
  XLSX.utils.book_append_sheet(wb, wsConsol, "Consolidacion_" + scope.yearStr);

  XLSX.writeFile(wb, `Informe_Pastoral_${scope.val}_VidasRestauradas.xlsx`);
}
