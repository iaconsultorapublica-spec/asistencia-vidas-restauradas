// =============================================================================
// VIDAS RESTAURADAS TABIO - MÓDULO v7.0
// 1. Portada Mateo 20:26 (TLA) + Claves de Acceso por Ministerio
// 2. Goticas de Amor con Unidades (g, kg, ml, L, und) + Solicitudes de Aseo
// 3. Consolidación: Botón Cerrar Seguimiento
// 4. Tareas del Pastor con Alertas a cada Ministerio
// 5. Turnos Semanales de Aseo por Ministerio + Equipos + WhatsApp
// =============================================================================

// -----------------------------------------------------------------------------
// 1. PORTADA VERSÍCULO + SISTEMA DE CLAVES DE ACCESO POR MINISTERIO
// -----------------------------------------------------------------------------
const ACCESS_PROFILES = {
  "PASTOR2026": {
    id: "pastor",
    label: "Pastor · Acceso General (Todos los módulos)",
    roles: ["servicio", "consolidacion", "goticas", "eventos", "pastor"]
  },
  "ADMINVR2026": {
    id: "admin",
    label: "Administrador · Acceso Total",
    roles: ["servicio", "consolidacion", "goticas", "eventos", "pastor"]
  },
  "SERVICIO2026": {
    id: "servicio",
    label: "Ministerio de Servicio (Servicio + Goticas/Aseo)",
    roles: ["servicio", "goticas"]
  },
  "CONSOL2026": {
    id: "consolidacion",
    label: "Ministerio de Consolidación",
    roles: ["consolidacion"]
  },
  "EVENTOS2026": {
    id: "eventos",
    label: "Eventos de la Iglesia",
    roles: ["eventos"]
  }
};

const ROLE_DISPLAY_NAMES = {
  servicio: "Ministerio de Servicio",
  consolidacion: "Ministerio de Consolidación",
  goticas: "Goticas de Amor y Aseo",
  eventos: "Eventos de la Iglesia",
  pastor: "Panel del Pastor"
};

let currentAuthProfile = null;
let pendingRoleTarget = null;

(function initAuthSession() {
  try {
    const saved = sessionStorage.getItem("vr_auth_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.roles)) currentAuthProfile = parsed;
    }
  } catch (e) {}
})();

function openPortalFromVerse() {
  const cover = document.getElementById("verseCoverScreen");
  const portal = document.getElementById("rolePortal");
  if (cover) cover.classList.add("hidden");
  if (portal) portal.classList.remove("hidden");
  updatePortalAccessUI();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showVerseCover() {
  const cover = document.getElementById("verseCoverScreen");
  const portal = document.getElementById("rolePortal");
  const shell = document.getElementById("appShell");
  if (shell) { shell.classList.add("hidden"); shell.classList.remove("flex"); }
  if (portal) portal.classList.add("hidden");
  if (cover) cover.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function hasRoleAccess(role) {
  return !!(currentAuthProfile && Array.isArray(currentAuthProfile.roles) && currentAuthProfile.roles.includes(role));
}

function requestRoleAccess(role) {
  if (hasRoleAccess(role)) {
    enterRole(role);
    return;
  }
  pendingRoleTarget = role;
  const titleEl = document.getElementById("accessModalTitle");
  const hintEl = document.getElementById("accessModalHint");
  const inp = document.getElementById("accessCodeInput");
  const errEl = document.getElementById("accessCodeError");
  if (titleEl) titleEl.textContent = `🔐 Acceso: ${ROLE_DISPLAY_NAMES[role] || role}`;
  if (hintEl) {
    hintEl.textContent = currentAuthProfile
      ? `Tu sesión actual (${currentAuthProfile.label}) no tiene acceso a ${ROLE_DISPLAY_NAMES[role]}. Ingresa la clave correspondiente o la clave del Pastor/Administrador.`
      : `Ingresa la clave de acceso para ${ROLE_DISPLAY_NAMES[role]} (o la clave general del Pastor / Administrador).`;
  }
  if (inp) inp.value = "";
  if (errEl) { errEl.textContent = ""; errEl.classList.add("hidden"); }
  const modal = document.getElementById("accessCodeModal");
  if (modal) modal.classList.remove("hidden");
  setTimeout(() => { if (inp) inp.focus(); }, 100);
}

function closeAccessCodeModal() {
  const modal = document.getElementById("accessCodeModal");
  if (modal) modal.classList.add("hidden");
  pendingRoleTarget = null;
}

function submitAccessCode(e) {
  e.preventDefault();
  const raw = (document.getElementById("accessCodeInput")?.value || "").trim().toUpperCase();
  const errEl = document.getElementById("accessCodeError");
  const profile = ACCESS_PROFILES[raw];

  if (!profile) {
    if (errEl) {
      errEl.textContent = "❌ Clave incorrecta. Verifica con el Pastor o Administrador.";
      errEl.classList.remove("hidden");
    }
    return;
  }

  if (pendingRoleTarget && !profile.roles.includes(pendingRoleTarget)) {
    if (errEl) {
      errEl.textContent = `⚠️ Esa clave corresponde a "${profile.label}" y no tiene permiso para ${ROLE_DISPLAY_NAMES[pendingRoleTarget]}.`;
      errEl.classList.remove("hidden");
    }
    return;
  }

  currentAuthProfile = profile;
  try { sessionStorage.setItem("vr_auth_profile", JSON.stringify(profile)); } catch (err) {}

  const target = pendingRoleTarget;
  closeAccessCodeModal();
  updatePortalAccessUI();
  if (target) enterRole(target);
}

function logoutAccessSession() {
  currentAuthProfile = null;
  try { sessionStorage.removeItem("vr_auth_profile"); } catch (e) {}
  updatePortalAccessUI();
}

function updatePortalAccessUI() {
  const bar = document.getElementById("authSessionBar");
  const lbl = document.getElementById("authSessionLabel");
  if (bar && lbl) {
    if (currentAuthProfile) {
      bar.classList.remove("hidden");
      lbl.textContent = currentAuthProfile.label;
    } else {
      bar.classList.add("hidden");
    }
  }

  const map = [
    ["servicio", "portalLockServicio", "portalTaskBadgeServicio", "SERVICIO"],
    ["consolidacion", "portalLockConsolidacion", "portalTaskBadgeConsolidacion", "CONSOLIDACIÓN"],
    ["goticas", "portalLockGoticas", "portalTaskBadgeGoticas", "GOTICAS"],
    ["eventos", "portalLockEventos", "portalTaskBadgeEventos", "EVENTOS"],
    ["pastor", "portalLockPastor", "portalTaskBadgePastor", "PASTOR"]
  ];

  map.forEach(([role, lockId, badgeId, minKey]) => {
    const lockEl = document.getElementById(lockId);
    if (lockEl) lockEl.textContent = hasRoleAccess(role) ? "→" : "🔒";

    const badgeEl = document.getElementById(badgeId);
    if (badgeEl) {
      if (role === "pastor") {
        const pendSol = (aseoSolicitudesRecords || []).filter(s => String(s.estado || "").toUpperCase() === "PENDIENTE").length;
        const pendTasks = (tareasPastoralesRecords || []).filter(t => String(t.estado || "").toUpperCase() !== "COMPLETADA").length;
        if (pendSol > 0) {
          badgeEl.textContent = `🧹 ${pendSol} sol. aseo`;
          badgeEl.classList.remove("hidden");
        } else if (pendTasks > 0) {
          badgeEl.textContent = `📌 ${pendTasks} tarea(s)`;
          badgeEl.classList.remove("hidden");
        } else {
          badgeEl.classList.add("hidden");
        }
      } else {
        const count = getPendingTasksForRole(role).length;
        if (count > 0) {
          badgeEl.textContent = `📌 ${count} tarea(s)`;
          badgeEl.classList.remove("hidden");
        } else {
          badgeEl.classList.add("hidden");
        }
      }
    }
  });
}

// -----------------------------------------------------------------------------
// 2. ESTADO Y SINCRONIZACIÓN DE DATOS v7.0
// -----------------------------------------------------------------------------
let tareasPastoralesRecords = [];
let aseoSolicitudesRecords = [];
let turnosAseoRecords = [];
let equiposAseoMap = {
  "NIÑOS": [],
  "SERVICIO": [],
  "CONSOLIDACIÓN": [],
  "ALABANZA": [],
  "JÓVENES": []
};

const ASEO_MINISTERIOS = ["NIÑOS", "SERVICIO", "CONSOLIDACIÓN", "ALABANZA", "JÓVENES"];

(function initV7Cache() {
  try { const s = localStorage.getItem("church_tareas_pastorales"); if (s) tareasPastoralesRecords = JSON.parse(s); } catch (e) {}
  try { const s = localStorage.getItem("church_aseo_solicitudes"); if (s) aseoSolicitudesRecords = JSON.parse(s); } catch (e) {}
  try { const s = localStorage.getItem("church_turnos_aseo"); if (s) turnosAseoRecords = JSON.parse(s); } catch (e) {}
  try { const s = localStorage.getItem("church_equipos_aseo"); if (s) equiposAseoMap = Object.assign(equiposAseoMap, JSON.parse(s)); } catch (e) {}
})();

function saveTareasLocal() { try { localStorage.setItem("church_tareas_pastorales", JSON.stringify(tareasPastoralesRecords)); } catch (e) {} }
function saveAseoSolLocal() { try { localStorage.setItem("church_aseo_solicitudes", JSON.stringify(aseoSolicitudesRecords)); } catch (e) {} }
function saveTurnosAseoLocal() { try { localStorage.setItem("church_turnos_aseo", JSON.stringify(turnosAseoRecords)); } catch (e) {} }
function saveEquiposAseoLocal() { try { localStorage.setItem("church_equipos_aseo", JSON.stringify(equiposAseoMap)); } catch (e) {} }

function applyCloudV7Data(data) {
  if (!data || typeof data !== "object") return;
  if (Array.isArray(data.tareas_pastorales)) { tareasPastoralesRecords = data.tareas_pastorales; saveTareasLocal(); }
  if (Array.isArray(data.aseo_solicitudes)) { aseoSolicitudesRecords = data.aseo_solicitudes; saveAseoSolLocal(); }
  if (Array.isArray(data.turnos_aseo)) { turnosAseoRecords = data.turnos_aseo; saveTurnosAseoLocal(); }
  if (data.equipos_aseo && typeof data.equipos_aseo === "object") {
    ASEO_MINISTERIOS.forEach(m => {
      if (Array.isArray(data.equipos_aseo[m])) equiposAseoMap[m] = data.equipos_aseo[m];
    });
    saveEquiposAseoLocal();
  }
}

function refreshV7UI() {
  updatePortalAccessUI();
  updatePastorV7HomeCards();
  if (currentRole) renderMinistryTasksBanner(currentRole);
  if (currentRole === "goticas" && currentGoticasTab === "aseo") renderGoticasAseoSolicitudes();
  if (currentRole === "pastor") {
    if (currentPastorView === "tareas") renderPastorTareas();
    if (currentPastorView === "aseo") renderPastorAseoModule();
    if (currentPastorView === "goticas") renderPastorGoticasAseoPreview();
  }
}

function updatePastorV7HomeCards() {
  const pendT = tareasPastoralesRecords.filter(t => String(t.estado || "").toUpperCase() !== "COMPLETADA").length;
  const doneT = tareasPastoralesRecords.length - pendT;
  const elTP = document.getElementById("cardTareasPend"); if (elTP) elTP.textContent = pendT;
  const elTD = document.getElementById("cardTareasDone"); if (elTD) elTD.textContent = doneT;

  const pendA = aseoSolicitudesRecords.filter(s => String(s.estado || "").toUpperCase() === "PENDIENTE").length;
  const progTu = turnosAseoRecords.filter(t => String(t.estado || "").toUpperCase() !== "REALIZADO").length;
  const elAP = document.getElementById("cardAseoSolPend"); if (elAP) elAP.textContent = pendA;
  const elAT = document.getElementById("cardAseoTurnos"); if (elAT) elAT.textContent = progTu;
}

// -----------------------------------------------------------------------------
// 3. GOTICAS DE AMOR CON UNIDADES (g, kg, ml, L, und)
// -----------------------------------------------------------------------------
const GOTICAS_DEFAULT_UNIT = {
  "Arroz": { qty: 500, unit: "g" },
  "Frijol": { qty: 500, unit: "g" },
  "Lenteja": { qty: 500, unit: "g" },
  "Garbanzo": { qty: 500, unit: "g" },
  "Arveja": { qty: 500, unit: "g" },
  "Pasta / Espagueti": { qty: 250, unit: "g" },
  "Harina de maíz (Arepa)": { qty: 500, unit: "g" },
  "Harina de trigo": { qty: 500, unit: "g" },
  "Avena": { qty: 250, unit: "g" },
  "Maicena": { qty: 200, unit: "g" },
  "Aceite": { qty: 1000, unit: "ml" },
  "Azúcar": { qty: 500, unit: "g" },
  "Panela": { qty: 1, unit: "und" },
  "Sal": { qty: 500, unit: "g" },
  "Café": { qty: 250, unit: "g" },
  "Chocolate": { qty: 250, unit: "g" },
  "Leche": { qty: 1000, unit: "ml" },
  "Atún / Sardinas": { qty: 1, unit: "und" },
  "Huevos": { qty: 12, unit: "und" },
  "Galletas / Pan": { qty: 1, unit: "und" },
  "Papa": { qty: 1000, unit: "g" },
  "Plátano": { qty: 1, unit: "und" },
  "Yuca": { qty: 500, unit: "g" },
  "Tomate": { qty: 500, unit: "g" },
  "Cebolla": { qty: 500, unit: "g" },
  "Zanahoria": { qty: 500, unit: "g" },
  "Frutas variadas": { qty: 1, unit: "und" },
  "Verduras variadas": { qty: 1, unit: "und" },
  "Jabón de baño": { qty: 1, unit: "und" },
  "Jabón de ropa / Detergente": { qty: 500, unit: "g" },
  "Papel higiénico": { qty: 1, unit: "und" },
  "Crema dental": { qty: 1, unit: "und" },
  "Champú": { qty: 400, unit: "ml" },
  "Cloro / Desinfectante": { qty: 1000, unit: "ml" }
};

function getGoticasSelectionObj(mapObj, itemName) {
  const v = mapObj[itemName];
  if (!v) return null;
  if (typeof v === "number") return { qty: v, unit: "und" };
  return v;
}

// Sobrescribir parser e inventario de Goticas para soportar unidades (g, kg, ml, L, und)
parseGoticasItemString = function(elementosStr, otrosStr) {
  const res = [];
  const rawList = [
    ...String(elementosStr || "").split(","),
    ...String(otrosStr || "").split(",")
  ].map(s => s.trim()).filter(Boolean);
  rawList.forEach(raw => {
    // Formato nuevo: "Aceite (1000 ml)" o "Arroz (500 g)"
    const mUnit = raw.match(/^(.+?)\s*\((\d+(?:\.\d+)?)\s*(g|kg|ml|l|und)\)$/i);
    if (mUnit) {
      const name = mUnit[1].trim();
      const qty = parseFloat(mUnit[2]);
      const unit = mUnit[3].toLowerCase() === "l" ? "L" : mUnit[3].toLowerCase();
      if (name && qty > 0) res.push({ name, qty, unit });
      return;
    }
    // Formato anterior: "Arroz (x2)"
    const mOld = raw.match(/^(.+?)\s*\(x(\d+)\)$/i);
    if (mOld) {
      const name = mOld[1].trim();
      const qty = parseInt(mOld[2], 10);
      if (name && qty > 0) res.push({ name, qty, unit: "und" });
      return;
    }
    res.push({ name: raw, qty: 1, unit: "und" });
  });
  return res;
};

computeGoticasInventory = function(entradasList, entregasList) {
  const map = {};
  const upsert = (rawName, unit, field, qty) => {
    const key = normalizeText(rawName) + "__" + (unit || "und");
    if (!normalizeText(rawName)) return;
    if (!map[key]) {
      map[key] = { item: `${rawName.trim()} (${unit || "und"})`, baseName: rawName.trim(), unit: unit || "und", recibidos: 0, entregados: 0 };
    }
    map[key][field] += qty;
  };
  (entradasList || []).forEach(r => {
    parseGoticasItemString(r.elementos, r.otros_elementos).forEach(({ name, qty, unit }) => upsert(name, unit, "recibidos", qty));
  });
  (entregasList || []).forEach(r => {
    parseGoticasItemString(r.elementos, r.otros_elementos).forEach(({ name, qty, unit }) => upsert(name, unit, "entregados", qty));
  });
  const items = Object.values(map).map(entry => ({
    item: entry.item,
    recibidos: Math.round(entry.recibidos * 100) / 100,
    entregados: Math.round(entry.entregados * 100) / 100,
    disponible: Math.round((entry.recibidos - entry.entregados) * 100) / 100
  }));
  items.sort((a, b) => b.disponible - a.disponible || b.recibidos - a.recibidos || a.item.localeCompare(b.item));
  const totalRecibidos = (entradasList || []).reduce((acc, r) => acc + (Number(r.cant_items) || parseGoticasItemString(r.elementos, r.otros_elementos).length), 0);
  const totalEntregados = (entregasList || []).reduce((acc, r) => acc + (Number(r.cant_items) || parseGoticasItemString(r.elementos, r.otros_elementos).length), 0);
  return { items, totalRecibidos, totalEntregados, totalDisponible: totalRecibidos - totalEntregados };
};

function renderGoticasUnitChecklist(containerId, countId, selectionMap, mode) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const isEnt = mode === "entrada";
  const accentBg = isEnt ? "bg-emerald-700" : "bg-sky-700";
  const accentTitle = isEnt ? "text-emerald-800" : "text-vr-blue";

  container.innerHTML = CANASTA_FAMILIAR_CATEGORIAS.map(cat => `
    <div class="bg-gray-50 rounded-2xl p-2.5 border border-gray-200">
      <p class="text-[11px] font-black ${accentTitle} mb-2">${cat.titulo}</p>
      <div class="flex flex-wrap gap-1.5">
        ${cat.items.map(item => {
          const sel = getGoticasSelectionObj(selectionMap, item);
          const safeItem = item.replace(/'/g, "\\'");
          if (sel && sel.qty > 0) {
            return `
              <div class="inline-flex items-center gap-1 ${accentBg} text-white rounded-xl px-2 py-1 text-xs font-bold shadow-sm">
                <span>${item}</span>
                <input type="number" min="1" step="any" value="${sel.qty}" onchange="updateGoticasUnitQty('${mode}','${safeItem}',this.value)" class="w-14 px-1.5 py-0.5 rounded-lg bg-white text-gray-900 font-black text-center text-[11px]">
                <select onchange="updateGoticasUnitType('${mode}','${safeItem}',this.value)" class="px-1 py-0.5 rounded-lg bg-white/95 text-gray-900 font-black text-[11px]">
                  ${["g", "kg", "ml", "L", "und"].map(u => `<option value="${u}" ${sel.unit === u ? "selected" : ""}>${u}</option>`).join("")}
                </select>
                <button type="button" onclick="removeGoticasUnitItem('${mode}','${safeItem}')" class="ml-0.5 px-1 hover:text-red-200 font-black">✕</button>
              </div>
            `;
          }
          return `
            <button type="button" onclick="addGoticasUnitItem('${mode}','${safeItem}')" class="tap-effect px-2.5 py-1 rounded-xl text-xs font-semibold bg-white text-gray-700 border border-gray-300 hover:border-vr-blue transition">
              + ${item}
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `).join("");

  const totalItems = Object.keys(selectionMap).length;
  const countEl = document.getElementById(countId);
  if (countEl) countEl.textContent = `${totalItems} producto(s)`;
}

function addGoticasUnitItem(mode, itemName) {
  const map = mode === "entrada" ? goticasEntradaSelection : goticasBasketSelection;
  const def = GOTICAS_DEFAULT_UNIT[itemName] || { qty: 1, unit: "und" };
  map[itemName] = { qty: def.qty, unit: def.unit };
  if (mode === "entrada") renderGoticasEntradaChecklist();
  else renderGoticasBasketChecklist();
}

function updateGoticasUnitQty(mode, itemName, val) {
  const map = mode === "entrada" ? goticasEntradaSelection : goticasBasketSelection;
  const num = parseFloat(val);
  if (!num || num <= 0) delete map[itemName];
  else if (map[itemName]) map[itemName].qty = num;
}

function updateGoticasUnitType(mode, itemName, unit) {
  const map = mode === "entrada" ? goticasEntradaSelection : goticasBasketSelection;
  if (map[itemName]) map[itemName].unit = unit;
}

function removeGoticasUnitItem(mode, itemName) {
  const map = mode === "entrada" ? goticasEntradaSelection : goticasBasketSelection;
  delete map[itemName];
  if (mode === "entrada") renderGoticasEntradaChecklist();
  else renderGoticasBasketChecklist();
}

function formatGoticasSelectionToString(selectionMap) {
  return Object.entries(selectionMap).map(([k, v]) => {
    const obj = typeof v === "number" ? { qty: v, unit: "und" } : v;
    return `${k} (${obj.qty} ${obj.unit})`;
  }).join(", ");
}

renderGoticasEntradaChecklist = function() {
  renderGoticasUnitChecklist("ngeBasketChecklist", "ngeSelectedCount", goticasEntradaSelection, "entrada");
};

renderGoticasBasketChecklist = function() {
  renderGoticasUnitChecklist("ngBasketChecklist", "ngSelectedCount", goticasBasketSelection, "salida");
};

saveNewGoticasEntrada = function(e) {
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

  const elementosStr = formatGoticasSelectionToString(goticasEntradaSelection);
  const cantItems = entries.length + (otros ? otros.split(",").filter(x => x.trim()).length : 0);
  const nextId = goticasEntradasRecords.length > 0 ? Math.max(...goticasEntradasRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  const record = { id: nextId, fecha, anio, mes, origen: donante, donante, elementos: elementosStr, otros_elementos: otros, cant_items: cantItems, observaciones: obs };
  goticasEntradasRecords.push(record);
  saveGoticasEntradasLocal();
  closeNewGoticasEntradaModal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();
  postToBackend({ action: "add_goticas_entrada", record });
  alert(`📥 ¡Artículos recibidos registrados!\n\nOrigen: ${donante}\nProductos: ${elementosStr || otros}\nGuardado en Google Sheets.`);
};

saveNewGoticas = function(e) {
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

  const elementosStr = formatGoticasSelectionToString(goticasBasketSelection);
  const cantItems = entries.length + (otros ? otros.split(",").filter(x => x.trim()).length : 0);
  const nextId = goticasRecords.length > 0 ? Math.max(...goticasRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  const record = { id: nextId, fecha, anio, mes, beneficiario, tipo_beneficiario: tipo, telefono, elementos: elementosStr, otros_elementos: otros, cant_items: cantItems, observaciones: obs };
  goticasRecords.push(record);
  saveGoticasLocal();
  closeNewGoticasModal();
  renderGoticas();
  if (currentRole === "pastor") renderPastorDashboard();
  postToBackend({ action: "add_goticas", record });
  alert(`💧 ¡Entrega de Goticas de Amor registrada!\n\nEntregado a: ${beneficiario}\nProductos: ${elementosStr || otros}\nGuardado en Google Sheets.`);
};

// -----------------------------------------------------------------------------
// 4. CONSOLIDACIÓN: BOTÓN DIRECTO "CERRAR SEGUIMIENTO"
// -----------------------------------------------------------------------------
function closeConsolidacionTracking(consolId) {
  const rec = consolidacionRecords.find(r => Number(r.id) === Number(consolId));
  if (!rec) return;
  const motivo = prompt(`¿Confirmas CERRAR el seguimiento de "${rec.nombre}"?\n\nEscribe el motivo del cierre (opcional):`, "Proceso finalizado / No continúa asistiendo");
  if (motivo === null) return;

  const today = getTodayDateKey();
  rec.situacion = "CIERRE DE SEGUIMIENTO";
  const entry = `[${formatDateDMY(today)}] 🔒 CIERRE DE SEGUIMIENTO${motivo.trim() ? ": " + motivo.trim() : ""}`;
  const prev = String(rec.seguimiento || "").trim();
  rec.seguimiento = prev ? `${entry}\n${prev}` : entry;
  rec.fecha_seguimiento = today;

  saveConsolidacionLocal();
  renderConsolidacion();
  if (currentRole === "pastor") renderPastorDashboard();
  postToBackend({ action: "update_consolidacion", record: rec });
  alert(`🔒 Seguimiento de "${rec.nombre}" cerrado y actualizado en Google Sheets.`);
}

// -----------------------------------------------------------------------------
// 5. TAREAS ASIGNADAS POR EL PASTOR + ALERTAS A CADA MINISTERIO
// -----------------------------------------------------------------------------
function getPendingTasksForRole(role) {
  const roleMap = {
    servicio: "SERVICIO",
    consolidacion: "CONSOLIDACIÓN",
    goticas: "GOTICAS",
    eventos: "EVENTOS"
  };
  const key = roleMap[role];
  if (!key) return [];
  return (tareasPastoralesRecords || []).filter(t => {
    const est = String(t.estado || "PENDIENTE").toUpperCase();
    if (est === "COMPLETADA") return false;
    const min = normalizeText(t.ministerio || "TODOS");
    return min === "todos" || min === normalizeText(key);
  });
}

function renderMinistryTasksBanner(role) {
  const banner = document.getElementById("ministryTasksBanner");
  const listEl = document.getElementById("ministryTasksBannerList");
  const countEl = document.getElementById("ministryTasksBannerCount");
  if (!banner || !listEl) return;

  if (!role || role === "pastor") {
    banner.classList.add("hidden");
    return;
  }

  const tasks = getPendingTasksForRole(role);
  if (tasks.length === 0) {
    banner.classList.add("hidden");
    return;
  }

  banner.classList.remove("hidden");
  if (countEl) countEl.textContent = `${tasks.length} pendiente(s)`;
  listEl.innerHTML = tasks.map(t => {
    const high = String(t.prioridad || "").toUpperCase() === "ALTA";
    return `
      <div class="bg-white rounded-xl p-2.5 border ${high ? "border-red-300" : "border-amber-200"} flex items-start justify-between gap-2 text-xs">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1 mb-0.5">
            ${high ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-red-600 text-white">🔴 URGENTE</span>` : ""}
            ${t.fecha_limite ? `<span class="text-[10px] font-bold text-amber-800">📅 Límite: ${formatDateDMY(t.fecha_limite)}</span>` : ""}
          </div>
          <p class="font-black text-vr-blue">${t.titulo}</p>
          ${t.detalle ? `<p class="text-gray-600 mt-0.5">${t.detalle}</p>` : ""}
        </div>
        <button type="button" onclick="completePastorTask(${t.id})" class="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-[11px] shadow-sm tap-effect flex-shrink-0">✅ Lista</button>
      </div>
    `;
  }).join("");
}

function openNewPastorTaskModal() {
  document.getElementById("formNewPastorTask").reset();
  document.getElementById("ntFechaLimite").value = getTodayDateKey();
  document.getElementById("newPastorTaskModal").classList.remove("hidden");
}

function closeNewPastorTaskModal() {
  document.getElementById("newPastorTaskModal").classList.add("hidden");
}

function saveNewPastorTask(e) {
  e.preventDefault();
  const titulo = document.getElementById("ntTitulo").value.trim();
  if (!titulo) return;
  const nextId = tareasPastoralesRecords.length > 0 ? Math.max(...tareasPastoralesRecords.map(r => Number(r.id) || 0)) + 1 : 1;
  const record = {
    id: nextId,
    fecha: getTodayDateKey(),
    ministerio: document.getElementById("ntMinisterio").value || "TODOS",
    titulo,
    detalle: document.getElementById("ntDetalle").value.trim(),
    prioridad: document.getElementById("ntPrioridad").value || "NORMAL",
    fecha_limite: document.getElementById("ntFechaLimite").value || "",
    estado: "PENDIENTE",
    notas_cierre: "",
    fecha_cierre: ""
  };
  tareasPastoralesRecords.unshift(record);
  saveTareasLocal();
  closeNewPastorTaskModal();
  refreshV7UI();
  postToBackend({ action: "add_tarea", record });
  alert(`📌 ¡Tarea asignada a ${record.ministerio}!\n\nEl ministerio verá la alerta automáticamente al ingresar a la app.`);
}

function completePastorTask(id) {
  const task = tareasPastoralesRecords.find(t => Number(t.id) === Number(id));
  if (!task) return;
  const nota = prompt(`¿Marcar como COMPLETADA la tarea:\n"${task.titulo}"?\n\nNota de cumplimiento (opcional):`, "Realizada");
  if (nota === null) return;
  task.estado = "COMPLETADA";
  task.notas_cierre = nota.trim();
  task.fecha_cierre = getTodayDateKey();
  saveTareasLocal();
  refreshV7UI();
  postToBackend({ action: "update_tarea", record: task });
}

function deletePastorTask(id) {
  if (!confirm("¿Eliminar esta tarea?")) return;
  tareasPastoralesRecords = tareasPastoralesRecords.filter(t => Number(t.id) !== Number(id));
  saveTareasLocal();
  refreshV7UI();
  postToBackend({ action: "delete_tarea", id: Number(id) });
}

function renderPastorTareas() {
  const pendEl = document.getElementById("pastorTareasPendList");
  const doneEl = document.getElementById("pastorTareasDoneList");
  if (!pendEl || !doneEl) return;

  const pend = tareasPastoralesRecords.filter(t => String(t.estado || "").toUpperCase() !== "COMPLETADA");
  const done = tareasPastoralesRecords.filter(t => String(t.estado || "").toUpperCase() === "COMPLETADA");

  pendEl.innerHTML = pend.length === 0
    ? `<p class="text-gray-500 text-center py-4">No hay tareas pendientes. Toca <strong>"📌 + Asignar Nueva Tarea"</strong> para enviar una alerta a un ministerio.</p>`
    : pend.map(t => `
      <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-vr-blue text-white">${t.ministerio}</span>
            ${t.prioridad === "ALTA" ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white">🔴 ALTA</span>` : ""}
            ${t.fecha_limite ? `<span class="text-[10px] font-bold text-gray-500">📅 ${formatDateDMY(t.fecha_limite)}</span>` : ""}
          </div>
          <div class="flex gap-1">
            <button onclick="completePastorTask(${t.id})" class="px-2 py-1 rounded-lg bg-emerald-700 text-white font-black text-[10px]">✅ Lista</button>
            <button onclick="deletePastorTask(${t.id})" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 font-black text-[10px]">🗑️</button>
          </div>
        </div>
        <p class="font-black text-vr-blue">${t.titulo}</p>
        ${t.detalle ? `<p class="text-gray-600">${t.detalle}</p>` : ""}
      </div>
    `).join("");

  doneEl.innerHTML = done.length === 0
    ? `<p class="text-gray-500 text-center py-4">Aún no hay tareas completadas.</p>`
    : done.map(t => `
      <div class="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
        <div class="flex items-center justify-between">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-700 text-white">${t.ministerio}</span>
          <span class="text-[10px] text-emerald-800 font-bold">✅ ${t.fecha_cierre || t.fecha}</span>
        </div>
        <p class="font-bold text-gray-800 line-through">${t.titulo}</p>
        ${t.notas_cierre ? `<p class="text-gray-600"><strong>Nota:</strong> ${t.notas_cierre}</p>` : ""}
      </div>
    `).join("");
}

// -----------------------------------------------------------------------------
// 6. SOLICITUDES DE ELEMENTOS DE ASEO DE LA IGLESIA (GOTICAS -> PASTOR)
// -----------------------------------------------------------------------------
const ASEO_IGLESIA_ITEMS = [
  { name: "Cloro / Hipoclorito", qty: 1000, unit: "ml" },
  { name: "Desinfectante / Limpiador pisos", qty: 1000, unit: "ml" },
  { name: "Jabón líquido manos", qty: 1000, unit: "ml" },
  { name: "Ambientador", qty: 500, unit: "ml" },
  { name: "Limpiavidrios", qty: 500, unit: "ml" },
  { name: "Detergente en polvo", qty: 1000, unit: "g" },
  { name: "Bolsas de basura grandes", qty: 1, unit: "und" },
  { name: "Bolsas de basura pequeñas", qty: 1, unit: "und" },
  { name: "Papel higiénico (paquete)", qty: 1, unit: "und" },
  { name: "Toallas de papel manos", qty: 1, unit: "und" },
  { name: "Escoba", qty: 1, unit: "und" },
  { name: "Trapero / Mopa", qty: 1, unit: "und" },
  { name: "Guantes de caucho", qty: 1, unit: "und" },
  { name: "Esponjas / Paños microfibra", qty: 2, unit: "und" }
];

let aseoSolicitudSelection = {};

function openNewAseoSolicitudModal() {
  document.getElementById("formNewAseoSolicitud").reset();
  document.getElementById("naSolicitante").value = "MINISTERIO DE SERVICIO";
  aseoSolicitudSelection = {};
  renderAseoSolicitudChecklist();
  document.getElementById("newAseoSolicitudModal").classList.remove("hidden");
}

function closeNewAseoSolicitudModal() {
  document.getElementById("newAseoSolicitudModal").classList.add("hidden");
}

function renderAseoSolicitudChecklist() {
  const container = document.getElementById("naChecklist");
  if (!container) return;
  container.innerHTML = `<div class="flex flex-wrap gap-1.5 bg-gray-50 p-2.5 rounded-2xl border border-gray-200">${ASEO_IGLESIA_ITEMS.map(it => {
    const sel = aseoSolicitudSelection[it.name];
    const safe = it.name.replace(/'/g, "\\'");
    if (sel) {
      return `
        <div class="inline-flex items-center gap-1 bg-teal-700 text-white rounded-xl px-2 py-1 text-xs font-bold shadow-sm">
          <span>${it.name}</span>
          <input type="number" min="1" step="any" value="${sel.qty}" onchange="updateAseoSolQty('${safe}',this.value)" class="w-14 px-1 py-0.5 rounded-lg bg-white text-gray-900 font-black text-center text-[11px]">
          <select onchange="updateAseoSolUnit('${safe}',this.value)" class="px-1 py-0.5 rounded-lg bg-white text-gray-900 font-black text-[11px]">
            ${["und", "ml", "L", "g", "kg"].map(u => `<option value="${u}" ${sel.unit === u ? "selected" : ""}>${u}</option>`).join("")}
          </select>
          <button type="button" onclick="removeAseoSolItem('${safe}')" class="px-1 font-black">✕</button>
        </div>
      `;
    }
    return `<button type="button" onclick="addAseoSolItem('${safe}')" class="px-2.5 py-1 rounded-xl text-xs font-semibold bg-white text-gray-700 border border-gray-300 hover:border-teal-600">+ ${it.name}</button>`;
  }).join("")}</div>`;
  const countEl = document.getElementById("naSelectedCount");
  if (countEl) countEl.textContent = `${Object.keys(aseoSolicitudSelection).length} artículo(s)`;
}

function addAseoSolItem(name) {
  const def = ASEO_IGLESIA_ITEMS.find(x => x.name === name) || { qty: 1, unit: "und" };
  aseoSolicitudSelection[name] = { qty: def.qty, unit: def.unit };
  renderAseoSolicitudChecklist();
}
function updateAseoSolQty(name, val) {
  const n = parseFloat(val);
  if (!n || n <= 0) delete aseoSolicitudSelection[name];
  else if (aseoSolicitudSelection[name]) aseoSolicitudSelection[name].qty = n;
}
function updateAseoSolUnit(name, unit) {
  if (aseoSolicitudSelection[name]) aseoSolicitudSelection[name].unit = unit;
}
function removeAseoSolItem(name) {
  delete aseoSolicitudSelection[name];
  renderAseoSolicitudChecklist();
}

function saveNewAseoSolicitud(e) {
  e.preventDefault();
  const solicitante = (document.getElementById("naSolicitante").value.trim() || "MINISTERIO DE SERVICIO").toUpperCase();
  const urgencia = document.getElementById("naUrgencia").value || "NORMAL";
  const otros = document.getElementById("naOtros").value.trim();
  const obs = document.getElementById("naObs").value.trim();

  const listStr = [formatGoticasSelectionToString(aseoSolicitudSelection), otros].filter(Boolean).join(", ");
  if (!listStr) {
    alert("Selecciona al menos un elemento de aseo o escríbelo en 'Otros elementos'.");
    return;
  }

  const nextId = aseoSolicitudesRecords.length > 0 ? Math.max(...aseoSolicitudesRecords.map(r => Number(r.id) || 0)) + 1 : 1;
  const record = {
    id: nextId,
    fecha: getTodayDateKey(),
    solicitante,
    elementos: listStr,
    urgencia,
    observaciones: obs,
    estado: "PENDIENTE",
    direccion_pastor: "",
    fecha_respuesta: "",
    cant_items: Object.keys(aseoSolicitudSelection).length + (otros ? 1 : 0)
  };
  aseoSolicitudesRecords.unshift(record);
  saveAseoSolLocal();
  closeNewAseoSolicitudModal();
  refreshV7UI();
  postToBackend({ action: "add_aseo_solicitud", record });
  alert("🧹 ¡Solicitud de elementos de aseo enviada!\n\nEl Pastor ya puede verla en su panel para direccionar la entrega.");
}

function updateAseoSolicitudStatus(id, newStatus) {
  const rec = aseoSolicitudesRecords.find(r => Number(r.id) === Number(id));
  if (!rec) return;
  const notePrompt = newStatus === "APROBADA"
    ? "Indica cómo o quién direcciona la compra/entrega de estos elementos de aseo:"
    : "Nota de confirmación de entrega (opcional):";
  const nota = prompt(notePrompt, rec.direccion_pastor || (newStatus === "APROBADA" ? "Aprobado por Pastor — Autorizar compra/entrega" : "Entregado al Ministerio de Servicio"));
  if (nota === null) return;
  rec.estado = newStatus;
  rec.direccion_pastor = nota.trim();
  rec.fecha_respuesta = getTodayDateKey();
  saveAseoSolLocal();
  refreshV7UI();
  postToBackend({ action: "update_aseo_solicitud", record: rec });
}

function deleteAseoSolicitud(id) {
  if (!confirm("¿Eliminar esta solicitud de elementos de aseo?")) return;
  aseoSolicitudesRecords = aseoSolicitudesRecords.filter(r => Number(r.id) !== Number(id));
  saveAseoSolLocal();
  refreshV7UI();
  postToBackend({ action: "delete_aseo_solicitud", id: Number(id) });
}

function renderAseoSolicitudCards(list, isPastorView) {
  if (!list || list.length === 0) {
    return `<p class="text-gray-500 text-center py-4 text-xs">No hay solicitudes de elementos de aseo registradas.</p>`;
  }
  return list.map(s => {
    const est = String(s.estado || "PENDIENTE").toUpperCase();
    const badge = est === "ENTREGADA"
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">📦 ENTREGADA</span>`
      : (est === "APROBADA"
        ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">✅ APROBADA / DIRECCIONADA</span>`
        : `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">⏳ PENDIENTE</span>`);
    return `
      <div class="bg-white rounded-2xl p-3 border ${est === "PENDIENTE" ? "border-teal-300" : "border-gray-200"} shadow-sm space-y-1.5 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <div class="flex flex-wrap items-center gap-1">
            ${badge}
            ${s.urgencia === "URGENTE" ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white">🔴 URGENTE</span>` : ""}
            <span class="font-bold text-gray-500">📅 ${s.fecha} · ${s.solicitante}</span>
          </div>
          <button onclick="deleteAseoSolicitud(${s.id})" class="text-gray-400 hover:text-red-600 font-bold">🗑️</button>
        </div>
        <p class="font-bold text-gray-900">🧴 ${s.elementos}</p>
        ${s.observaciones ? `<p class="text-gray-600"><strong>Obs:</strong> ${s.observaciones}</p>` : ""}
        ${s.direccion_pastor ? `<p class="bg-blue-50 border border-blue-200 rounded-xl px-2.5 py-1.5 text-vr-blue font-semibold"><strong>👔 Dirección del Pastor:</strong> ${s.direccion_pastor} ${s.fecha_respuesta ? `(${s.fecha_respuesta})` : ""}</p>` : ""}
        ${isPastorView && est !== "ENTREGADA" ? `
          <div class="flex flex-wrap gap-1.5 pt-1">
            ${est === "PENDIENTE" ? `<button onclick="updateAseoSolicitudStatus(${s.id},'APROBADA')" class="px-3 py-1.5 rounded-xl bg-vr-blue text-white font-black text-[11px] tap-effect">✅ Aprobar / Direccionar</button>` : ""}
            <button onclick="updateAseoSolicitudStatus(${s.id},'ENTREGADA')" class="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-black text-[11px] tap-effect">📦 Marcar Entregada</button>
          </div>
        ` : ""}
      </div>
    `;
  }).join("");
}

function renderGoticasAseoSolicitudes() {
  const el = document.getElementById("goticasAseoSolicitudesList");
  if (el) el.innerHTML = renderAseoSolicitudCards(aseoSolicitudesRecords, false);
}

function renderPastorGoticasAseoPreview() {
  const el = document.getElementById("pastorGoticasAseoPreview");
  if (el) el.innerHTML = renderAseoSolicitudCards(aseoSolicitudesRecords.slice(0, 5), true);
}

// -----------------------------------------------------------------------------
// 7. TURNOS SEMANALES DE ASEO POR MINISTERIO + EQUIPOS + WHATSAPP
// -----------------------------------------------------------------------------
let editingAseoTeamMinisterio = null;
let tempAseoTeamSet = new Map(); // normName -> { nombre, telefono }

function openManageAseoTeamModal(ministerio) {
  editingAseoTeamMinisterio = ministerio;
  tempAseoTeamSet = new Map();
  (equiposAseoMap[ministerio] || []).forEach(m => {
    tempAseoTeamSet.set(normalizeText(m.nombre), { nombre: m.nombre, telefono: m.telefono || "" });
  });
  const tEl = document.getElementById("matTitle");
  if (tEl) tEl.textContent = `👥 Equipo de Aseo · ${ministerio}`;
  const sEl = document.getElementById("matSearchInput");
  if (sEl) sEl.value = "";
  renderAseoTeamPickerList();
  document.getElementById("manageAseoTeamModal").classList.remove("hidden");
}

function closeManageAseoTeamModal() {
  document.getElementById("manageAseoTeamModal").classList.add("hidden");
}

function renderAseoTeamPickerList() {
  const listEl = document.getElementById("matMembersList");
  const sumEl = document.getElementById("matSelectedSummary");
  if (!listEl) return;
  if (sumEl) sumEl.textContent = `${tempAseoTeamSet.size} miembro(s) seleccionado(s) para ${editingAseoTeamMinisterio}`;

  const q = normalizeText(document.getElementById("matSearchInput")?.value || "");
  const sorted = [...(members || [])]
    .filter(m => !q || normalizeText(m.nombre).includes(q))
    .sort((a, b) => {
      const aSel = tempAseoTeamSet.has(normalizeText(a.nombre)) ? 0 : 1;
      const bSel = tempAseoTeamSet.has(normalizeText(b.nombre)) ? 0 : 1;
      return aSel - bSel || String(a.nombre).localeCompare(String(b.nombre));
    });

  listEl.innerHTML = sorted.map(m => {
    const key = normalizeText(m.nombre);
    const checked = tempAseoTeamSet.has(key);
    const safeN = String(m.nombre || "").replace(/'/g, "\\'");
    const safeT = String(m.telefono || "").replace(/'/g, "\\'");
    return `
      <button type="button" onclick="toggleAseoTeamMember('${safeN}','${safeT}')" class="w-full text-left px-3 py-2 rounded-xl border ${checked ? "bg-emerald-50 border-emerald-400" : "bg-white border-gray-200"} flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0">
          <p class="font-black text-gray-900 truncate">${checked ? "✅ " : ""}${m.nombre}</p>
          <p class="text-[10px] text-gray-500">${m.telefono ? "📱 " + m.telefono : "Sin teléfono registrado"}</p>
        </div>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${checked ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-600"}">${checked ? "En equipo" : "+ Agregar"}</span>
      </button>
    `;
  }).join("");
}

function toggleAseoTeamMember(nombre, telefono) {
  const key = normalizeText(nombre);
  if (tempAseoTeamSet.has(key)) tempAseoTeamSet.delete(key);
  else tempAseoTeamSet.set(key, { nombre: String(nombre).toUpperCase(), telefono: telefono || "" });
  renderAseoTeamPickerList();
}

function saveAseoTeamSelection() {
  if (!editingAseoTeamMinisterio) return;
  equiposAseoMap[editingAseoTeamMinisterio] = Array.from(tempAseoTeamSet.values());
  saveEquiposAseoLocal();
  closeManageAseoTeamModal();
  renderPastorAseoModule();
  postToBackend({ action: "save_equipos_aseo", equipos: equiposAseoMap });
  alert(`✅ Equipo de aseo de ${editingAseoTeamMinisterio} guardado (${equiposAseoMap[editingAseoTeamMinisterio].length} miembros) y listo para notificaciones por WhatsApp.`);
}

function openNewTurnoAseoModal() {
  document.getElementById("formNewTurnoAseo").reset();
  document.getElementById("ntaFecha").value = getTodayDateKey();
  document.getElementById("newTurnoAseoModal").classList.remove("hidden");
}

function closeNewTurnoAseoModal() {
  document.getElementById("newTurnoAseoModal").classList.add("hidden");
}

function saveNewTurnoAseo(e) {
  e.preventDefault();
  const fecha = document.getElementById("ntaFecha").value || getTodayDateKey();
  const ministerio = document.getElementById("ntaMinisterio").value || "SERVICIO";
  const observaciones = document.getElementById("ntaObs").value.trim();
  const nextId = turnosAseoRecords.length > 0 ? Math.max(...turnosAseoRecords.map(r => Number(r.id) || 0)) + 1 : 1;
  const record = { id: nextId, fecha, ministerio, estado: "PROGRAMADO", observaciones, notificado: "" };
  turnosAseoRecords.push(record);
  saveTurnosAseoLocal();
  closeNewTurnoAseoModal();
  refreshV7UI();
  postToBackend({ action: "add_turno_aseo", record });
}

function generateNext5WeeklyTurnos() {
  const startStr = prompt("¿Desde qué fecha (sábado/día de aseo) iniciamos la rotación semanal de los 5 ministerios?\nFormato AAAA-MM-DD:", getTodayDateKey());
  if (!startStr || !/^\d{4}-\d{2}-\d{2}$/.test(startStr.trim())) return;

  const baseDate = new Date(startStr.trim() + "T12:00:00");
  let nextId = turnosAseoRecords.length > 0 ? Math.max(...turnosAseoRecords.map(r => Number(r.id) || 0)) + 1 : 1;

  ASEO_MINISTERIOS.forEach((min, idx) => {
    const dt = new Date(baseDate.getTime() + idx * 7 * 86400000);
    const iso = dt.toISOString().split("T")[0];
    const rec = { id: nextId++, fecha: iso, ministerio: min, estado: "PROGRAMADO", observaciones: "Aseo semanal programado (rotación ministerial)", notificado: "" };
    turnosAseoRecords.push(rec);
    postToBackend({ action: "add_turno_aseo", record: rec });
  });

  saveTurnosAseoLocal();
  refreshV7UI();
  alert("⚡ ¡Se generaron 5 turnos semanales (1 por semana) para Niños, Servicio, Consolidación, Alabanza y Jóvenes!");
}

function markTurnoAseoRealizado(id) {
  const rec = turnosAseoRecords.find(r => Number(r.id) === Number(id));
  if (!rec) return;
  rec.estado = rec.estado === "REALIZADO" ? "PROGRAMADO" : "REALIZADO";
  saveTurnosAseoLocal();
  refreshV7UI();
  postToBackend({ action: "update_turno_aseo", record: rec });
}

function deleteTurnoAseo(id) {
  if (!confirm("¿Eliminar este turno semanal de aseo?")) return;
  turnosAseoRecords = turnosAseoRecords.filter(r => Number(r.id) !== Number(id));
  saveTurnosAseoLocal();
  refreshV7UI();
  postToBackend({ action: "delete_turno_aseo", id: Number(id) });
}

function buildTurnoWhatsAppText(turno, personName) {
  const greeting = personName ? `Hola ${getFirstNameCapitalized(personName)}` : `Equipo de ${turno.ministerio}`;
  return `${greeting}, ¡Dios te bendiga! 🙏\n\nTe recordamos desde la Iglesia Cristiana Vidas Restauradas Tabio que esta semana corresponde el *turno de aseo del templo* al ministerio de *${turno.ministerio}*:\n📅 Fecha: *${formatDateDMY(turno.fecha)}*${turno.observaciones ? `\n📝 Nota: ${turno.observaciones}` : ""}\n\n_"Si alguno de ustedes quiere ser importante, tendrá que servir a los demás." — Mateo 20:26 (TLA)_\n¡Gracias por tu servicio con amor! 🧹✨`;
}

function copyTurnoWhatsAppMessage(id) {
  const turno = turnosAseoRecords.find(r => Number(r.id) === Number(id));
  if (!turno) return;
  const msg = buildTurnoWhatsAppText(turno, null);
  navigator.clipboard.writeText(msg).then(() => {
    alert("📋 Mensaje copiado. Ya puedes pegarlo en el grupo de WhatsApp del ministerio " + turno.ministerio + ".");
  }).catch(() => prompt("Copia este mensaje para WhatsApp:", msg));
}

function renderPastorAseoModule() {
  const solEl = document.getElementById("pastorAseoSolicitudesList");
  if (solEl) solEl.innerHTML = renderAseoSolicitudCards(aseoSolicitudesRecords, true);

  const teamsEl = document.getElementById("pastorAseoTeamsGrid");
  if (teamsEl) {
    teamsEl.innerHTML = ASEO_MINISTERIOS.map(min => {
      const team = equiposAseoMap[min] || [];
      return `
        <div class="p-3 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-black text-vr-blue">${min}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-vr-blue text-white">${team.length} miemb.</span>
          </div>
          <p class="text-[11px] text-gray-600 line-clamp-2">${team.length > 0 ? team.map(x => x.nombre).join(", ") : "Sin miembros cargados aún."}</p>
          <button type="button" onclick="openManageAseoTeamModal('${min}')" class="w-full py-1.5 rounded-xl bg-white hover:bg-blue-100 text-vr-blue font-black text-[11px] border border-blue-300 tap-effect">👥 Seleccionar Miembros</button>
        </div>
      `;
    }).join("");
  }

  const turnosEl = document.getElementById("pastorTurnosAseoList");
  if (turnosEl) {
    if (turnosAseoRecords.length === 0) {
      turnosEl.innerHTML = `<p class="text-gray-500 text-center py-4">No hay turnos programados aún. Usa <strong>"⚡ Generar 5 Semanas"</strong> o <strong>"📅 + Turno Manual"</strong>.</p>`;
    } else {
      const sorted = [...turnosAseoRecords].sort((a, b) => String(a.fecha || "").localeCompare(String(b.fecha || "")));
      turnosEl.innerHTML = sorted.map(t => {
        const team = equiposAseoMap[t.ministerio] || [];
        const done = String(t.estado || "").toUpperCase() === "REALIZADO";
        const memberLinks = team.map(m => {
          const phone = formatColombiaWhatsAppPhone(m.telefono);
          const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(buildTurnoWhatsAppText(t, m.nombre))}` : "";
          return phone
            ? `<a href="${url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#25D366] text-white font-bold text-[10px] tap-effect">💬 ${getFirstNameCapitalized(m.nombre)}</a>`
            : `<span class="inline-flex items-center px-2 py-1 rounded-lg bg-gray-100 text-gray-600 font-bold text-[10px]">${getFirstNameCapitalized(m.nombre)} (sin tel.)</span>`;
        }).join("");
        return `
          <div class="p-3 rounded-2xl ${done ? "bg-gray-50 border-gray-200" : "bg-emerald-50/60 border-emerald-200"} border space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${done ? "bg-gray-500 text-white" : "bg-teal-700 text-white"}">🧹 ${t.ministerio}</span>
                <span class="font-black text-vr-blue">📅 ${formatDateDMY(t.fecha)}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${done ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}">${done ? "✅ REALIZADO" : "⏳ PROGRAMADO"}</span>
              </div>
              <div class="flex items-center gap-1">
                <button onclick="copyTurnoWhatsAppMessage(${t.id})" class="px-2.5 py-1 rounded-lg bg-vr-blue text-white font-black text-[10px] tap-effect">📋 Copiar Grupo</button>
                <button onclick="markTurnoAseoRealizado(${t.id})" class="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-black text-[10px] tap-effect">${done ? "↩️ Reabrir" : "✅ Hecho"}</button>
                <button onclick="deleteTurnoAseo(${t.id})" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 font-black text-[10px]">🗑️</button>
              </div>
            </div>
            ${t.observaciones ? `<p class="text-gray-600">📝 ${t.observaciones}</p>` : ""}
            <div class="pt-1 border-t border-emerald-200/70">
              <p class="text-[10px] font-black uppercase text-teal-800 mb-1">Notificar por WhatsApp a los miembros de ${t.ministerio} (${team.length}):</p>
              <div class="flex flex-wrap gap-1">${memberLinks || `<span class="text-[11px] text-gray-500">Carga primero los miembros en el recuadro de arriba.</span>`}</div>
            </div>
          </div>
        `;
      }).join("");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updatePortalAccessUI();
  updatePastorV7HomeCards();
});
