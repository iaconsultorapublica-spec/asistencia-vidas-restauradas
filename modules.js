// =============================================================================
// VIDAS RESTAURADAS TABIO - MÓDULOS UNIFICADOS v4.0
// Portal de Roles (Servicio / Consolidación / Pastor) + Integración + Informes
// =============================================================================

let currentRole = null; // 'servicio' | 'consolidacion' | 'goticas' | 'eventos' | 'pastor'
let currentPastorView = "home"; // 'home' | 'servicio' | 'consolidacion' | 'goticas' | 'eventos'
let consolidacionRecords = [];
let integracionRecords = [];
let goticasRecords = [];
let goticasEntradasRecords = [];
let currentGoticasTab = "inventario"; // 'inventario' | 'entradas' | 'salidas'
let eventosRecords = [];
let activeEventoId = null;
let activeEventoFilter = "TODOS";
let pastorCharts = { attendance: null, groups: null, weeklyGroups: null, situacion: null, consolidadores: null, monthlyNew: null, goticasMonth: null, goticasTop: null, eventosList: null, eventosCat: null };

const MESES_ES_UPPER = ["", "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
const MESES_ES_SHORT = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

// Cargar caché local de consolidación, integración y goticas al iniciar
(function initModulesCache() {
  try {
    const sc = localStorage.getItem("church_consolidacion_records");
    if (sc) consolidacionRecords = JSON.parse(sc);
  } catch (e) {}
  try {
    const si = localStorage.getItem("church_integracion_records");
    if (si) integracionRecords = JSON.parse(si);
  } catch (e) {}
  try {
    const sg = localStorage.getItem("church_goticas_records");
    if (sg) goticasRecords = JSON.parse(sg);
  } catch (e) {}
  try {
    const sge = localStorage.getItem("church_goticas_entradas_records");
    if (sge) goticasEntradasRecords = JSON.parse(sge);
  } catch (e) {}
  try {
    const se = localStorage.getItem("church_eventos_records");
    if (se) eventosRecords = JSON.parse(se);
  } catch (e) {}
})();

function saveConsolidacionLocal() {
  try { localStorage.setItem("church_consolidacion_records", JSON.stringify(consolidacionRecords)); } catch (e) {}
}

function saveIntegracionLocal() {
  try { localStorage.setItem("church_integracion_records", JSON.stringify(integracionRecords)); } catch (e) {}
}

function saveGoticasLocal() {
  try { localStorage.setItem("church_goticas_records", JSON.stringify(goticasRecords)); } catch (e) {}
}

function saveGoticasEntradasLocal() {
  try { localStorage.setItem("church_goticas_entradas_records", JSON.stringify(goticasEntradasRecords)); } catch (e) {}
}

function saveEventosLocal() {
  try { localStorage.setItem("church_eventos_records", JSON.stringify(eventosRecords)); } catch (e) {}
}

function applyCloudConsolidacion(list) {
  consolidacionRecords = Array.isArray(list) ? list : [];
  saveConsolidacionLocal();
}

function applyCloudIntegracion(list) {
  integracionRecords = Array.isArray(list) ? list : [];
  saveIntegracionLocal();
}

function applyCloudGoticas(list) {
  goticasRecords = Array.isArray(list) ? list : [];
  saveGoticasLocal();
}

function applyCloudGoticasEntradas(list) {
  goticasEntradasRecords = Array.isArray(list) ? list : [];
  saveGoticasEntradasLocal();
}

function applyCloudEventos(list) {
  eventosRecords = Array.isArray(list) ? list : [];
  saveEventosLocal();
}

function onCloudDataUpdated() {
  const statusEl = document.getElementById("portalSyncStatus");
  if (statusEl) {
    statusEl.innerHTML = `<span>✅</span><span>Drive sincronizado · ${members.length} miembros · ${consolidacionRecords.length} consol. · ${eventosRecords.length} eventos · v7.0</span>`;
  }
  if (typeof refreshV7UI === "function") refreshV7UI();
  if (currentRole === "consolidacion") {
    renderConsolidacion();
    renderIntegracion();
  } else if (currentRole === "goticas") {
    renderGoticas();
  } else if (currentRole === "eventos") {
    if (activeEventoId) renderEventoAttendanceList();
    else renderEventosList();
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
  document.getElementById("viewGoticas").classList.add("hidden");
  document.getElementById("viewEventos").classList.add("hidden");
  document.getElementById("viewPastor").classList.add("hidden");
  document.getElementById("servicioSundayBar").classList.add("hidden");
  document.getElementById("servicioKpiBar").classList.add("hidden");
  document.getElementById("servicioBottomBar").classList.add("hidden");
  document.getElementById("consolidacionBottomBar").classList.add("hidden");
  document.getElementById("goticasBottomBar").classList.add("hidden");
  document.getElementById("eventosListBottomBar").classList.add("hidden");
  document.getElementById("eventoAttBottomBar").classList.add("hidden");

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
  } else if (role === "goticas") {
    badge.textContent = "Goticas de Amor";
    document.getElementById("viewGoticas").classList.remove("hidden");
    document.getElementById("goticasBottomBar").classList.remove("hidden");
    renderGoticas();
  } else if (role === "eventos") {
    badge.textContent = "Eventos";
    document.getElementById("viewEventos").classList.remove("hidden");
    backToEventosList();
  } else if (role === "pastor") {
    badge.textContent = "Pastor";
    document.getElementById("viewPastor").classList.remove("hidden");
    currentPastorView = "home";
    backToPastorHome();
    if (consolidacionRecords.length === 0 || getSortedRecordedSundays().length === 0) {
      syncMembersFromCloud();
    }
  }
  if (typeof renderMinistryTasksBanner === "function") {
    renderMinistryTasksBanner(role);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showRolePortal() {
  currentRole = null;
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("appShell").classList.remove("flex");
  const cover = document.getElementById("verseCoverScreen");
  if (cover) cover.classList.add("hidden");
  document.getElementById("rolePortal").classList.remove("hidden");
  if (typeof updatePortalAccessUI === "function") updatePortalAccessUI();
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
    tSeg.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-vr-vino text-white shadow tap-effect";
    tInt.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-600 hover:bg-gray-100 tap-effect";
    renderConsolidacion();
  } else {
    vSeg.classList.add("hidden");
    vInt.classList.remove("hidden");
    if (bottomBar) bottomBar.classList.add("hidden");
    tInt.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-vr-vino text-white shadow tap-effect";
    tSeg.className = "flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-gray-600 hover:bg-gray-100 tap-effect";
    renderIntegracion();
  }
}

function getVisitaInfo(visitaStr, segStr) {
  const vRaw = String(visitaStr || "").trim();
  const vNorm = normalizeText(vRaw);
  const sNorm = normalizeText(segStr || "");

  if (vNorm.includes("realizo") || vNorm.includes("realizada") || vNorm.includes("completada") || vNorm.includes("cancelada")) {
    return { status: "REALIZADA", raw: vRaw, dateISO: "", timeStr: "", note: "" };
  }
  if ((!vNorm || vNorm === "n/a" || vNorm === "-") && (sNorm.includes("realizo") || sNorm.includes("realizada"))) {
    return { status: "REALIZADA", raw: vRaw, dateISO: "", timeStr: "", note: "" };
  }

  // Extraer fecha YYYY-MM-DD y hora HH:MM si existen
  const isoMatch = vRaw.match(/(\d{4}-\d{2}-\d{2})/);
  const timeMatch = vRaw.match(/(\d{1,2}:\d{2})/);
  const hasDateLike = !!isoMatch || /\b\d{1,2}\/\d{1,2}\b/.test(vRaw) || /\b\d{1,2}\s*(am|pm)\b/i.test(vRaw) ||
    /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/.test(vNorm);

  if (
    vNorm.includes("programada") ||
    vNorm.includes("agendada") ||
    vNorm.includes("cita") ||
    vNorm.includes("confirmada") ||
    hasDateLike
  ) {
    let note = vRaw
      .replace(/^PROGRAMADA\s*:?\s*/i, "")
      .replace(/^AGENDADA\s*:?\s*/i, "")
      .replace(/\d{4}-\d{2}-\d{2}/, "")
      .replace(/\d{1,2}:\d{2}/, "")
      .replace(/^\s*[·\-–]\s*/, "")
      .trim();
    return {
      status: "PROGRAMADA",
      raw: vRaw,
      dateISO: isoMatch ? isoMatch[1] : "",
      timeStr: timeMatch ? timeMatch[1] : "",
      note
    };
  }

  const combined = (vNorm + " " + sNorm).trim();
  if (combined && (combined.includes("pendiente") || combined.includes("programar") || combined.includes("visita pastoral"))) {
    return { status: "PENDIENTE", raw: vRaw, dateISO: "", timeStr: "", note: "" };
  }

  return { status: "NINGUNA", raw: vRaw, dateISO: "", timeStr: "", note: "" };
}

function isVisitaProgramada(visitaStr, segStr) {
  return getVisitaInfo(visitaStr, segStr).status === "PROGRAMADA";
}

function isVisitaPendiente(visitaStr, segStr) {
  return getVisitaInfo(visitaStr, segStr).status === "PENDIENTE";
}

function getCitasProgramadasAndPendientes() {
  const active = consolidacionRecords.filter(r => !String(r.situacion || "").toUpperCase().includes("CIERRE"));
  const programadas = active
    .map(r => ({ rec: r, info: getVisitaInfo(r.visita, r.seguimiento) }))
    .filter(x => x.info.status === "PROGRAMADA")
    .sort((a, b) => (a.info.dateISO || "9999-99-99").localeCompare(b.info.dateISO || "9999-99-99"));
  const pendientes = active
    .filter(r => getVisitaInfo(r.visita, r.seguimiento).status === "PENDIENTE");
  return { programadas, pendientes };
}

function getCitaCountdownBadge(dateISO) {
  if (!dateISO) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">📅 AGENDADA</span>`;
  const today = getTodayDateKey();
  if (dateISO === today) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-vr-orange text-white animate-pulse">🔔 ¡HOY!</span>`;
  const d1 = new Date(today + "T00:00:00");
  const d2 = new Date(dateISO + "T00:00:00");
  const diff = Math.round((d2 - d1) / 86400000);
  if (diff === 1) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">⏰ MAÑANA</span>`;
  if (diff < 0) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white">⚠️ VENCIDA (${formatDateDMY(dateISO)})</span>`;
  return `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-700 text-white">📅 ${formatDateDMY(dateISO)}</span>`;
}

function openScheduleVisitaModal(consolId) {
  const rec = consolidacionRecords.find(r => Number(r.id) === Number(consolId));
  if (!rec) return;
  const info = getVisitaInfo(rec.visita, rec.seguimiento);
  document.getElementById("svConsolId").value = rec.id;
  document.getElementById("svPersonName").textContent = rec.nombre;
  document.getElementById("svFecha").value = info.dateISO || getTodayDateKey();
  document.getElementById("svHora").value = info.timeStr || "";
  document.getElementById("svNota").value = info.note || rec.direccion || "";
  document.getElementById("scheduleVisitaModal").classList.remove("hidden");
}

function closeScheduleVisitaModal() {
  document.getElementById("scheduleVisitaModal").classList.add("hidden");
}

function saveScheduleVisita(e) {
  e.preventDefault();
  const id = Number(document.getElementById("svConsolId").value);
  const rec = consolidacionRecords.find(r => Number(r.id) === id);
  if (!rec) return;

  const fecha = document.getElementById("svFecha").value || getTodayDateKey();
  const hora = document.getElementById("svHora").value.trim();
  const nota = document.getElementById("svNota").value.trim();

  const visitaText = `PROGRAMADA: ${fecha}${hora ? " " + hora : ""}${nota ? " · " + nota : ""}`;
  rec.visita = visitaText;

  const logEntry = `[${formatDateDMY(getTodayDateKey())}] 📅 Cita pastoral agendada para ${formatDateDMY(fecha)}${hora ? " a las " + hora : ""}${nota ? " (" + nota + ")" : ""}`;
  const prev = String(rec.seguimiento || "").trim();
  rec.seguimiento = prev ? `${logEntry}\n${prev}` : logEntry;
  rec.fecha_seguimiento = getTodayDateKey();

  saveConsolidacionLocal();
  closeScheduleVisitaModal();
  if (currentRole === "consolidacion") renderConsolidacion();
  if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({ action: "update_consolidacion", record: rec });
  alert(`📅 ¡Cita programada con éxito!\n\nPersona: ${rec.nombre}\nFecha: ${formatDateDMY(fecha)}${hora ? " · " + hora : ""}\nYa aparece en la alerta de Citas Programadas del Panel del Pastor.`);
}

function markVisitaRealizada(consolId) {
  const rec = consolidacionRecords.find(r => Number(r.id) === Number(consolId));
  if (!rec) return;
  if (!confirm(`¿Marcar la visita pastoral a "${rec.nombre}" como REALIZADA?`)) return;

  const today = getTodayDateKey();
  rec.visita = `REALIZADA (${formatDateDMY(today)})`;
  const logEntry = `[${formatDateDMY(today)}] ✅ Visita pastoral realizada.`;
  const prev = String(rec.seguimiento || "").trim();
  rec.seguimiento = prev ? `${logEntry}\n${prev}` : logEntry;
  rec.fecha_seguimiento = today;

  saveConsolidacionLocal();
  if (currentRole === "consolidacion") renderConsolidacion();
  if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({ action: "update_consolidacion", record: rec });
}

function renderConsolidacion() {
  const q = normalizeText(document.getElementById("consolSearchInput")?.value || "");
  const anio = document.getElementById("consolFilterAnio")?.value || "2026";
  const mes = document.getElementById("consolFilterMes")?.value || "TODOS";
  const cons = document.getElementById("consolFilterConsolidador")?.value || "TODOS";
  const sit = document.getElementById("consolFilterSituacion")?.value || "ACTIVOS";

  const filtered = consolidacionRecords.filter(r => {
    if (anio !== "TODOS" && String(r.anio) !== anio) return false;
    if (mes !== "TODOS" && String(r.mes || "").toUpperCase() !== mes) return false;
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

    const safeConsolName = String(r.nombre || "").replace(/'/g, "\\'");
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
            <h3 onclick="openPersonProfile('${safeConsolName}')" class="font-black text-base text-gray-900 hover:text-vr-vino hover:underline cursor-pointer leading-tight" title="Toca para ver el informe completo">${r.nombre}</h3>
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
            ${!s.includes("CIERRE") ? `<button onclick="closeConsolidacionTracking(${r.id})" class="tap-effect px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-black text-[11px]">🔒 Cerrar</button>` : ""}
          </div>
        </div>
        ${r.peticion_oracion && r.peticion_oracion !== "N/A" && r.peticion_oracion !== "NINGUNA" ? `<div class="bg-[#F6E9E9]/80 border border-vr-vino/20 rounded-xl px-2.5 py-1.5 text-xs text-[#4A1E1E]"><strong class="font-black">🙏 Oración:</strong> ${r.peticion_oracion}</div>` : ""}
        ${r.seguimiento ? `<div class="bg-gray-50 border border-gray-100 rounded-xl px-2.5 py-1.5 text-xs text-gray-700 whitespace-pre-line"><strong class="font-bold">📝 Historial de Seguimiento${r.fecha_seguimiento ? ` (últ: ${r.fecha_seguimiento})` : ""}:</strong>\n${r.seguimiento}</div>` : ""}
      </div>
    `;
  }).join("");
}

function openNewConsolidacionModal() {
  document.getElementById("formNewConsolidacion").reset();
  document.getElementById("ncMunicipio").value = "TABIO";
  const fl = document.getElementById("ncFechaLlegada");
  if (fl) fl.value = getTodayDateKey();
  document.getElementById("newConsolidacionModal").classList.remove("hidden");
}

function closeNewConsolidacionModal() {
  document.getElementById("newConsolidacionModal").classList.add("hidden");
}

function saveNewConsolidacion(e) {
  e.preventDefault();
  const nombre = document.getElementById("ncNombre").value.trim().toUpperCase();
  if (!nombre) return;

  const todayISO = getTodayDateKey();
  const arrivalISO = document.getElementById("ncFechaLlegada")?.value || todayISO;
  const arrParts = arrivalISO.split("-");
  const anio = arrParts[0] || String(new Date().getFullYear());
  const mes = MESES_ES_UPPER[parseInt(arrParts[1], 10)] || MESES_ES_UPPER[new Date().getMonth() + 1];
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
    seguimiento: `[${formatDateDMY(arrivalISO)}] PRIMERA VISITA REGISTRADA`,
    fecha_seguimiento: arrivalISO,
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

function formatDateDMY(isoDate) {
  const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate || "";
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function openEditConsolidacionModal(id) {
  const rec = consolidacionRecords.find(r => Number(r.id) === Number(id));
  if (!rec) return;
  document.getElementById("ecId").value = rec.id;
  document.getElementById("ecTitleName").textContent = rec.nombre;
  document.getElementById("ecSituacion").value = rec.situacion || "ASISTENTE";
  document.getElementById("ecConsolidador").value = rec.consolidador || "ANA";
  document.getElementById("ecTelefono").value = rec.telefono || "";
  document.getElementById("ecFechaSeg").value = getTodayDateKey();
  document.getElementById("ecNuevoSeguimiento").value = "";
  const histBox = document.getElementById("ecHistorialBox");
  const histPrev = document.getElementById("ecHistorialPrevio");
  if (rec.seguimiento && String(rec.seguimiento).trim()) {
    histPrev.textContent = rec.seguimiento;
    histBox.classList.remove("hidden");
  } else {
    histPrev.textContent = "";
    histBox.classList.add("hidden");
  }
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

  const fechaSeg = document.getElementById("ecFechaSeg").value || getTodayDateKey();
  const nuevaNota = document.getElementById("ecNuevoSeguimiento").value.trim();

  rec.situacion = document.getElementById("ecSituacion").value;
  rec.consolidador = document.getElementById("ecConsolidador").value;
  rec.telefono = document.getElementById("ecTelefono").value.trim();
  rec.visita = document.getElementById("ecVisita").value.trim() || "N/A";
  rec.peticion_oracion = document.getElementById("ecPeticion").value.trim();

  if (nuevaNota) {
    const entry = `[${formatDateDMY(fechaSeg)}] ${nuevaNota}`;
    const prev = String(rec.seguimiento || "").trim();
    rec.seguimiento = prev ? `${entry}\n${prev}` : entry;
    rec.fecha_seguimiento = fechaSeg;
  } else if (!rec.fecha_seguimiento) {
    rec.fecha_seguimiento = fechaSeg;
  }

  saveConsolidacionLocal();
  closeEditConsolidacionModal();
  renderConsolidacion();
  if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({ action: "update_consolidacion", record: rec });
  alert(`✅ Seguimiento de "${rec.nombre}" agregado al historial y guardado en Google Drive.`);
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
          <p onclick="openPersonProfile('${String(r.invitado || "").replace(/'/g, "\\'")}')" class="font-black text-sm text-gray-900 hover:text-vr-vino hover:underline cursor-pointer truncate" title="Ver informe completo">${r.invitado}</p>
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
// 3. PANEL EJECUTIVO DEL PASTOR (2 TARJETAS + INFORMES DETALLADOS ESCRITOS)
// =============================================================================
function backToPastorHome() {
  currentPastorView = "home";
  document.getElementById("pastorHomeCards").classList.remove("hidden");
  document.getElementById("pastorDetailServicio").classList.add("hidden");
  document.getElementById("pastorDetailConsolidacion").classList.add("hidden");
  document.getElementById("pastorDetailGoticas").classList.add("hidden");
  document.getElementById("pastorDetailEventos").classList.add("hidden");
  const detTareas = document.getElementById("pastorDetailTareas");
  if (detTareas) detTareas.classList.add("hidden");
  const detAseo = document.getElementById("pastorDetailAseo");
  if (detAseo) detAseo.classList.add("hidden");
  renderPastorHomeCards();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openPastorMinistry(ministry) {
  currentPastorView = ministry;
  document.getElementById("pastorHomeCards").classList.add("hidden");
  document.getElementById("pastorDetailServicio").classList.add("hidden");
  document.getElementById("pastorDetailConsolidacion").classList.add("hidden");
  document.getElementById("pastorDetailGoticas").classList.add("hidden");
  document.getElementById("pastorDetailEventos").classList.add("hidden");
  const detTareas = document.getElementById("pastorDetailTareas");
  if (detTareas) detTareas.classList.add("hidden");
  const detAseo = document.getElementById("pastorDetailAseo");
  if (detAseo) detAseo.classList.add("hidden");
  if (ministry === "servicio") {
    document.getElementById("pastorDetailServicio").classList.remove("hidden");
    renderPastorServicio();
  } else if (ministry === "consolidacion") {
    document.getElementById("pastorDetailConsolidacion").classList.remove("hidden");
    renderPastorConsolidacion();
  } else if (ministry === "goticas") {
    document.getElementById("pastorDetailGoticas").classList.remove("hidden");
    renderPastorGoticas();
  } else if (ministry === "eventos") {
    document.getElementById("pastorDetailEventos").classList.remove("hidden");
    renderPastorEventos();
  } else if (ministry === "tareas" && detTareas) {
    detTareas.classList.remove("hidden");
    if (typeof renderPastorTareas === "function") renderPastorTareas();
  } else if (ministry === "aseo" && detAseo) {
    detAseo.classList.remove("hidden");
    if (typeof renderPastorAseoModule === "function") renderPastorAseoModule();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPastorDashboard() {
  renderPastorHomeCards();
  if (typeof updatePastorV7HomeCards === "function") updatePastorV7HomeCards();
  if (currentPastorView === "servicio") renderPastorServicio();
  else if (currentPastorView === "consolidacion") renderPastorConsolidacion();
  else if (currentPastorView === "goticas") renderPastorGoticas();
  else if (currentPastorView === "eventos") renderPastorEventos();
  else if (currentPastorView === "tareas" && typeof renderPastorTareas === "function") renderPastorTareas();
  else if (currentPastorView === "aseo" && typeof renderPastorAseoModule === "function") renderPastorAseoModule();
}

function renderPastorHomeCards() {
  const totalPadron = members.length;
  const recorded = getSortedRecordedSundays();
  const counts = recorded.map(d => {
    const map = attendance[d] || {};
    let c = 0;
    members.forEach(m => { if (map[m.id]) c++; });
    return c;
  });
  const lastCount = counts.length > 0 ? counts[counts.length - 1] : 0;
  const avgCount = counts.length > 0 ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : 0;
  const avgPct = totalPadron > 0 ? ((avgCount / totalPadron) * 100).toFixed(1) : "0.0";

  document.getElementById("cardServPadron").textContent = totalPadron;
  document.getElementById("cardServLast").textContent = lastCount;
  document.getElementById("cardServAvg").textContent = avgPct + "%";

  const consol2026 = consolidacionRecords.filter(r => String(r.anio) === "2026");
  const activos2026 = consol2026.filter(r => {
    const s = String(r.situacion || "").toUpperCase();
    return s && !s.includes("CIERRE") && !s.includes("HIST");
  });
  const { programadas: visitasProg, pendientes: visitasPend } = getCitasProgramadasAndPendientes();

  document.getElementById("cardConsolTotal").textContent = consol2026.length;
  document.getElementById("cardConsolActivos").textContent = activos2026.length;
  document.getElementById("cardConsolVisitas").textContent = visitasPend.length;

  // Render Alerta Pastoral en la Portada del Pastor
  const alertBanner = document.getElementById("pastorCitasAlertBanner");
  const alertBadges = document.getElementById("pastorCitasAlertBadges");
  const alertList = document.getElementById("pastorCitasAlertList");
  if (alertBanner && alertBadges && alertList) {
    if (visitasProg.length === 0 && visitasPend.length === 0) {
      alertBanner.classList.add("hidden");
    } else {
      alertBanner.classList.remove("hidden");
      alertBadges.innerHTML =
        `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">📅 ${visitasProg.length} Agendada(s)</span>` +
        `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">⏳ ${visitasPend.length} Sin agendar</span>`;

      let html = "";
      if (visitasProg.length > 0) {
        html += visitasProg.map(({ rec, info }) => {
          const safeName = String(rec.nombre || "").replace(/'/g, "\\'");
          const phoneClean = formatColombiaWhatsAppPhone(rec.telefono);
          return `
            <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                  ${getCitaCountdownBadge(info.dateISO)}
                  ${info.timeStr ? `<span class="font-black text-emerald-900">⏰ ${info.timeStr}</span>` : ""}
                  <button onclick="openPersonProfile('${safeName}')" class="font-black text-vr-blue hover:underline text-left">${rec.nombre}</button>
                </div>
                <p class="text-gray-700">${info.note || info.raw} ${rec.telefono ? `· 📱 ${rec.telefono}` : ""}</p>
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">
                ${phoneClean ? `<a href="https://wa.me/${phoneClean}" target="_blank" class="px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white font-black text-[10px]">💬</a>` : ""}
                <button onclick="openScheduleVisitaModal(${rec.id})" class="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-black text-[10px] hover:bg-emerald-100">📅 Cambiar</button>
                <button onclick="markVisitaRealizada(${rec.id})" class="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-black text-[10px] hover:bg-emerald-800">✅ Realizada</button>
              </div>
            </div>
          `;
        }).join("");
      } else {
        html += `<p class="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-xl border">Aún no hay citas con fecha agendada.</p>`;
      }

      if (visitasPend.length > 0) {
        html += `
          <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs">
            <span class="font-bold text-amber-900">⏳ Tienes <strong>${visitasPend.length}</strong> visita(s) pendiente(s) por agendar fecha.</span>
            <button onclick="openPastorMinistry('consolidacion')" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-black text-[11px] flex-shrink-0 tap-effect">Agendar →</button>
          </div>
        `;
      }
      alertList.innerHTML = html;
    }
  }

  // Goticas de Amor card
  const gotTotal = goticasRecords.length;
  const invSummary = computeGoticasInventory(goticasEntradasRecords, goticasRecords);
  const elGT = document.getElementById("cardGoticasTotal");
  if (elGT) elGT.textContent = gotTotal;
  const elGR = document.getElementById("cardGoticasRecibidos");
  if (elGR) elGR.textContent = invSummary.totalRecibidos;
  const elGD = document.getElementById("cardGoticasDisponible");
  if (elGD) elGD.textContent = invSummary.totalDisponible;

  // Eventos card
  const evTotal = eventosRecords.length;
  const evAsist = eventosRecords.reduce((a, r) => a + (Number(r.total_asistentes) || (r.attendees ? r.attendees.length : 0)), 0);
  const evAvg = evTotal > 0 ? Math.round(evAsist / evTotal) : 0;
  const elET = document.getElementById("cardEventosTotal");
  if (elET) elET.textContent = evTotal;
  const elEA = document.getElementById("cardEventosAsist");
  if (elEA) elEA.textContent = evAsist;
  const elEAvg = document.getElementById("cardEventosAvg");
  if (elEAvg) elEAvg.textContent = evAvg;
}

function renderPastorServicio() {
  const periodVal = document.getElementById("pastorServPeriod")?.value || "2026-ALL";
  const [yearStr, monthPart] = periodVal.split("-");
  const isAllYear = monthPart === "ALL";
  const totalPadron = members.length;

  const recordedSundays = getSortedRecordedSundays().filter(d => {
    if (!d.startsWith(yearStr + "-")) return false;
    if (!isAllYear && !d.startsWith(periodVal + "-")) return false;
    return true;
  });

  const sundayStats = recordedSundays.map(d => {
    const map = attendance[d] || {};
    let c = 0;
    const byGroup = { ninos: 0, jovenes: 0, adultos: 0, mayores: 0 };
    members.forEach(m => {
      if (map[m.id]) {
        c++;
        const g = m.grupo || "";
        if (g.includes("Niños")) byGroup.ninos++;
        else if (g.includes("Jóvenes")) byGroup.jovenes++;
        else if (g.includes("Mayores")) byGroup.mayores++;
        else byGroup.adultos++;
      }
    });
    const pct = totalPadron > 0 ? ((c / totalPadron) * 100).toFixed(1) : "0.0";
    return { dateId: d, label: formatDateShortES(d), count: c, absent: Math.max(0, totalPadron - c), pct, byGroup };
  });

  const avgAtt = sundayStats.length > 0 ? Math.round(sundayStats.reduce((a, b) => a + b.count, 0) / sundayStats.length) : 0;
  const avgPct = totalPadron > 0 ? ((avgAtt / totalPadron) * 100).toFixed(1) : "0.0";
  const maxObj = sundayStats.reduce((best, cur) => (!best || cur.count > best.count ? cur : best), null);

  // Grupos etarios
  const groupCounts = { "Niños (0 a 13)": 0, "Jóvenes (14 a 25)": 0, "Adultos (26 a 55)": 0, "Adultos Mayores (56+)": 0 };
  members.forEach(m => {
    const g = m.grupo || "";
    if (g.includes("Niños")) groupCounts["Niños (0 a 13)"]++;
    else if (g.includes("Jóvenes")) groupCounts["Jóvenes (14 a 25)"]++;
    else if (g.includes("Mayores")) groupCounts["Adultos Mayores (56+)"]++;
    else groupCounts["Adultos (26 a 55)"]++;
  });
  const topGroup = Object.entries(groupCounts).sort((a, b) => b[1] - a[1])[0];

  // Informe escrito automático
  const periodLabel = document.getElementById("pastorServPeriod")?.selectedOptions[0]?.textContent || periodVal;
  let narrative = "";
  if (sundayStats.length === 0) {
    narrative = `En el periodo "${periodLabel}" aún no hay domingos con asistencia registrada en Drive. El padrón oficial actual cuenta con ${totalPadron} miembros activos.`;
  } else {
    narrative = `Durante ${periodLabel}, la iglesia cuenta con un padrón oficial de ${totalPadron} miembros. ` +
      `Se han registrado ${sundayStats.length} domingo(s) de servicio, con un promedio de ${avgAtt} personas presentes por reunión (${avgPct}% del padrón). ` +
      `El domingo de mayor asistencia fue el ${maxObj.label} con ${maxObj.count} asistentes (${maxObj.pct}%). ` +
      `Por edades, el grupo predominante en la congregación es ${topGroup[0]} con ${topGroup[1]} personas (${totalPadron > 0 ? ((topGroup[1] / totalPadron) * 100).toFixed(1) : "0.0"}% del padrón).`;
  }
  document.getElementById("pastorServNarrative").textContent = narrative;

  // KPIs
  document.getElementById("pServKpiPadron").textContent = totalPadron;
  document.getElementById("pServKpiAvg").textContent = avgAtt;
  document.getElementById("pServKpiPct").textContent = avgPct + "%";
  document.getElementById("pServKpiMax").textContent = maxObj ? maxObj.count : 0;

  // Gráficas
  if (typeof Chart !== "undefined") {
    if (pastorCharts.attendance) pastorCharts.attendance.destroy();
    pastorCharts.attendance = new Chart(document.getElementById("chartPastorAttendance"), {
      type: "bar",
      data: {
        labels: sundayStats.length > 0 ? sundayStats.map(s => `${s.label} (${s.count})`) : ["Sin registros"],
        datasets: [{
          label: "Presentes",
          data: sundayStats.length > 0 ? sundayStats.map(s => s.count) : [0],
          backgroundColor: "#236B2B",
          borderRadius: 8
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    if (pastorCharts.groups) pastorCharts.groups.destroy();
    pastorCharts.groups = new Chart(document.getElementById("chartPastorGroups"), {
      type: "doughnut",
      data: {
        labels: Object.entries(groupCounts).map(([k, v]) => `${k.split(" ")[0]}: ${v}`),
        datasets: [{
          data: Object.values(groupCounts),
          backgroundColor: ["#F59E0B", "#3B82F6", "#10B981", "#8B5CF6"]
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });

    if (pastorCharts.weeklyGroups) pastorCharts.weeklyGroups.destroy();
    pastorCharts.weeklyGroups = new Chart(document.getElementById("chartPastorWeeklyGroups"), {
      type: "bar",
      data: {
        labels: sundayStats.length > 0 ? sundayStats.map(s => s.label) : ["Sin registros"],
        datasets: [
          { label: "Niños (0-13)", data: sundayStats.length > 0 ? sundayStats.map(s => s.byGroup.ninos) : [0], backgroundColor: "#F59E0B", borderRadius: 4 },
          { label: "Jóvenes (14-25)", data: sundayStats.length > 0 ? sundayStats.map(s => s.byGroup.jovenes) : [0], backgroundColor: "#3B82F6", borderRadius: 4 },
          { label: "Adultos (26-55)", data: sundayStats.length > 0 ? sundayStats.map(s => s.byGroup.adultos) : [0], backgroundColor: "#10B981", borderRadius: 4 },
          { label: "Mayores (56+)", data: sundayStats.length > 0 ? sundayStats.map(s => s.byGroup.mayores) : [0], backgroundColor: "#8B5CF6", borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } },
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
      }
    });
  }

  // Tablas
  document.getElementById("pastorServTableSundays").innerHTML = sundayStats.length === 0
    ? `<p class="text-gray-500">Sin registros en este periodo.</p>`
    : `<table class="w-full text-left border-collapse">
        <thead><tr class="bg-vr-blue text-white"><th class="p-2 rounded-tl-lg">Domingo</th><th class="p-2 text-center">Presentes</th><th class="p-2 text-center">Ausentes</th><th class="p-2 text-right rounded-tr-lg">%</th></tr></thead>
        <tbody class="divide-y divide-gray-100">${sundayStats.map(s => `
          <tr class="hover:bg-gray-50"><td class="p-2 font-bold">${s.label}</td><td class="p-2 text-center font-black text-emerald-700">${s.count}</td><td class="p-2 text-center text-gray-500">${s.absent}</td><td class="p-2 text-right font-black text-vr-blue">${s.pct}%</td></tr>
        `).join("")}</tbody>
      </table>`;

  document.getElementById("pastorServTableGroups").innerHTML = `<table class="w-full text-left border-collapse">
    <thead><tr class="bg-vr-blue text-white"><th class="p-2 rounded-tl-lg">Grupo Etario</th><th class="p-2 text-center">Personas</th><th class="p-2 text-right rounded-tr-lg">% Padrón</th></tr></thead>
    <tbody class="divide-y divide-gray-100">${Object.entries(groupCounts).map(([g, c]) => `
      <tr class="hover:bg-gray-50"><td class="p-2 font-bold">${g}</td><td class="p-2 text-center font-black text-vr-blue">${c}</td><td class="p-2 text-right font-bold text-gray-600">${totalPadron > 0 ? ((c / totalPadron) * 100).toFixed(1) : "0.0"}%</td></tr>
    `).join("")}</tbody>
  </table>`;

  const weeklyGroupsEl = document.getElementById("pastorServTableWeeklyGroups");
  if (weeklyGroupsEl) {
    if (sundayStats.length === 0) {
      weeklyGroupsEl.innerHTML = `<p class="text-gray-500">Sin registros en este periodo.</p>`;
    } else {
      const avgN = Math.round(sundayStats.reduce((a, s) => a + s.byGroup.ninos, 0) / sundayStats.length);
      const avgJ = Math.round(sundayStats.reduce((a, s) => a + s.byGroup.jovenes, 0) / sundayStats.length);
      const avgA = Math.round(sundayStats.reduce((a, s) => a + s.byGroup.adultos, 0) / sundayStats.length);
      const avgM = Math.round(sundayStats.reduce((a, s) => a + s.byGroup.mayores, 0) / sundayStats.length);
      weeklyGroupsEl.innerHTML = `<table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-vr-blue text-white">
            <th class="p-2 rounded-tl-lg">Domingo</th>
            <th class="p-2 text-center">Niños</th>
            <th class="p-2 text-center">Jóvenes</th>
            <th class="p-2 text-center">Adultos</th>
            <th class="p-2 text-center">Mayores</th>
            <th class="p-2 text-right rounded-tr-lg">Total</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          ${sundayStats.map(s => `
            <tr class="hover:bg-gray-50">
              <td class="p-2 font-bold">${s.label}</td>
              <td class="p-2 text-center font-bold text-amber-700">${s.byGroup.ninos}</td>
              <td class="p-2 text-center font-bold text-blue-700">${s.byGroup.jovenes}</td>
              <td class="p-2 text-center font-bold text-emerald-700">${s.byGroup.adultos}</td>
              <td class="p-2 text-center font-bold text-purple-700">${s.byGroup.mayores}</td>
              <td class="p-2 text-right font-black text-vr-blue">${s.count}</td>
            </tr>
          `).join("")}
        </tbody>
        <tfoot>
          <tr class="bg-emerald-50 font-black border-t-2 border-emerald-200">
            <td class="p-2 text-emerald-900">Promedio</td>
            <td class="p-2 text-center text-amber-800">${avgN}</td>
            <td class="p-2 text-center text-blue-800">${avgJ}</td>
            <td class="p-2 text-center text-emerald-800">${avgA}</td>
            <td class="p-2 text-center text-purple-800">${avgM}</td>
            <td class="p-2 text-right text-vr-blue">${avgAtt}</td>
          </tr>
        </tfoot>
      </table>`;
    }
  }
}

function getFirstVisitLabel(consol) {
  if (!consol) return "";
  // Si el historial tiene fecha explícita de PRIMERA VISITA REGISTRADA, mostrar día/mes/año exacto
  const seg = String(consol.seguimiento || "");
  const m = seg.match(/\[(\d{2}\/\d{2}\/\d{4})\]\s*PRIMERA VISITA/i);
  if (m) return m[1];
  const parts = [consol.mes, consol.anio].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "No registrada";
}

function renderPastorConsolidacion() {
  const yearVal = document.getElementById("pastorConsolPeriod")?.value || "2026";
  const monthVal = document.getElementById("pastorConsolMonth")?.value || "TODOS";

  const yearRows = yearVal === "TODOS"
    ? consolidacionRecords
    : consolidacionRecords.filter(r => String(r.anio) === yearVal);

  const rows = monthVal === "TODOS"
    ? yearRows
    : yearRows.filter(r => String(r.mes || "").toUpperCase() === monthVal);

  const sitCounts = { "ASISTENTE": 0, "ASISTENTE OCASIONAL": 0, "ESTUDIANTE 1N": 0, "MIEMBRO": 0, "CIERRE DE SEGUIMIENTO": 0 };
  rows.forEach(r => {
    const s = String(r.situacion || "").toUpperCase();
    if (s === "ASISTENTE") sitCounts["ASISTENTE"]++;
    else if (s.includes("OCASIONAL") || s.includes("OCACIONAL")) sitCounts["ASISTENTE OCASIONAL"]++;
    else if (s.includes("ESTUDIANTE")) sitCounts["ESTUDIANTE 1N"]++;
    else if (s.includes("MIEMBRO")) sitCounts["MIEMBRO"]++;
    else if (s.includes("CIERRE")) sitCounts["CIERRE DE SEGUIMIENTO"]++;
  });

  const total = rows.length;
  const activos = sitCounts["ASISTENTE"] + sitCounts["ASISTENTE OCASIONAL"] + sitCounts["ESTUDIANTE 1N"] + sitCounts["MIEMBRO"];
  const avance = sitCounts["ESTUDIANTE 1N"] + sitCounts["MIEMBRO"];
  const cierres = sitCounts["CIERRE DE SEGUIMIENTO"];
  const retPct = total > 0 ? ((activos / total) * 100).toFixed(1) : "0.0";

  // Por mes (siempre muestra la curva anual para contexto, resaltando el mes si se eligió uno)
  const monthCounts = MESES_ES_UPPER.slice(1).map(mes => ({
    mes,
    short: mes.slice(0, 3),
    count: yearRows.filter(r => String(r.mes || "").toUpperCase() === mes).length
  }));
  const peakMonth = monthCounts.reduce((best, cur) => (!best || cur.count > best.count ? cur : best), null);

  // Por consolidador
  const leaders = ["ANA", "EDUARDO", "LIZ", "SARA", "YANETH", "YENNIFER"];
  const leaderStats = leaders.map(l => {
    const lRows = rows.filter(r => String(r.consolidador || "").toUpperCase() === l);
    const lAct = lRows.filter(r => {
      const s = String(r.situacion || "").toUpperCase();
      return s && !s.includes("CIERRE") && !s.includes("HIST");
    }).length;
    const lCierre = lRows.filter(r => String(r.situacion || "").toUpperCase().includes("CIERRE")).length;
    const pct = lRows.length > 0 ? ((lAct / lRows.length) * 100).toFixed(0) : "0";
    return { leader: l, total: lRows.length, activos: lAct, cierres: lCierre, pct };
  });
  const topLeader = [...leaderStats].sort((a, b) => b.activos - a.activos)[0];

  const activeRows = rows.filter(r => {
    const s = String(r.situacion || "").toUpperCase();
    return s && !s.includes("CIERRE") && !s.includes("HIST");
  });
  const { programadas: visitasProgramadas, pendientes: visitasPendientes } = getCitasProgramadasAndPendientes();
  const peticionesActivas = activeRows.filter(r => {
    const p = String(r.peticion_oracion || "").trim().toUpperCase();
    return p && p !== "N/A" && p !== "NINGUNA" && p !== "SIN PETICIÓN" && p !== "-";
  });

  // Informe escrito automático
  const periodTitle = (monthVal !== "TODOS" ? `${monthVal} ` : "") + (yearVal === "TODOS" ? "de todos los años" : `de ${yearVal}`);
  let narrative = "";
  if (total === 0) {
    narrative = `No se encuentran registros de consolidación en ${periodTitle}.`;
  } else {
    narrative = `En ${periodTitle} han ingresado ${total} personas al Ministerio de Consolidación` +
      (monthVal === "TODOS" && peakMonth && peakMonth.count > 0 ? ` (mes con mayor ingreso: ${peakMonth.mes} con ${peakMonth.count} personas). ` : ". ") +
      `Actualmente ${activos} personas (${retPct}%) continúan activas en seguimiento: ${sitCounts["ASISTENTE"]} Asistentes regulares, ${sitCounts["ASISTENTE OCASIONAL"]} Asistentes ocasionales, ${sitCounts["ESTUDIANTE 1N"]} Estudiantes de Primer Nivel y ${sitCounts["MIEMBRO"]} Miembros; mientras ${cierres} cerraron seguimiento. ` +
      (topLeader && topLeader.activos > 0 ? `El consolidador con mayor seguimiento activo es ${topLeader.leader} (${topLeader.activos} activos). ` : "") +
      `En la agenda pastoral hay ${visitasProgramadas.length} cita(s) programada(s), ${visitasPendientes.length} visita(s) pendiente(s) por agendar y ${peticionesActivas.length} petición(es) de oración activa(s).`;
  }
  document.getElementById("pastorConsolNarrative").textContent = narrative;

  // KPIs
  document.getElementById("pConsKpiTotal").textContent = total;
  document.getElementById("pConsKpiActivos").textContent = `${activos} (${retPct}%)`;
  document.getElementById("pConsKpiAvance").textContent = avance;
  document.getElementById("pConsKpiCierres").textContent = cierres;

  // Gráficas
  if (typeof Chart !== "undefined") {
    if (pastorCharts.situacion) pastorCharts.situacion.destroy();
    pastorCharts.situacion = new Chart(document.getElementById("chartPastorSituacion"), {
      type: "bar",
      data: {
        labels: [
          `Asistente (${sitCounts["ASISTENTE"]})`,
          `Ocasional (${sitCounts["ASISTENTE OCASIONAL"]})`,
          `Est. 1N (${sitCounts["ESTUDIANTE 1N"]})`,
          `Miembro (${sitCounts["MIEMBRO"]})`,
          `Cierre (${sitCounts["CIERRE DE SEGUIMIENTO"]})`
        ],
        datasets: [{
          label: "Personas",
          data: Object.values(sitCounts),
          backgroundColor: ["#10B981", "#F59E0B", "#3B82F6", "#7C3AED", "#EF4444"],
          borderRadius: 6
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    if (pastorCharts.consolidadores) pastorCharts.consolidadores.destroy();
    pastorCharts.consolidadores = new Chart(document.getElementById("chartPastorConsolidadores"), {
      type: "bar",
      data: {
        labels: leaderStats.map(l => `${l.leader} (${l.activos})`),
        datasets: [{
          label: "Activos",
          data: leaderStats.map(l => l.activos),
          backgroundColor: "#7A3535",
          borderRadius: 6
        }]
      },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    });

    if (pastorCharts.monthlyNew) pastorCharts.monthlyNew.destroy();
    pastorCharts.monthlyNew = new Chart(document.getElementById("chartPastorMonthlyNew"), {
      type: "line",
      data: {
        labels: monthCounts.map(m => `${m.short} (${m.count})`),
        datasets: [{
          label: "Nuevas personas",
          data: monthCounts.map(m => m.count),
          borderColor: "#7A3535",
          backgroundColor: "rgba(122, 53, 53, 0.16)",
          fill: true,
          tension: 0.3,
          pointRadius: 4
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
  }

  // Tabla por Consolidador (al tocar una fila filtra automáticamente la Bitácora abajo)
  document.getElementById("pastorConsolTableLeaders").innerHTML = `<table class="w-full text-left border-collapse">
    <thead><tr class="bg-vr-vino text-white"><th class="p-2 rounded-tl-lg">Consolidador</th><th class="p-2 text-center">Total</th><th class="p-2 text-center">Activos</th><th class="p-2 text-center">Cierres</th><th class="p-2 text-right rounded-tr-lg">Retención</th></tr></thead>
    <tbody class="divide-y divide-gray-100">${leaderStats.map(l => `
      <tr onclick="filterPastorLogByLeader('${l.leader}')" class="hover:bg-[#F6E9E9]/60 cursor-pointer transition" title="Toca para ver la bitácora de ${l.leader}"><td class="p-2 font-black text-vr-blue underline decoration-dotted">${l.leader}</td><td class="p-2 text-center font-bold">${l.total}</td><td class="p-2 text-center font-black text-emerald-700">${l.activos}</td><td class="p-2 text-center text-gray-500">${l.cierres}</td><td class="p-2 text-right font-black text-vr-vino">${l.pct}%</td></tr>
    `).join("")}</tbody>
  </table>`;

  // Resumen Integración
  const intTotal = integracionRecords.length;
  const intConf = integracionRecords.filter(r => r.confirmacion === "ASISTIRA").length;
  const intNinos = integracionRecords.reduce((a, r) => a + (Number(r.cant_ninos) || 0), 0);
  const intAsist = integracionRecords.filter(r => r.asistencia).length;
  document.getElementById("pastorConsolIntegracionSummary").innerHTML = `
    <div class="grid grid-cols-2 gap-2 text-center">
      <div class="bg-gray-50 p-2.5 rounded-xl border"><p class="text-[10px] font-bold text-gray-500 uppercase">Total Invitados</p><p class="text-xl font-black text-gray-900">${intTotal}</p></div>
      <div class="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200"><p class="text-[10px] font-bold text-emerald-700 uppercase">Confirmaron Asistir</p><p class="text-xl font-black text-emerald-700">${intConf}</p></div>
      <div class="bg-amber-50 p-2.5 rounded-xl border border-amber-200"><p class="text-[10px] font-bold text-amber-800 uppercase">Niños Registrados</p><p class="text-xl font-black text-amber-700">${intNinos}</p></div>
      <div class="bg-blue-50 p-2.5 rounded-xl border border-blue-200"><p class="text-[10px] font-bold text-blue-700 uppercase">Asistencia Real</p><p class="text-xl font-black text-blue-700">${intAsist}</p></div>
    </div>
  `;

  // Listas Pastorales: Citas Programadas vs Pendientes por Agendar
  const progBadge = document.getElementById("pastorProgramadasBadge");
  if (progBadge) progBadge.textContent = visitasProgramadas.length;
  const pendBadge = document.getElementById("pastorPendientesBadge");
  if (pendBadge) pendBadge.textContent = visitasPendientes.length;

  const progEl = document.getElementById("pastorVisitasProgramadasList");
  if (progEl) {
    progEl.innerHTML = visitasProgramadas.length === 0
      ? `<p class="text-xs text-gray-500">No hay citas agendadas todavía. Toca <strong>"📅 Agendar Cita"</strong> en una visita pendiente.</p>`
      : visitasProgramadas.map(({ rec, info }) => {
        const safeName = String(rec.nombre || "").replace(/'/g, "\\'");
        const phoneClean = formatColombiaWhatsAppPhone(rec.telefono);
        return `
          <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
            <div class="flex items-center justify-between gap-1">
              <div class="flex flex-wrap items-center gap-1">
                ${getCitaCountdownBadge(info.dateISO)}
                ${info.timeStr ? `<span class="font-black text-emerald-900">⏰ ${info.timeStr}</span>` : ""}
              </div>
              <span class="text-[10px] font-bold text-emerald-800">👤 ${rec.consolidador || "—"}</span>
            </div>
            <div>
              <button onclick="openPersonProfile('${safeName}')" class="font-black text-sm text-vr-blue hover:underline text-left">${rec.nombre}</button>
              <p class="text-gray-600">📱 ${rec.telefono || "Sin tel."} ${rec.direccion ? `· 📍 ${rec.direccion}` : ""}</p>
              <p class="text-emerald-900 font-semibold mt-0.5">${info.note || info.raw}</p>
            </div>
            <div class="flex items-center gap-1.5 pt-1">
              ${phoneClean ? `<a href="https://wa.me/${phoneClean}" target="_blank" class="px-2.5 py-1 rounded-lg bg-[#25D366] text-white font-black text-[10px]">💬 WhatsApp</a>` : ""}
              <button onclick="openScheduleVisitaModal(${rec.id})" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-black text-[10px]">📅 Reprogramar</button>
              <button onclick="markVisitaRealizada(${rec.id})" class="flex-1 py-1 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-black text-[10px]">✅ Realizada</button>
            </div>
          </div>
        `;
      }).join("");
  }

  document.getElementById("pastorVisitasList").innerHTML = visitasPendientes.length === 0
    ? `<p class="text-xs text-gray-500">¡Excelente! No hay visitas pendientes sin agendar.</p>`
    : visitasPendientes.map(r => {
      const safeName = String(r.nombre || "").replace(/'/g, "\\'");
      return `
        <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
          <div class="flex justify-between items-start gap-1">
            <button onclick="openPersonProfile('${safeName}')" class="font-black text-sm text-vr-blue hover:underline text-left">${r.nombre}</button>
            <span class="text-[10px] font-bold text-amber-800 flex-shrink-0">👤 ${r.consolidador || "—"}</span>
          </div>
          <p class="text-gray-600">📱 ${r.telefono || "Sin tel."} ${r.direccion ? `· 📍 ${r.direccion}` : ""}</p>
          <p class="text-amber-900 font-semibold">${r.visita && r.visita !== "N/A" ? r.visita : r.seguimiento}</p>
          <div class="flex items-center gap-1.5 pt-1">
            <button onclick="openScheduleVisitaModal(${r.id})" class="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-black text-[11px] shadow-sm tap-effect">📅 Agendar Cita</button>
            <button onclick="markVisitaRealizada(${r.id})" class="py-1.5 px-2.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[11px]">✅ Ya realizada</button>
          </div>
        </div>
      `;
    }).join("");

  document.getElementById("pastorPeticionesList").innerHTML = peticionesActivas.length === 0
    ? `<p class="text-xs text-gray-500">No hay peticiones registradas en este periodo.</p>`
    : peticionesActivas.slice(0, 30).map(r => `
      <div onclick="openPersonProfile('${String(r.nombre || "").replace(/'/g, "\\'")}')" class="cursor-pointer hover:border-vr-vino p-2.5 rounded-xl bg-[#F6E9E9]/80 border border-vr-vino/20 text-xs transition">
        <div class="flex justify-between font-black text-vr-blue"><span class="hover:underline">${r.nombre}</span><span class="text-[10px] font-bold text-vr-vino">${r.mes} ${r.anio}</span></div>
        <p class="text-gray-700 mt-0.5">🙏 ${r.peticion_oracion}</p>
      </div>
    `).join("");

  const ausentes = activeRows.filter(r => {
    const info = getAttendanceCrossInfo(r.nombre);
    return info.inDirectory && info.missedRecent >= 2;
  });
  document.getElementById("pastorAlertasAusencia").innerHTML = ausentes.length === 0
    ? `<p class="text-xs text-gray-500 col-span-2">¡Excelente! No hay alertas de consolidados activos con 2+ domingos sin asistir.</p>`
    : ausentes.map(r => {
      const info = getAttendanceCrossInfo(r.nombre);
      return `
        <div class="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs flex justify-between items-center gap-2">
          <div onclick="openPersonProfile('${String(r.nombre || "").replace(/'/g, "\\'")}')" class="min-w-0 cursor-pointer flex-1">
            <p class="font-black text-gray-900 hover:underline truncate">${r.nombre}</p>
            <p class="text-red-700 font-semibold">${info.missedRecent} dom. ausente · 👤 ${r.consolidador}</p>
          </div>
          ${r.telefono ? `<a href="https://wa.me/${formatColombiaWhatsAppPhone(r.telefono)}" target="_blank" class="px-2 py-1 rounded-lg bg-[#25D366] text-white font-black text-[10px] flex-shrink-0">💬</a>` : ""}
        </div>
      `;
    }).join("");

  renderPastorFollowUpLog();
}

function filterPastorLogByLeader(leaderName) {
  const sel = document.getElementById("pastorLogConsolidador");
  if (sel) sel.value = leaderName;
  renderPastorFollowUpLog();
  document.getElementById("pastorFollowUpLogList")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderPastorFollowUpLog() {
  const container = document.getElementById("pastorFollowUpLogList");
  if (!container) return;

  const yearVal = document.getElementById("pastorConsolPeriod")?.value || "2026";
  const monthVal = document.getElementById("pastorConsolMonth")?.value || "TODOS";
  const leaderFilter = document.getElementById("pastorLogConsolidador")?.value || "TODOS";
  const q = normalizeText(document.getElementById("pastorLogSearch")?.value || "");

  let rows = yearVal === "TODOS"
    ? [...consolidacionRecords]
    : consolidacionRecords.filter(r => String(r.anio) === yearVal);

  if (monthVal !== "TODOS") {
    rows = rows.filter(r => String(r.mes || "").toUpperCase() === monthVal);
  }

  if (leaderFilter !== "TODOS") {
    rows = rows.filter(r => String(r.consolidador || "").toUpperCase() === leaderFilter);
  }
  if (q) {
    rows = rows.filter(r => normalizeText(`${r.nombre} ${r.consolidador} ${r.seguimiento} ${r.visita} ${r.situacion}`).includes(q));
  }

  // Ordenar por fecha de seguimiento más reciente primero
  rows.sort((a, b) => String(b.fecha_seguimiento || "").localeCompare(String(a.fecha_seguimiento || "")) || Number(b.id) - Number(a.id));

  if (rows.length === 0) {
    container.innerHTML = `<p class="text-xs text-gray-500 text-center py-4">No hay actividades de seguimiento registradas con esos filtros.</p>`;
    return;
  }

  container.innerHTML = rows.map(r => {
    const safeName = String(r.nombre || "").replace(/'/g, "\\'");
    const s = String(r.situacion || "ASISTENTE").toUpperCase();
    let sitClass = "bg-emerald-100 text-emerald-800";
    if (s.includes("OCASIONAL") || s.includes("OCACIONAL")) sitClass = "bg-amber-100 text-amber-800";
    else if (s.includes("ESTUDIANTE")) sitClass = "bg-blue-100 text-blue-800";
    else if (s.includes("MIEMBRO")) sitClass = "bg-indigo-100 text-indigo-800";
    else if (s.includes("CIERRE") || s.includes("HIST")) sitClass = "bg-gray-200 text-gray-600";

    const cross = getAttendanceCrossInfo(r.nombre);
    const attText = cross.lastSeen ? `Últ. asist: ${formatDateShortES(cross.lastSeen)}` : "";
    const visitaReal = r.visita && r.visita !== "N/A" ? `<p class="text-[11px] text-amber-900 mt-0.5"><strong>🏠 Visita:</strong> ${r.visita}</p>` : "";

    return `
      <div class="p-3 rounded-xl bg-gray-50 border border-gray-200 hover:border-vr-vino/50 transition text-xs">
        <div class="flex flex-wrap items-center justify-between gap-1 mb-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <button onclick="openPersonProfile('${safeName}')" class="font-black text-sm text-vr-blue hover:underline text-left">${r.nombre}</button>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${sitClass}">${s}</span>
          </div>
          <div class="flex items-center gap-1.5 text-[10px]">
            <span class="px-2 py-0.5 rounded-full font-bold bg-blue-50 text-vr-blue border border-blue-100">🗓️ 1ra vez: ${getFirstVisitLabel(r)}</span>
            <span class="px-2 py-0.5 rounded-full font-black bg-[#F6E9E9] text-vr-vino">👤 ${r.consolidador || "Sin asignar"}</span>
            ${r.fecha_seguimiento ? `<span class="font-bold text-gray-500">📅 Seg: ${r.fecha_seguimiento}</span>` : ""}
          </div>
        </div>
        <div class="text-gray-800 leading-snug whitespace-pre-line"><strong class="text-vr-vino">📝 Historial de Actividad:</strong>\n${r.seguimiento || "Sin nota de seguimiento registrada aún."}</div>
        ${visitaReal}
        ${attText ? `<p class="text-[10px] font-bold text-emerald-700 mt-1">✅ ${attText}</p>` : ""}
      </div>
    `;
  }).join("");
}

function exportPastorMonthlyExcel() {
  const recordedSundays = getSortedRecordedSundays();
  const wb = XLSX.utils.book_new();

  const resumenRows = [
    ["IGLESIA CRISTIANA VIDAS RESTAURADAS - SEDE TABIO"],
    ["INFORME EJECUTIVO PASTORAL CONSOLIDADO (SERVICIO + CONSOLIDACIÓN)"],
    ["Generado:", new Date().toLocaleString()],
    [],
    ["RESUMEN MINISTERIO DE SERVICIO (POR DOMINGO Y GRUPO ETARIO)"],
    ["Domingo", "Niños (0-13)", "Jóvenes (14-25)", "Adultos (26-55)", "Mayores (56+)", "Total Presentes", "Padrón Total", "% Asistencia"]
  ];
  recordedSundays.forEach(d => {
    const map = attendance[d] || {};
    let c = 0, n = 0, j = 0, a = 0, my = 0;
    members.forEach(m => {
      if (map[m.id]) {
        c++;
        const g = m.grupo || "";
        if (g.includes("Niños")) n++;
        else if (g.includes("Jóvenes")) j++;
        else if (g.includes("Mayores")) my++;
        else a++;
      }
    });
    const pct = members.length > 0 ? ((c / members.length) * 100).toFixed(1) + "%" : "0%";
    resumenRows.push([d, n, j, a, my, c, members.length, pct]);
  });

  const consol2026 = consolidacionRecords.filter(r => String(r.anio) === "2026");
  resumenRows.push([], ["RESUMEN MINISTERIO DE CONSOLIDACIÓN (2026)"]);
  resumenRows.push(["Situación", "Cantidad"]);
  const sitCountMap = {};
  consol2026.forEach(r => {
    const s = r.situacion || "SIN ESTADO";
    sitCountMap[s] = (sitCountMap[s] || 0) + 1;
  });
  Object.keys(sitCountMap).forEach(k => resumenRows.push([k, sitCountMap[k]]));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumenRows), "Resumen_Pastoral");

  const consolRows = [
    ["Año", "Mes", "Nombre", "Teléfono", "Consolidador", "Situación", "Petición de Oración", "Seguimiento", "Fecha Seg.", "Visita"]
  ];
  consolidacionRecords.forEach(r => {
    consolRows.push([r.anio, r.mes, r.nombre, r.telefono, r.consolidador, r.situacion, r.peticion_oracion, r.seguimiento, r.fecha_seguimiento, r.visita]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(consolRows), "Consolidacion_Completa");

  const gotRows = [
    ["ID", "Fecha", "Año", "Mes", "Beneficiario", "Tipo", "Teléfono", "Elementos Entregados", "Otros Elementos", "Cant. Items", "Responsable / Observaciones"]
  ];
  goticasRecords.forEach(r => {
    gotRows.push([r.id, r.fecha, r.anio, r.mes, r.beneficiario, r.tipo_beneficiario, r.telefono, r.elementos, r.otros_elementos, r.cant_items, r.observaciones]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gotRows), "Goticas_Entregas");

  const gotEntRows = [
    ["ID", "Fecha", "Año", "Mes", "Donante / Origen", "Elementos Recibidos", "Otros Elementos", "Cant. Items", "Observaciones"]
  ];
  goticasEntradasRecords.forEach(r => {
    gotEntRows.push([r.id, r.fecha, r.anio, r.mes, r.origen || r.donante || "CANASTILLA DOMINICAL", r.elementos, r.otros_elementos, r.cant_items, r.observaciones]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gotEntRows), "Goticas_Entradas");

  const invAll = computeGoticasInventory(goticasEntradasRecords, goticasRecords);
  const gotInvRows = [
    ["Producto", "Recibidos (Entradas)", "Entregados (Salidas)", "Disponible (Saldo)"]
  ];
  invAll.items.forEach(it => {
    gotInvRows.push([it.item, it.recibidos, it.entregados, it.disponible]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gotInvRows), "Goticas_Inventario");

  const evRows = [
    ["ID", "Evento", "Categoría", "Fecha", "Año", "Mes", "Hoja Sheets", "Total Asistentes", "Observaciones"]
  ];
  eventosRecords.forEach(ev => {
    evRows.push([ev.id, ev.nombre, ev.categoria, ev.fecha, ev.anio, ev.mes, ev.nombre_hoja, ev.total_asistentes || (ev.attendees ? ev.attendees.length : 0), ev.observaciones]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(evRows), "Eventos_Iglesia");

  XLSX.writeFile(wb, `Informe_Pastoral_VidasRestauradas_${getTodayDateKey()}.xlsx`);
}

// =============================================================================
// 4. INFORME INDIVIDUAL COMPLETO DE LA PERSONA (DISPONIBLE EN TODOS LOS ROLES)
// =============================================================================
let lastProfileSummaryText = "";

function findMatchingConsolidacionByName(rawName) {
  const target = normalizeText(rawName);
  if (!target) return null;
  // Priorizar coincidencia exacta más reciente
  const sorted = [...consolidacionRecords].sort((a, b) => Number(b.id) - Number(a.id));
  let found = sorted.find(r => normalizeText(r.nombre) === target);
  if (found) return found;
  const tokens = target.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const prefix = tokens[0] + " " + tokens[1];
    found = sorted.find(r => {
      const rn = normalizeText(r.nombre);
      return rn.startsWith(prefix) || target.startsWith(rn);
    });
  }
  return found || null;
}

function findMatchingIntegracionByName(rawName) {
  const target = normalizeText(rawName);
  if (!target) return [];
  const tokens = target.split(/\s+/).filter(Boolean);
  const prefix = tokens.length >= 2 ? tokens[0] + " " + tokens[1] : target;
  return integracionRecords.filter(r => {
    const rn = normalizeText(r.invitado);
    return rn === target || (tokens.length >= 2 && (rn.startsWith(prefix) || target.startsWith(rn)));
  });
}

function openPersonProfile(rawName, memberIdOpt) {
  const member = (memberIdOpt ? members.find(m => Number(m.id) === Number(memberIdOpt)) : null) || findMatchingMemberByName(rawName);
  const consol = findMatchingConsolidacionByName(member ? member.nombre : rawName);
  const integList = findMatchingIntegracionByName(member ? member.nombre : rawName);

  const displayName = (member && member.nombre) || (consol && consol.nombre) || String(rawName || "").toUpperCase();
  const phone = (member && member.telefono) || (consol && consol.telefono) || "";
  const birthDate = (member && member.fecha_nacimiento) || (consol && consol.fecha_nacimiento) || "";
  const ageVal = (member && member.edad !== "" && member.edad !== null && member.edad !== undefined)
    ? member.edad
    : ((consol && consol.edad !== "" && consol.edad !== null && consol.edad !== undefined) ? consol.edad : "");
  const age = ageVal;
  const group = (member && member.grupo) || "";
  const gender = (consol && consol.genero) || (member && member.genero === "F" ? "FEMENINO" : (member && member.genero === "M" ? "MASCULINO" : ""));
  const estadoCivil = (member && member.estado_civil) || (consol && consol.estado_civil) || "";
  const horario = (member && member.horario) || (consol && consol.horario) || "";
  const direccion = (member && member.direccion) || (consol && consol.direccion) || "";
  const municipio = (member && member.municipio) || (consol && consol.municipio) || "";

  document.getElementById("ppName").textContent = displayName;

  // Badges en cabecera
  const badges = [];
  if (member) badges.push(`<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-white">Padrón #${member.id}</span>`);
  if (group) badges.push(`<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/30 text-emerald-100 border border-emerald-400/40">${group}</span>`);
  if (consol && consol.situacion) badges.push(`<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-vr-vino text-white border border-rose-300/40">${consol.situacion}</span>`);
  document.getElementById("ppBadges").innerHTML = badges.join("");

  // Historial de asistencia por domingo
  const recordedSundays = getSortedRecordedSundays();
  let attendedCount = 0;
  let lastSeen = null;
  const sundayPills = recordedSundays.map(d => {
    const present = !!(member && attendance[d] && attendance[d][member.id]);
    if (present) {
      attendedCount++;
      lastSeen = d;
    }
    return `<span class="px-2 py-1 rounded-lg text-[11px] font-bold ${present ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-gray-100 text-gray-400 border border-gray-200'}">${present ? '✓' : '○'} ${formatDateShortES(d)}</span>`;
  }).join("");
  const attPct = recordedSundays.length > 0 ? ((attendedCount / recordedSundays.length) * 100).toFixed(0) : "0";

  // Cuerpo del informe
  let bodyHTML = `
    <div class="bg-white rounded-2xl p-3.5 border border-gray-200 shadow-sm space-y-1.5">
      <h3 class="text-[11px] font-black uppercase tracking-wider text-vr-blue">👤 Datos Personales</h3>
      <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div><span class="text-gray-400 font-bold">Teléfono:</span> <strong class="text-gray-800">${phone || "No registrado"}</strong></div>
        <div><span class="text-gray-400 font-bold">Género:</span> <strong class="text-gray-800">${gender || "—"}</strong></div>
        <div><span class="text-gray-400 font-bold">Nacimiento:</span> <strong class="text-gray-800">${birthDate || "—"}</strong></div>
        <div><span class="text-gray-400 font-bold">Edad:</span> <strong class="text-gray-800">${age !== "" ? age + " años" : "—"}</strong></div>
        <div><span class="text-gray-400 font-bold">Estado Civil:</span> <strong class="text-gray-800">${estadoCivil || "—"}</strong></div>
        <div><span class="text-gray-400 font-bold">Horario:</span> <strong class="text-gray-800">${horario || "—"}</strong></div>
        <div class="col-span-2"><span class="text-gray-400 font-bold">Ubicación:</span> <strong class="text-gray-800">${[direccion, municipio].filter(Boolean).join(" · ") || "—"}</strong></div>
      </div>
    </div>

    <div class="bg-white rounded-2xl p-3.5 border border-emerald-200 shadow-sm space-y-2">
      <div class="flex items-center justify-between">
        <h3 class="text-[11px] font-black uppercase tracking-wider text-emerald-800">📅 Asistencia Dominical (Servicio)</h3>
        <span class="text-xs font-black text-emerald-700">${attendedCount}/${recordedSundays.length} (${attPct}%)</span>
      </div>
      ${member ? `
        <p class="text-xs text-gray-600">Última asistencia registrada: <strong class="text-gray-900">${lastSeen ? formatDateShortES(lastSeen) : "Sin registros aún"}</strong></p>
        <div class="flex flex-wrap gap-1.5">${sundayPills || '<span class="text-xs text-gray-400">Sin domingos registrados</span>'}</div>
      ` : `<p class="text-xs text-gray-500">Esta persona aún no está en el Padrón activo de Servicio.</p>`}
    </div>
  `;

  if (consol) {
    const firstVisitLabel = getFirstVisitLabel(consol);
    bodyHTML += `
      <div class="bg-white rounded-2xl p-3.5 border border-vr-vino/30 shadow-sm space-y-2">
        <div class="flex items-center justify-between">
          <h3 class="text-[11px] font-black uppercase tracking-wider text-vr-vino">🤝 Proceso de Consolidación</h3>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-vr-blue border border-blue-200">🗓️ 1ra vez: ${firstVisitLabel}</span>
        </div>
        <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <div><span class="text-gray-400 font-bold">Fecha 1ra Visita:</span> <strong class="text-vr-blue">${firstVisitLabel}</strong></div>
          <div><span class="text-gray-400 font-bold">Consolidador:</span> <strong class="text-gray-900">${consol.consolidador || "—"}</strong></div>
          <div><span class="text-gray-400 font-bold">Situación:</span> <strong class="text-vr-vino">${consol.situacion || "—"}</strong></div>
          <div><span class="text-gray-400 font-bold">Llegada:</span> <strong class="text-gray-800">${consol.motivo_llegada || "—"}</strong></div>
          <div class="col-span-2"><span class="text-gray-400 font-bold">Invitado por:</span> <strong class="text-gray-800">${consol.quien_invita || "—"}</strong></div>
        </div>
        ${consol.peticion_oracion ? `<div class="bg-[#F6E9E9]/80 border border-vr-vino/20 rounded-xl p-2 text-xs text-[#4A1E1E]"><strong>🙏 Petición de oración:</strong> ${consol.peticion_oracion}</div>` : ""}
        ${consol.seguimiento ? `<div class="bg-gray-50 border border-gray-200 rounded-xl p-2 text-xs text-gray-700 whitespace-pre-line"><strong>📝 Historial de Seguimiento${consol.fecha_seguimiento ? ` (últ: ${consol.fecha_seguimiento})` : ""}:</strong>\n${consol.seguimiento}</div>` : ""}
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-2 text-xs text-amber-900"><strong>🏠 Visita Pastoral:</strong> ${consol.visita || "N/A"}</div>
      </div>
    `;
  } else {
    bodyHTML += `
      <div class="bg-white rounded-2xl p-3 border border-gray-200 text-xs text-gray-500">
        🤝 Sin registro histórico en el Ministerio de Consolidación (miembro antiguo o anterior a 2024).
      </div>
    `;
  }

  if (integList.length > 0) {
    bodyHTML += `
      <div class="bg-white rounded-2xl p-3.5 border border-blue-200 shadow-sm space-y-1.5">
        <h3 class="text-[11px] font-black uppercase tracking-wider text-vr-blue">🎉 Actividades de Integración</h3>
        ${integList.map(it => `
          <div class="text-xs text-gray-700 bg-blue-50/60 rounded-xl p-2 border border-blue-100">
            <strong>${it.evento}</strong> · Confirmación: <strong>${it.confirmacion}</strong> · Asistió: <strong>${it.asistencia ? "SÍ" : "NO"}</strong>
            ${it.cant_ninos > 0 ? ` · Niños: ${it.cant_ninos} ${it.edades_ninos ? `(${it.edades_ninos})` : ""}` : ""}
          </div>
        `).join("")}
      </div>
    `;
  }

  document.getElementById("ppBody").innerHTML = bodyHTML;

  // Texto limpio para copiar/compartir
  lastProfileSummaryText =
    `📋 *INFORME INDIVIDUAL — VIDAS RESTAURADAS TABIO*\n` +
    `👤 *${displayName}*\n` +
    (phone ? `📱 Teléfono: ${phone}\n` : "") +
    (group ? `👥 Grupo: ${group}${age ? ` (${age} años)` : ""}\n` : "") +
    `📅 Asistencia: ${attendedCount}/${recordedSundays.length} domingos (${attPct}%)${lastSeen ? ` · Última: ${formatDateShortES(lastSeen)}` : ""}\n` +
    (consol ? `🗓️ Primera vez en la iglesia: ${getFirstVisitLabel(consol)}\n🤝 Consolidación: ${consol.situacion || "—"} · Consolidador: ${consol.consolidador || "—"}\n` : "") +
    (consol && consol.peticion_oracion ? `🙏 Oración: ${consol.peticion_oracion}\n` : "") +
    (consol && consol.seguimiento ? `📝 Seguimiento: ${consol.seguimiento}\n` : "") +
    (consol && consol.visita && consol.visita !== "N/A" ? `🏠 Visita: ${consol.visita}\n` : "");

  // Botones de acción
  const phoneClean = formatColombiaWhatsAppPhone(phone);
  const safeDispName = String(displayName || "").replace(/'/g, "\\'");
  let actionsHTML = "";
  if (phoneClean) {
    actionsHTML += `<a href="https://wa.me/${phoneClean}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 px-3 bg-[#25D366] text-white font-black text-xs rounded-xl text-center shadow tap-effect">💬 WhatsApp</a>`;
  }
  actionsHTML += `<button onclick="openEditPersonModal('${safeDispName}', ${member ? member.id : 0}, ${consol ? consol.id : 0})" class="flex-1 py-2.5 px-3 bg-vr-orange text-white font-black text-xs rounded-xl shadow tap-effect">✏️ Editar Datos</button>`;
  actionsHTML += `<button onclick="copyPersonProfileSummary()" class="py-2.5 px-3 bg-vr-blue text-white font-black text-xs rounded-xl shadow tap-effect">📋 Copiar</button>`;
  if (consol) {
    actionsHTML += `<button onclick="closePersonProfile(); openEditConsolidacionModal(${consol.id});" class="py-2.5 px-3 bg-vr-vino text-white font-black text-xs rounded-xl shadow tap-effect">📝 Seguim.</button>`;
  }
  document.getElementById("ppActions").innerHTML = actionsHTML;

  document.getElementById("personProfileModal").classList.remove("hidden");
}

function closePersonProfile() {
  document.getElementById("personProfileModal").classList.add("hidden");
}

function copyPersonProfileSummary() {
  if (!lastProfileSummaryText) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lastProfileSummaryText).then(() => {
      alert("✅ Informe copiado. Ya puedes pegarlo en WhatsApp o donde necesites.");
    }).catch(() => prompt("Copia el informe:", lastProfileSummaryText));
  } else {
    prompt("Copia el informe:", lastProfileSummaryText);
  }
}

// =============================================================================
// 5. EDITAR DATOS PERSONALES DESDE LA APP (DIRECTORIO + CONSOLIDACIÓN)
// =============================================================================
function updateEditPersonAgePreview() {
  const val = document.getElementById("epFechaNac")?.value || "";
  const box = document.getElementById("epAgePreview");
  if (!box) return;
  if (!val) {
    box.classList.add("hidden");
    return;
  }
  const { age, group } = getAgeAndGroupFromBirthDate(val);
  document.getElementById("epAgeText").textContent = (age !== null ? `${age} años` : "--");
  document.getElementById("epGroupBadge").textContent = group;
  box.classList.remove("hidden");
}

function openEditPersonModal(rawName, memberId, consolId) {
  closePersonProfile();
  const member = (memberId ? members.find(m => Number(m.id) === Number(memberId)) : null) || findMatchingMemberByName(rawName);
  const consol = (consolId ? consolidacionRecords.find(r => Number(r.id) === Number(consolId)) : null) || findMatchingConsolidacionByName(rawName);

  const curName = (member && member.nombre) || (consol && consol.nombre) || String(rawName || "").toUpperCase();
  document.getElementById("epOldNombre").value = curName;
  document.getElementById("epMemberId").value = member ? member.id : "";
  document.getElementById("epConsolId").value = consol ? consol.id : "";
  document.getElementById("epNombre").value = curName;
  document.getElementById("epTelefono").value = (member && member.telefono) || (consol && consol.telefono) || "";
  const rawBday = (member && member.fecha_nacimiento) || (consol && consol.fecha_nacimiento) || "";
  document.getElementById("epFechaNac").value = /^\d{4}-\d{2}-\d{2}/.test(rawBday) ? rawBday.slice(0, 10) : "";
  document.getElementById("epDireccion").value = (member && member.direccion) || (consol && consol.direccion) || "";
  document.getElementById("epMunicipio").value = (member && member.municipio) || (consol && consol.municipio) || "";
  document.getElementById("epEstadoCivil").value = (member && member.estado_civil) || (consol && consol.estado_civil) || "";
  document.getElementById("epHorario").value = (member && member.horario) || (consol && consol.horario) || "";

  updateEditPersonAgePreview();
  document.getElementById("editPersonModal").classList.remove("hidden");
}

function closeEditPersonModal() {
  document.getElementById("editPersonModal").classList.add("hidden");
}

function saveEditPerson(e) {
  e.preventDefault();
  const oldNombre = document.getElementById("epOldNombre").value.trim().toUpperCase();
  const newNombre = document.getElementById("epNombre").value.trim().toUpperCase();
  const memberId = Number(document.getElementById("epMemberId").value || 0);
  const consolId = Number(document.getElementById("epConsolId").value || 0);
  const telefono = document.getElementById("epTelefono").value.trim();
  const fechaNac = document.getElementById("epFechaNac").value;
  const direccion = document.getElementById("epDireccion").value.trim();
  const municipio = document.getElementById("epMunicipio").value.trim().toUpperCase();
  const estadoCivil = document.getElementById("epEstadoCivil").value;
  const horario = document.getElementById("epHorario").value;
  const { age, group } = getAgeAndGroupFromBirthDate(fechaNac);

  // Actualizar en Padrón de Servicio local
  const member = (memberId ? members.find(m => Number(m.id) === memberId) : null) || findMatchingMemberByName(oldNombre);
  if (member) {
    member.nombre = newNombre;
    member.telefono = telefono;
    member.fecha_nacimiento = fechaNac;
    member.edad = age !== null ? age : "";
    member.grupo = fechaNac ? group : member.grupo;
    member.direccion = direccion;
    member.municipio = municipio;
    member.estado_civil = estadoCivil;
    member.horario = horario;
    saveMembers();
  }

  // Actualizar en Consolidación local
  const consol = (consolId ? consolidacionRecords.find(r => Number(r.id) === consolId) : null) || findMatchingConsolidacionByName(oldNombre);
  if (consol) {
    consol.nombre = newNombre;
    consol.telefono = telefono;
    consol.fecha_nacimiento = fechaNac;
    consol.edad = age !== null ? String(age) : "";
    if (direccion !== "") consol.direccion = direccion;
    if (municipio !== "") consol.municipio = municipio;
    if (estadoCivil !== "") consol.estado_civil = estadoCivil;
    if (horario !== "") consol.horario = horario;
    saveConsolidacionLocal();
  }

  closeEditPersonModal();
  renderApp();
  if (currentRole === "consolidacion") renderConsolidacion();
  else if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({
    action: "update_member_profile",
    profile: {
      old_nombre: oldNombre,
      nombre: newNombre,
      member_id: member ? member.id : 0,
      consol_id: consol ? consol.id : 0,
      telefono,
      fecha_nacimiento: fechaNac,
      edad: age !== null ? String(age) : "",
      direccion,
      municipio,
      estado_civil: estadoCivil,
      horario
    }
  });

  alert(`✅ Datos personales de "${newNombre}" actualizados en el Padrón, Consolidación y Google Drive.`);
}

// =============================================================================
// 6. PROGRAMA GOTICAS DE AMOR (MERCADOS SOLIDARIOS + INFORME PASTORAL)
// =============================================================================
const CANASTA_FAMILIAR_CATEGORIAS = [
  {
    titulo: "🌾 Granos y Básicos",
    items: ["Arroz", "Frijol", "Lenteja", "Garbanzo", "Arveja", "Pasta / Espagueti", "Harina de maíz (Arepa)", "Harina de trigo", "Avena", "Maicena"]
  },
  {
    titulo: "🧴 Despensa y Cocina",
    items: ["Aceite", "Azúcar", "Panela", "Sal", "Café", "Chocolate", "Leche", "Atún / Sardinas", "Huevos", "Galletas / Pan"]
  },
  {
    titulo: "🥕 Frutas y Verduras",
    items: ["Papa", "Plátano", "Yuca", "Tomate", "Cebolla", "Zanahoria", "Frutas variadas", "Verduras variadas"]
  },
  {
    titulo: "🧼 Aseo Personal y Hogar",
    items: ["Jabón de baño", "Jabón de ropa / Detergente", "Papel higiénico", "Crema dental", "Champú", "Cloro / Desinfectante"]
  }
];

let goticasBasketSelection = {}; // { "Arroz": 2, "Aceite": 1 }
let goticasEntradaSelection = {}; // { "Arroz": 5, "Aceite": 2 }

function parseGoticasItemString(elementosStr, otrosStr) {
  const res = [];
  const rawList = [
    ...String(elementosStr || "").split(","),
    ...String(otrosStr || "").split(",")
  ].map(s => s.trim()).filter(Boolean);
  rawList.forEach(raw => {
    const m = raw.match(/^(.+?)\s*\(x(\d+)\)$/i);
    const name = m ? m[1].trim() : raw;
    const qty = m ? parseInt(m[2], 10) : 1;
    if (name && qty > 0) res.push({ name, qty });
  });
  return res;
}

function computeGoticasInventory(entradasList, entregasList) {
  const map = {}; // normKey -> { item, recibidos, entregados }
  const upsert = (rawName, field, qty) => {
    const key = normalizeText(rawName);
    if (!key) return;
    if (!map[key]) {
      map[key] = { item: rawName.trim(), recibidos: 0, entregados: 0 };
    }
    map[key][field] += qty;
  };

  (entradasList || []).forEach(r => {
    parseGoticasItemString(r.elementos, r.otros_elementos).forEach(({ name, qty }) => {
      upsert(name, "recibidos", qty);
    });
  });

  (entregasList || []).forEach(r => {
    parseGoticasItemString(r.elementos, r.otros_elementos).forEach(({ name, qty }) => {
      upsert(name, "entregados", qty);
    });
  });

  const items = Object.values(map).map(entry => ({
    item: entry.item,
    recibidos: entry.recibidos,
    entregados: entry.entregados,
    disponible: entry.recibidos - entry.entregados
  }));

  items.sort((a, b) => b.disponible - a.disponible || b.recibidos - a.recibidos || a.item.localeCompare(b.item));

  const totalRecibidos = items.reduce((acc, x) => acc + x.recibidos, 0);
  const totalEntregados = items.reduce((acc, x) => acc + x.entregados, 0);
  const totalDisponible = totalRecibidos - totalEntregados;

  return { items, totalRecibidos, totalEntregados, totalDisponible };
}

function switchGoticasTab(tab) {
  currentGoticasTab = tab;
  const subInv = document.getElementById("gotSubInventario");
  const subEnt = document.getElementById("gotSubEntradas");
  const subSal = document.getElementById("gotSubSalidas");
  const subAseo = document.getElementById("gotSubAseo");
  const btnInv = document.getElementById("tabGotInventario");
  const btnEnt = document.getElementById("tabGotEntradas");
  const btnSal = document.getElementById("tabGotSalidas");
  const btnAseo = document.getElementById("tabGotAseo");

  if (subInv) subInv.classList.toggle("hidden", tab !== "inventario");
  if (subEnt) subEnt.classList.toggle("hidden", tab !== "entradas");
  if (subSal) subSal.classList.toggle("hidden", tab !== "salidas");
  if (subAseo) subAseo.classList.toggle("hidden", tab !== "aseo");

  const activeInv = "py-2 px-1 rounded-xl text-[11px] sm:text-xs font-black bg-vr-blue text-white shadow transition tap-effect";
  const activeEnt = "py-2 px-1 rounded-xl text-[11px] sm:text-xs font-black bg-emerald-700 text-white shadow transition tap-effect";
  const activeSal = "py-2 px-1 rounded-xl text-[11px] sm:text-xs font-black bg-sky-700 text-white shadow transition tap-effect";
  const activeAseo = "py-2 px-1 rounded-xl text-[11px] sm:text-xs font-black bg-teal-700 text-white shadow transition tap-effect";
  const inactive = "py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold text-gray-600 hover:bg-gray-100 transition tap-effect";

  if (btnInv) btnInv.className = tab === "inventario" ? activeInv : inactive;
  if (btnEnt) btnEnt.className = tab === "entradas" ? activeEnt : inactive;
  if (btnSal) btnSal.className = tab === "salidas" ? activeSal : inactive;
  if (btnAseo) btnAseo.className = tab === "aseo" ? activeAseo : inactive;

  if (tab === "aseo" && typeof renderGoticasAseoSolicitudes === "function") {
    renderGoticasAseoSolicitudes();
  } else {
    renderGoticas();
  }
}

function renderGoticasEntradaChecklist() {
  const container = document.getElementById("ngeBasketChecklist");
  if (!container) return;

  container.innerHTML = CANASTA_FAMILIAR_CATEGORIAS.map(cat => `
    <div class="bg-gray-50 rounded-2xl p-2.5 border border-gray-200">
      <p class="text-[11px] font-black text-emerald-800 mb-2">${cat.titulo}</p>
      <div class="flex flex-wrap gap-1.5">
        ${cat.items.map(item => {
          const qty = goticasEntradaSelection[item] || 0;
          const active = qty > 0;
          const safeItem = item.replace(/'/g, "\\'");
          if (active) {
            return `
              <div class="inline-flex items-center bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm overflow-hidden">
                <button type="button" onclick="adjustGoticasEntradaItem('${safeItem}', -1)" class="px-2 py-1 hover:bg-emerald-800 font-black">−</button>
                <span class="px-1.5 py-1">${item} <strong class="text-emerald-200">x${qty}</strong></span>
                <button type="button" onclick="adjustGoticasEntradaItem('${safeItem}', 1)" class="px-2 py-1 hover:bg-emerald-800 font-black">+</button>
              </div>
            `;
          }
          return `
            <button type="button" onclick="adjustGoticasEntradaItem('${safeItem}', 1)" class="tap-effect px-2.5 py-1 rounded-xl text-xs font-semibold bg-white text-gray-700 border border-gray-300 hover:border-emerald-500 hover:text-emerald-800 transition">
              + ${item}
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `).join("");

  const totalSelected = Object.values(goticasEntradaSelection).reduce((a, b) => a + b, 0);
  const countEl = document.getElementById("ngeSelectedCount");
  if (countEl) countEl.textContent = `${totalSelected} artículo(s)`;
}

function adjustGoticasEntradaItem(itemName, delta) {
  const next = (goticasEntradaSelection[itemName] || 0) + delta;
  if (next <= 0) delete goticasEntradaSelection[itemName];
  else goticasEntradaSelection[itemName] = next;
  renderGoticasEntradaChecklist();
}

function searchGoticasEntradaMember(query) {
  const box = document.getElementById("ngeMemberSuggestions");
  if (!box) return;
  const q = normalizeText(query);
  if (q.length < 2 || q.includes("canastilla")) {
    box.classList.add("hidden");
    return;
  }
  const matches = members.filter(m => normalizeText(m.nombre).includes(q)).slice(0, 6);
  if (matches.length === 0) {
    box.classList.add("hidden");
    return;
  }
  box.innerHTML = matches.map(m => {
    const safeN = String(m.nombre || "").replace(/'/g, "\\'");
    return `
      <button type="button" onclick="selectGoticasEntradaMember('${safeN}')" class="w-full text-left px-3 py-2 hover:bg-emerald-50 border-b border-gray-100 last:border-0 flex items-center justify-between">
        <span class="font-bold text-gray-900">${m.nombre}</span>
        <span class="text-[10px] text-emerald-700 font-black">Miembro #${m.id}</span>
      </button>
    `;
  }).join("");
  box.classList.remove("hidden");
}

function selectGoticasEntradaMember(nombre) {
  document.getElementById("ngeDonante").value = nombre;
  document.getElementById("ngeMemberSuggestions").classList.add("hidden");
}

function openNewGoticasEntradaModal() {
  document.getElementById("formNewGoticasEntrada").reset();
  document.getElementById("ngeDonante").value = "CANASTILLA DOMINICAL";
  document.getElementById("ngeFecha").value = getTodayDateKey();
  document.getElementById("ngeMemberSuggestions").classList.add("hidden");
  goticasEntradaSelection = {};
  renderGoticasEntradaChecklist();
  document.getElementById("newGoticasEntradaModal").classList.remove("hidden");
}

function closeNewGoticasEntradaModal() {
  document.getElementById("newGoticasEntradaModal").classList.add("hidden");
}

function saveNewGoticasEntrada(e) {
  e.preventDefault();
  const donante = (document.getElementById("ngeDonante").value.trim() || "CANASTILLA DOMINICAL").toUpperCase();
  const fecha = document.getElementById("ngeFecha").value || getTodayDateKey();
  const fParts = fecha.split("-");
  const anio = fParts[0] || String(new Date().getFullYear());
  const mes = MESES_ES_UPPER[parseInt(fParts[1], 10)] || MESES_ES_UPPER[new Date().getMonth() + 1];
  const otros = document.getElementById("ngeOtros").value.trim();
  const obs = document.getElementById("ngeObs").value.trim();

  const entries = Object.entries(goticasEntradaSelection);
  if (entries.length === 0 && !otros) {
    alert("Selecciona al menos un artículo recibido o escribe uno en 'Otros elementos'.");
    return;
  }

  const elementosStr = entries.map(([k, qty]) => qty > 1 ? `${k} (x${qty})` : k).join(", ");
  const cantItems = entries.reduce((acc, [, qty]) => acc + qty, 0) + (otros ? otros.split(",").filter(x => x.trim()).length : 0);
  const nextId = goticasEntradasRecords.length > 0 ? Math.max(...goticasEntradasRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  const record = {
    id: nextId,
    fecha,
    anio,
    mes,
    origen: donante,
    donante,
    elementos: elementosStr,
    otros_elementos: otros,
    cant_items: cantItems,
    observaciones: obs
  };

  goticasEntradasRecords.push(record);
  saveGoticasEntradasLocal();
  closeNewGoticasEntradaModal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({ action: "add_goticas_entrada", record });
  alert(`📥 ¡Artículos recibidos registrados!\n\nOrigen: ${donante}\nTotal artículos: ${cantItems}\nSumado al inventario y guardado en Google Sheets.`);
}

function deleteGoticasEntrada(id, origen) {
  if (!confirm(`¿Eliminar el registro de entrada de "${origen}"?`)) return;
  goticasEntradasRecords = goticasEntradasRecords.filter(r => Number(r.id) !== Number(id));
  saveGoticasEntradasLocal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();
  postToBackend({ action: "delete_goticas_entrada", id: Number(id) });
}

function renderGoticasBasketChecklist() {
  const container = document.getElementById("ngBasketChecklist");
  if (!container) return;

  container.innerHTML = CANASTA_FAMILIAR_CATEGORIAS.map(cat => `
    <div class="bg-gray-50 rounded-2xl p-2.5 border border-gray-200">
      <p class="text-[11px] font-black text-vr-blue mb-2">${cat.titulo}</p>
      <div class="flex flex-wrap gap-1.5">
        ${cat.items.map(item => {
          const qty = goticasBasketSelection[item] || 0;
          const active = qty > 0;
          const safeItem = item.replace(/'/g, "\\'");
          if (active) {
            return `
              <div class="inline-flex items-center bg-sky-700 text-white rounded-xl text-xs font-bold shadow-sm overflow-hidden">
                <button type="button" onclick="adjustGoticasItem('${safeItem}', -1)" class="px-2 py-1 hover:bg-sky-800 font-black">−</button>
                <span class="px-1.5 py-1">${item} <strong class="text-sky-200">x${qty}</strong></span>
                <button type="button" onclick="adjustGoticasItem('${safeItem}', 1)" class="px-2 py-1 hover:bg-sky-800 font-black">+</button>
              </div>
            `;
          }
          return `
            <button type="button" onclick="adjustGoticasItem('${safeItem}', 1)" class="tap-effect px-2.5 py-1 rounded-xl text-xs font-semibold bg-white text-gray-700 border border-gray-300 hover:border-sky-500 hover:text-sky-800 transition">
              + ${item}
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `).join("");

  const totalSelected = Object.values(goticasBasketSelection).reduce((a, b) => a + b, 0);
  const countEl = document.getElementById("ngSelectedCount");
  if (countEl) countEl.textContent = `${totalSelected} artículo(s)`;
}

function adjustGoticasItem(itemName, delta) {
  const next = (goticasBasketSelection[itemName] || 0) + delta;
  if (next <= 0) delete goticasBasketSelection[itemName];
  else goticasBasketSelection[itemName] = next;
  renderGoticasBasketChecklist();
}

function searchGoticasMember(query) {
  const box = document.getElementById("ngMemberSuggestions");
  if (!box) return;
  const q = normalizeText(query);
  if (q.length < 2) {
    box.classList.add("hidden");
    return;
  }
  const matches = members.filter(m => normalizeText(m.nombre).includes(q)).slice(0, 8);
  if (matches.length === 0) {
    box.classList.add("hidden");
    return;
  }
  box.innerHTML = matches.map(m => {
    const safeN = String(m.nombre || "").replace(/'/g, "\\'");
    const safeT = String(m.telefono || "").replace(/'/g, "\\'");
    return `
      <button type="button" onclick="selectGoticasMember('${safeN}', '${safeT}')" class="w-full text-left px-3 py-2 hover:bg-sky-50 border-b border-gray-100 last:border-0 flex items-center justify-between">
        <span class="font-bold text-gray-900">${m.nombre}</span>
        <span class="text-[10px] text-sky-700 font-black">Miembro #${m.id}</span>
      </button>
    `;
  }).join("");
  box.classList.remove("hidden");
}

function selectGoticasMember(nombre, telefono) {
  document.getElementById("ngBeneficiario").value = nombre;
  document.getElementById("ngTipo").value = "MIEMBRO";
  if (telefono) document.getElementById("ngTelefono").value = telefono;
  document.getElementById("ngMemberSuggestions").classList.add("hidden");
}

function openNewGoticasModal() {
  document.getElementById("formNewGoticas").reset();
  document.getElementById("ngFecha").value = getTodayDateKey();
  document.getElementById("ngMemberSuggestions").classList.add("hidden");
  goticasBasketSelection = {};
  renderGoticasBasketChecklist();
  document.getElementById("newGoticasModal").classList.remove("hidden");
}

function closeNewGoticasModal() {
  document.getElementById("newGoticasModal").classList.add("hidden");
}

function saveNewGoticas(e) {
  e.preventDefault();
  const beneficiario = document.getElementById("ngBeneficiario").value.trim().toUpperCase();
  if (!beneficiario) return;

  const fecha = document.getElementById("ngFecha").value || getTodayDateKey();
  const fParts = fecha.split("-");
  const anio = fParts[0] || String(new Date().getFullYear());
  const mes = MESES_ES_UPPER[parseInt(fParts[1], 10)] || MESES_ES_UPPER[new Date().getMonth() + 1];
  const tipo = document.getElementById("ngTipo").value || "MIEMBRO";
  const telefono = document.getElementById("ngTelefono").value.trim();
  const otros = document.getElementById("ngOtros").value.trim();
  const obs = document.getElementById("ngObs").value.trim();

  const entries = Object.entries(goticasBasketSelection);
  if (entries.length === 0 && !otros) {
    alert("Selecciona al menos un elemento de la canasta familiar o escribe uno en 'Otros elementos'.");
    return;
  }

  const elementosStr = entries.map(([k, qty]) => qty > 1 ? `${k} (x${qty})` : k).join(", ");
  const cantItems = entries.reduce((acc, [, qty]) => acc + qty, 0) + (otros ? otros.split(",").filter(x => x.trim()).length : 0);
  const nextId = goticasRecords.length > 0 ? Math.max(...goticasRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  const record = {
    id: nextId,
    fecha,
    anio,
    mes,
    beneficiario,
    tipo_beneficiario: tipo,
    telefono,
    elementos: elementosStr,
    otros_elementos: otros,
    cant_items: cantItems,
    observaciones: obs
  };

  goticasRecords.push(record);
  saveGoticasLocal();
  closeNewGoticasModal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();

  postToBackend({ action: "add_goticas", record });
  alert(`💧 ¡Entrega de Goticas de Amor registrada!\n\nBeneficiario: ${beneficiario}\nArtículos: ${cantItems}\nGuardado en Google Sheets.`);
}

function deleteGoticasRecord(id, name) {
  if (!confirm(`¿Eliminar el registro de entrega de "${name}"?`)) return;
  goticasRecords = goticasRecords.filter(r => Number(r.id) !== Number(id));
  saveGoticasLocal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();
  postToBackend({ action: "delete_goticas", id: Number(id) });
}

function renderGoticas() {
  const q = normalizeText(document.getElementById("goticasSearchInput")?.value || "");
  const anio = document.getElementById("goticasFilterAnio")?.value || "TODOS";
  const mes = document.getElementById("goticasFilterMes")?.value || "TODOS";

  const filteredEntradas = goticasEntradasRecords.filter(r => {
    if (anio !== "TODOS" && String(r.anio) !== anio) return false;
    if (mes !== "TODOS" && String(r.mes || "").toUpperCase() !== mes) return false;
    if (q) {
      const hay = normalizeText(`${r.origen || r.donante || ""} ${r.elementos} ${r.otros_elementos} ${r.observaciones}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredSalidas = goticasRecords.filter(r => {
    if (anio !== "TODOS" && String(r.anio) !== anio) return false;
    if (mes !== "TODOS" && String(r.mes || "").toUpperCase() !== mes) return false;
    if (q) {
      const hay = normalizeText(`${r.beneficiario} ${r.elementos} ${r.otros_elementos} ${r.observaciones}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Inventario calculado con los mismos filtros de año/mes (sin filtro de texto para KPIs globales del periodo)
  const periodEntradas = goticasEntradasRecords.filter(r =>
    (anio === "TODOS" || String(r.anio) === anio) && (mes === "TODOS" || String(r.mes || "").toUpperCase() === mes)
  );
  const periodSalidas = goticasRecords.filter(r =>
    (anio === "TODOS" || String(r.anio) === anio) && (mes === "TODOS" || String(r.mes || "").toUpperCase() === mes)
  );
  const inv = computeGoticasInventory(periodEntradas, periodSalidas);

  const elRec = document.getElementById("kpiGotRecibidos");
  if (elRec) elRec.textContent = inv.totalRecibidos;
  const elEnt = document.getElementById("kpiGotEntregados");
  if (elEnt) elEnt.textContent = inv.totalEntregados;
  const elDisp = document.getElementById("kpiGotDisponible");
  if (elDisp) elDisp.textContent = inv.totalDisponible;
  const elMerc = document.getElementById("kpiGotMercados");
  if (elMerc) elMerc.textContent = periodSalidas.length;

  // 1. RENDER INVENTARIO
  const invContainer = document.getElementById("goticasInventoryContainer");
  if (invContainer) {
    const invItems = q ? inv.items.filter(x => normalizeText(x.item).includes(q)) : inv.items;
    if (invItems.length === 0) {
      invContainer.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-gray-200">Aún no hay movimientos de inventario en este filtro.<br>Toca <strong>"📥 + Recibido (Entrada)"</strong> cuando llegue la canastilla dominical.</div>`;
    } else {
      invContainer.innerHTML = `
        <div class="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table class="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr class="bg-vr-blue text-white">
                <th class="p-2.5">Producto</th>
                <th class="p-2.5 text-center">📥 Recibido</th>
                <th class="p-2.5 text-center">📤 Entregado</th>
                <th class="p-2.5 text-right">📦 Disponible</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              ${invItems.map(it => {
                const badgeCls = it.disponible > 0
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : (it.disponible === 0 ? "bg-gray-100 text-gray-600 border-gray-200" : "bg-red-100 text-red-700 border-red-200");
                return `
                  <tr class="hover:bg-gray-50">
                    <td class="p-2.5 font-bold text-gray-900">${it.item}</td>
                    <td class="p-2.5 text-center font-bold text-emerald-700">${it.recibidos}</td>
                    <td class="p-2.5 text-center font-bold text-sky-700">${it.entregados}</td>
                    <td class="p-2.5 text-right"><span class="inline-block px-2.5 py-0.5 rounded-full font-black border ${badgeCls}">${it.disponible}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  // 2. RENDER ENTRADAS (RECIBIDOS)
  const entContainer = document.getElementById("goticasEntradasListContainer");
  if (entContainer) {
    if (filteredEntradas.length === 0) {
      entContainer.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-gray-200">Aún no hay entradas registradas en este filtro. Toca <strong>"📥 + Recibido (Entrada)"</strong> para registrar los alimentos de la canastilla dominical.</div>`;
    } else {
      const sortedEnt = [...filteredEntradas].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")) || Number(b.id) - Number(a.id));
      entContainer.innerHTML = sortedEnt.map(r => {
        const origenLabel = r.origen || r.donante || "CANASTILLA DOMINICAL";
        const safeOrigen = String(origenLabel).replace(/'/g, "\\'");
        const pills = [
          ...String(r.elementos || "").split(",").map(s => s.trim()).filter(Boolean),
          ...String(r.otros_elementos || "").split(",").map(s => s.trim()).filter(Boolean)
        ];
        return `
          <div class="bg-white rounded-2xl p-3.5 border border-emerald-200 shadow-sm space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1 mb-1">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">📥 ENTRADA</span>
                  <span class="text-[10px] font-bold text-gray-500">📅 ${r.fecha || (r.mes + " " + r.anio)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">🧺 +${r.cant_items || pills.length} art.</span>
                </div>
                <h3 class="font-black text-base text-emerald-900 leading-tight">${origenLabel}</h3>
              </div>
              <button onclick="deleteGoticasEntrada(${r.id}, '${safeOrigen}')" title="Eliminar entrada" class="px-2 py-1 text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg text-xs font-bold">🗑️</button>
            </div>
            <div class="flex flex-wrap gap-1">
              ${pills.map(p => `<span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-900 border border-emerald-100">${p}</span>`).join("")}
            </div>
            ${r.observaciones ? `<p class="text-xs text-gray-600 bg-gray-50 rounded-xl px-2.5 py-1.5 border border-gray-100"><strong>📝 Nota:</strong> ${r.observaciones}</p>` : ""}
          </div>
        `;
      }).join("");
    }
  }

  // 3. RENDER SALIDAS (ENTREGAS)
  const container = document.getElementById("goticasListContainer");
  if (container) {
    if (filteredSalidas.length === 0) {
      container.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-gray-200">Aún no hay entregas registradas en este filtro. Toca <strong>"📤 + Entrega (Salida)"</strong> para registrar un mercado entregado.</div>`;
    } else {
      const sorted = [...filteredSalidas].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")) || Number(b.id) - Number(a.id));
      container.innerHTML = sorted.map(r => {
        const safeName = String(r.beneficiario || "").replace(/'/g, "\\'");
        const isMember = r.tipo_beneficiario === "MIEMBRO";
        const pills = [
          ...String(r.elementos || "").split(",").map(s => s.trim()).filter(Boolean),
          ...String(r.otros_elementos || "").split(",").map(s => s.trim()).filter(Boolean)
        ];
        return `
          <div class="bg-white rounded-2xl p-3.5 border border-sky-200 shadow-sm space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1 mb-1">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isMember ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">${isMember ? 'MIEMBRO' : 'EXTERNO'}</span>
                  <span class="text-[10px] font-bold text-gray-500">📅 ${r.fecha || (r.mes + " " + r.anio)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-800 border border-sky-200">🧺 −${r.cant_items || pills.length} art.</span>
                </div>
                <h3 onclick="openPersonProfile('${safeName}')" class="font-black text-base text-vr-blue hover:underline cursor-pointer leading-tight">${r.beneficiario}</h3>
                ${r.telefono ? `<p class="text-xs text-gray-500">📱 ${r.telefono}</p>` : ""}
              </div>
              <button onclick="deleteGoticasRecord(${r.id}, '${safeName}')" title="Eliminar registro" class="p-1.5 text-gray-300 hover:text-red-500 rounded-lg">🗑️</button>
            </div>
            <div class="flex flex-wrap gap-1">
              ${pills.map(p => `<span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-sky-50 text-sky-900 border border-sky-100">${p}</span>`).join("")}
            </div>
            ${r.observaciones ? `<p class="text-xs text-gray-600 bg-gray-50 rounded-xl px-2.5 py-1.5 border border-gray-100"><strong>📝 Nota:</strong> ${r.observaciones}</p>` : ""}
          </div>
        `;
      }).join("");
    }
  }
}

function renderPastorGoticas() {
  const yearVal = document.getElementById("pastorGoticasYear")?.value || "TODOS";
  const monthVal = document.getElementById("pastorGoticasMonth")?.value || "TODOS";

  const yearEntradas = yearVal === "TODOS" ? goticasEntradasRecords : goticasEntradasRecords.filter(r => String(r.anio) === yearVal);
  const entRows = monthVal === "TODOS" ? yearEntradas : yearEntradas.filter(r => String(r.mes || "").toUpperCase() === monthVal);

  const yearRows = yearVal === "TODOS" ? goticasRecords : goticasRecords.filter(r => String(r.anio) === yearVal);
  const rows = monthVal === "TODOS" ? yearRows : yearRows.filter(r => String(r.mes || "").toUpperCase() === monthVal);

  const total = rows.length;
  const uniqueFams = new Set(rows.map(r => normalizeText(r.beneficiario)).filter(Boolean)).size;
  const memCount = rows.filter(r => r.tipo_beneficiario === "MIEMBRO").length;
  const extCount = total - memCount;

  const inv = computeGoticasInventory(entRows, rows);

  // Contar productos más entregados
  const prodMap = {};
  rows.forEach(r => {
    parseGoticasItemString(r.elementos, r.otros_elementos).forEach(({ name, qty }) => {
      prodMap[name] = (prodMap[name] || 0) + qty;
    });
  });
  const topProds = Object.entries(prodMap).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const periodTitle = (monthVal !== "TODOS" ? `${monthVal} ` : "") + (yearVal === "TODOS" ? "en total" : `de ${yearVal}`);
  const narrative = (total === 0 && entRows.length === 0)
    ? `Aún no se registran movimientos en Goticas de Amor ${periodTitle}. Cuando el equipo registre artículos recibidos en la canastilla o entregue un mercado, aquí aparecerá el balance completo.`
    : `En el periodo seleccionado (${periodTitle}), se han recibido ${inv.totalRecibidos} artículo(s) en ${entRows.length} ingreso(s) de canastilla/donaciones, y se han entregado ${inv.totalEntregados} artículo(s) en ${total} mercado(s) solidario(s) a ${uniqueFams} familia(s) (${memCount} miembros y ${extCount} externos). Saldo disponible actual: ${inv.totalDisponible} artículo(s).` +
      (topProds.length > 0 ? ` Productos más entregados: ${topProds.slice(0, 4).map(([k, v]) => `${k} (${v})`).join(", ")}.` : "");
  document.getElementById("pastorGoticasNarrative").textContent = narrative;

  const elRec = document.getElementById("pGotKpiRecibidos");
  if (elRec) elRec.textContent = inv.totalRecibidos;
  const elEnt = document.getElementById("pGotKpiEntregados");
  if (elEnt) elEnt.textContent = inv.totalEntregados;
  const elDisp = document.getElementById("pGotKpiDisponible");
  if (elDisp) elDisp.textContent = inv.totalDisponible;
  const elTot = document.getElementById("pGotKpiTotal");
  if (elTot) elTot.textContent = `${total} / ${uniqueFams}`;

  if (typeof Chart !== "undefined") {
    const monthCounts = MESES_ES_UPPER.slice(1).map(mes => ({
      short: mes.slice(0, 3),
      count: yearRows.filter(r => String(r.mes || "").toUpperCase() === mes).length
    }));
    if (pastorCharts.goticasMonth) pastorCharts.goticasMonth.destroy();
    pastorCharts.goticasMonth = new Chart(document.getElementById("chartPastorGoticasMonth"), {
      type: "bar",
      data: {
        labels: monthCounts.map(m => `${m.short} (${m.count})`),
        datasets: [{ label: "Mercados", data: monthCounts.map(m => m.count), backgroundColor: "#0369A1", borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    if (pastorCharts.goticasTop) pastorCharts.goticasTop.destroy();
    pastorCharts.goticasTop = new Chart(document.getElementById("chartPastorGoticasTop"), {
      type: "bar",
      data: {
        labels: topProds.length > 0 ? topProds.map(([k, v]) => `${k} (${v})`) : ["Sin datos"],
        datasets: [{ label: "Unidades", data: topProds.length > 0 ? topProds.map(([, v]) => v) : [0], backgroundColor: "#0EA5E9", borderRadius: 6 }]
      },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    });
  }

  // Tabla de Inventario Disponible
  const stockEl = document.getElementById("pastorGoticasStockTable");
  if (stockEl) {
    if (inv.items.length === 0) {
      stockEl.innerHTML = `<p class="text-gray-500 text-center py-3">Sin artículos registrados aún en este periodo.</p>`;
    } else {
      stockEl.innerHTML = `
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-amber-700 text-white">
              <th class="p-2 rounded-tl-lg">Producto</th>
              <th class="p-2 text-center">📥 Recibidos</th>
              <th class="p-2 text-center">📤 Entregados</th>
              <th class="p-2 text-right rounded-tr-lg">📦 Disponible</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            ${inv.items.map(it => {
              const cls = it.disponible > 0 ? "text-emerald-700 font-black" : (it.disponible === 0 ? "text-gray-500 font-bold" : "text-red-700 font-black");
              return `
                <tr class="hover:bg-amber-50/40">
                  <td class="p-2 font-bold text-gray-800">${it.item}</td>
                  <td class="p-2 text-center font-bold text-emerald-700">${it.recibidos}</td>
                  <td class="p-2 text-center font-bold text-sky-700">${it.entregados}</td>
                  <td class="p-2 text-right ${cls}">${it.disponible}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      `;
    }
  }

  // Tabla de Entradas Recientes
  const entTableEl = document.getElementById("pastorGoticasEntradasTable");
  if (entTableEl) {
    if (entRows.length === 0) {
      entTableEl.innerHTML = `<p class="text-gray-500 text-center py-4">No hay entradas registradas en este periodo.</p>`;
    } else {
      const sortedEnt = [...entRows].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
      entTableEl.innerHTML = sortedEnt.map(r => `
        <div class="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1">
          <div class="flex justify-between items-center font-black">
            <span class="text-emerald-900">${r.origen || r.donante || "CANASTILLA DOMINICAL"}</span>
            <span class="text-[10px] text-emerald-800">📅 ${r.fecha} · 🧺 +${r.cant_items} art.</span>
          </div>
          <p class="text-gray-700"><strong>Recibido:</strong> ${[r.elementos, r.otros_elementos].filter(Boolean).join(" · ")}</p>
          ${r.observaciones ? `<p class="text-gray-500"><strong>Nota:</strong> ${r.observaciones}</p>` : ""}
        </div>
      `).join("");
    }
  }

  const tableEl = document.getElementById("pastorGoticasTable");
  if (rows.length === 0) {
    tableEl.innerHTML = `<p class="text-gray-500 text-center py-4">No hay entregas de mercados registradas en este periodo.</p>`;
  } else {
    const sorted = [...rows].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
    tableEl.innerHTML = sorted.map(r => {
      const safeName = String(r.beneficiario || "").replace(/'/g, "\\'");
      const tipoBadge = r.tipo_beneficiario === "MIEMBRO"
        ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800">MIEMBRO</span>`
        : `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800">EXTERNO</span>`;
      return `
        <div class="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1">
          <div class="flex justify-between items-start gap-2 font-black">
            <div class="flex flex-wrap items-center gap-1">
              <span class="text-[10px] text-sky-700 uppercase">👤 Entregado a:</span>
              <button onclick="openPersonProfile('${safeName}')" class="text-vr-blue hover:underline text-left font-black">${r.beneficiario || "SIN NOMBRE"}</button>
              ${tipoBadge}
            </div>
            <span class="text-[10px] text-sky-800 flex-shrink-0">📅 ${r.fecha} · 🧺 ${r.cant_items} art.</span>
          </div>
          <p class="text-gray-700"><strong>Canasta entregada:</strong> ${[r.elementos, r.otros_elementos].filter(Boolean).join(" · ")}</p>
          ${r.observaciones ? `<p class="text-gray-500"><strong>Nota:</strong> ${r.observaciones}</p>` : ""}
        </div>
      `;
    }).join("");
  }

  if (typeof renderPastorGoticasAseoPreview === "function") {
    renderPastorGoticasAseoPreview();
  }
}

// =============================================================================
// 7. EVENTOS DE LA IGLESIA (HOJA AUTOMÁTICA POR EVENTO + ASISTENCIA + PASTOR)
// =============================================================================
function backToEventosList() {
  activeEventoId = null;
  document.getElementById("eventosListView").classList.remove("hidden");
  document.getElementById("eventoAttendanceView").classList.add("hidden");
  document.getElementById("eventosListBottomBar").classList.remove("hidden");
  document.getElementById("eventoAttBottomBar").classList.add("hidden");
  renderEventosList();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderEventosList() {
  const anio = document.getElementById("eventosFilterAnio")?.value || "TODOS";
  const cat = document.getElementById("eventosFilterCat")?.value || "TODOS";

  const filtered = eventosRecords.filter(ev => {
    if (anio !== "TODOS" && String(ev.anio) !== anio) return false;
    if (cat !== "TODOS" && String(ev.categoria || "").toUpperCase() !== cat) return false;
    return true;
  });

  const totalAsist = filtered.reduce((a, ev) => a + (ev.attendees ? ev.attendees.length : Number(ev.total_asistentes || 0)), 0);
  const avgAsist = filtered.length > 0 ? Math.round(totalAsist / filtered.length) : 0;

  document.getElementById("kpiEvTotal").textContent = filtered.length;
  document.getElementById("kpiEvAsist").textContent = totalAsist;
  document.getElementById("kpiEvAvg").textContent = avgAsist;

  const container = document.getElementById("eventosListContainer");
  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-gray-200">No hay eventos creados aún en este filtro. Toca <strong>"🎪➕ Crear Nuevo Evento"</strong> para crear el primero y generar su hoja automática en Google Sheets.</div>`;
    return;
  }

  const sorted = [...filtered].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")) || Number(b.id) - Number(a.id));
  container.innerHTML = sorted.map(ev => {
    const count = ev.attendees ? ev.attendees.length : Number(ev.total_asistentes || 0);
    const safeName = String(ev.nombre || "").replace(/'/g, "\\'");
    const isAyuno = String(ev.categoria || "").toUpperCase() === "AYUNOS";
    const catBadgeCls = isAyuno ? "bg-amber-100 text-amber-900 border border-amber-300" : "bg-indigo-100 text-indigo-800";
    const catLabel = isAyuno ? "🙏 AYUNOS" : (ev.categoria || "GENERAL");
    return `
      <div class="bg-white rounded-2xl p-3.5 border ${isAyuno ? 'border-amber-300' : 'border-indigo-200'} shadow-sm space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1 mb-1">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${catBadgeCls}">${catLabel}</span>
              <span class="text-[10px] font-bold text-gray-500">📅 ${ev.fecha || (ev.mes + " " + ev.anio)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">👥 ${count} asistentes</span>
            </div>
            <h3 class="font-black text-base text-vr-blue leading-tight">${ev.nombre}</h3>
            ${ev.observaciones ? `<p class="text-xs text-gray-500 mt-0.5">📍 ${ev.observaciones}</p>` : ""}
            ${ev.nombre_hoja ? `<p class="text-[10px] text-indigo-600 font-semibold mt-0.5">📄 Hoja Sheets: ${ev.nombre_hoja}</p>` : ""}
          </div>
        </div>
        <div class="flex gap-2">
          <button onclick="openEventoAttendance(${ev.id})" class="flex-1 py-2.5 px-3 bg-indigo-700 hover:bg-indigo-800 text-white font-black text-xs rounded-xl shadow tap-effect">📋 Tomar Asistencia</button>
          <button onclick="exportEventoExcel(${ev.id})" class="py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl border border-gray-300 tap-effect">📥 Excel</button>
          <button onclick="deleteEventoRecord(${ev.id}, '${safeName}')" class="py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 font-black text-xs rounded-xl border border-red-200 tap-effect" title="Eliminar evento">🗑️ Eliminar</button>
        </div>
      </div>
    `;
  }).join("");
}

function quickFilterEventosCat(catVal) {
  const sel = document.getElementById("eventosFilterCat");
  if (sel) sel.value = catVal;
  renderEventosList();
}

function openNewEventoModal(defaultCategory) {
  document.getElementById("formNewEvento").reset();
  document.getElementById("nevFecha").value = getTodayDateKey();
  const catSel = document.getElementById("nevCategoria");
  const nameInp = document.getElementById("nevNombre");
  if (defaultCategory && catSel) {
    catSel.value = defaultCategory;
  }
  if (nameInp) {
    nameInp.placeholder = defaultCategory === "AYUNOS"
      ? "Ej. Ayuno Congregacional — Dic 2026"
      : "Ej. Reunión de Mujeres — Dic 2026";
  }
  document.getElementById("newEventoModal").classList.remove("hidden");
}

function closeNewEventoModal() {
  document.getElementById("newEventoModal").classList.add("hidden");
}

async function createNewEvento(e) {
  e.preventDefault();
  const nombre = document.getElementById("nevNombre").value.trim().toUpperCase();
  if (!nombre) return;

  const btn = document.getElementById("btnCreateEventoSubmit");
  const origText = btn.textContent;
  btn.textContent = "⏳ Creando hoja en Sheets...";
  btn.disabled = true;

  const categoria = document.getElementById("nevCategoria").value || "GENERAL";
  const fecha = document.getElementById("nevFecha").value || getTodayDateKey();
  const fParts = fecha.split("-");
  const anio = fParts[0] || String(new Date().getFullYear());
  const mes = MESES_ES_UPPER[parseInt(fParts[1], 10)] || MESES_ES_UPPER[new Date().getMonth() + 1];
  const observaciones = document.getElementById("nevObs").value.trim();

  const tempId = eventosRecords.length > 0 ? Math.max(...eventosRecords.map(x => Number(x.id) || 0)) + 1 : 1;
  const record = {
    id: tempId,
    nombre,
    categoria,
    fecha,
    anio,
    mes,
    nombre_hoja: "Ev_" + nombre.replace(/[^A-Z0-9 ]/gi, "").replace(/\s+/g, "_").slice(0, 35) + "_" + fecha,
    total_asistentes: 0,
    observaciones,
    attendees: []
  };

  try {
    const res = await postToBackend({ action: "create_evento", record });
    if (res && res.id) record.id = Number(res.id);
    if (res && res.nombre_hoja) record.nombre_hoja = res.nombre_hoja;
  } catch (err) {}

  eventosRecords.push(record);
  saveEventosLocal();
  btn.textContent = origText;
  btn.disabled = false;
  closeNewEventoModal();
  if (currentRole === "pastor") renderPastorDashboard();
  openEventoAttendance(record.id);
}

function openEventoAttendance(eventoId) {
  const ev = eventosRecords.find(x => Number(x.id) === Number(eventoId));
  if (!ev) return;
  if (!Array.isArray(ev.attendees)) ev.attendees = [];
  activeEventoId = ev.id;

  // Filtro inteligente automático según categoría del evento
  const cat = String(ev.categoria || "").toUpperCase();
  if (cat === "MUJERES") activeEventoFilter = "MUJERES";
  else if (cat === "HOMBRES") activeEventoFilter = "HOMBRES";
  else if (cat === "JÓVENES") activeEventoFilter = "JÓVENES";
  else if (cat === "NIÑOS") activeEventoFilter = "NIÑOS";
  else activeEventoFilter = "TODOS";

  document.getElementById("eventosListView").classList.add("hidden");
  document.getElementById("eventoAttendanceView").classList.remove("hidden");
  document.getElementById("eventosListBottomBar").classList.add("hidden");
  document.getElementById("eventoAttBottomBar").classList.remove("hidden");

  document.getElementById("evAttTitle").textContent = ev.nombre;
  document.getElementById("evAttMeta").textContent = `${ev.categoria} · 📅 ${ev.fecha || ""}`;
  document.getElementById("evAttSheetTag").textContent = `📄 ${ev.nombre_hoja || "Sheets"}`;
  document.getElementById("evAttSearch").value = "";

  renderEventoAttendanceList();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setEventoAttFilter(filterKey) {
  activeEventoFilter = filterKey;
  renderEventoAttendanceList();
}

function renderEventoAttendanceList() {
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  if (!ev) return;
  if (!Array.isArray(ev.attendees)) ev.attendees = [];

  const presentSet = new Set(ev.attendees.map(a => normalizeText(a.nombre)));
  const guests = ev.attendees.filter(a => a.tipo === "INVITADO");
  const memberAttCount = ev.attendees.length - guests.length;

  document.getElementById("evAttTotal").textContent = ev.attendees.length;
  document.getElementById("evAttMembers").textContent = memberAttCount;
  document.getElementById("evAttGuests").textContent = guests.length;

  // Botones de filtro
  const filters = [
    { key: "TODOS", label: "Todos" },
    { key: "MUJERES", label: "Mujeres" },
    { key: "HOMBRES", label: "Hombres" },
    { key: "JÓVENES", label: "Jóvenes" },
    { key: "NIÑOS", label: "Niños" },
    { key: "PRESENTES", label: `Presentes (${ev.attendees.length})` }
  ];
  document.getElementById("evAttFilterBar").innerHTML = filters.map(f => {
    const active = activeEventoFilter === f.key;
    return `<button onclick="setEventoAttFilter('${f.key}')" class="px-2.5 py-1 rounded-full transition tap-effect ${active ? 'bg-indigo-700 text-white shadow-sm' : 'bg-gray-100 text-gray-700 border border-gray-200'}">${f.label}</button>`;
  }).join("");

  // Invitados externos
  const guestSec = document.getElementById("evAttGuestsSection");
  const guestListEl = document.getElementById("evAttGuestsList");
  if (guests.length > 0) {
    guestSec.classList.remove("hidden");
    guestListEl.innerHTML = guests.map(g => {
      const safeG = String(g.nombre || "").replace(/'/g, "\\'");
      return `
        <div class="bg-white rounded-xl px-3 py-2 border border-amber-200 flex items-center justify-between text-xs">
          <div>
            <p class="font-black text-gray-900">${g.nombre}</p>
            <p class="text-[11px] text-gray-500">${g.telefono ? `📱 ${g.telefono}` : "Sin tel."} · ${g.genero || ""}</p>
          </div>
          <button onclick="removeEventoGuest('${safeG}')" class="text-red-500 font-black text-xs px-2 py-1 hover:bg-red-50 rounded-lg">✕</button>
        </div>
      `;
    }).join("");
  } else {
    guestSec.classList.add("hidden");
  }

  // Miembros filtrados
  const q = normalizeText(document.getElementById("evAttSearch")?.value || "");
  const list = members.filter(m => {
    const isPres = presentSet.has(normalizeText(m.nombre));
    if (activeEventoFilter === "PRESENTES" && !isPres) return false;
    if (activeEventoFilter === "MUJERES" && String(m.genero || "").toUpperCase() !== "F") return false;
    if (activeEventoFilter === "HOMBRES" && String(m.genero || "").toUpperCase() !== "M") return false;
    if (activeEventoFilter === "JÓVENES" && !(m.grupo || "").includes("Jóvenes")) return false;
    if (activeEventoFilter === "NIÑOS" && !(m.grupo || "").includes("Niños")) return false;
    if (q && !normalizeText(m.nombre).includes(q)) return false;
    return true;
  });

  const memContainer = document.getElementById("evAttMembersList");
  if (list.length === 0) {
    memContainer.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-xs text-gray-500 border">No se encontraron miembros con ese filtro.</div>`;
    return;
  }

  memContainer.innerHTML = list.map(m => {
    const isPres = presentSet.has(normalizeText(m.nombre));
    const safeName = String(m.nombre || "").replace(/'/g, "\\'");
    return `
      <div class="p-3 rounded-2xl border ${isPres ? 'bg-indigo-50 border-indigo-300' : 'bg-white border-gray-200'} shadow-sm flex items-center justify-between gap-2">
        <div onclick="openPersonProfile('${safeName}', ${m.id})" class="min-w-0 flex-1 cursor-pointer">
          <p class="font-black text-sm text-gray-900 hover:text-vr-blue hover:underline truncate">${m.nombre}</p>
          <p class="text-[11px] text-gray-500">${m.grupo || ""} ${m.telefono ? `· 📱 ${m.telefono}` : ""}</p>
        </div>
        <button onclick="toggleEventoMember(${m.id})" class="tap-effect px-3.5 py-2 rounded-xl font-black text-xs flex-shrink-0 transition ${isPres ? 'bg-indigo-700 text-white shadow' : 'bg-gray-100 text-gray-600 border border-gray-300'}">
          ${isPres ? "✓ ASISTIÓ" : "○ MARCAR"}
        </button>
      </div>
    `;
  }).join("");
}

function toggleEventoMember(memberId) {
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  const m = members.find(x => Number(x.id) === Number(memberId));
  if (!ev || !m) return;
  if (!Array.isArray(ev.attendees)) ev.attendees = [];

  const normName = normalizeText(m.nombre);
  const idx = ev.attendees.findIndex(a => normalizeText(a.nombre) === normName);
  if (idx >= 0) {
    ev.attendees.splice(idx, 1);
    playTapSound(false);
  } else {
    ev.attendees.push({
      nombre: m.nombre,
      tipo: "MIEMBRO",
      telefono: m.telefono || "",
      grupo: m.grupo || "",
      genero: m.genero || ""
    });
    playTapSound(true);
  }
  ev.total_asistentes = ev.attendees.length;
  saveEventosLocal();
  renderEventoAttendanceList();
}

function openNewEventoGuestModal() {
  document.getElementById("formNewEventoGuest").reset();
  document.getElementById("newEventoGuestModal").classList.remove("hidden");
}

function closeNewEventoGuestModal() {
  document.getElementById("newEventoGuestModal").classList.add("hidden");
}

function saveNewEventoGuest(e) {
  e.preventDefault();
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  if (!ev) return;
  const nombre = document.getElementById("negNombre").value.trim().toUpperCase();
  if (!nombre) return;
  ev.attendees.push({
    nombre,
    tipo: "INVITADO",
    telefono: document.getElementById("negTelefono").value.trim(),
    grupo: "Invitado",
    genero: document.getElementById("negGenero").value
  });
  ev.total_asistentes = ev.attendees.length;
  saveEventosLocal();
  closeNewEventoGuestModal();
  renderEventoAttendanceList();
  playTapSound(true);
}

function removeEventoGuest(nombre) {
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  if (!ev) return;
  const norm = normalizeText(nombre);
  ev.attendees = ev.attendees.filter(a => !(a.tipo === "INVITADO" && normalizeText(a.nombre) === norm));
  ev.total_asistentes = ev.attendees.length;
  saveEventosLocal();
  renderEventoAttendanceList();
}

async function saveEventoAttendanceToCloud() {
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  if (!ev) return;
  const btn = document.getElementById("btnSaveEventoAtt");
  const orig = btn.innerHTML;
  btn.innerHTML = `<span>⏳ Guardando en Sheets...</span>`;
  btn.disabled = true;

  try {
    const res = await postToBackend({
      action: "save_evento_attendance",
      evento: { id: ev.id, nombre: ev.nombre, fecha: ev.fecha, nombre_hoja: ev.nombre_hoja },
      attendees: ev.attendees || []
    });
    if (res && res.nombre_hoja) ev.nombre_hoja = res.nombre_hoja;
    ev.total_asistentes = (ev.attendees || []).length;
    saveEventosLocal();
    alert(`✅ ¡ASISTENCIA DEL EVENTO GUARDADA!\n\n🎪 Evento: ${ev.nombre}\n👥 Total asistentes: ${ev.total_asistentes}\n📄 Hoja actualizada en Google Sheets: ${ev.nombre_hoja}`);
  } catch (err) {
    alert("Se guardó localmente; revisa tu conexión para sincronizar con Sheets.");
  } finally {
    btn.innerHTML = orig;
    btn.disabled = false;
  }
}

async function deleteEventoRecord(id, nombre) {
  if (!confirm(`¿Seguro que deseas eliminar el evento "${nombre}"?\n\nSe borrará de la app y también se eliminará su hoja en Google Sheets.`)) return;
  const ev = eventosRecords.find(x => Number(x.id) === Number(id));
  const sheetName = ev ? ev.nombre_hoja : "";
  eventosRecords = eventosRecords.filter(x => Number(x.id) !== Number(id));
  saveEventosLocal();

  if (Number(activeEventoId) === Number(id)) {
    backToEventosList();
  } else {
    renderEventosList();
  }
  if (currentRole === "pastor") renderPastorDashboard();

  try {
    await postToBackend({ action: "delete_evento", id: Number(id), nombre_hoja: sheetName });
    alert(`🗑️ Evento "${nombre}" eliminado de la app y de Google Sheets.`);
  } catch (err) {
    alert(`Evento "${nombre}" eliminado localmente. Revisa tu conexión si la hoja sigue en Sheets.`);
  }
}

function deleteActiveEvento() {
  const ev = eventosRecords.find(x => Number(x.id) === Number(activeEventoId));
  if (!ev) return;
  deleteEventoRecord(ev.id, ev.nombre);
}

function exportEventoExcel(id) {
  const ev = eventosRecords.find(x => Number(x.id) === Number(id));
  if (!ev) return;
  const rows = [
    ["IGLESIA CRISTIANA VIDAS RESTAURADAS - SEDE TABIO"],
    ["REPORTE DE ASISTENCIA A EVENTO"],
    ["Evento:", ev.nombre, "Categoría:", ev.categoria, "Fecha:", ev.fecha],
    ["Total Asistentes:", (ev.attendees || []).length],
    [],
    ["N°", "Nombre Completo", "Tipo", "Teléfono", "Grupo Etario", "Género"]
  ];
  (ev.attendees || []).forEach((a, idx) => {
    rows.push([idx + 1, a.nombre, a.tipo, a.telefono, a.grupo, a.genero]);
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Asistencia_Evento");
  XLSX.writeFile(wb, `Evento_${ev.nombre.replace(/\s+/g, "_").slice(0, 25)}_${ev.fecha || ""}.xlsx`);
}

function renderPastorEventos() {
  const yearVal = document.getElementById("pastorEventosYear")?.value || "TODOS";
  const catVal = document.getElementById("pastorEventosCat")?.value || "TODOS";

  const rows = eventosRecords.filter(ev => {
    if (yearVal !== "TODOS" && String(ev.anio) !== yearVal) return false;
    if (catVal !== "TODOS" && String(ev.categoria || "").toUpperCase() !== catVal) return false;
    return true;
  });

  const totalEv = rows.length;
  const totalAsist = rows.reduce((a, ev) => a + (ev.attendees ? ev.attendees.length : Number(ev.total_asistentes || 0)), 0);
  const avgAsist = totalEv > 0 ? Math.round(totalAsist / totalEv) : 0;
  const maxEv = rows.reduce((best, cur) => {
    const c = cur.attendees ? cur.attendees.length : Number(cur.total_asistentes || 0);
    const b = best ? (best.attendees ? best.attendees.length : Number(best.total_asistentes || 0)) : -1;
    return c > b ? cur : best;
  }, null);
  const maxCount = maxEv ? (maxEv.attendees ? maxEv.attendees.length : Number(maxEv.total_asistentes || 0)) : 0;

  const narrative = totalEv === 0
    ? `Aún no se registran eventos en este filtro. Cuando creen un evento desde "🎪 Eventos de la Iglesia", aquí aparecerá automáticamente el resumen, las gráficas y el listado de asistentes.`
    : `En el periodo seleccionado se han realizado ${totalEv} evento(s) de la iglesia con un acumulado de ${totalAsist} asistencia(s) (promedio de ${avgAsist} personas por evento). ` +
      (maxEv ? `El evento con mayor asistencia fue "${maxEv.nombre}" (${maxEv.fecha || ""}) con ${maxCount} personas.` : "");
  document.getElementById("pastorEventosNarrative").textContent = narrative;

  document.getElementById("pEvKpiTotal").textContent = totalEv;
  document.getElementById("pEvKpiAsist").textContent = totalAsist;
  document.getElementById("pEvKpiAvg").textContent = avgAsist;
  document.getElementById("pEvKpiMax").textContent = maxCount;

  if (typeof Chart !== "undefined") {
    const sortedAsc = [...rows].sort((a, b) => String(a.fecha || "").localeCompare(String(b.fecha || "")));
    if (pastorCharts.eventosList) pastorCharts.eventosList.destroy();
    pastorCharts.eventosList = new Chart(document.getElementById("chartPastorEventosList"), {
      type: "bar",
      data: {
        labels: sortedAsc.length > 0 ? sortedAsc.map(ev => ev.nombre.slice(0, 18)) : ["Sin eventos"],
        datasets: [{
          label: "Asistentes",
          data: sortedAsc.length > 0 ? sortedAsc.map(ev => ev.attendees ? ev.attendees.length : Number(ev.total_asistentes || 0)) : [0],
          backgroundColor: "#4338CA",
          borderRadius: 6
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    const catMap = {};
    rows.forEach(ev => {
      const k = ev.categoria || "GENERAL";
      catMap[k] = (catMap[k] || 0) + (ev.attendees ? ev.attendees.length : Number(ev.total_asistentes || 0));
    });
    if (pastorCharts.eventosCat) pastorCharts.eventosCat.destroy();
    pastorCharts.eventosCat = new Chart(document.getElementById("chartPastorEventosCat"), {
      type: "doughnut",
      data: {
        labels: Object.keys(catMap).length > 0 ? Object.entries(catMap).map(([k, v]) => `${k}: ${v}`) : ["Sin datos"],
        datasets: [{
          data: Object.keys(catMap).length > 0 ? Object.values(catMap) : [1],
          backgroundColor: ["#4338CA", "#D97706", "#7A3535", "#0284C7", "#236B2B", "#F59E0B", "#EC4899", "#64748B"]
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
  }

  const tableEl = document.getElementById("pastorEventosTable");
  if (rows.length === 0) {
    tableEl.innerHTML = `<p class="text-gray-500 text-center py-4">No hay eventos registrados en este periodo.</p>`;
  } else {
    const sorted = [...rows].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
    tableEl.innerHTML = sorted.map(ev => {
      const list = ev.attendees || [];
      const count = list.length || Number(ev.total_asistentes || 0);
      return `
        <details class="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200">
          <summary class="cursor-pointer font-black flex justify-between items-center text-vr-blue">
            <span>🎪 ${ev.nombre} <span class="text-[10px] font-bold text-indigo-700">(${ev.categoria})</span></span>
            <span class="text-[11px] bg-indigo-700 text-white px-2 py-0.5 rounded-full">📅 ${ev.fecha} · 👥 ${count}</span>
          </summary>
          <div class="mt-2 pt-2 border-t border-indigo-200 space-y-1">
            ${ev.observaciones ? `<p class="text-gray-600">📍 ${ev.observaciones}</p>` : ""}
            <p class="text-[10px] font-bold text-indigo-700">📄 Hoja en Sheets: ${ev.nombre_hoja || "—"}</p>
            ${list.length > 0 ? `<div class="flex flex-wrap gap-1 pt-1">${list.map(a => `<button onclick="openPersonProfile('${String(a.nombre || "").replace(/'/g, "\\'")}')" class="px-2 py-0.5 rounded-lg bg-white border border-indigo-200 text-[11px] font-bold text-gray-800 hover:text-vr-blue hover:underline">${a.nombre}</button>`).join("")}</div>` : `<p class="text-gray-500">Sin asistentes marcados aún.</p>`}
          </div>
        </details>
      `;
    }).join("");
  }
}
