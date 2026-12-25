const MEMBERS = {
  101: { id: 101, name: "Luciano Villarreal", role: "presidencia", area: "Presidencia" },
  102: { id: 102, name: "Florencia Salguero", role: "secretaria_general", area: "Secretaría General" },
  103: { id: 103, name: "Vacante / Asuntos Estudiantiles", role: "secretario", area: "Asuntos Estudiantiles" },
  104: { id: 104, name: "Guillermo Sosa", role: "secretario", area: "Recreación y Cultura" },
  105: { id: 105, name: "Giselle Echegaray", role: "secretario", area: "Ambiente" },
  106: { id: 106, name: "Braian Boissonnet", role: "finanzas", area: "Finanzas" },
  107: { id: 107, name: "Abigail Gómez", role: "secretario", area: "Prensa y Difusión" },
  108: { id: 108, name: "Melisa Robledo", role: "secretario", area: "Actas" }
};

const KEY_LIBRO = "oasis:balances:libro";
const KEY_PUBLICADOS = "oasis:balances:publicados";
const KEY_SAE = "oasis:sae:data";
const KEY_AMB = "oasis:amb:data";
const KEY_PRENSA = "oasis:prensa:data";
const KEY_ACTAS = "oasis:actas:data";
const KEY_REC = "oasis:rec:data";
const KEY_FORMULA = "oasis:formula:data";
const KEY_OFICINA = "oasis:oficina:data";
const KEY_INICIO = "oasis:inicio:data";
const KEY_DELEGADOS = "oasis:delegados:data";
const KEY_ASAMBLEA = "oasis:asamblea:data";
const KEY_VOT_ASAMBLEA = "oasis:vot_asamblea:data";
const KEY_VOT_TEMAS = "oasis:vot_asamblea:temas";
const KEY_VOT_CD = "oasis:vot_cd:data";
const KEY_NOTICIAS = "oasis:noticias:data";
const KEY_CALENDARIO_2027 = "oasis:calendario_2027:data";
const KEY_BUZON = "oasis:buzon:items";

const SAE_EDITORS = new Set([101, 102, 103]);
const DELEGADOS_EDITORS = new Set([101, 102, 103]);
const BUZON_VIEWERS = new Set([101, 102, 103]); // Presidencia, Secretaría General y Asuntos Estudiantiles
const REC_EDITORS = new Set([101, 102, 104]);
const AMB_EDITORS = new Set([101, 102, 105]);
const PRENSA_EDITORS = new Set([101, 102, 107]);
const ACTAS_EDITORS = new Set([101, 102, 108]);
const FINANCE_EDITORS = new Set([101, 102, 106]);
const FINANCE_APPROVERS = new Set([101, 102]);
const FORMULA_EDITORS = new Set([101, 102]);
const OFICINA_EDITORS = new Set([101, 102]);
const INICIO_EDITORS = new Set([101, 102]);
const ASAMBLEA_EDITORS = new Set([101, 102]);
const VOT_ASAMBLEA_EDITORS = new Set([101, 102]);
const VOT_CD_EDITORS = new Set([101, 102]);
const NOTICIAS_EDITORS = new Set([101, 102]);
const CALENDARIO_2027_EDITORS = new Set([101, 102]);

const ALLOWED_ACTAS_GESTIONES = new Set([
  "OASIS",
  "Comisión Directiva",
  "Asamblea General",
  "Transición",
  "Sacha Huasca"
]);

const ALLOWED_BUZON_STATUS = new Set(["nuevo", "en_gestion", "resuelto", "archivado"]);

const ALLOWED_ORIGINS = new Set([
  "https://sitiowebcefta-png.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:5500"
]);

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
}

function getPinForMember(id) {
  return process.env[`PIN_CD_${id}`] || "";
}

function sanitizeUrl(raw) {
  const val = String(raw || "").trim();
  if (!val) return "";
  try {
    const u = new URL(val);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    return "";
  } catch {
    return "";
  }
}

async function redisCommand(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Faltan variables de Upstash Redis en Vercel");

  const res = await fetch(`${url}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || "Error en Upstash Redis");
  return data.result;
}

function parseList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// --- BUZÓN FTA ---
async function readBuzonItems() {
  const raw = await redisCommand(["GET", KEY_BUZON]);
  return parseList(raw);
}

async function writeBuzonItems(items) {
  await redisCommand(["SET", KEY_BUZON, JSON.stringify(items)]);
  return items;
}

function defaultSaeData() {
  return {
    convocatorias: [],
    tutorias: { status: "soon", note: "" },
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

async function readSaeData() {
  const raw = await redisCommand(["GET", KEY_SAE]);
  if (!raw) return defaultSaeData();
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      convocatorias: Array.isArray(parsed?.convocatorias) ? parsed.convocatorias : [],
      tutorias: {
        status: ["soon", "open", "closed"].includes(parsed?.tutorias?.status)
          ? parsed.tutorias.status
          : "soon",
        note: String(parsed?.tutorias?.note || "")
      },
      faqs: Array.isArray(parsed?.faqs) ? parsed.faqs : [],
      updatedBy: parsed?.updatedBy || null,
      updatedAt: parsed?.updatedAt || null
    };
  } catch {
    return defaultSaeData();
  }
}

async function writeSaeData(data, member) {
  const clean = {
    convocatorias: Array.isArray(data.convocatorias) ? data.convocatorias : [],
    tutorias: {
      status: ["soon", "open", "closed"].includes(data.tutorias?.status)
        ? data.tutorias.status
        : "soon",
      note: String(data.tutorias?.note || "").trim()
    },
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    updatedBy: member.name,
    updatedAt: new Date().toISOString()
  };
  await redisCommand(["SET", KEY_SAE, JSON.stringify(clean)]);
  return clean;
}

function defaultAmbData() {
  return {
    campanias: [],
    metricas: { puntos: "", estado: "", nota: "" },
    emprendimientos: [],
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

async function readAmbData() {
  const raw = await redisCommand(["GET", KEY_AMB]);
  if (!raw) return defaultAmbData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      campanias: Array.isArray(p?.campanias) ? p.campanias : [],
      metricas: {
        puntos: String(p?.metricas?.puntos || ""),
        estado: String(p?.metricas?.estado || ""),
        nota: String(p?.metricas?.nota || "")
      },
      emprendimientos: Array.isArray(p?.emprendimientos) ? p.emprendimientos : [],
      faqs: Array.isArray(p?.faqs) ? p.faqs : [],
      updatedBy: p?.updatedBy || null,
      updatedAt: p?.updatedAt || null
    };
  } catch {
    return defaultAmbData();
  }
}

async function writeAmbData(data, member) {
  const clean = {
    campanias: Array.isArray(data.campanias) ? data.campanias : [],
    metricas: {
      puntos: String(data.metricas?.puntos || "").trim(),
      estado: String(data.metricas?.estado || "").trim(),
      nota: String(data.metricas?.nota || "").trim()
    },
    emprendimientos: Array.isArray(data.emprendimientos) ? data.emprendimientos : [],
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    updatedBy: member.name,
    updatedAt: new Date().toISOString()
  };
  await redisCommand(["SET", KEY_AMB, JSON.stringify(clean)]);
  return clean;
}

function defaultPrensaData() {
  return {
    alerta: { active: false, tag: "", text: "", link: "" },
    avisos: [],
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

async function readPrensaData() {
  const raw = await redisCommand(["GET", KEY_PRENSA]);
  if (!raw) return defaultPrensaData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      alerta: {
        active: Boolean(p?.alerta?.active),
        tag: String(p?.alerta?.tag || ""),
        text: String(p?.alerta?.text || ""),
        link: sanitizeUrl(p?.alerta?.link)
      },
      avisos: Array.isArray(p?.avisos) ? p.avisos : [],
      faqs: Array.isArray(p?.faqs) ? p.faqs : [],
      updatedBy: p?.updatedBy || null,
      updatedAt: p?.updatedAt || null
    };
  } catch {
    return defaultPrensaData();
  }
}

async function writePrensaData(data, member) {
  const clean = {
    alerta: {
      active: Boolean(data.alerta?.active),
      tag: String(data.alerta?.tag || "").trim(),
      text: String(data.alerta?.text || "").trim(),
      link: sanitizeUrl(data.alerta?.link)
    },
    avisos: Array.isArray(data.avisos) ? data.avisos : [],
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    updatedBy: member.name,
    updatedAt: new Date().toISOString()
  };
  await redisCommand(["SET", KEY_PRENSA, JSON.stringify(clean)]);
  return clean;
}

function defaultActasData() {
  return {
    libro: { folio: "", sesionActiva: false, sesionFecha: "", sesionTemario: "" },
    actas: [],
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

async function readActasData() {
  const raw = await redisCommand(["GET", KEY_ACTAS]);
  if (!raw) return defaultActasData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      libro: {
        folio: String(p?.libro?.folio || ""),
        sesionActiva: Boolean(p?.libro?.sesionActiva),
        sesionFecha: String(p?.libro?.sesionFecha || ""),
        sesionTemario: String(p?.libro?.sesionTemario || "")
      },
      actas: Array.isArray(p?.actas) ? p.actas : [],
      faqs: Array.isArray(p?.faqs) ? p.faqs : [],
      updatedBy: p?.updatedBy || null,
      updatedAt: p?.updatedAt || null
    };
  } catch {
    return defaultActasData();
  }
}

async function writeActasData(data, member) {
  const clean = {
    libro: {
      folio: String(data.libro?.folio || "").trim(),
      sesionActiva: Boolean(data.libro?.sesionActiva),
      sesionFecha: String(data.libro?.sesionFecha || "").trim(),
      sesionTemario: String(data.libro?.sesionTemario || "").trim()
    },
    actas: Array.isArray(data.actas) ? data.actas : [],
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    updatedBy: member.name,
    updatedAt: new Date().toISOString()
  };
  await redisCommand(["SET", KEY_ACTAS, JSON.stringify(clean)]);
  return clean;
}

function defaultRecData() {
  return {
    agenda: [],
    convocatoria: { active: false, tag: "", text: "", link: "" },
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

async function readRecData() {
  const raw = await redisCommand(["GET", KEY_REC]);
  if (!raw) return defaultRecData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      agenda: Array.isArray(p?.agenda) ? p.agenda : [],
      convocatoria: {
        active: Boolean(p?.convocatoria?.active),
        tag: String(p?.convocatoria?.tag || ""),
        text: String(p?.convocatoria?.text || ""),
        link: sanitizeUrl(p?.convocatoria?.link)
      },
      faqs: Array.isArray(p?.faqs) ? p.faqs : [],
      updatedBy: p?.updatedBy || null,
      updatedAt: p?.updatedAt || null
    };
  } catch {
    return defaultRecData();
  }
}

async function writeRecData(data, member) {
  const clean = {
    agenda: Array.isArray(data.agenda) ? data.agenda : [],
    convocatoria: {
      active: Boolean(data.convocatoria?.active),
      tag: String(data.convocatoria?.tag || "").trim(),
      text: String(data.convocatoria?.text || "").trim(),
      link: sanitizeUrl(data.convocatoria?.link)
    },
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    updatedBy: member.name,
    updatedAt: new Date().toISOString()
  };
  await redisCommand(["SET", KEY_REC, JSON.stringify(clean)]);
  return clean;
}

// --- FÓRMULA EJECUTIVA ---
function defaultFormulaData() {
  return {
    resoluciones: [
      {
        id: "res-01-2026",
        title: "Resolución Conjunta N.º 01/2026",
        fecha: "25 nov 2026",
        tipo: "conjunta",
        estado: "Vigente",
        firmantes: "Luciano José Villarreal y Florencia Abigail Salguero",
        resumen: "Lineamientos Directivos y Compromisos de Gestión para las Secretarías del CEFTA.",
        texto:
          "Art. 1º y 2º: Aprueba los lineamientos de cumplimiento obligatorio para todas las Secretarías de Área bajo coordinación de Presidencia y Secretaría General.\nArt. 3º: Plan Anual de Trabajo dentro de los primeros 25 días e Informe de Avance mensual o trimestral.\nArt. 4º: Asistencia y participación puntual en reuniones de gabinete.\nArt. 5º: Remisión a Secretaría de Actas dentro de las 48 hs.\nArt. 6º: Toda compra o gasto requiere aval escrito de Presidencia o Secretaría General + autorización de Finanzas + comprobante fiscal.\nArt. 7º y 8º: Cuentas digitales, carpetas y bienes son patrimonio inalienable del CEFTA.\nArt. 9º y 10º: Seguimiento periódico de metas y conformidad de cada titular.",
        link: ""
      },
      {
        id: "res-02-2026",
        title: "Resolución Interna de Comisión Directiva N.º 02/2026",
        fecha: "09 dic 2026",
        tipo: "cd",
        estado: "Vigente",
        firmantes: "Luciano José Villarreal y Florencia Abigail Salguero",
        resumen: "Conducción transitoria de la Secretaría de Asuntos Estudiantiles a cargo de Presidencia y Secretaría General.",
        texto:
          "Art. 1º: Encomendar de manera transitoria la conducción, gestión y despacho de los asuntos correspondientes a la Secretaría de Asuntos Estudiantiles a la Presidencia y a la Secretaría General del CEFTA.\nArt. 2º: Registrar la medida en el Libro de Actas de la Comisión Directiva y comunicar por vías oficiales.\nArt. 3º: Comuníquese, publíquese y archívese.",
        link: ""
      },
      {
        id: "res-03-2026",
        title: "Resolución Conjunta N.º 03/2026",
        fecha: "09 dic 2026",
        tipo: "conjunta",
        estado: "Vigente",
        firmantes: "Luciano José Villarreal y Florencia Abigail Salguero",
        resumen: "Creación de la Subcomisión de Recreación y Cultura y designación de Coordinadora (Chiara Di Forte Reusa).",
        texto:
          "Art. 1º y 2º: Crea la Subcomisión de Recreación y Cultura (Art. 21º inc. f del Estatuto), dependiente de la Secretaría de Recreación y Cultura.\nArt. 3º: Designa a Chiara Di Forte Reusa (DNI N.º 49.687.346) como Coordinadora, sin integración como miembro electo de CD.\nArt. 4º: Vigencia hasta el fin del mandato o disposición de CD.\nArt. 5º: Protocolícese, comuníquese a autoridades de la FTA y Bienestar Estudiantil UPC.",
        link: ""
      }
    ],
    proyectos: [],
    novedades: [],
    aviso: { activo: false, texto: "", link: "" },
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeFormulaData(p) {
  const src = p && typeof p === "object" ? p : {};
  const resoluciones = Array.isArray(src.resoluciones)
    ? src.resoluciones.map((r) => ({
        id: String(r.id || "").trim(),
        title: String(r.title || "").trim(),
        fecha: String(r.fecha || "").trim(),
        tipo: r.tipo === "cd" ? "cd" : "conjunta",
        estado: ["Vigente", "Modificada", "Derogada"].includes(r.estado) ? r.estado : "Vigente",
        firmantes: String(r.firmantes || "").trim(),
        resumen: String(r.resumen || "").trim(),
        texto: String(r.texto || "").trim(),
        link: sanitizeUrl(r.link)
      }))
    : defaultFormulaData().resoluciones;

  const proyectos = Array.isArray(src.proyectos)
    ? src.proyectos.map((x) => ({
        id: String(x.id || "").trim(),
        title: String(x.title || "").trim(),
        estado: ["En idea", "En curso", "Finalizado"].includes(x.estado) ? x.estado : "En curso",
        area: String(x.area || "").trim(),
        desc: String(x.desc || "").trim(),
        link: sanitizeUrl(x.link)
      }))
    : [];

  const novedades = Array.isArray(src.novedades)
    ? src.novedades.map((n) => ({
        id: String(n.id || "").trim(),
        title: String(n.title || "").trim(),
        fecha: String(n.fecha || "").trim(),
        categoria: ["Comunicado", "Reunión", "Convocatoria", "Urgente"].includes(n.categoria)
          ? n.categoria
          : "Comunicado",
        texto: String(n.texto || "").trim(),
        link: sanitizeUrl(n.link),
        destacada: Boolean(n.destacada)
      }))
    : [];

  const av = src.aviso && typeof src.aviso === "object" ? src.aviso : {};
  const aviso = {
    activo: Boolean(av.activo),
    texto: String(av.texto || "").trim(),
    link: sanitizeUrl(av.link)
  };

  return {
    resoluciones,
    proyectos,
    novedades,
    aviso,
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readFormulaData() {
  const raw = await redisCommand(["GET", KEY_FORMULA]);
  if (!raw) return defaultFormulaData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeFormulaData(p);
  } catch {
    return defaultFormulaData();
  }
}

async function writeFormulaData(data, member) {
  const clean = normalizeFormulaData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_FORMULA, JSON.stringify(clean)]);
  return clean;
}

// --- OFICINA ---
function defaultOficinaData() {
  return {
    statusMode: "soon",
    gridTitle: "Grilla de guardias en definición",
    gridDesc:
      "La Comisión Directiva de la Gestión OASIS aún no definió los turnos fijos de oficina porque todavía restan acordar criterios internos y confirmar los horarios de cursada del próximo ciclo lectivo. Cuando quede aprobada la cobertura por secretaría, se publicará aquí.",
    locationText:
      "Debajo de las escaleras, en la esquina interior de la FTA (Av. Ramón J. Cárcano 3590, Campus Norte).",
    locationNote:
      "Mientras se define la grilla del ciclo lectivo 2027, las consultas se canalizan por medios digitales.",
    buzonUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSe6iarC892ExKG3YONW9O1UDRPwMLbv7kABK_Sl83uEDyHZ3Q/viewform?usp=header",
    calendarUrl: "/calendario-2027",
    notice: { active: false, text: "", link: "" },
    shifts: [],
    tramites: [
      { id: "tr-1", title: "Biblioteca y materiales", desc: "Retiro, devolución y donación de apuntes impresos, libros, uniformes y calculadoras.", req: "" },
      { id: "tr-2", title: "Asesoramiento estudiantil", desc: "Dudas sobre inscripciones, correlatividades, Boleto Educativo Cordobés y becas.", req: "" },
      { id: "tr-3", title: "Reclamos y propuestas", desc: "Recepción de inquietudes edilicias o académicas para elevar ante las autoridades de la FTA.", req: "" },
      { id: "tr-4", title: "Actividades y cultura", desc: "Información sobre eventos, jornadas, salidas, recreación y proyectos del Centro.", req: "" }
    ],
    exceptions: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeOficinaData(p) {
  const def = defaultOficinaData();
  const src = p && typeof p === "object" ? p : {};
  const validDays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
  const validModes = ["soon", "recess", "active", "special"];

  const shifts = Array.isArray(src.shifts)
    ? src.shifts
        .map((s) => ({
          id: String(s.id || `sh-${Date.now()}`).trim(),
          day: validDays.includes(s.day) ? s.day : "Lunes",
          time: String(s.time || "").trim(),
          area: String(s.area || "").trim(),
          note: String(s.note || "").trim()
        }))
        .filter((s) => s.time && s.area)
    : [];

  const tramites = Array.isArray(src.tramites) && src.tramites.length
    ? src.tramites
        .map((t) => ({
          id: String(t.id || `tr-${Date.now()}`).trim(),
          title: String(t.title || "").trim(),
          desc: String(t.desc || "").trim(),
          req: String(t.req || "").trim()
        }))
        .filter((t) => t.title && t.desc)
    : def.tramites;

  const exceptions = Array.isArray(src.exceptions)
    ? src.exceptions
        .map((ex) => ({
          id: String(ex.id || `ex-${Date.now()}`).trim(),
          date: String(ex.date || "").trim(),
          reason: String(ex.reason || "").trim()
        }))
        .filter((ex) => ex.date && ex.reason)
    : [];

  const n = src.notice && typeof src.notice === "object" ? src.notice : {};
  return {
    statusMode: validModes.includes(src.statusMode) ? src.statusMode : def.statusMode,
    gridTitle: String(src.gridTitle ?? def.gridTitle).trim(),
    gridDesc: String(src.gridDesc ?? def.gridDesc).trim(),
    locationText: String(src.locationText ?? def.locationText).trim(),
    locationNote: String(src.locationNote ?? def.locationNote).trim(),
    buzonUrl: sanitizeUrl(src.buzonUrl) || def.buzonUrl,
    calendarUrl: String(src.calendarUrl || def.calendarUrl).trim(),
    notice: {
      active: Boolean(n.active),
      text: String(n.text || "").trim(),
      link: sanitizeUrl(n.link)
    },
    shifts,
    tramites,
    exceptions,
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readOficinaData() {
  const raw = await redisCommand(["GET", KEY_OFICINA]);
  if (!raw) return defaultOficinaData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeOficinaData(p);
  } catch {
    return defaultOficinaData();
  }
}

async function writeOficinaData(data, member) {
  const clean = normalizeOficinaData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_OFICINA, JSON.stringify(clean)]);
  return clean;
}

// --- INICIO ---
function defaultInicioData() {
  return {
    badge: "CEFTA • Gestión OASIS 2026-2027",
    lead: "Portal oficial para canalizar reclamos en el Buzón FTA, descargar apuntes, consultar becas y acceder a la rendición de cuentas del gremio.",
    officeMode: "auto",
    alert: { active: false, tag: "Aviso", text: "", link: "" },
    feria: {
      title: "Feria de Emprendedores y Turismo Sustentable",
      desc: "Espacio ferial en los patios y pasillos de la facultad para que los estudiantes trabajadores expongan y vendan sus productos de gastronomía artesanal, diseño sustentable, indumentaria y servicios turísticos.",
      link: "https://docs.google.com/forms/d/e/1FAIpQLScTDR-USBSXz-S-MrihssZz3CT7DfGq4O-4hqSSpUF2BCBw6Q/viewform?usp=publish-editor",
      sideTitle: "Próxima edición en la FTA",
      sideText: "Convocatoria abierta para estudiantes de todas las carreras de la FTA. Asignación ordenada de tablones coordinada por las secretarías de Ambiente y Recreación.",
      place: "Patio central y pasillos de la FTA."
    },
    delegates: [],
    contact: {
      campus: "Av. Cárcano 3590, Bº Chateau Carreras (debajo de las escaleras).",
      sede: "Av. Pablo Ricchieri 1955. Teléfono: (0351) 4430362.",
      whatsapp: "https://wa.me/message/JJN66WZN6Y5NL1",
      channel: "https://whatsapp.com/channel/0029VbDsi8u3gvWgDqp1640f",
      instagram: "https://www.instagram.com/ce.oasis.fta?dlrf=M2I1eHdtYXcwN2J3",
      estatuto: "https://drive.google.com/file/d/1bw9AnISU8pPgtxGnBOlxstrMBijb85dJ/view"
    },
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeInicioData(p) {
  const def = defaultInicioData();
  const src = p && typeof p === "object" ? p : {};
  const validModes = ["auto", "soon", "recess", "open", "closed"];
  const al = src.alert && typeof src.alert === "object" ? src.alert : {};
  const fe = src.feria && typeof src.feria === "object" ? src.feria : {};
  const co = src.contact && typeof src.contact === "object" ? src.contact : {};

  return {
    badge: String(src.badge ?? def.badge).trim(),
    lead: String(src.lead ?? def.lead).trim(),
    officeMode: validModes.includes(src.officeMode) ? src.officeMode : "auto",
    alert: {
      active: Boolean(al.active),
      tag: String(al.tag || "Aviso").trim(),
      text: String(al.text || "").trim(),
      link: sanitizeUrl(al.link)
    },
    feria: {
      title: String(fe.title ?? def.feria.title).trim(),
      desc: String(fe.desc ?? def.feria.desc).trim(),
      link: sanitizeUrl(fe.link) || def.feria.link,
      sideTitle: String(fe.sideTitle ?? def.feria.sideTitle).trim(),
      sideText: String(fe.sideText ?? def.feria.sideText).trim(),
      place: String(fe.place ?? def.feria.place).trim()
    },
    delegates: Array.isArray(src.delegates)
      ? src.delegates.map((d) => ({
          id: String(d.id || "").trim(),
          name: String(d.name || "").trim(),
          years: String(d.years || "").trim(),
          status: String(d.status || "").trim(),
          active: Boolean(d.active),
          detail: String(d.detail || "").trim(),
          levels: Array.isArray(d.levels)
            ? d.levels.slice(0, 3).map((lv) => ({
                label: String(lv?.label || "").trim(),
                turno: String(lv?.turno || "").trim(),
                titular: String(lv?.titular || "").trim(),
                suplente: String(lv?.suplente || "").trim()
              }))
            : []
        }))
      : [],
    contact: {
      campus: String(co.campus ?? def.contact.campus).trim(),
      sede: String(co.sede ?? def.contact.sede).trim(),
      whatsapp: sanitizeUrl(co.whatsapp) || def.contact.whatsapp,
      channel: sanitizeUrl(co.channel) || def.contact.channel,
      instagram: sanitizeUrl(co.instagram) || def.contact.instagram,
      estatuto: sanitizeUrl(co.estatuto) || def.contact.estatuto
    },
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readInicioData() {
  const raw = await redisCommand(["GET", KEY_INICIO]);
  if (!raw) return defaultInicioData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeInicioData(p);
  } catch {
    return defaultInicioData();
  }
}

async function writeInicioData(data, member) {
  const clean = normalizeInicioData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_INICIO, JSON.stringify(clean)]);
  return clean;
}

// --- DELEGADOS ---
function defaultDelegadosData() {
  return {
    plenaria: { active: false, text: "", link: "" },
    elecciones: {
      status: "proximamente",
      title: "Convocatoria a elección de delegados/as",
      desc1: "Las elecciones de delegados/as se realizan próximamente al inicio del ciclo lectivo, coordinadas por la Secretaría de Asuntos Estudiantiles y la Secretaría General en las aulas de la FTA.",
      desc2: "La votación es directa y secreta entre estudiantes regulares de cada curso. Quienes resulten electos asumen el compromiso de asistir a las plenarias y defender los reclamos de su comisión.",
      link: "https://docs.google.com/forms/d/e/1FAIpQLSe6iarC892ExKG3YONW9O1UDRPwMLbv7kABK_Sl83uEDyHZ3Q/viewform?usp=header",
      steps: [
        "Apertura de padrones y difusión de requisitos estatutarios en aulas.",
        "Postulación voluntaria de estudiantes titulares y suplentes.",
        "Votación de aula coordinada por integrantes de la conducción.",
        "Firma del acta de proclamación y entrega de credenciales gremiales."
      ]
    },
    padron: [],
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeDelegadosData(p) {
  const def = defaultDelegadosData();
  const src = p && typeof p === "object" ? p : {};
  const pl = src.plenaria && typeof src.plenaria === "object" ? src.plenaria : {};
  const el = src.elecciones && typeof src.elecciones === "object" ? src.elecciones : {};
  const validStatus = ["proximamente", "abierta", "votacion", "vigente"];

  return {
    plenaria: {
      active: Boolean(pl.active),
      text: String(pl.text || "").trim(),
      link: sanitizeUrl(pl.link)
    },
    elecciones: {
      status: validStatus.includes(el.status) ? el.status : "proximamente",
      title: String(el.title ?? def.elecciones.title).trim(),
      desc1: String(el.desc1 ?? def.elecciones.desc1).trim(),
      desc2: String(el.desc2 ?? def.elecciones.desc2).trim(),
      link: sanitizeUrl(el.link) || def.elecciones.link,
      steps: Array.isArray(el.steps) && el.steps.length
        ? el.steps.map((s) => String(s || "").trim()).filter(Boolean)
        : def.elecciones.steps
    },
    padron: Array.isArray(src.padron)
      ? src.padron
          .map((d) => ({
            career: String(d?.career || "").trim(),
            comision: String(d?.comision || "").trim(),
            turno: String(d?.turno || "Mañana").trim(),
            titular: String(d?.titular || "").trim(),
            suplente: String(d?.suplente || "").trim()
          }))
          .filter((d) => d.career || d.comision || d.titular || d.suplente)
      : [],
    faqs: Array.isArray(src.faqs)
      ? src.faqs
          .map((f) => ({
            q: String(f?.q || "").trim(),
            a: String(f?.a || "").trim()
          }))
          .filter((f) => f.q && f.a)
      : [],
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readDelegadosData() {
  const raw = await redisCommand(["GET", KEY_DELEGADOS]);
  if (!raw) return defaultDelegadosData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeDelegadosData(p);
  } catch {
    return defaultDelegadosData();
  }
}

async function writeDelegadosData(data, member) {
  const clean = normalizeDelegadosData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_DELEGADOS, JSON.stringify(clean)]);
  return clean;
}

// --- ASAMBLEA GENERAL ---
function defaultAsambleaData() {
  return {
    alert: { active: false, text: "", link: "" },
    status: "normal",
    cardTitle: "Sesiones y votaciones",
    cardDesc: "Seguí el debate y accedé al tablero de votaciones de Asambleas Generales cuando haya sesión activa.",
    cardMeta: "",
    voteUrl: "https://sitiowebcefta-png.github.io/sitio-web-oasis-cefta/votaciones-asambleas-generales.html",
    agenda: [],
    faqs: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeAsambleaData(p) {
  const def = defaultAsambleaData();
  const src = p && typeof p === "object" ? p : {};
  const al = src.alert && typeof src.alert === "object" ? src.alert : {};
  const validStatus = ["normal", "proxima", "live", "paused"];

  return {
    alert: {
      active: Boolean(al.active),
      text: String(al.text || "").trim(),
      link: sanitizeUrl(al.link)
    },
    status: validStatus.includes(src.status) ? src.status : "normal",
    cardTitle: String(src.cardTitle ?? def.cardTitle).trim(),
    cardDesc: String(src.cardDesc ?? def.cardDesc).trim(),
    cardMeta: String(src.cardMeta || "").trim(),
    voteUrl: sanitizeUrl(src.voteUrl) || def.voteUrl,
    agenda: Array.isArray(src.agenda)
      ? src.agenda
          .map((it) => ({
            title: String(it?.title || "").trim(),
            desc: String(it?.desc || "").trim()
          }))
          .filter((it) => it.title)
      : [],
    faqs: Array.isArray(src.faqs)
      ? src.faqs
          .map((f) => ({
            q: String(f?.q || "").trim(),
            a: String(f?.a || "").trim()
          }))
          .filter((f) => f.q && f.a)
      : [],
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readAsambleaData() {
  const raw = await redisCommand(["GET", KEY_ASAMBLEA]);
  if (!raw) return defaultAsambleaData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeAsambleaData(p);
  } catch {
    return defaultAsambleaData();
  }
}

async function writeAsambleaData(data, member) {
  const clean = normalizeAsambleaData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_ASAMBLEA, JSON.stringify(clean)]);
  return clean;
}

// --- VOTACIONES ASAMBLEAS GENERALES ---
function defaultVotAsambleaData() {
  return {
    badge: "OASIS • Asamblea general en vivo",
    statusBanner: {
      active: true,
      pill: "Próximamente",
      title: "Aún no se realizaron Asambleas Generales en esta gestión",
      desc: "Cuando se convoque la primera Asamblea General, aquí se publicarán su orden del día, los temas a tratar y lo aprobado."
    },
    aprobado: [],
    orden: [],
    temas: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeVotCards(arr) {
  return Array.isArray(arr)
    ? arr
        .map((c) => ({
          id: String(c?.id || `va-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim(),
          tag: String(c?.tag || "Oficial").trim(),
          title: String(c?.title || "").trim(),
          text: String(c?.text || "").trim(),
          link: sanitizeUrl(c?.link)
        }))
        .filter((c) => c.title && c.text)
    : [];
}

function normalizeVotAsambleaData(p) {
  const def = defaultVotAsambleaData();
  const src = p && typeof p === "object" ? p : {};
  const sb = src.statusBanner && typeof src.statusBanner === "object" ? src.statusBanner : {};

  return {
    badge: String(src.badge ?? def.badge).trim(),
    statusBanner: {
      active: sb.active !== false,
      pill: String(sb.pill ?? def.statusBanner.pill).trim(),
      title: String(sb.title ?? def.statusBanner.title).trim(),
      desc: String(sb.desc ?? def.statusBanner.desc).trim()
    },
    aprobado: normalizeVotCards(src.aprobado),
    orden: normalizeVotCards(src.orden),
    temas: normalizeVotCards(src.temas),
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readVotAsambleaData() {
  const raw = await redisCommand(["GET", KEY_VOT_ASAMBLEA]);
  if (!raw) return defaultVotAsambleaData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeVotAsambleaData(p);
  } catch {
    return defaultVotAsambleaData();
  }
}

async function writeVotAsambleaData(data, member) {
  const clean = normalizeVotAsambleaData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_VOT_ASAMBLEA, JSON.stringify(clean)]);
  return clean;
}

async function readVotTemas() {
  const raw = await redisCommand(["GET", KEY_VOT_TEMAS]);
  return parseList(raw);
}

async function writeVotTemas(items) {
  await redisCommand(["SET", KEY_VOT_TEMAS, JSON.stringify(items)]);
  return items;
}

// --- VOTACIONES COMISIÓN DIRECTIVA ---
function defaultVotCdData() {
  return {
    badge: "OASIS • Comisión directiva en vivo",
    statusBanner: {
      active: true,
      pill: "3 sesiones publicadas",
      title: "Actas y votaciones oficiales disponibles",
      desc: "Consultá las resoluciones, votaciones nominales, capturas oficiales y órdenes del día de las sesiones del 24/11, 25–26/11 y 22/12 de 2026. Próxima sesión ordinaria: miércoles 3 de febrero de 2027 (virtual)."
    },
    aprobado: [],
    orden: [],
    temas: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeVotCdCards(arr) {
  return Array.isArray(arr)
    ? arr
        .map((c) => ({
          id: String(c?.id || `vcd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim(),
          tag: String(c?.tag || "Oficial").trim(),
          title: String(c?.title || "").trim(),
          meta: String(c?.meta || "").trim(),
          text: String(c?.text || "").trim(),
          link: sanitizeUrl(c?.link)
        }))
        .filter((c) => c.title && c.text)
    : [];
}

function normalizeVotCdData(p) {
  const def = defaultVotCdData();
  const src = p && typeof p === "object" ? p : {};
  const sb = src.statusBanner && typeof src.statusBanner === "object" ? src.statusBanner : {};

  return {
    badge: String(src.badge ?? def.badge).trim(),
    statusBanner: {
      active: sb.active !== false,
      pill: String(sb.pill ?? def.statusBanner.pill).trim(),
      title: String(sb.title ?? def.statusBanner.title).trim(),
      desc: String(sb.desc ?? def.statusBanner.desc).trim()
    },
    aprobado: normalizeVotCdCards(src.aprobado),
    orden: normalizeVotCdCards(src.orden),
    temas: normalizeVotCdCards(src.temas),
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readVotCdData() {
  const raw = await redisCommand(["GET", KEY_VOT_CD]);
  if (!raw) return defaultVotCdData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeVotCdData(p);
  } catch {
    return defaultVotCdData();
  }
}

async function writeVotCdData(data, member) {
  const clean = normalizeVotCdData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_VOT_CD, JSON.stringify(clean)]);
  return clean;
}

// --- NOTICIAS Y NOVEDADES ---
function defaultNoticiasData() {
  return {
    items: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeNoticiasData(p) {
  const src = p && typeof p === "object" ? p : {};
  const list = Array.isArray(src.items)
    ? src.items
        .map((n) => ({
          id: String(n?.id || `not-${Date.now()}`).trim(),
          title: String(n?.title || "").trim(),
          date: String(n?.date || "").trim(),
          category: String(n?.category || "Comunicado").trim(),
          summary: String(n?.summary || "").trim(),
          body: String(n?.body || "").trim(),
          link: sanitizeUrl(n?.link),
          pinned: Boolean(n?.pinned)
        }))
        .filter((n) => n.title)
    : [];

  return {
    items: list,
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readNoticiasData() {
  const raw = await redisCommand(["GET", KEY_NOTICIAS]);
  if (!raw) return defaultNoticiasData();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeNoticiasData(p);
  } catch {
    return defaultNoticiasData();
  }
}

async function writeNoticiasData(data, member) {
  const clean = normalizeNoticiasData(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_NOTICIAS, JSON.stringify(clean)]);
  return clean;
}

// --- CALENDARIO 2027 ---
function defaultCalendario2027Data() {
  return {
    badge: "OASIS • Agenda FTA + CEFTA 2027",
    title: "Calendario 2027: Facultad y Centro",
    desc: "Agenda integrada con el cronograma oficial de la FTA (Res. Decanal N.º 225/2026) y las actividades del Centro de Estudiantes: eventos culturales, talleres, jornadas de ambiente, novedades, asambleas y sesiones de Comisión Directiva.",
    bannerVisible: true,
    bannerTitle: "Agenda del Centro de Estudiantes (Gestión OASIS) — En línea",
    bannerDesc: "Las fechas de jornadas ambientales, ciclos culturales, talleres, novedades, Asambleas Generales y sesiones de Comisión Directiva se actualizan en tiempo real.",
    autoSort: true,
    hideBase: { centro: false, fta: false, cieu: false },
    hiddenKeys: [],
    overrides: {},
    centro: [],
    fta: [],
    cieu: [],
    updatedBy: null,
    updatedAt: null
  };
}

function normalizeCalEvents(arr) {
  return Array.isArray(arr)
    ? arr
        .map((ev) => ({
          id: String(ev?.id || `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim(),
          month: String(ev?.month || "Próximamente").trim(),
          date: String(ev?.date || "").trim(),
          cat: String(ev?.cat || "cultura").trim(),
          title: String(ev?.title || "").trim(),
          note: String(ev?.note || "").trim(),
          link: sanitizeUrl(ev?.link)
        }))
        .filter((ev) => ev.date && ev.title)
    : [];
}

function normalizeCalOverrides(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [key, val] of Object.entries(src)) {
    const cleanKey = String(key || "").trim();
    if (!cleanKey || !val || typeof val !== "object") continue;
    const date = String(val.date || "").trim();
    const title = String(val.title || "").trim();
    if (!date || !title) continue;
    out[cleanKey] = {
      month: String(val.month || "Próximamente").trim(),
      date,
      cat: String(val.cat || "tramite").trim(),
      title,
      note: String(val.note || "").trim(),
      link: sanitizeUrl(val.link)
    };
  }
  return out;
}

function normalizeCalendario2027Data(p) {
  const def = defaultCalendario2027Data();
  const src = p && typeof p === "object" ? p : {};
  const hb = src.hideBase && typeof src.hideBase === "object" ? src.hideBase : {};

  return {
    badge: String(src.badge ?? def.badge).trim(),
    title: String(src.title ?? def.title).trim(),
    desc: String(src.desc ?? def.desc).trim(),
    bannerVisible: src.bannerVisible !== false,
    bannerTitle: String(src.bannerTitle ?? def.bannerTitle).trim(),
    bannerDesc: String(src.bannerDesc ?? def.bannerDesc).trim(),
    autoSort: src.autoSort !== false,
    hideBase: {
      centro: Boolean(hb.centro),
      fta: Boolean(hb.fta),
      cieu: Boolean(hb.cieu)
    },
    hiddenKeys: Array.isArray(src.hiddenKeys)
      ? Array.from(new Set(src.hiddenKeys.map((k) => String(k || "").trim()).filter(Boolean)))
      : [],
    overrides: normalizeCalOverrides(src.overrides),
    centro: normalizeCalEvents(src.centro),
    fta: normalizeCalEvents(src.fta),
    cieu: normalizeCalEvents(src.cieu),
    updatedBy: src.updatedBy || null,
    updatedAt: src.updatedAt || null
  };
}

async function readCalendario2027Data() {
  const raw = await redisCommand(["GET", KEY_CALENDARIO_2027]);
  if (!raw) return defaultCalendario2027Data();
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    return normalizeCalendario2027Data(p);
  } catch {
    return defaultCalendario2027Data();
  }
}

async function writeCalendario2027Data(data, member) {
  const clean = normalizeCalendario2027Data(data);
  clean.updatedBy = member.name;
  clean.updatedAt = new Date().toISOString();
  await redisCommand(["SET", KEY_CALENDARIO_2027, JSON.stringify(clean)]);
  return clean;
}

async function readLibro() {
  const raw = await redisCommand(["GET", KEY_LIBRO]);
  const items = parseList(raw);
  if (items.length > 0) return items;
  const pubRaw = await redisCommand(["GET", KEY_PUBLICADOS]);
  return parseList(pubRaw);
}

async function writeLibroAndPublicados(items) {
  const publicados = items.filter((x) => x.status === "APROBADO");
  await redisCommand(["SET", KEY_LIBRO, JSON.stringify(items)]);
  await redisCommand(["SET", KEY_PUBLICADOS, JSON.stringify(publicados)]);
  return publicados;
}

function authenticate(body) {
  const memberId = Number(body?.memberId);
  const pin = String(body?.pin || "").trim();
  const member = MEMBERS[memberId];
  if (!member || !pin || pin !== getPinForMember(memberId)) return null;
  return member;
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    if (req.method === "GET") {
      const moduleName = String(req.query?.module || "").trim().toLowerCase();
      if (moduleName === "sae") return res.status(200).json({ ok: true, data: await readSaeData(), serverTime: Date.now() });
      if (moduleName === "amb") return res.status(200).json({ ok: true, data: await readAmbData(), serverTime: Date.now() });
      if (moduleName === "prensa") return res.status(200).json({ ok: true, data: await readPrensaData(), serverTime: Date.now() });
      if (moduleName === "actas") return res.status(200).json({ ok: true, data: await readActasData(), serverTime: Date.now() });
      if (moduleName === "rec") return res.status(200).json({ ok: true, data: await readRecData(), serverTime: Date.now() });
      if (moduleName === "formula") return res.status(200).json({ ok: true, data: await readFormulaData(), serverTime: Date.now() });
      if (moduleName === "oficina") return res.status(200).json({ ok: true, data: await readOficinaData(), serverTime: Date.now() });
      if (moduleName === "inicio") return res.status(200).json({ ok: true, data: await readInicioData(), serverTime: Date.now() });
      if (moduleName === "delegados") return res.status(200).json({ ok: true, data: await readDelegadosData(), serverTime: Date.now() });
      if (moduleName === "asamblea") return res.status(200).json({ ok: true, data: await readAsambleaData(), serverTime: Date.now() });
      if (moduleName === "vot_asamblea") return res.status(200).json({ ok: true, data: await readVotAsambleaData(), serverTime: Date.now() });
      if (moduleName === "vot_cd") return res.status(200).json({ ok: true, data: await readVotCdData(), serverTime: Date.now() });
      if (moduleName === "noticias") return res.status(200).json({ ok: true, data: await readNoticiasData(), serverTime: Date.now() });
      if (moduleName === "calendario_2027") return res.status(200).json({ ok: true, data: await readCalendario2027Data(), serverTime: Date.now() });
      const raw = await redisCommand(["GET", KEY_PUBLICADOS]);
      return res.status(200).json({ ok: true, publicados: parseList(raw) });
    }

    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "Método no permitido" });
    }

    let body = {};
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    } catch {
      return res.status(400).json({ ok: false, error: "JSON inválido" });
    }

    const action = String(body.action || "").trim();

    if (action === "list_balances") {
      const items = await readLibro();
      const member = authenticate(body);
      const isStaff = member && FINANCE_EDITORS.has(Number(member.id));
      const visible = isStaff ? items : items.filter((x) => x.status === "APROBADO");
      return res.status(200).json({ ok: true, items: visible, serverTime: Date.now() });
    }

    // --- BUZÓN PÚBLICO: PROPONER TEMA A DEBATIR (SIN PIN) ---
    if (action === "submit_vot_tema") {
      const src = body.tema || {};
      const title = String(src.title || "").trim();
      const desc = String(src.desc || "").trim();
      if (!title || !desc) {
        return res.status(400).json({ ok: false, error: "Completá el título y el fundamento del tema." });
      }
      const list = await readVotTemas();
      const item = {
        id: `tema-${Date.now()}`,
        title: title.slice(0, 140),
        desc: desc.slice(0, 1500),
        author: String(src.author || "Anónimo").trim().slice(0, 80),
        career: String(src.career || "").trim().slice(0, 80),
        contact: String(src.contact || "").trim().slice(0, 120),
        status: "Pendiente",
        createdAt: new Date().toISOString()
      };
      list.unshift(item);
      await writeVotTemas(list);
      return res.status(200).json({ ok: true, item });
    }

    // --- BUZÓN FTA PÚBLICO: ENVIAR RECLAMO/CONSULTA (SIN PIN) ---
    if (action === "submit_buzon") {
      const src = body.entry || {};
      const message = String(src.message || "").trim();
      const category = String(src.category || "General").trim().slice(0, 60);
      const mode = src.mode === "anon" ? "anon" : "identified";

      if (!message || message.length < 10) {
        return res.status(400).json({ ok: false, error: "Escribí un mensaje de al menos 10 caracteres." });
      }

      const list = await readBuzonItems();
      const code = `FTA-${Date.now().toString(36).toUpperCase().slice(-5)}`;
      const item = {
        id: `bz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        mode,
        category,
        subject: String(src.subject || category).trim().slice(0, 120),
        message: message.slice(0, 3000),
        name: mode === "anon" ? "Anónimo" : String(src.name || "").trim().slice(0, 100),
        email: mode === "anon" ? "" : String(src.email || "").trim().slice(0, 120),
        career: mode === "anon" ? "" : String(src.career || "").trim().slice(0, 80),
        status: "nuevo",
        internalNote: "",
        assignedTo: "",
        createdAt: new Date().toISOString(),
        updatedAt: null,
        updatedBy: null
      };

      list.unshift(item);
      await writeBuzonItems(list.slice(0, 500));
      return res.status(200).json({
        ok: true,
        code,
        item: { id: item.id, code, status: item.status, createdAt: item.createdAt }
      });
    }

    const member = authenticate(body);
    if (!member) {
      return res.status(401).json({ ok: false, error: "PIN o perfil incorrecto" });
    }

    if (action === "login") {
      return res.status(200).json({ ok: true, member });
    }

    // --- BUZÓN FTA: BANDEJA COMPARTIDA (SOLO 101, 102, 103) ---
    if (action === "list_buzon") {
      if (!BUZON_VIEWERS.has(Number(member.id))) {
        return res.status(403).json({
          ok: false,
          error: "Solo Presidencia, Secretaría General o Asuntos Estudiantiles pueden ver el Buzón FTA."
        });
      }
      const items = await readBuzonItems();
      return res.status(200).json({ ok: true, items, serverTime: Date.now() });
    }

    if (action === "update_buzon") {
      if (!BUZON_VIEWERS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Sin permisos para actualizar el Buzón FTA." });
      }
      const id = String(body.id || "").trim();
      const list = await readBuzonItems();
      const idx = list.findIndex((x) => String(x.id) === id);
      if (idx < 0) return res.status(404).json({ ok: false, error: "Envío no encontrado." });

      if (body.status && ALLOWED_BUZON_STATUS.has(body.status)) {
        list[idx].status = body.status;
      }
      if (typeof body.internalNote === "string") {
        list[idx].internalNote = body.internalNote.trim().slice(0, 1000);
      }
      if (typeof body.assignedTo === "string") {
        list[idx].assignedTo = body.assignedTo.trim().slice(0, 80);
      }
      list[idx].updatedBy = member.name;
      list[idx].updatedAt = new Date().toISOString();

      await writeBuzonItems(list);
      return res.status(200).json({ ok: true, item: list[idx] });
    }

    if (action === "delete_buzon") {
      if (!BUZON_VIEWERS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Sin permisos para eliminar envíos del Buzón FTA." });
      }
      const id = String(body.id || "").trim();
      const list = await readBuzonItems();
      const filtered = list.filter((x) => String(x.id) !== id);
      if (filtered.length === list.length) {
        return res.status(404).json({ ok: false, error: "Envío no encontrado." });
      }
      await writeBuzonItems(filtered);
      return res.status(200).json({ ok: true });
    }

    // --- CALENDARIO 2027 ---
    if (action === "save_calendario_2027") {
      if (!CALENDARIO_2027_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Solo Presidencia o Secretaría General pueden editar el Calendario 2027" });
      }
      const current = await readCalendario2027Data();
      const incoming = body.data && typeof body.data === "object" ? body.data : {};
      const nextData = {
        ...current,
        ...incoming,
        hideBase: {
          ...(current.hideBase || {}),
          ...(incoming.hideBase && typeof incoming.hideBase === "object" ? incoming.hideBase : {})
        },
        overrides: incoming.overrides && typeof incoming.overrides === "object"
          ? incoming.overrides
          : (current.overrides || {}),
        hiddenKeys: Array.isArray(incoming.hiddenKeys)
          ? incoming.hiddenKeys
          : (current.hiddenKeys || [])
      };
      const saved = await writeCalendario2027Data(nextData, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- VOTACIONES ASAMBLEAS GENERALES ---
    if (action === "save_vot_asamblea") {
      if (!VOT_ASAMBLEA_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Solo Presidencia o Secretaría General pueden editar Votaciones de Asamblea" });
      }
      const current = await readVotAsambleaData();
      const nextData = {
        ...current,
        ...(body.data && typeof body.data === "object" ? body.data : {})
      };
      const saved = await writeVotAsambleaData(nextData, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- VOTACIONES COMISIÓN DIRECTIVA ---
    if (action === "save_vot_cd") {
      if (!VOT_CD_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Solo Presidencia o Secretaría General pueden editar Votaciones de Comisión Directiva" });
      }
      const current = await readVotCdData();
      const nextData = {
        ...current,
        ...(body.data && typeof body.data === "object" ? body.data : {})
      };
      const saved = await writeVotCdData(nextData, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    if (action === "list_vot_temas") {
      if (!VOT_ASAMBLEA_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Solo Presidencia o Secretaría General pueden ver el buzón interno" });
      }
      const items = await readVotTemas();
      return res.status(200).json({ ok: true, items });
    }

    if (action === "update_vot_tema") {
      if (!VOT_ASAMBLEA_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Sin permisos" });
      }
      const id = String(body.id || "").trim();
      const status = ["Pendiente", "Aceptado", "Descartado"].includes(body.status) ? body.status : "Pendiente";
      const list = await readVotTemas();
      const idx = list.findIndex((x) => String(x.id) === id);
      if (idx < 0) return res.status(404).json({ ok: false, error: "Propuesta no encontrada" });
      list[idx].status = status;
      list[idx].updatedBy = member.name;
      list[idx].updatedAt = new Date().toISOString();
      await writeVotTemas(list);
      return res.status(200).json({ ok: true, item: list[idx] });
    }

    if (action === "delete_vot_tema") {
      if (!VOT_ASAMBLEA_EDITORS.has(Number(member.id))) {
        return res.status(403).json({ ok: false, error: "Sin permisos" });
      }
      const id = String(body.id || "").trim();
      const list = await readVotTemas();
      const filtered = list.filter((x) => String(x.id) !== id);
      await writeVotTemas(filtered);
      return res.status(200).json({ ok: true });
    }

    // --- NOTICIAS Y NOVEDADES ---
    if (action === "save_noticias") {
      if (!NOTICIAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos para editar Noticias" });
      const saved = await writeNoticiasData({ ...(await readNoticiasData()), ...(body.data || {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- ASAMBLEA GENERAL ---
    if (action === "save_asamblea") {
      if (!ASAMBLEA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const saved = await writeAsambleaData({ ...(await readAsambleaData()), ...(body.data || {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- INICIO ---
    if (action === "save_inicio") {
      if (!INICIO_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const saved = await writeInicioData({ ...(await readInicioData()), ...(body.data || {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- DELEGADOS ---
    if (action === "save_delegados") {
      if (!DELEGADOS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const saved = await writeDelegadosData({ ...(await readDelegadosData()), ...(body.data || {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- OFICINA ---
    if (action === "save_office") {
      if (!OFICINA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const saved = await writeOficinaData({ ...(await readOficinaData()), ...(body.data || {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    if (action === "delete_office_shift") {
      if (!OFICINA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const current = await readOficinaData();
      const saved = await writeOficinaData({ ...current, shifts: current.shifts.filter((s) => String(s.id) !== String(body.id || "").trim()) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- FÓRMULA EJECUTIVA ---
    if (action === "save_formula_item") {
      if (!FORMULA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const collection = String(body.collection || "").trim();
      const item = body.item || {};
      if (!["resoluciones", "proyectos", "novedades"].includes(collection) || !item.id) return res.status(400).json({ ok: false, error: "Colección o ítem inválido" });
      const current = await readFormulaData();
      const list = current[collection].slice();
      if (collection === "novedades" && item.destacada) list.forEach((n) => { n.destacada = false; });
      const idx = list.findIndex((x) => String(x.id) === String(item.id));
      if (idx >= 0) list[idx] = item; else list.unshift(item);
      const saved = await writeFormulaData({ ...current, [collection]: list }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    if (action === "delete_formula_item") {
      if (!FORMULA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const collection = String(body.collection || "").trim();
      const id = String(body.id || "").trim();
      if (!["resoluciones", "proyectos", "novedades"].includes(collection) || !id) return res.status(400).json({ ok: false, error: "Colección o ID inválido" });
      const current = await readFormulaData();
      const saved = await writeFormulaData({ ...current, [collection]: current[collection].filter((x) => String(x.id) !== id) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    if (action === "save_formula") {
      if (!FORMULA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const current = await readFormulaData();
      const saved = await writeFormulaData({ ...current, ...(body.data || {}), ...(body.aviso ? { aviso: body.aviso } : {}) }, member);
      return res.status(200).json({ ok: true, data: saved });
    }

    // --- FINANZAS ---
    if (action === "save_balance") {
      if (!FINANCE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.item || {};
      const concepto = String(src.concepto || "").trim();
      const monto = Number(src.monto);
      if (!concepto || !(monto > 0)) return res.status(400).json({ ok: false, error: "Concepto y monto válido son obligatorios" });
      const items = await readLibro();
      const id = String(src.id || `mov-${Date.now()}`);
      const existingIdx = items.findIndex((x) => String(x.id) === id);
      const cleanItem = {
        id,
        fecha: String(src.fecha || new Date().toISOString().slice(0, 10)),
        tipo: src.tipo === "EGRESO" ? "EGRESO" : "INGRESO",
        categoria: String(src.categoria || "Otros"),
        concepto,
        monto,
        comprobante: String(src.comprobante || "").trim(),
        nota: String(src.nota || "").trim(),
        status: "EN_REVISION",
        updatedBy: member.name,
        updatedAt: new Date().toISOString()
      };
      if (existingIdx >= 0) items[existingIdx] = { ...items[existingIdx], ...cleanItem };
      else items.unshift(cleanItem);
      await writeLibroAndPublicados(items);
      return res.status(200).json({ ok: true, item: cleanItem });
    }

    if (action === "review_balance") {
      if (!FINANCE_APPROVERS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const status = body.status;
      if (!["APROBADO", "EN_REVISION", "DENEGADO"].includes(status)) return res.status(400).json({ ok: false, error: "Estado inválido" });
      const items = await readLibro();
      const target = items.find((x) => String(x.id) === String(body.id));
      if (!target) return res.status(404).json({ ok: false, error: "Movimiento no encontrado" });
      target.status = status;
      if (typeof body.note === "string" && body.note.trim()) target.nota = body.note.trim();
      target.reviewedBy = member.name;
      target.reviewedAt = new Date().toISOString();
      await writeLibroAndPublicados(items);
      return res.status(200).json({ ok: true, item: target });
    }

    if (action === "delete_balance") {
      if (!FINANCE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const items = await readLibro();
      const filtered = items.filter((x) => String(x.id) !== String(body.id));
      if (filtered.length === items.length) return res.status(404).json({ ok: false, error: "Movimiento no encontrado" });
      await writeLibroAndPublicados(filtered);
      return res.status(200).json({ ok: true });
    }

    // --- SAE ---
    if (action === "sae_add_convocatoria") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.convocatoria || {};
      const sae = await readSaeData();
      const item = { id: `conv-${Date.now()}`, title: String(src.title || "").trim(), deadline: String(src.deadline || "Vigente").trim(), body: String(src.body || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      sae.convocatorias.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writeSaeData(sae, member) });
    }
    if (action === "sae_update_convocatoria") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.convocatoria || {};
      const sae = await readSaeData();
      const idx = sae.convocatorias.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      sae.convocatorias[idx] = { ...sae.convocatorias[idx], title: String(src.title || "").trim(), deadline: String(src.deadline || "Vigente").trim(), body: String(src.body || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: sae.convocatorias[idx], data: await writeSaeData(sae, member) });
    }
    if (action === "sae_delete_convocatoria") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const sae = await readSaeData();
      sae.convocatorias = sae.convocatorias.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeSaeData(sae, member) });
    }
    if (action === "sae_set_tutorias") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const tut = body.tutorias || {};
      const sae = await readSaeData();
      sae.tutorias = { status: ["soon", "open", "closed"].includes(tut.status) ? tut.status : "soon", note: String(tut.note || "").trim() };
      return res.status(200).json({ ok: true, tutorias: sae.tutorias, data: await writeSaeData(sae, member) });
    }
    if (action === "sae_add_faq") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const sae = await readSaeData();
      const item = { id: `faq-${Date.now()}`, q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      sae.faqs.push(item);
      return res.status(200).json({ ok: true, item, data: await writeSaeData(sae, member) });
    }
    if (action === "sae_update_faq") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const sae = await readSaeData();
      const idx = sae.faqs.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      sae.faqs[idx] = { ...sae.faqs[idx], q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: sae.faqs[idx], data: await writeSaeData(sae, member) });
    }
    if (action === "sae_delete_faq") {
      if (!SAE_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const sae = await readSaeData();
      sae.faqs = sae.faqs.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeSaeData(sae, member) });
    }

    // --- AMBIENTE ---
    if (action === "amb_save_campania") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.campania || {};
      const amb = await readAmbData();
      const id = String(src.id || "").trim() || `camp-${Date.now()}`;
      const item = { id, title: String(src.title || "").trim(), status: ["Activa", "Próxima", "Finalizada"].includes(src.status) ? src.status : "Activa", meta: String(src.meta || "").trim(), desc: String(src.desc || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      const idx = amb.campanias.findIndex((x) => String(x.id) === id);
      if (idx >= 0) amb.campanias[idx] = item; else amb.campanias.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_delete_campania") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const amb = await readAmbData();
      amb.campanias = amb.campanias.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_set_metricas") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const m = body.metricas || {};
      const amb = await readAmbData();
      amb.metricas = { puntos: String(m.puntos || "").trim(), estado: String(m.estado || "").trim(), nota: String(m.nota || "").trim() };
      return res.status(200).json({ ok: true, metricas: amb.metricas, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_save_emprendimiento") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.emprendimiento || {};
      const amb = await readAmbData();
      const id = String(src.id || "").trim() || `emp-${Date.now()}`;
      const item = { id, name: String(src.name || "").trim(), rubro: String(src.rubro || "").trim(), link: sanitizeUrl(src.link), updatedBy: member.name, updatedAt: new Date().toISOString() };
      const idx = amb.emprendimientos.findIndex((x) => String(x.id) === id);
      if (idx >= 0) amb.emprendimientos[idx] = item; else amb.emprendimientos.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_delete_emprendimiento") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const amb = await readAmbData();
      amb.emprendimientos = amb.emprendimientos.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_add_faq") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const amb = await readAmbData();
      const item = { id: `amb-faq-${Date.now()}`, q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      amb.faqs.push(item);
      return res.status(200).json({ ok: true, item, data: await writeAmbData(amb, member) });
    }
    if (action === "amb_update_faq") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const amb = await readAmbData();
      const idx = amb.faqs.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      amb.faqs[idx] = { ...amb.faqs[idx], q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: amb.faqs[idx], data: await writeAmbData(amb, member) });
    }
    if (action === "amb_delete_faq") {
      if (!AMB_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const amb = await readAmbData();
      amb.faqs = amb.faqs.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeAmbData(amb, member) });
    }

    // --- PRENSA ---
    if (action === "prensa_save_aviso") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.aviso || {};
      const prensa = await readPrensaData();
      const id = String(src.id || "").trim() || `prensa-${Date.now()}`;
      const item = { id, title: String(src.title || "").trim(), category: ["institucional", "resoluciones", "comunidad"].includes(src.category) ? src.category : "institucional", tag: String(src.tag || "").trim(), body: String(src.body || "").trim(), link: sanitizeUrl(src.link), updatedBy: member.name, updatedAt: new Date().toISOString() };
      const idx = prensa.avisos.findIndex((x) => String(x.id) === id);
      if (idx >= 0) prensa.avisos[idx] = item; else prensa.avisos.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writePrensaData(prensa, member) });
    }
    if (action === "prensa_delete_aviso") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const prensa = await readPrensaData();
      prensa.avisos = prensa.avisos.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writePrensaData(prensa, member) });
    }
    if (action === "prensa_set_alerta") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const a = body.alerta || {};
      const prensa = await readPrensaData();
      prensa.alerta = { active: Boolean(a.active), tag: String(a.tag || "").trim(), text: String(a.text || "").trim(), link: sanitizeUrl(a.link) };
      return res.status(200).json({ ok: true, alerta: prensa.alerta, data: await writePrensaData(prensa, member) });
    }
    if (action === "prensa_add_faq") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const prensa = await readPrensaData();
      const item = { id: `prensa-faq-${Date.now()}`, q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      prensa.faqs.push(item);
      return res.status(200).json({ ok: true, item, data: await writePrensaData(prensa, member) });
    }
    if (action === "prensa_update_faq") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const prensa = await readPrensaData();
      const idx = prensa.faqs.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      prensa.faqs[idx] = { ...prensa.faqs[idx], q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: prensa.faqs[idx], data: await writePrensaData(prensa, member) });
    }
    if (action === "prensa_delete_faq") {
      if (!PRENSA_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const prensa = await readPrensaData();
      prensa.faqs = prensa.faqs.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writePrensaData(prensa, member) });
    }

    // --- ACTAS ---
    if (action === "actas_save_doc") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.acta || {};
      const actasData = await readActasData();
      const id = String(src.id || "").trim() || `acta-${Date.now()}`;
      const gestion = ALLOWED_ACTAS_GESTIONES.has(src.gestion) ? src.gestion : "OASIS";
      const item = {
        id,
        fecha: String(src.fecha || "").trim(),
        folio: String(src.folio || "").trim(),
        gestion,
        title: String(src.title || "").trim(),
        body: String(src.body || "").trim(),
        link: sanitizeUrl(src.link),
        updatedBy: member.name,
        updatedAt: new Date().toISOString()
      };
      const idx = actasData.actas.findIndex((x) => String(x.id) === id);
      if (idx >= 0) actasData.actas[idx] = item; else actasData.actas.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writeActasData(actasData, member) });
    }
    if (action === "actas_delete_doc") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const actasData = await readActasData();
      actasData.actas = actasData.actas.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeActasData(actasData, member) });
    }
    if (action === "actas_set_libro") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const l = body.libro || {};
      const actasData = await readActasData();
      actasData.libro = { folio: String(l.folio || "").trim(), sesionActiva: Boolean(l.sesionActiva), sesionFecha: String(l.sesionFecha || "").trim(), sesionTemario: String(l.sesionTemario || "").trim() };
      return res.status(200).json({ ok: true, libro: actasData.libro, data: await writeActasData(actasData, member) });
    }
    if (action === "actas_add_faq") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const actasData = await readActasData();
      const item = { id: `actas-faq-${Date.now()}`, q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      actasData.faqs.push(item);
      return res.status(200).json({ ok: true, item, data: await writeActasData(actasData, member) });
    }
    if (action === "actas_update_faq") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const actasData = await readActasData();
      const idx = actasData.faqs.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      actasData.faqs[idx] = { ...actasData.faqs[idx], q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: actasData.faqs[idx], data: await writeActasData(actasData, member) });
    }
    if (action === "actas_delete_faq") {
      if (!ACTAS_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const actasData = await readActasData();
      actasData.faqs = actasData.faqs.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeActasData(actasData, member) });
    }

    // --- RECREACIÓN ---
    if (action === "rec_save_agenda") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.evento || {};
      const rec = await readRecData();
      const id = String(src.id || "").trim() || `rec-${Date.now()}`;
      const item = { id, title: String(src.title || "").trim(), category: ["Comunidad", "Deportes UPC", "Cultura"].includes(src.category) ? src.category : "Comunidad", fecha: String(src.fecha || "").trim(), lugar: String(src.lugar || "").trim(), desc: String(src.desc || "").trim(), link: sanitizeUrl(src.link), updatedBy: member.name, updatedAt: new Date().toISOString() };
      const idx = rec.agenda.findIndex((x) => String(x.id) === id);
      if (idx >= 0) rec.agenda[idx] = item; else rec.agenda.unshift(item);
      return res.status(200).json({ ok: true, item, data: await writeRecData(rec, member) });
    }
    if (action === "rec_delete_agenda") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const rec = await readRecData();
      rec.agenda = rec.agenda.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeRecData(rec, member) });
    }
    if (action === "rec_set_convocatoria") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const c = body.convocatoria || {};
      const rec = await readRecData();
      rec.convocatoria = { active: Boolean(c.active), tag: String(c.tag || "").trim(), text: String(c.text || "").trim(), link: sanitizeUrl(c.link) };
      return res.status(200).json({ ok: true, convocatoria: rec.convocatoria, data: await writeRecData(rec, member) });
    }
    if (action === "rec_add_faq") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const rec = await readRecData();
      const item = { id: `rec-faq-${Date.now()}`, q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      rec.faqs.push(item);
      return res.status(200).json({ ok: true, item, data: await writeRecData(rec, member) });
    }
    if (action === "rec_update_faq") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const src = body.faq || {};
      const rec = await readRecData();
      const idx = rec.faqs.findIndex((x) => String(x.id) === String(src.id || "").trim());
      if (idx < 0) return res.status(404).json({ ok: false, error: "No encontrada" });
      rec.faqs[idx] = { ...rec.faqs[idx], q: String(src.q || "").trim(), a: String(src.a || "").trim(), updatedBy: member.name, updatedAt: new Date().toISOString() };
      return res.status(200).json({ ok: true, item: rec.faqs[idx], data: await writeRecData(rec, member) });
    }
    if (action === "rec_delete_faq") {
      if (!REC_EDITORS.has(Number(member.id))) return res.status(403).json({ ok: false, error: "Sin permisos" });
      const rec = await readRecData();
      rec.faqs = rec.faqs.filter((x) => String(x.id) !== String(body.id));
      return res.status(200).json({ ok: true, data: await writeRecData(rec, member) });
    }

    return res.status(400).json({ ok: false, error: "Acción no reconocida" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
