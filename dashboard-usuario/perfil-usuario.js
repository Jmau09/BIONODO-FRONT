const BIONODO_CONFIG = window.BIONODO_CONFIG;

const btnBack = document.getElementById("btnBack");
const btnReload = document.getElementById("btnReload");
const btnLogout = document.getElementById("btnLogout");
const messageDiv = document.getElementById("message");

const profileTitle = document.getElementById("profileTitle");
const profileText = document.getElementById("profileText");
const heroProgressValue = document.getElementById("heroProgressValue");
const statTotalNodos = document.getElementById("statTotalNodos");
const statUnlockedNodos = document.getElementById("statUnlockedNodos");
const statPendingNodos = document.getElementById("statPendingNodos");
const statUnlockedBadges = document.getElementById("statUnlockedBadges");

const accountForm = document.getElementById("accountForm");
const accountStatusBadge = document.getElementById("accountStatusBadge");
const accountEmail = document.getElementById("accountEmail");
const accountNombre = document.getElementById("accountNombre");
const accountApellido = document.getElementById("accountApellido");
const accountTelefono = document.getElementById("accountTelefono");
const accountEdad = document.getElementById("accountEdad");
const accountPassword = document.getElementById("accountPassword");
const btnDeleteAccount = document.getElementById("btnDeleteAccount");

const nextBadgeTitle = document.getElementById("nextBadgeTitle");
const nextBadgeDescription = document.getElementById("nextBadgeDescription");
const nextBadgeFill = document.getElementById("nextBadgeFill");
const nextBadgeProgressText = document.getElementById("nextBadgeProgressText");
const recentNodeTitle = document.getElementById("recentNodeTitle");
const recentNodeText = document.getElementById("recentNodeText");
const timelineCounter = document.getElementById("timelineCounter");
const specialTimelineCounter = document.getElementById("specialTimelineCounter");
const activityCounter = document.getElementById("activityCounter");
const timelineContainer = document.getElementById("timelineContainer");
const specialTimelineContainer = document.getElementById("specialTimelineContainer");
const activityContainer = document.getElementById("activityContainer");

const USERS_API = `${BIONODO_CONFIG.api.users}/api/proyecto/usuario`;
const NODOS_API = `${BIONODO_CONFIG.api.catalogo}/api/proyecto/nodomapa`;
const INSIGNIAS_API = `${BIONODO_CONFIG.api.catalogo}/api/proyecto/insignia`;
const PROGRESS_API = `${BIONODO_CONFIG.api.progress}/api/proyecto/progreso`;
const BADGE_MILESTONES = Array.isArray(window.BIONODO_BADGE_MILESTONES)
  ? window.BIONODO_BADGE_MILESTONES
  : [];
const MILESTONE_CODES = new Set(BADGE_MILESTONES.map((badge) => badge.code));

let userEmail = null;
let usuarioActual = null;
let nodosDisponibles = [];
let nodosDesbloqueados = [];
let insigniasDesbloqueadas = [];
let insigniasCatalogo = new Map();

document.addEventListener("DOMContentLoaded", async () => {
  if (!validarSesionUsuario()) {
    return;
  }

  configurarEventos();
  await cargarPerfil();
});

function validarSesionUsuario() {
  const isLoggedIn = localStorage.getItem("isLoggedIn");
  const emailGuardado = localStorage.getItem("userEmail");

  if (isLoggedIn !== "true" || !emailGuardado) {
    BIONODO_CONFIG.navigate("login");
    return false;
  }

  userEmail = emailGuardado;
  profileTitle.textContent = `Ruta botanica de ${emailGuardado}`;
  profileText.textContent = "Aqui puedes seguir tu avance, tus insignias y la huella completa de tu recorrido por el campus.";
  accountEmail.value = emailGuardado;
  return true;
}

function configurarEventos() {
  btnBack.addEventListener("click", () => BIONODO_CONFIG.navigate("dashboardUsuario"));
  btnReload.addEventListener("click", () => cargarPerfil());
  btnLogout.addEventListener("click", () => {
    BIONODO_CONFIG.clearSession();
    BIONODO_CONFIG.navigate("login");
  });

  accountForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await actualizarCuenta();
  });

  btnDeleteAccount.addEventListener("click", async () => {
    await eliminarCuenta();
  });
}

async function cargarPerfil() {
  mostrarMensaje("");
  timelineContainer.innerHTML = `<div class="empty-state">Cargando insignias...</div>`;
  specialTimelineContainer.innerHTML = `<div class="empty-state">Cargando insignias especiales...</div>`;
  activityContainer.innerHTML = `<div class="empty-state">Cargando actividad...</div>`;

  try {
    const [usuario, nodos, resumen, desbloqueados, insigniasUsuario] = await Promise.all([
      obtenerUsuario(userEmail),
      obtenerNodos(),
      obtenerResumenProgreso(userEmail),
      obtenerNodosDesbloqueados(userEmail),
      obtenerInsigniasDesbloqueadas(userEmail)
    ]);

    const codigosInsignias = [
      ...BADGE_MILESTONES.map((badge) => badge.code),
      ...(Array.isArray(insigniasUsuario) ? insigniasUsuario.map((item) => item?.codigoInsignia) : [])
    ]
      .filter(Boolean)
      .filter((codigo, index, array) => array.indexOf(codigo) === index);

    const catalogo = await obtenerDetallesInsigniasPorCodigos(codigosInsignias);

    usuarioActual = usuario;
    nodosDisponibles = Array.isArray(nodos) ? nodos : [];
    nodosDesbloqueados = Array.isArray(desbloqueados) ? desbloqueados : [];
    insigniasDesbloqueadas = Array.isArray(insigniasUsuario) ? insigniasUsuario : [];
    insigniasCatalogo = new Map(
      (Array.isArray(catalogo) ? catalogo : [])
        .filter(Boolean)
        .map((insignia) => [insignia.codigoInsignia, insignia])
    );

    renderDatosCuenta(usuarioActual);
    renderResumen(resumen);
    renderSiguienteInsignia(resumen);
    renderActividadReciente();
    renderTimeline();
    renderInsigniasEspeciales();
    renderNodosDesbloqueados();
    mostrarMensaje("Perfil actualizado correctamente.", "success");
  } catch (error) {
    console.error("Error cargando perfil de usuario:", error);
    timelineContainer.innerHTML = `<div class="empty-state">No se pudieron cargar las insignias.</div>`;
    specialTimelineContainer.innerHTML = `<div class="empty-state">No se pudieron cargar las insignias especiales.</div>`;
    activityContainer.innerHTML = `<div class="empty-state">No se pudo cargar la actividad.</div>`;
    mostrarMensaje(error.message || "No se pudo cargar el perfil.", "error");
  }
}

async function obtenerUsuario(email) {
  const response = await fetch(`${USERS_API}/buscar/${encodeURIComponent(email)}`);

  if (!response.ok) {
    throw new Error("No se pudo consultar la informacion de tu cuenta.");
  }

  const texto = await response.text();
  if (!texto.trim()) {
    return null;
  }

  return JSON.parse(texto);
}

async function obtenerNodos() {
  const response = await fetch(`${NODOS_API}/listar`);
  if (!response.ok) {
    throw new Error("No se pudo consultar el catalogo de nodos.");
  }

  return await response.json();
}

async function obtenerResumenProgreso(emailUsuario) {
  const response = await fetch(
    `${PROGRESS_API}/usuario/${encodeURIComponent(emailUsuario)}/resumen?totalNodos=40`
  );

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data.data || null;
}

async function obtenerNodosDesbloqueados(emailUsuario) {
  const response = await fetch(
    `${PROGRESS_API}/usuario/${encodeURIComponent(emailUsuario)}/nodos`
  );

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.data || [];
}

async function obtenerInsigniasDesbloqueadas(emailUsuario) {
  const response = await fetch(
    `${PROGRESS_API}/usuario/${encodeURIComponent(emailUsuario)}/insignias`
  );

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.data || [];
}

async function obtenerDetallesInsigniasPorCodigos(codigos) {
  if (!Array.isArray(codigos) || !codigos.length) {
    return [];
  }

  const resultados = await Promise.all(
    codigos.map(async (codigo) => {
      try {
        const response = await fetch(
          `${INSIGNIAS_API}/buscar-codigo/${encodeURIComponent(codigo)}`
        );

        if (!response.ok) {
          return null;
        }

        const texto = await response.text();
        return texto.trim() ? JSON.parse(texto) : null;
      } catch (error) {
        console.error(`No se pudo consultar la insignia ${codigo}:`, error);
        return null;
      }
    })
  );

  return resultados.filter(Boolean);
}

function renderDatosCuenta(usuario) {
  accountEmail.value = usuario?.email || userEmail || "";
  accountNombre.value = usuario?.nombre || "";
  accountApellido.value = usuario?.apellido || "";
  accountTelefono.value = usuario?.telefono || "";
  accountEdad.value = usuario?.edad ?? "";
  accountPassword.value = "";

  const nombreVisible = [usuario?.nombre, usuario?.apellido]
    .filter(Boolean)
    .join(" ")
    .trim();

  profileTitle.textContent = nombreVisible
    ? `Ruta botanica de ${nombreVisible}`
    : `Ruta botanica de ${userEmail}`;
  profileText.textContent = nombreVisible
    ? `Este es el resumen del recorrido de ${nombreVisible} dentro del campus vivo de BIONODO.`
    : "Aqui puedes seguir tu avance, tus insignias y la huella completa de tu recorrido por el campus.";

  accountStatusBadge.textContent = usuario ? "Cuenta lista" : "Cuenta sin datos";
}

async function actualizarCuenta() {
  mostrarMensaje("");

  const payload = construirPayloadCuenta();
  const validacion = validarCuenta(payload);

  if (validacion) {
    mostrarMensaje(validacion, "error");
    return;
  }

  try {
    const response = await fetch(`${USERS_API}/update`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.text();

    if (!response.ok || esRespuestaDeError(data)) {
      throw new Error(data || "No se pudo actualizar la cuenta.");
    }

    mostrarMensaje(data || "Cuenta actualizada correctamente.", "success");
    accountPassword.value = "";
    await cargarPerfil();
  } catch (error) {
    console.error("Error actualizando la cuenta:", error);
    mostrarMensaje(error.message || "No se pudo actualizar la cuenta.", "error");
  }
}

async function eliminarCuenta() {
  const confirmado = window.confirm(
    "Esta accion eliminara tu cuenta. Si quieres continuar, confirma la eliminacion."
  );

  if (!confirmado) {
    return;
  }

  try {
    const response = await fetch(`${USERS_API}/eliminar/${encodeURIComponent(userEmail)}`, {
      method: "DELETE"
    });

    const data = await response.text();

    if (!response.ok || esRespuestaDeError(data)) {
      throw new Error(data || "No se pudo eliminar la cuenta.");
    }

    BIONODO_CONFIG.clearSession();
    window.alert("Tu cuenta fue eliminada correctamente.");
    BIONODO_CONFIG.navigate("login");
  } catch (error) {
    console.error("Error eliminando la cuenta:", error);
    mostrarMensaje(error.message || "No se pudo eliminar la cuenta.", "error");
  }
}

function construirPayloadCuenta() {
  return {
    email: accountEmail.value.trim(),
    nombre: accountNombre.value.trim(),
    apellido: accountApellido.value.trim(),
    telefono: accountTelefono.value.trim(),
    edad: Number(accountEdad.value),
    password: accountPassword.value.trim()
  };
}

function validarCuenta(payload) {
  if (!payload.email) {
    return "No se encontro el correo del usuario actual.";
  }

  if (!payload.nombre) {
    return "El nombre es obligatorio.";
  }

  if (!payload.apellido) {
    return "El apellido es obligatorio.";
  }

  if (!payload.telefono) {
    return "El telefono es obligatorio.";
  }

  if (!Number.isFinite(payload.edad) || payload.edad <= 0) {
    return "La edad debe ser mayor que cero.";
  }

  return "";
}

function esRespuestaDeError(texto) {
  const valor = String(texto || "").trim().toLowerCase();
  return valor.startsWith("error")
    || valor.includes(" no se pudo ")
    || valor.includes("no existe")
    || valor.includes("no exite")
    || valor.includes("no encontrado")
    || valor.includes("obligatorio")
    || valor.includes("ya existe")
    || valor.includes("incorrecta");
}

function renderResumen(resumen) {
  const totalNodos = nodosDisponibles.length || 40;
  const totalDesbloqueados =
    resumen?.totalNodosDesbloqueados ??
    resumen?.nodosDesbloqueados ??
    nodosDesbloqueados.length;
  const totalInsignias =
    resumen?.totalInsigniasDesbloqueadas ??
    resumen?.insigniasDesbloqueadas ??
    insigniasDesbloqueadas.length;
  const porcentaje =
    resumen?.porcentajeCompletado ??
    resumen?.porcentajeProgreso ??
    calcularPorcentaje(totalDesbloqueados, totalNodos);

  statTotalNodos.textContent = String(totalNodos);
  statUnlockedNodos.textContent = String(totalDesbloqueados);
  statPendingNodos.textContent = String(Math.max(totalNodos - totalDesbloqueados, 0));
  statUnlockedBadges.textContent = String(totalInsignias);
  heroProgressValue.textContent = `${Number(porcentaje || 0).toFixed(1)}%`;

  const degrees = Math.min(Math.max((Number(porcentaje || 0) / 100) * 360, 0), 360);
  document.querySelector(".ring-shell").style.background =
    `conic-gradient(#ffffff ${degrees}deg, rgba(255, 255, 255, 0.18) ${degrees}deg)`;
}

function renderSiguienteInsignia(resumen) {
  const totalDesbloqueados =
    resumen?.totalNodosDesbloqueados ??
    resumen?.nodosDesbloqueados ??
    nodosDesbloqueados.length;

  const insigniasUsuario = new Map(
    insigniasDesbloqueadas
      .filter((item) => item?.codigoInsignia)
      .map((item) => [item.codigoInsignia, item])
  );

  const siguienteMeta = BADGE_MILESTONES.find((badge) => !insigniasUsuario.has(badge.code)) || null;

  if (!siguienteMeta) {
    nextBadgeTitle.textContent = "Recorrido completo";
    nextBadgeDescription.textContent = "Ya desbloqueaste todas las insignias de BIONODO. Tu recorrido botanico esta completo.";
    nextBadgeFill.style.width = "100%";
    nextBadgeProgressText.textContent = "40 / 40 nodos";
    return;
  }

  const detalle = insigniasCatalogo.get(siguienteMeta.code);
  const faltantes = Math.max(siguienteMeta.unlockedAt - totalDesbloqueados, 0);
  const progresoMeta = Math.min((totalDesbloqueados / siguienteMeta.unlockedAt) * 100, 100);

  nextBadgeTitle.textContent = `${detalle?.nombre || siguienteMeta.name} - ${siguienteMeta.unlockedAt} nodos`;
  nextBadgeDescription.textContent = faltantes > 0
    ? `Te faltan ${faltantes} nodo${faltantes === 1 ? "" : "s"} para conseguir esta insignia.`
    : "Ya alcanzaste esta meta. Se desbloqueara cuando el progreso registre tu siguiente avance.";
  nextBadgeFill.style.width = `${progresoMeta}%`;
  nextBadgeProgressText.textContent = `${Math.min(totalDesbloqueados, siguienteMeta.unlockedAt)} / ${siguienteMeta.unlockedAt} nodos`;
}

function renderActividadReciente() {
  const recientes = [...nodosDesbloqueados]
    .sort((a, b) => new Date(b.fechaDesbloqueo || 0) - new Date(a.fechaDesbloqueo || 0));

  if (!recientes.length) {
    recentNodeTitle.textContent = "Sin actividad aun";
    recentNodeText.textContent = "Cuando desbloquees nodos, aqui veras el avance mas reciente de tu recorrido.";
    return;
  }

  const ultimo = recientes[0];
  const nodo = nodosDisponibles.find((item) => item.codigoNodo === ultimo.codigoNodo);
  recentNodeTitle.textContent = nodo?.nombreNodo || ultimo.codigoNodo || "Nodo reciente";
  recentNodeText.textContent = `Ultimo desbloqueo: ${formatearFecha(ultimo.fechaDesbloqueo)}${nodo?.nombreCientificoPlanta ? ` - ${nodo.nombreCientificoPlanta}` : ""}.`;
}

function renderTimeline() {
  const insigniasUsuario = new Map(
    insigniasDesbloqueadas
      .filter((item) => item?.codigoInsignia)
      .map((item) => [item.codigoInsignia, item])
  );

  const siguienteMeta = BADGE_MILESTONES.find((badge) => !insigniasUsuario.has(badge.code)) || null;
  timelineCounter.textContent = `${insigniasUsuario.size} de ${BADGE_MILESTONES.length}`;
  timelineContainer.innerHTML = "";

  BADGE_MILESTONES.forEach((badge) => {
    const desbloqueada = insigniasUsuario.get(badge.code);
    const esSiguiente = !desbloqueada && siguienteMeta?.code === badge.code;
    const detalle = insigniasCatalogo.get(badge.code);
    const imagen = resolverImagenInsignia(detalle, badge);
    const nombre = detalle?.nombre || badge.name;
    const descripcion = detalle?.descripcion || badge.description;

    const card = document.createElement("article");
    card.className = `timeline-card ${desbloqueada ? "unlocked" : esSiguiente ? "next" : "locked"}`;
    card.innerHTML = `
      <div class="timeline-top">
        <img src="${escapeHtml(imagen)}" alt="${escapeHtml(nombre)}">
        <span class="timeline-state ${desbloqueada ? "unlocked" : esSiguiente ? "next" : "locked"}">
          ${desbloqueada ? "Desbloqueada" : esSiguiente ? "Siguiente" : "Pendiente"}
        </span>
      </div>
      <h4>${escapeHtml(nombre)}</h4>
      <p>${escapeHtml(descripcion)}</p>
      <div class="timeline-meta">
        <span class="meta-chip">${escapeHtml(badge.code)}</span>
        <span class="meta-chip">${escapeHtml(`${badge.unlockedAt} nodos`)}</span>
      </div>
      ${desbloqueada?.fechaObtencion ? `<div class="timeline-date">Obtenida: ${escapeHtml(formatearFecha(desbloqueada.fechaObtencion))}</div>` : ""}
    `;

    timelineContainer.appendChild(card);
  });
}

function renderInsigniasEspeciales() {
  specialTimelineContainer.innerHTML = "";

  const especiales = insigniasDesbloqueadas.filter(
    (item) => item?.codigoInsignia && !MILESTONE_CODES.has(item.codigoInsignia)
  );

  specialTimelineCounter.textContent = `${especiales.length} especiales`;

  if (!especiales.length) {
    specialTimelineContainer.innerHTML = `<div class="empty-state">Todavia no tienes insignias especiales.</div>`;
    return;
  }

  especiales.forEach((insignia) => {
    const detalle = insigniasCatalogo.get(insignia.codigoInsignia);
    const badge = {
      imageFile: null
    };
    const imagen = resolverImagenInsignia(detalle, badge);
    const nombre = detalle?.nombre || insignia.codigoInsignia || "Insignia especial";
    const descripcion = detalle?.descripcion || "Insignia especial obtenida por una actividad puntual.";

    const card = document.createElement("article");
    card.className = "timeline-card unlocked";
    card.innerHTML = `
      <div class="timeline-top">
        <img src="${escapeHtml(imagen)}" alt="${escapeHtml(nombre)}">
        <span class="timeline-state unlocked">Especial</span>
      </div>
      <h4>${escapeHtml(nombre)}</h4>
      <p>${escapeHtml(descripcion)}</p>
      <div class="timeline-meta">
        <span class="meta-chip">${escapeHtml(insignia.codigoInsignia)}</span>
        <span class="meta-chip">Manual</span>
      </div>
      ${insignia?.fechaObtencion ? `<div class="timeline-date">Otorgada: ${escapeHtml(formatearFecha(insignia.fechaObtencion))}</div>` : ""}
    `;

    specialTimelineContainer.appendChild(card);
  });
}

function renderNodosDesbloqueados() {
  activityCounter.textContent = `${nodosDesbloqueados.length} nodo${nodosDesbloqueados.length === 1 ? "" : "s"}`;
  activityContainer.innerHTML = "";

  if (!nodosDesbloqueados.length) {
    activityContainer.innerHTML = `<div class="activity-empty">Todavia no has desbloqueado nodos. Explora el mapa y empieza tu recorrido.</div>`;
    return;
  }

  const lista = [...nodosDesbloqueados]
    .sort((a, b) => new Date(b.fechaDesbloqueo || 0) - new Date(a.fechaDesbloqueo || 0));

  lista.forEach((registro) => {
    const nodo = nodosDisponibles.find((item) => item.codigoNodo === registro.codigoNodo);
    const card = document.createElement("article");
    card.className = "activity-card";
    card.innerHTML = `
      <h4>${escapeHtml(nodo?.nombreNodo || registro.codigoNodo || "Nodo desbloqueado")}</h4>
      <p>${escapeHtml(nodo?.nombreCientificoPlanta || "Planta asociada pendiente")}</p>
      <div class="activity-meta">
        <span class="meta-chip">${escapeHtml(registro.codigoNodo || "Sin codigo")}</span>
        <span class="meta-chip">Desbloqueado</span>
      </div>
      <div class="activity-date">${escapeHtml(formatearFecha(registro.fechaDesbloqueo))}</div>
    `;
    activityContainer.appendChild(card);
  });
}

function resolverImagenInsignia(detalleCatalogo, badge) {
  if (detalleCatalogo?.imagenUrl) {
    if (/^\/uploads\/insignias\//i.test(detalleCatalogo.imagenUrl) && badge?.imageFile) {
      return new URL(`../assets/insignias/${badge.imageFile}`, window.location.href).href;
    }

    return /^https?:\/\//i.test(detalleCatalogo.imagenUrl)
      ? detalleCatalogo.imagenUrl
      : `${BIONODO_CONFIG.api.catalogo}${detalleCatalogo.imagenUrl}`;
  }

  if (badge?.imageFile) {
    return new URL(`../assets/insignias/${badge.imageFile}`, window.location.href).href;
  }

  return new URL("../assets/logo.png", window.location.href).href;
}

function calcularPorcentaje(parte, total) {
  if (!total) return 0;
  return (parte / total) * 100;
}

function formatearFecha(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value || "Fecha no disponible";
  }

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function mostrarMensaje(texto, tipo = "") {
  messageDiv.textContent = texto;
  messageDiv.className = tipo ? `message ${tipo}` : "message";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

