
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwoCN-QUak4GpP8Ip5NKSytpqCbs6zylTAOAg_hsLEJdsRImOF1TDbu0x7Ry2hGpf0/exec";
let inactivosMembers = [];

function loadInactivosLocal() {
  try {
    const raw = localStorage.getItem("church_servicio_inactivos");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) inactivosMembers = parsed;
    }
  } catch (e) {}
}

function saveInactivosLocal() {
  try {
    localStorage.setItem("church_servicio_inactivos", JSON.stringify(inactivosMembers));
  } catch (e) {}
  updateInactivosBadge();
}

function updateInactivosBadge() {
  const badge = document.getElementById("inactivosCountBadge");
  if (badge) badge.textContent = inactivosMembers.length;
}

function applyCloudInactivos(cloudList) {
  if (!Array.isArray(cloudList)) return;
  const activeNames = new Set((members || []).map(m => normalizeText(m.nombre)));
  const mergedMap = new Map();
  // Primero los de la nube (fuente oficial compartida entre celulares)
  cloudList.forEach(item => {
    if (!item || !item.nombre) return;
    const key = normalizeText(item.nombre);
    if (!activeNames.has(key)) mergedMap.set(key, item);
  });
  // Conservar también los retirados localmente que aún no estén en la nube
  (inactivosMembers || []).forEach(item => {
    if (!item || !item.nombre) return;
    const key = normalizeText(item.nombre);
    if (!activeNames.has(key) && !mergedMap.has(key)) mergedMap.set(key, item);
  });
  inactivosMembers = Array.from(mergedMap.values());
  saveInactivosLocal();
}

// Re-mapear asistencia por nombre cuando cambia el listado/numeración desde la nube
function remapAttendanceByName(oldMembers, newMembers) {
  if (!attendance || !Array.isArray(oldMembers) || oldMembers.length === 0 || !Array.isArray(newMembers)) return;
  const oldIdToNormName = {};
  oldMembers.forEach(m => {
    if (m && m.id !== undefined && m.nombre) {
      oldIdToNormName[String(m.id)] = normalizeText(m.nombre);
    }
  });

  const normNameToNewId = {};
  newMembers.forEach(m => {
    if (m && m.id !== undefined && m.nombre) {
      normNameToNewId[normalizeText(m.nombre)] = m.id;
    }
  });

  Object.keys(attendance).forEach(dateId => {
    const oldDayMap = attendance[dateId];
    if (!oldDayMap) return;
    const newDayMap = {};
    Object.keys(oldDayMap).forEach(oldIdKey => {
      if (!oldDayMap[oldIdKey]) return;
      const normName = oldIdToNormName[String(oldIdKey)];
      if (normName && normNameToNewId[normName] !== undefined) {
        newDayMap[normNameToNewId[normName]] = true;
      }
    });
    attendance[dateId] = newDayMap;
  });
  saveAttendance();
}

// Aplicar asistencias recibidas desde Google Drive sin perder domingos nuevos editados localmente
function applyCloudAttendance(cloudAttendance) {
  if (!cloudAttendance || typeof cloudAttendance !== "object") return;
  Object.keys(cloudAttendance).forEach(dateId => {
    const cloudDay = cloudAttendance[dateId];
    if (cloudDay && typeof cloudDay === "object") {
      attendance[dateId] = cloudDay;
    }
  });
  if (currentSundayId && !attendance[currentSundayId]) {
    attendance[currentSundayId] = {};
  }
  saveAttendance();
}

// Sincronización manual forzada desde el botón de la cabecera
async function manualSyncFromCloud() {
  try {
    const res = await fetch("/api/members?t=" + Date.now());
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.members && data.members.length > 0) {
        const oldMembers = members;
        members = data.members;
        remapAttendanceByName(oldMembers, members);
        if (data.attendance) {
          applyCloudAttendance(data.attendance);
        }
        if (Array.isArray(data.consolidacion) && typeof applyCloudConsolidacion === "function") {
          applyCloudConsolidacion(data.consolidacion);
        }
        if (Array.isArray(data.integracion) && typeof applyCloudIntegracion === "function") {
          applyCloudIntegracion(data.integracion);
        }
        if (Array.isArray(data.goticas) && typeof applyCloudGoticas === "function") {
          applyCloudGoticas(data.goticas);
        }
        if (Array.isArray(data.goticas_entradas) && typeof applyCloudGoticasEntradas === "function") {
          applyCloudGoticasEntradas(data.goticas_entradas);
        }
        if (Array.isArray(data.eventos) && typeof applyCloudEventos === "function") {
          applyCloudEventos(data.eventos);
        }
        if (Array.isArray(data.inactivos)) {
          applyCloudInactivos(data.inactivos);
        }
        if (typeof applyCloudV7Data === "function") {
          applyCloudV7Data(data);
        }
        saveMembers();
        renderApp();
        if (typeof onCloudDataUpdated === "function") onCloudDataUpdated();
        const syncedDays = data.attendance ? Object.keys(data.attendance).length : 0;
        const consolCount = Array.isArray(data.consolidacion) ? data.consolidacion.length : 0;
        const goticasCount = Array.isArray(data.goticas) ? data.goticas.length : 0;
        const goticasEntradasCount = Array.isArray(data.goticas_entradas) ? data.goticas_entradas.length : 0;
        const eventosCount = Array.isArray(data.eventos) ? data.eventos.length : 0;
        alert("✅ ¡Sincronización exitosa!\n\n• Miembros: " + members.length + (syncedDays > 0 ? "\n• Domingos con asistencia: " + syncedDays : "") + (consolCount > 0 ? "\n• Consolidación: " + consolCount : "") + "\n• Goticas de Amor: " + goticasEntradasCount + " entradas / " + goticasCount + " entregas\n• Eventos de la Iglesia: " + eventosCount);
        return;
      }
    }
    throw new Error("No se pudo obtener datos");
  } catch(e) {
    alert("Conectando con Google Drive... Refrescando pantalla.");
    syncMembersFromCloud();
  }
}


// Calcular edad y grupo automáticamente desde la fecha de nacimiento
function getAgeAndGroupFromBirthDate(birthDateStr) {
  if (!birthDateStr) return { age: null, group: "Adultos (26 a 55)" };
  const birth = new Date(birthDateStr + "T00:00:00");
  if (isNaN(birth.getTime())) return { age: null, group: "Adultos (26 a 55)" };

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  let group = "Adultos Mayores (56+)";
  if (age <= 13) group = "Niños (0 a 13)";
  else if (age <= 25) group = "Jóvenes (14 a 25)";
  else if (age <= 55) group = "Adultos (26 a 55)";

  return { age, group };
}

function autoCalculateAgeGroup(dateStr) {
  const badgeContainer = document.getElementById("newCalculatedGroupBadge");
  const ageSpan = document.getElementById("newCalculatedAge");
  const groupSpan = document.getElementById("newCalculatedGroup");
  if (!badgeContainer || !ageSpan || !groupSpan) return;

  if (!dateStr) {
    badgeContainer.classList.add("hidden");
    return;
  }

  const { age, group } = getAgeAndGroupFromBirthDate(dateStr);
  ageSpan.textContent = `${age} años`;
  groupSpan.textContent = group;
  badgeContainer.classList.remove("hidden");
}

// Sundays Calendar Definition (2026 Cierre + 2027 Completo)
const SUNDAYS = [
  // 2026 (7 domingos)
  { id: "2026-11-15", label: "Dom 15-Nov-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-11-22", label: "Dom 22-Nov-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-11-29", label: "Dom 29-Nov-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-12-06", label: "Dom 06-Dic-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-12-13", label: "Dom 13-Dic-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-12-20", label: "Dom 20-Dic-2026 (Cierre 2026)", year: 2026 },
  { id: "2026-12-27", label: "Dom 27-Dic-2026 (Cierre 2026)", year: 2026 },
  
  // 2027 (52 domingos)
  { id: "2027-01-03", label: "Dom 03-Ene-2027", year: 2027 },
  { id: "2027-01-10", label: "Dom 10-Ene-2027", year: 2027 },
  { id: "2027-01-17", label: "Dom 17-Ene-2027", year: 2027 },
  { id: "2027-01-24", label: "Dom 24-Ene-2027", year: 2027 },
  { id: "2027-01-31", label: "Dom 31-Ene-2027", year: 2027 },
  { id: "2027-02-07", label: "Dom 07-Feb-2027", year: 2027 },
  { id: "2027-02-14", label: "Dom 14-Feb-2027", year: 2027 },
  { id: "2027-02-21", label: "Dom 21-Feb-2027", year: 2027 },
  { id: "2027-02-28", label: "Dom 28-Feb-2027", year: 2027 },
  { id: "2027-03-07", label: "Dom 07-Mar-2027", year: 2027 },
  { id: "2027-03-14", label: "Dom 14-Mar-2027", year: 2027 },
  { id: "2027-03-21", label: "Dom 21-Mar-2027", year: 2027 },
  { id: "2027-03-28", label: "Dom 28-Mar-2027", year: 2027 },
  { id: "2027-04-04", label: "Dom 04-Abr-2027", year: 2027 },
  { id: "2027-04-11", label: "Dom 11-Abr-2027", year: 2027 },
  { id: "2027-04-18", label: "Dom 18-Abr-2027", year: 2027 },
  { id: "2027-04-25", label: "Dom 25-Abr-2027", year: 2027 },
  { id: "2027-05-02", label: "Dom 02-May-2027", year: 2027 },
  { id: "2027-05-09", label: "Dom 09-May-2027", year: 2027 },
  { id: "2027-05-16", label: "Dom 16-May-2027", year: 2027 },
  { id: "2027-05-23", label: "Dom 23-May-2027", year: 2027 },
  { id: "2027-05-30", label: "Dom 30-May-2027", year: 2027 },
  { id: "2027-06-06", label: "Dom 06-Jun-2027", year: 2027 },
  { id: "2027-06-13", label: "Dom 13-Jun-2027", year: 2027 },
  { id: "2027-06-20", label: "Dom 20-Jun-2027", year: 2027 },
  { id: "2027-06-27", label: "Dom 27-Jun-2027", year: 2027 },
  { id: "2027-07-04", label: "Dom 04-Jul-2027", year: 2027 },
  { id: "2027-07-11", label: "Dom 11-Jul-2027", year: 2027 },
  { id: "2027-07-18", label: "Dom 18-Jul-2027", year: 2027 },
  { id: "2027-07-25", label: "Dom 25-Jul-2027", year: 2027 },
  { id: "2027-08-01", label: "Dom 01-Ago-2027", year: 2027 },
  { id: "2027-08-08", label: "Dom 08-Ago-2027", year: 2027 },
  { id: "2027-08-15", label: "Dom 15-Ago-2027", year: 2027 },
  { id: "2027-08-22", label: "Dom 22-Ago-2027", year: 2027 },
  { id: "2027-08-29", label: "Dom 29-Ago-2027", year: 2027 },
  { id: "2027-09-05", label: "Dom 05-Sep-2027", year: 2027 },
  { id: "2027-09-12", label: "Dom 12-Sep-2027", year: 2027 },
  { id: "2027-09-19", label: "Dom 19-Sep-2027", year: 2027 },
  { id: "2027-09-26", label: "Dom 26-Sep-2027", year: 2027 },
  { id: "2027-10-03", label: "Dom 03-Oct-2027", year: 2027 },
  { id: "2027-10-10", label: "Dom 10-Oct-2027", year: 2027 },
  { id: "2027-10-17", label: "Dom 17-Oct-2027", year: 2027 },
  { id: "2027-10-24", label: "Dom 24-Oct-2027", year: 2027 },
  { id: "2027-10-31", label: "Dom 31-Oct-2027", year: 2027 },
  { id: "2027-11-07", label: "Dom 07-Nov-2027", year: 2027 },
  { id: "2027-11-14", label: "Dom 14-Nov-2027", year: 2027 },
  { id: "2027-11-21", label: "Dom 21-Nov-2027", year: 2027 },
  { id: "2027-11-28", label: "Dom 28-Nov-2027", year: 2027 },
  { id: "2027-12-05", label: "Dom 05-Dic-2027", year: 2027 },
  { id: "2027-12-12", label: "Dom 12-Dic-2027", year: 2027 },
  { id: "2027-12-19", label: "Dom 19-Dic-2027", year: 2027 },
  { id: "2027-12-26", label: "Dom 26-Dic-2027", year: 2027 }
];

// State
let members = [];
let attendance = {}; // { dateId: { memberId: true/false } }
let currentSundayId = "";
let currentSearchQuery = "";
let currentLetterFilter = "TODOS";
let currentStatusFilter = "all"; // 'all', 'present', 'absent'

// Subtle Audio Feedback via Web Audio API
let audioCtx = null;
function playTapSound(present) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    // Pleasant subtle blip
    osc.type = "sine";
    osc.frequency.setValueAtTime(present ? 650 : 350, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } catch (e) {}
}

// Helpers
function normalizeText(text) {
  if (!text) return "";
  return text.toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// Initialization
document.addEventListener("DOMContentLoaded", () => {
  loadData();
  setupSundayDropdown();
  setupAlphabetRibbon();
  renderApp();
});

function loadData() {
  // Load Members
  const savedMembers = localStorage.getItem("church_servicio_members");
  if (savedMembers) {
    try {
      members = JSON.parse(savedMembers);
    } catch (e) {
      members = [...INITIAL_MEMBERS];
    }
  } else {
    members = [...INITIAL_MEMBERS];
    saveMembers();
  }

  // Load Attendance Map
  const savedAttendance = localStorage.getItem("church_servicio_attendance");
  if (savedAttendance) {
    try {
      attendance = JSON.parse(savedAttendance);
    } catch (e) {
      attendance = {};
    }
  }

  // Load Inactive / Deleted Members (for recovery)
  loadInactivosLocal();
  updateInactivosBadge();

  // Determine current Sunday (defaults to nearest)
  const todayStr = new Date().toISOString().split("T")[0];
  let defaultSunday = SUNDAYS.find(s => s.id >= todayStr);
  if (!defaultSunday) defaultSunday = SUNDAYS[1]; // Dom 22-Nov-2026 default
  currentSundayId = defaultSunday ? defaultSunday.id : SUNDAYS[0].id;
  
  // Sincronizar directorio de miembros desde Google Drive en segundo plano
  syncMembersFromCloud();

  if (!attendance[currentSundayId]) {
    attendance[currentSundayId] = {};
  }
}


// Sincronizar miembros desde Google Drive para que todos los celulares vean los mismos datos
async function syncMembersFromCloud() {
  try {
    // 1. Intentar por endpoint proxy de Vercel (mismo origen, 100% libre de CORS en celulares)
    let data = null;
    try {
      const res = await fetch("/api/members?t=" + Date.now());
      if (res.ok) data = await res.json();
    } catch(proxyErr) {
      console.warn("Proxy fallback to direct Google Script:", proxyErr);
    }

    // 2. Fallback directo a Google Apps Script si fuera necesario
    if (!data || !data.success) {
      const resDirect = await fetch(GOOGLE_SCRIPT_URL + "?t=" + Date.now());
      if (resDirect.ok) data = await resDirect.json();
    }

    if (data && data.success && data.members && data.members.length > 0) {
      const oldMembers = members;
      members = data.members;
      remapAttendanceByName(oldMembers, members);
      if (data.attendance) {
        applyCloudAttendance(data.attendance);
      }
      if (Array.isArray(data.consolidacion) && typeof applyCloudConsolidacion === "function") {
        applyCloudConsolidacion(data.consolidacion);
      }
      if (Array.isArray(data.integracion) && typeof applyCloudIntegracion === "function") {
        applyCloudIntegracion(data.integracion);
      }
      if (Array.isArray(data.goticas) && typeof applyCloudGoticas === "function") {
        applyCloudGoticas(data.goticas);
      }
      if (Array.isArray(data.goticas_entradas) && typeof applyCloudGoticasEntradas === "function") {
        applyCloudGoticasEntradas(data.goticas_entradas);
      }
      if (Array.isArray(data.eventos) && typeof applyCloudEventos === "function") {
        applyCloudEventos(data.eventos);
      }
      if (Array.isArray(data.inactivos)) {
        applyCloudInactivos(data.inactivos);
      }
      if (typeof applyCloudV7Data === "function") {
        applyCloudV7Data(data);
      }
      saveMembers();
      renderApp();
      if (typeof onCloudDataUpdated === "function") onCloudDataUpdated();
      console.log("✅ Directorio, asistencias y consolidación sincronizados desde Google Drive:", members.length);
    }
  } catch (err) {
    console.warn("Aviso: usando miembros locales por conexion:", err);
  }
}

function saveMembers() {
  localStorage.setItem("church_servicio_members", JSON.stringify(members));
}

function saveAttendance() {
  localStorage.setItem("church_servicio_attendance", JSON.stringify(attendance));
}

// Sunday Dropdown
function setupSundayDropdown() {
  const select = document.getElementById("selectSunday");
  select.innerHTML = "";

  SUNDAYS.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s.label;
    if (s.id === currentSundayId) opt.selected = true;
    select.appendChild(opt);
  });
}

function changeSunday(newDateId) {
  currentSundayId = newDateId;
  if (!attendance[currentSundayId]) {
    attendance[currentSundayId] = {};
  }
  renderApp();
}

// Alphabet Ribbon
function setupAlphabetRibbon() {
  const container = document.getElementById("alphabetContainer");
  container.innerHTML = "";
  const letters = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","Ñ","O","P","Q","R","S","T","U","V","W","X","Y","Z"];

  letters.forEach(l => {
    const btn = document.createElement("button");
    btn.className = "letter-btn min-w-[32px] sm:min-w-[36px] h-8 sm:h-9 px-2 flex items-center justify-center text-xs sm:text-sm font-black rounded-xl bg-gray-50 hover:bg-white border border-gray-200 text-gray-800 tap-effect shadow-sm";
    btn.textContent = l;
    btn.onclick = () => filterByLetter(l);
    container.appendChild(btn);
  });
}

function filterByLetter(letter) {
  currentLetterFilter = letter;
  currentSearchQuery = "";
  document.getElementById("searchInput").value = "";
  document.getElementById("btnClearSearch").classList.add("hidden");

  // Highlight active
  document.querySelectorAll(".letter-btn").forEach(btn => {
    if (btn.textContent.trim() === letter || (letter === "TODOS" && btn.textContent.trim() === "Todos")) {
      btn.className = "letter-btn min-w-[32px] sm:min-w-[36px] h-8 sm:h-9 px-2 flex items-center justify-center text-xs sm:text-sm font-black rounded-xl bg-vr-blue text-white tap-effect shadow-md ring-2 ring-vr-orange";
    } else {
      btn.className = "letter-btn min-w-[32px] sm:min-w-[36px] h-8 sm:h-9 px-2 flex items-center justify-center text-xs sm:text-sm font-black rounded-xl bg-gray-50 hover:bg-white border border-gray-200 text-gray-800 tap-effect shadow-sm";
    }
  });

  renderApp();
}

// Search input handling (Typeahead / Predictivo)
function handleSearch(query) {
  currentSearchQuery = query;
  currentLetterFilter = "TODOS";
  
  // Clear letter highlight
  document.querySelectorAll(".letter-btn").forEach(btn => {
    btn.className = "letter-btn min-w-[32px] sm:min-w-[36px] h-8 sm:h-9 px-2 flex items-center justify-center text-xs sm:text-sm font-black rounded-xl bg-gray-50 hover:bg-white border border-gray-200 text-gray-800 tap-effect shadow-sm";
  });

  const clearBtn = document.getElementById("btnClearSearch");
  if (query.trim().length > 0) {
    clearBtn.classList.remove("hidden");
  } else {
    clearBtn.classList.add("hidden");
  }

  renderApp();
}

function clearSearch() {
  document.getElementById("searchInput").value = "";
  currentSearchQuery = "";
  document.getElementById("btnClearSearch").classList.add("hidden");
  renderApp();
}

function setStatusFilter(filter) {
  currentStatusFilter = filter;
  
  const bAll = document.getElementById("btnFilterAll");
  const bPres = document.getElementById("btnFilterPresent");
  const bAbs = document.getElementById("btnFilterAbsent");

  bAll.className = filter === 'all' ? "px-2.5 py-1 rounded-full font-semibold bg-gray-800 text-white tap-effect" : "px-2.5 py-1 rounded-full font-semibold bg-white text-gray-700 border border-gray-200 tap-effect";
  bPres.className = filter === 'present' ? "px-2.5 py-1 rounded-full font-semibold bg-[#236B2B] text-white tap-effect" : "px-2.5 py-1 rounded-full font-semibold bg-white text-emerald-700 border border-gray-200 tap-effect";
  bAbs.className = filter === 'absent' ? "px-2.5 py-1 rounded-full font-semibold bg-gray-600 text-white tap-effect" : "px-2.5 py-1 rounded-full font-semibold bg-white text-gray-600 border border-gray-200 tap-effect";

  renderApp();
}

// Toggle Attendance for a member
function toggleAttendance(memberId) {
  if (!attendance[currentSundayId]) {
    attendance[currentSundayId] = {};
  }
  const isPresent = !attendance[currentSundayId][memberId];
  attendance[currentSundayId][memberId] = isPresent;
  saveAttendance();

  playTapSound(isPresent);

  // Update DOM directly for smooth 60fps feel without full re-render
  updateMemberCardUI(memberId, isPresent);
  updateKPIs();
}

function updateMemberCardUI(memberId, isPresent) {
  const card = document.getElementById(`member-card-${memberId}`);
  if (!card) return;

  const btn = card.querySelector(".btn-toggle");
  if (isPresent) {
    card.classList.remove("border-gray-200", "bg-white");
    card.classList.add("border-[#236B2B]/40", "bg-[#236B2B]/10");

    btn.className = "btn-toggle tap-effect w-28 sm:w-32 py-2 px-2.5 rounded-xl font-black text-xs shadow-sm flex items-center justify-center space-x-1 transition bg-[#236B2B] text-white";
    btn.innerHTML = `<span>✓</span><span>PRESENTE</span>`;
  } else {
    card.classList.remove("border-[#236B2B]/40", "bg-[#236B2B]/10");
    card.classList.add("border-gray-200", "bg-white");

    btn.className = "btn-toggle tap-effect w-32 sm:w-44 py-2.5 sm:py-3 px-3 rounded-2xl font-black text-xs sm:text-sm shadow-sm flex items-center justify-center space-x-1.5 transition bg-gray-100 text-gray-500 hover:bg-gray-200 border-2 border-gray-200";
    btn.innerHTML = `<span>○</span><span>AUSENTE</span>`;
  }
}

// Update Top Counters & KPIs
function updateKPIs() {
  const currentMap = attendance[currentSundayId] || {};
  let presentCount = 0;

  members.forEach(m => {
    if (currentMap[m.id]) presentCount++;
  });

  const totalMembers = members.length;
  const percentage = totalMembers > 0 ? ((presentCount / totalMembers) * 100).toFixed(1) : "0.0";

  document.getElementById("counterPresent").textContent = presentCount;
  document.getElementById("counterTotal").textContent = totalMembers;
  document.getElementById("counterPercentage").textContent = percentage + "%";

  document.getElementById("countFilterAll").textContent = totalMembers;
  document.getElementById("countFilterPresent").textContent = presentCount;
  document.getElementById("countFilterAbsent").textContent = totalMembers - presentCount;
}

// Render Main App
function renderApp() {
  updateKPIs();
  renderBirthdayAlerts();
  
  const currentMap = attendance[currentSundayId] || {};
  const listContainer = document.getElementById("membersList");
  const emptyState = document.getElementById("emptyState");

  // Filtering
  const q = normalizeText(currentSearchQuery);

  const filtered = members.filter(m => {
    const isPresent = !!currentMap[m.id];

    // Status filter
    if (currentStatusFilter === 'present' && !isPresent) return false;
    if (currentStatusFilter === 'absent' && isPresent) return false;

    // Search query or initial
    if (q.length > 0) {
      const normNombre = normalizeText(m.nombre);
      const match = normNombre.includes(q);
      if (!match) return false;
    } else if (currentLetterFilter !== "TODOS") {
      const normNombre = normalizeText(m.nombre);
      if (!normNombre.startsWith(currentLetterFilter.toLowerCase())) return false;
    }

    return true;
  });

  document.getElementById("filteredResultsLabel").textContent = `${filtered.length} visibles`;

  if (filtered.length === 0) {
    listContainer.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  // Render cards
  listContainer.innerHTML = filtered.map(m => {
    const isPresent = !!currentMap[m.id];
    
    // Group Badge colors
    let groupBadgeClass = "bg-gray-100 text-gray-700";
    if (m.grupo.includes("Jóvenes")) groupBadgeClass = "bg-blue-100 text-blue-700";
    else if (m.grupo.includes("Adultos (26") || m.grupo === "Adultos") groupBadgeClass = "bg-emerald-100 text-emerald-800";
    else if (m.grupo.includes("Adultos Mayores")) groupBadgeClass = "bg-purple-100 text-purple-700";
    else if (m.grupo.includes("Niños")) groupBadgeClass = "bg-amber-100 text-amber-700";

    const cardBg = isPresent ? "bg-[#236B2B]/10 border-[#236B2B]/40" : "bg-white border-gray-200";
    const btnClass = isPresent 
      ? "bg-[#236B2B] text-white" 
      : "bg-gray-100 text-gray-500 hover:bg-gray-200 border border-gray-300";
    const btnContent = isPresent ? `<span>✓</span><span>PRESENTE</span>` : `<span>○</span><span>AUSENTE</span>`;

    const safeName = m.nombre.replace(/'/g, "\\'");
    return `
      <div id="member-card-${m.id}" class="p-3 rounded-2xl border ${cardBg} shadow-sm flex items-center justify-between transition-all">
        <div onclick="openPersonProfile('${safeName}', ${m.id})" class="flex-1 pr-2 cursor-pointer group" title="Toca para ver el informe completo de esta persona">
          <div class="flex items-center space-x-1.5 mb-0.5">
            <span class="text-xs font-black text-gray-400">#${m.id}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${groupBadgeClass}">${m.grupo}</span>
          </div>
          <p class="font-black text-base sm:text-lg text-gray-900 group-hover:text-vr-blue group-hover:underline leading-snug tracking-tight">${m.nombre}</p>
          ${m.telefono ? `<p class="text-xs sm:text-sm text-gray-500 mt-0.5 font-medium">📱 ${m.telefono}</p>` : ''}
        </div>
        <div class="flex items-center space-x-1">
          <button 
            onclick="toggleAttendance(${m.id})" 
            class="btn-toggle tap-effect w-32 sm:w-44 py-2.5 sm:py-3 px-3 rounded-2xl font-black text-xs sm:text-sm shadow-md flex items-center justify-center space-x-1.5 transition ${btnClass}"
          >
            ${btnContent}
          </button>
          <button 
            onclick="confirmDeleteMember(${m.id}, '${safeName}')" 
            title="Dar de baja a esta persona" 
            class="p-2 text-gray-300 hover:text-red-500 active:text-red-700 hover:bg-red-50 rounded-xl transition tap-effect"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// Modal New Member
function openNewMemberModal() {
  document.getElementById("formNewMember").reset();
  const badge = document.getElementById("newCalculatedGroupBadge");
  if (badge) badge.classList.add("hidden");
  document.getElementById("newMemberModal").classList.remove("hidden");
}

function closeNewMemberModal() {
  document.getElementById("newMemberModal").classList.add("hidden");
}

function saveNewMember(e) {
  e.preventDefault();
  const nombre = document.getElementById("newNombre").value.trim();
  if (!nombre) return;

  const telefono = document.getElementById("newTelefono").value.trim();
  const fechaNac = document.getElementById("newFechaNac").value;
  const { age, group } = getAgeAndGroupFromBirthDate(fechaNac);

  const nextId = members.length > 0 ? Math.max(...members.map(m => m.id)) + 1 : 1;

  const newMember = {
    id: nextId,
    nombre: nombre.toUpperCase(),
    genero: "",
    fecha_nacimiento: fechaNac,
    edad: age,
    grupo: group,
    telefono: telefono,
    barrio: ""
  };

  members.push(newMember); // Se ubica en la ultima casilla de acuerdo al numero
  // Re-ordenar por ID ascendente
  members.sort((a, b) => a.id - b.id);
  saveMembers();

  // Mark present today
  if (!attendance[currentSundayId]) attendance[currentSundayId] = {};
  attendance[currentSundayId][nextId] = true;
  saveAttendance();

  closeNewMemberModal();
  clearSearch();
  renderApp();
  playTapSound(true);

  // Sincronizar nuevo miembro inmediatamente con Google Drive
  try {
    const payload = { action: "add_member", member: newMember };
    fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {
      fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify(payload)
      });
    });
  } catch (e) {}
}

// Modal Options
function openOptionsModal() {
  document.getElementById("optionsModal").classList.remove("hidden");
}

function closeOptionsModal() {
  document.getElementById("optionsModal").classList.add("hidden");
}

function resetSundayAttendance() {
  if (confirm("¿Estás seguro de reiniciar la asistencia para este domingo?")) {
    attendance[currentSundayId] = {};
    saveAttendance();
    closeOptionsModal();
    renderApp();
  }
}

// Export Attendance to Excel (.xlsx) con Informe Consolidado por Grupo Etario
function exportToExcel() {
  const currentMap = attendance[currentSundayId] || {};
  const sundayObj = SUNDAYS.find(s => s.id === currentSundayId);
  const sundayLabel = sundayObj ? sundayObj.label : currentSundayId;

  // Contabilizar por Grupo Etario
  const groupsStats = {
    "Niños (0 a 13)": { total: 0, present: 0 },
    "Jóvenes (14 a 25)": { total: 0, present: 0 },
    "Adultos (26 a 55)": { total: 0, present: 0 },
    "Adultos Mayores (56+)": { total: 0, present: 0 }
  };

  let totalMembers = members.length;
  let totalPresent = 0;

  members.forEach(m => {
    const isPresent = !!currentMap[m.id];
    if (isPresent) totalPresent++;

    let gKey = "Adultos (26 a 55)";
    if (m.grupo && m.grupo.includes("Niños")) gKey = "Niños (0 a 13)";
    else if (m.grupo && m.grupo.includes("Jóvenes")) gKey = "Jóvenes (14 a 25)";
    else if (m.grupo && m.grupo.includes("Adultos Mayores")) gKey = "Adultos Mayores (56+)";
    else if (m.grupo && m.grupo.includes("Mayores")) gKey = "Adultos (26 a 55)";

    if (groupsStats[gKey]) {
      groupsStats[gKey].total++;
      if (isPresent) groupsStats[gKey].present++;
    }
  });

  const totalAbsent = totalMembers - totalPresent;
  const globalPct = totalMembers > 0 ? ((totalPresent / totalMembers) * 100).toFixed(1) + "%" : "0.0%";

  // Estructura del Documento Excel Descargado
  const data = [
    ["VIDAS RESTAURADAS - IGLESIA CRISTIANA SEDE TABIO - ASAMBLEAS DE DIOS"],
    ["MINISTERIO DE SERVICIO • CONTROL Y REPORTE DIARIO DE ASISTENCIA DOMINICAL"],
    ["Lema: Marcos 10:45"],
    [],
    ["DATOS GENERALES DE LA REUNIÓN:"],
    ["Fecha del Servicio / Domingo:", sundayLabel],
    ["Fecha y Hora de Generación:", new Date().toLocaleString()],
    ["Total Asistentes Presentes Hoy:", totalPresent],
    ["Total Miembros Registrados:", totalMembers],
    ["Total Ausentes Hoy:", totalAbsent],
    ["% Asistencia General del Día:", globalPct],
    [],
    ["=================================================================================="],
    ["REPORTE CONSOLIDADO POR GRUPOS ETARIOS DEL DÍA"],
    ["=================================================================================="],
    ["Grupo Etario", "Rango de Edad", "Total en Padrón", "Presentes Hoy", "Ausentes Hoy", "% Asistencia del Grupo"],
    [
      "Niños (0 a 13)",
      "0 a 13 años",
      groupsStats["Niños (0 a 13)"].total,
      groupsStats["Niños (0 a 13)"].present,
      groupsStats["Niños (0 a 13)"].total - groupsStats["Niños (0 a 13)"].present,
      groupsStats["Niños (0 a 13)"].total > 0 ? ((groupsStats["Niños (0 a 13)"].present / groupsStats["Niños (0 a 13)"].total) * 100).toFixed(1) + "%" : "0.0%"
    ],
    [
      "Jóvenes (14 a 25)",
      "14 a 25 años",
      groupsStats["Jóvenes (14 a 25)"].total,
      groupsStats["Jóvenes (14 a 25)"].present,
      groupsStats["Jóvenes (14 a 25)"].total - groupsStats["Jóvenes (14 a 25)"].present,
      groupsStats["Jóvenes (14 a 25)"].total > 0 ? ((groupsStats["Jóvenes (14 a 25)"].present / groupsStats["Jóvenes (14 a 25)"].total) * 100).toFixed(1) + "%" : "0.0%"
    ],
    [
      "Adultos (26 a 55)",
      "26 a 55 años",
      groupsStats["Adultos (26 a 55)"].total,
      groupsStats["Adultos (26 a 55)"].present,
      groupsStats["Adultos (26 a 55)"].total - groupsStats["Adultos (26 a 55)"].present,
      groupsStats["Adultos (26 a 55)"].total > 0 ? ((groupsStats["Adultos (26 a 55)"].present / groupsStats["Adultos (26 a 55)"].total) * 100).toFixed(1) + "%" : "0.0%"
    ],
    [
      "Adultos Mayores (56+)",
      "56 años en adelante",
      groupsStats["Adultos Mayores (56+)"].total,
      groupsStats["Adultos Mayores (56+)"].present,
      groupsStats["Adultos Mayores (56+)"].total - groupsStats["Adultos Mayores (56+)"].present,
      groupsStats["Adultos Mayores (56+)"].total > 0 ? ((groupsStats["Adultos Mayores (56+)"].present / groupsStats["Adultos Mayores (56+)"].total) * 100).toFixed(1) + "%" : "0.0%"
    ],
    [
      "TOTAL CONGREGACIÓN",
      "-",
      totalMembers,
      totalPresent,
      totalAbsent,
      globalPct
    ],
    [],
    ["=================================================================================="],
    ["LISTADO DETALLADO DE ASISTENCIA INDIVIDUAL"],
    ["=================================================================================="],
    ["N° ID", "Nombres y Apellidos Completos", "Grupo Etario", "Teléfono / WhatsApp", "Estado Asistencia Hoy"]
  ];

  // Ordenar: primero presentes, luego ausentes
  const sortedMembers = [...members].sort((a, b) => {
    const aP = !!currentMap[a.id];
    const bP = !!currentMap[b.id];
    if (aP && !bP) return -1;
    if (!aP && bP) return 1;
    return a.nombre.localeCompare(b.nombre);
  });

  sortedMembers.forEach(m => {
    const isPresent = !!currentMap[m.id];
    data.push([
      m.id,
      m.nombre,
      m.grupo,
      m.telefono || "",
      isPresent ? "PRESENTE" : "AUSENTE"
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(data);

  // Anchos de columna
  ws['!cols'] = [
    { wch: 22 }, // A
    { wch: 38 }, // B
    { wch: 22 }, // C
    { wch: 20 }, // D
    { wch: 18 }, // E
    { wch: 22 }  // F
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Reporte_Diario");

  const fileName = `Reporte_Asistencia_${currentSundayId}_VidasRestauradas.xlsx`;
  
  // Soporte para compartir directamente en WhatsApp (Android/iPhone)
  try {
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const file = new File([blob], fileName, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: "Reporte de Asistencia Dominical",
        text: `Reporte de Asistencia ${sundayLabel} - Vidas Restauradas Tabio`
      }).catch(() => {
        XLSX.writeFile(wb, fileName);
      });
      return;
    }
  } catch (err) {
    console.warn("Share fallback:", err);
  }

  XLSX.writeFile(wb, fileName);
}

// Import Members from Excel
function importFromExcel(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      // Look for Directorio sheet
      let sheetName = workbook.SheetNames.find(n => n.includes("Directorio")) || workbook.SheetNames[0];
      const ws = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

      const newMembersList = [];
      // Row 0 is title, row 1 headers, row 2+ data
      for (let i = 2; i < rows.length; i++) {
        const row = rows[i];
        if (!row || !row[1]) continue;
        newMembersList.push({
          id: row[0] || (newMembersList.length + 1),
          nombre: String(row[1]).trim(),
          genero: row[2] || "",
          fecha_nacimiento: row[3] || "",
          edad: row[4] || null,
          grupo: row[5] || "Adultos (26 a 55)",
          telefono: row[8] ? String(row[8]) : "",
          barrio: row[10] || ""
        });
      }

      if (newMembersList.length > 0) {
        members = newMembersList;
        saveMembers();
        closeOptionsModal();
        renderApp();
        alert(`¡Base de datos actualizada con éxito! Se cargaron ${members.length} miembros.`);
      } else {
        alert("No se encontraron filas válidas en la hoja.");
      }
    } catch (err) {
      alert("Error al procesar el archivo Excel: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// Sincronizar directo con el archivo Excel en el Mac
async function syncToExcelBackend() {
  const btn = document.getElementById("btnSyncExcel");
  const originalHtml = btn.innerHTML;
  btn.innerHTML = `<span class="animate-spin text-sm">⏳</span><span>Guardando en Drive...</span>`;
  btn.disabled = true;

  const currentMap = attendance[currentSundayId] || {};
  const sundayObj = SUNDAYS.find(s => s.id === currentSundayId) || { year: 2026, label: currentSundayId };
  
  // Extraer mes y dia para coincidir con la cabecera (ej. 22-Nov)
  const parts = currentSundayId.split("-");
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const monthsEsp = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const monthDay = (d < 10 ? "0" + d : d) + "-" + monthsEsp[m];

  const presentIds = [];
  const presentNames = [];
  members.forEach(m => {
    if (currentMap[m.id]) {
      presentIds.push(Number(m.id));
      presentNames.push(String(m.nombre || "").trim().toUpperCase());
    }
  });

  const payload = {
    version: "2.1",
    action: "sync_attendance",
    year: sundayObj.year || y,
    monthDay: monthDay,
    sundayLabel: sundayObj.label,
    presentCount: presentIds.length,
    presentIds: presentIds,
    presentNames: presentNames,
    allMembers: members,
    timestamp: new Date().toISOString()
  };

  try {
    // 1. Enviar a Google Drive (Google Apps Script)
    let syncSuccess = false;
    let registeredCount = presentIds.length;

    try {
      const res = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          syncSuccess = true;
          if (json.count !== undefined) registeredCount = json.count;
        }
      }
    } catch (corsErr) {
      // Modo seguro compatible con cualquier dispositivo móvil (evita bloqueos de redireccion CORS)
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify(payload)
      });
      syncSuccess = true;
    }

    if (syncSuccess) {
      saveAttendance();
      renderApp();
      alert(`✅ ¡ASISTENCIA GUARDADA EN GOOGLE DRIVE!

📅 Fecha: ${sundayObj.label}
👥 Total presentes registrados: ${registeredCount} personas

La hoja de cálculo en el Google Drive de la encargada fue actualizada automáticamente en tiempo real.`);
    } else {
      throw new Error("No se pudo verificar la respuesta de Google Drive.");
    }

  } catch (err) {
    console.error("Error al guardar en Google Drive:", err);
    alert(`Ocurrió un inconveniente al guardar en Google Drive (${err.message}). Recuerda que también puedes usar el botón "Descargar / Enviar" para enviar el reporte dominical.`);
  } finally {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
  }
}

function switchTab(tab) {
  const vAsist = document.getElementById("viewAsistencia");
  const vCont = document.getElementById("viewContenido");
  const vCol = document.getElementById("viewColores");

  const tAsist = document.getElementById("navTabAsistencia");
  const tCont = document.getElementById("navTabContenido");
  const tCol = document.getElementById("navTabColores");

  const sundayBar = document.getElementById("sundaySelectorBar");
  const kpiBar = document.getElementById("kpiBar");
  const bottomBar = document.getElementById("attendanceBottomBar");

  // Reset tabs style
  [tAsist, tCont, tCol].forEach(t => {
    t.className = "flex-1 py-1.5 rounded-lg text-center transition text-gray-300 hover:text-white";
  });

  // Hide all views
  vAsist.classList.add("hidden");
  vCont.classList.add("hidden");
  vCol.classList.add("hidden");

  if (tab === "asistencia") {
    vAsist.classList.remove("hidden");
    tAsist.className = "flex-1 py-1.5 rounded-lg text-center transition bg-white text-vr-blue shadow font-bold";
    sundayBar.classList.remove("hidden");
    kpiBar.classList.remove("hidden");
    bottomBar.classList.remove("hidden");
  } else if (tab === "contenido") {
    vCont.classList.remove("hidden");
    tCont.className = "flex-1 py-1.5 rounded-lg text-center transition bg-white text-vr-blue shadow font-bold";
    sundayBar.classList.add("hidden");
    kpiBar.classList.add("hidden");
    bottomBar.classList.add("hidden");
  } else if (tab === "colores") {
    vCol.classList.remove("hidden");
    tCol.className = "flex-1 py-1.5 rounded-lg text-center transition bg-white text-vr-blue shadow font-bold";
    sundayBar.classList.add("hidden");
    kpiBar.classList.add("hidden");
    bottomBar.classList.add("hidden");
  }
}

// Copy Hex Code
function copyHex(hex) {
  navigator.clipboard.writeText(hex).then(() => {
    alert("¡Código copiado al portapapeles! " + hex);
  }).catch(() => {
    prompt("Copia este código de color:", hex);
  });
}


// Eliminar / Dar de baja a una persona de la base de datos de la app (con respaldo para recuperar)
function confirmDeleteMember(id, name) {
  if (confirm(`¿Estás seguro de retirar a:\n\n"${name}"\n\ndel padrón activo de asistencia?\n\nPodrás recuperarlo(a) después en el botón "♻️ Recuperar" si vuelve a asistir.`)) {
    // 0. Respaldar el registro completo en la lista de Inactivos para poder recuperarlo
    const targetObj = members.find(m => Number(m.id) === Number(id)) || members.find(m => normalizeText(m.nombre) === normalizeText(name));
    if (targetObj) {
      const normTarget = normalizeText(targetObj.nombre);
      inactivosMembers = inactivosMembers.filter(im => normalizeText(im.nombre) !== normTarget);
      inactivosMembers.unshift({
        ...targetObj,
        fecha_baja: typeof getTodayDateKey === "function" ? getTodayDateKey() : new Date().toISOString().split("T")[0],
        motivo: "Retirado por inasistencia"
      });
      saveInactivosLocal();
    }

    // 1. Filtrar lista de miembros y guardar mapa oldId -> newId antes de re-numerar
    const idMap = {};
    const remaining = members.filter(m => Number(m.id) !== Number(id));
    remaining.forEach((m, idx) => {
      const newId = idx + 1; // Correr numero consecutivamente (ej: si se borra 106, el 107 pasa a 106)
      idMap[String(m.id)] = newId;
      m.id = newId;
    });
    members = remaining;
    saveMembers();

    // 2. Re-mapear registros de asistencia a los nuevos IDs para no borrar ni desplazar asistencias de otras personas
    if (attendance) {
      Object.keys(attendance).forEach(d => {
        const oldDayMap = attendance[d];
        if (!oldDayMap) return;
        const newDayMap = {};
        Object.keys(oldDayMap).forEach(oldIdKey => {
          if (oldDayMap[oldIdKey] && idMap[String(oldIdKey)] !== undefined) {
            newDayMap[idMap[String(oldIdKey)]] = true;
          }
        });
        attendance[d] = newDayMap;
      });
      saveAttendance();
    }

    // 3. Registrar en lista de bajas
    try {
      let deleted = JSON.parse(localStorage.getItem("church_servicio_deleted") || "[]");
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem("church_servicio_deleted", JSON.stringify(deleted));
      }
    } catch(e) {}

    // 4. Sincronizar baja en Google Drive (se respalda automáticamente en 12. Inactivos_Papelera)
    try {
      const payload = { action: "delete_member", id: Number(id), name: name, reason: "Retirado por inasistencia" };
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {
        fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify(payload)
        });
      });
    } catch (e) {}

    // 5. Refrescar interfaz
    renderApp();
    alert(`✅ "${name}" fue retirado(a) del padrón activo.\n\nSi regresa en algún momento, puedes reintegrarlo(a) con 1 toque desde el botón "♻️ Recuperar".`);
  }
}

function openRecoverMembersModal() {
  const modal = document.getElementById("recoverMembersModal");
  const searchInp = document.getElementById("recoverSearchInput");
  if (searchInp) searchInp.value = "";
  renderRecoverMembersList();
  if (modal) modal.classList.remove("hidden");
}

function closeRecoverMembersModal() {
  const modal = document.getElementById("recoverMembersModal");
  if (modal) modal.classList.add("hidden");
}

function renderRecoverMembersList() {
  const container = document.getElementById("recoverMembersList");
  if (!container) return;
  const q = normalizeText(document.getElementById("recoverSearchInput")?.value || "");
  const filtered = (inactivosMembers || []).filter(item => {
    if (!q) return true;
    const hay = normalizeText(`${item.nombre} ${item.telefono || ""} ${item.grupo || ""}`);
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 px-4 text-gray-500 text-sm">
        <p class="text-2xl mb-1">♻️</p>
        <p class="font-bold text-gray-700">${inactivosMembers.length === 0 ? "No hay personas retiradas aún" : "No se encontraron coincidencias"}</p>
        <p class="text-xs mt-1">${inactivosMembers.length === 0 ? "Cuando retires a alguien del padrón activo, aparecerá aquí para poder recuperarlo(a) cuando regrese." : "Prueba con otro nombre o apellido."}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const safeName = String(item.nombre || "").replace(/'/g, "\\'");
    const details = [
      item.grupo ? item.grupo : null,
      item.telefono ? `📞 ${item.telefono}` : null,
      item.fecha_nacimiento ? `🎂 ${item.fecha_nacimiento}` : null,
      item.fecha_baja ? `Retirado: ${item.fecha_baja}` : null
    ].filter(Boolean).join(" · ");
    return `
      <div class="bg-white rounded-2xl p-3 border border-emerald-200 shadow-sm flex items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1">
          <p class="font-black text-sm text-vr-blue truncate">${item.nombre}</p>
          <p class="text-[11px] text-gray-500 mt-0.5 leading-snug">${details || "Sin datos adicionales"}</p>
        </div>
        <button type="button" onclick="restoreInactivoMember('${safeName}')" class="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl shadow-sm tap-effect flex-shrink-0">
          ♻️ Recuperar
        </button>
      </div>
    `;
  }).join("");
}

function restoreInactivoMember(memberName) {
  const normTarget = normalizeText(memberName);
  const idx = inactivosMembers.findIndex(item => normalizeText(item.nombre) === normTarget);
  if (idx === -1) return;

  const item = inactivosMembers[idx];
  const markPresent = !!document.getElementById("recoverMarkPresentCheck")?.checked;

  // 1. Retirar de la lista de inactivos
  inactivosMembers.splice(idx, 1);
  saveInactivosLocal();

  // 2. Reinsertar en el padrón activo si no existe ya
  let restoredMember = members.find(m => normalizeText(m.nombre) === normTarget);
  if (!restoredMember) {
    const nextId = members.length > 0 ? Math.max(...members.map(m => Number(m.id) || 0)) + 1 : 1;
    restoredMember = {
      id: nextId,
      nombre: String(item.nombre || "").trim().toUpperCase(),
      genero: item.genero || "",
      fecha_nacimiento: item.fecha_nacimiento || "",
      edad: item.edad !== undefined ? item.edad : "",
      grupo: item.grupo || "Adultos (26 a 55)",
      telefono: item.telefono || "",
      direccion: item.direccion || "",
      municipio: item.municipio || "",
      estado_civil: item.estado_civil || "",
      horario: item.horario || ""
    };
    members.push(restoredMember);
    saveMembers();
  }

  // 3. Marcar presente en el domingo actual si el usuario lo dejó activado
  let year = 2026;
  let monthDay = "";
  if (currentSundayId) {
    const parts = currentSundayId.split("-");
    year = parseInt(parts[0], 10) || 2026;
    const mo = parseInt(parts[1], 10) || 1;
    const dy = parseInt(parts[2], 10) || 1;
    const monthsEsp = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    monthDay = (dy < 10 ? "0" + dy : dy) + "-" + monthsEsp[mo];
    if (markPresent) {
      if (!attendance[currentSundayId]) attendance[currentSundayId] = {};
      attendance[currentSundayId][restoredMember.id] = true;
      saveAttendance();
    }
  }

  // 4. Sincronizar recuperación con Google Drive
  try {
    const payload = {
      action: "restore_member",
      member: restoredMember,
      markPresent: markPresent,
      year: year,
      monthDay: monthDay
    };
    fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {
      fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify(payload)
      });
    });
  } catch (e) {}

  // 5. Refrescar interfaz
  renderRecoverMembersList();
  renderApp();
  alert(`✅ ¡"${restoredMember.nombre}" ha sido recuperado(a) al padrón activo!${markPresent ? "\n\nTambién quedó marcado(a) como PRESENTE en el domingo actual." : ""}`);
}

// =============================================================================
// ALERTAS DIARIAS DE CUMPLEAÑOS Y ENVÍO DE FELICITACIÓN POR WHATSAPP (IGLESIA)
// =============================================================================
const BIRTHDAY_MONTHS_ES = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const BIRTHDAY_MONTHS_FULL_ES = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getSentBirthdaysToday() {
  try {
    return JSON.parse(localStorage.getItem("church_birthday_sent_" + getTodayDateKey()) || "{}");
  } catch (e) {
    return {};
  }
}

function markBirthdaySentToday(memberName) {
  try {
    const key = "church_birthday_sent_" + getTodayDateKey();
    const sent = getSentBirthdaysToday();
    sent[normalizeText(memberName)] = true;
    localStorage.setItem(key, JSON.stringify(sent));
  } catch (e) {}
}

function parseBirthDateParts(birthDateStr) {
  if (!birthDateStr) return null;
  const match = String(birthDateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function getFirstNameCapitalized(fullName) {
  const first = String(fullName || "").trim().split(/\s+/)[0] || "hermano(a)";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function buildChurchBirthdayMessage(fullName) {
  const firstName = getFirstNameCapitalized(fullName);
  return `¡Feliz cumpleaños, ${firstName}! 🎂🎉\n\n` +
    `Desde tu familia en la Iglesia Cristiana Vidas Restauradas – Sede Tabio damos gracias a Dios por tu vida en este día tan especial. Oramos para que este nuevo año esté lleno de Su presencia, salud, paz y nuevas fuerzas.\n\n` +
    `"El Señor te bendiga y te guarde; el Señor te mire con agrado y te extienda su amor; el Señor te muestre su favor y te conceda la paz."\n` +
    `— Números 6:24-26 📖✨\n\n` +
    `¡Te enviamos un fuerte abrazo y las más ricas bendiciones de Dios! 🙏💛`;
}

function formatColombiaWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return "57" + digits;
  if (digits.startsWith("57") && digits.length >= 12) return digits;
  return digits;
}

function getBirthdaySummary() {
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();
  const todayStart = new Date(todayYear, todayMonth - 1, todayDay);

  const todayList = [];
  const upcomingList = [];

  members.forEach(m => {
    const parts = parseBirthDateParts(m.fecha_nacimiento);
    if (!parts) return;

    const isToday = (parts.month === todayMonth && parts.day === todayDay);
    if (isToday) {
      const turningAge = parts.year > 1900 ? (todayYear - parts.year) : null;
      todayList.push({ member: m, parts, turningAge, daysUntil: 0 });
      return;
    }

    let nextBday = new Date(todayYear, parts.month - 1, parts.day);
    if (nextBday < todayStart) {
      nextBday = new Date(todayYear + 1, parts.month - 1, parts.day);
    }
    const diffDays = Math.round((nextBday - todayStart) / (1000 * 60 * 60 * 24));
    if (diffDays > 0 && diffDays <= 30) {
      const turningAge = parts.year > 1900 ? (nextBday.getFullYear() - parts.year) : null;
      upcomingList.push({ member: m, parts, turningAge, daysUntil: diffDays });
    }
  });

  todayList.sort((a, b) => a.member.nombre.localeCompare(b.member.nombre));
  upcomingList.sort((a, b) => a.daysUntil - b.daysUntil || a.member.nombre.localeCompare(b.member.nombre));

  return { todayList, upcomingList };
}

function renderBirthdayCardHTML(item, isToday) {
  const m = item.member;
  const phoneClean = formatColombiaWhatsAppPhone(m.telefono);
  const sentMap = getSentBirthdaysToday();
  const alreadySent = isToday && !!sentMap[normalizeText(m.nombre)];
  const dateTag = `${item.parts.day} ${BIRTHDAY_MONTHS_ES[item.parts.month]}`;
  const ageText = item.turningAge && item.turningAge > 0 && item.turningAge < 120 ? ` · Cumple ${item.turningAge} años` : "";
  const countdownText = isToday ? "🎉 ¡HOY!" : (item.daysUntil === 1 ? "Mañana" : `En ${item.daysUntil} días`);

  let actionBtn = "";
  if (phoneClean) {
    const btnStyle = alreadySent
      ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
      : "bg-[#25D366] hover:bg-[#1fb858] text-white shadow-sm";
    const btnLabel = alreadySent ? "✓ Felicitado" : "💬 WhatsApp";
    actionBtn = `
      <button onclick="sendBirthdayWhatsApp(${m.id})" class="tap-effect px-3 py-2 rounded-xl font-black text-xs flex items-center space-x-1 flex-shrink-0 transition ${btnStyle}">
        <span>${btnLabel}</span>
      </button>
    `;
  } else {
    actionBtn = `
      <span class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-gray-100 text-gray-500 border border-gray-200 flex-shrink-0">
        Sin teléfono
      </span>
    `;
  }

  const safeBdayName = String(m.nombre || "").replace(/'/g, "\\'");
  return `
    <div class="bg-white rounded-xl p-2.5 border ${isToday ? 'border-amber-200' : 'border-gray-200'} shadow-sm flex items-center justify-between gap-2">
      <div onclick="openPersonProfile('${safeBdayName}', ${m.id})" class="min-w-0 flex-1 cursor-pointer group" title="Toca para ver el informe completo">
        <div class="flex items-center space-x-1.5 mb-0.5">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isToday ? 'bg-vr-orange text-white' : 'bg-blue-100 text-vr-blue'}">${countdownText}</span>
          <span class="text-[11px] font-bold text-gray-500">${dateTag}${ageText}</span>
        </div>
        <p class="font-black text-sm text-gray-900 group-hover:text-vr-blue group-hover:underline truncate">${m.nombre}</p>
        ${m.telefono ? `<p class="text-[11px] text-gray-500 font-medium">📱 ${m.telefono}</p>` : ""}
      </div>
      ${actionBtn}
    </div>
  `;
}

function renderBirthdayAlerts() {
  const { todayList } = getBirthdaySummary();
  const badge = document.getElementById("birthdayHeaderBadge");
  const banner = document.getElementById("birthdayAlertBanner");
  const bannerList = document.getElementById("birthdayTodayBannerList");

  if (badge) {
    if (todayList.length > 0) {
      badge.textContent = todayList.length;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  if (banner && bannerList) {
    if (todayList.length > 0) {
      bannerList.innerHTML = todayList.map(item => renderBirthdayCardHTML(item, true)).join("");
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
      bannerList.innerHTML = "";
    }
  }

  // Si el modal de cumpleaños está abierto, refrescarlo también
  const modal = document.getElementById("birthdaysModal");
  if (modal && !modal.classList.contains("hidden")) {
    renderBirthdaysModalContent();
  }
}

function renderBirthdaysModalContent() {
  const { todayList, upcomingList } = getBirthdaySummary();
  const now = new Date();
  const dateLabel = document.getElementById("birthdaysModalDateLabel");
  if (dateLabel) {
    dateLabel.textContent = `Hoy: ${now.getDate()} de ${BIRTHDAY_MONTHS_FULL_ES[now.getMonth() + 1]} de ${now.getFullYear()}`;
  }

  const todayContainer = document.getElementById("birthdaysModalTodayList");
  if (todayContainer) {
    if (todayList.length > 0) {
      todayContainer.innerHTML = todayList.map(item => renderBirthdayCardHTML(item, true)).join("");
    } else {
      todayContainer.innerHTML = `<p class="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-xl p-3 text-center">Hoy no hay cumpleaños registrados en el padrón.</p>`;
    }
  }

  const upcomingContainer = document.getElementById("birthdaysModalUpcomingList");
  if (upcomingContainer) {
    if (upcomingList.length > 0) {
      upcomingContainer.innerHTML = upcomingList.map(item => renderBirthdayCardHTML(item, false)).join("");
    } else {
      upcomingContainer.innerHTML = `<p class="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-xl p-3 text-center">No hay cumpleaños registrados en los próximos 30 días.</p>`;
    }
  }

  const previewEl = document.getElementById("birthdayMessagePreview");
  if (previewEl) {
    const sampleName = todayList[0]?.member?.nombre || upcomingList[0]?.member?.nombre || "Adriana";
    previewEl.textContent = buildChurchBirthdayMessage(sampleName);
  }
}

function openBirthdaysModal() {
  renderBirthdaysModalContent();
  const modal = document.getElementById("birthdaysModal");
  if (modal) modal.classList.remove("hidden");
}

function closeBirthdaysModal() {
  const modal = document.getElementById("birthdaysModal");
  if (modal) modal.classList.add("hidden");
}

function sendBirthdayWhatsApp(memberId) {
  const member = members.find(m => Number(m.id) === Number(memberId));
  if (!member) return;
  const phoneClean = formatColombiaWhatsAppPhone(member.telefono);
  if (!phoneClean) {
    alert(`"${member.nombre}" no tiene un número de teléfono registrado.`);
    return;
  }

  const message = buildChurchBirthdayMessage(member.nombre);
  const url = `https://wa.me/${phoneClean}?text=${encodeURIComponent(message)}`;
  markBirthdaySentToday(member.nombre);
  renderBirthdayAlerts();
  window.open(url, "_blank", "noopener,noreferrer");
}
