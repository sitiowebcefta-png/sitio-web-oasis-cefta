(function () {
  const API_URL =
    (window.oasisCD && window.oasisCD.apiUrl) ||
    "https://oasis-portal-cd.vercel.app/api/portal";
  const AI_API_URL = API_URL.replace(/\/api\/portal\/?$/, "/api/assistant");

  const PREFS_STORAGE_KEY = "oasis_assistant_prefs_v2";
  const CACHE_TTL_MS = 30000;

  const ASSISTANT_CONFIG = {
    101: {
      name: "Luciano",
      roleLabel: "Asistente de Presidencia",
      avatar: "assets/avatars/101.jpg",
      greeting:
        "Hola, soy Luciano. Puedo ayudarte con la pestaña en la que estás, datos en vivo del portal, resoluciones, balances o actas.",
      rules: [
        "Toda compra o gasto requiere aval escrito de Presidencia o Secretaría General + autorización de Finanzas + comprobante.",
        "Asuntos Estudiantiles (SAE) está en conducción transitoria conjunta de Presidencia y Secretaría General (Res. 02/2026).",
        "Las actas deben registrarse dentro de las 48 hs y el Calendario 2027 debe mantener orden cronológico."
      ],
      fallbackActions: [
        { label: "Fórmula", href: "formula-ejecutiva.html" },
        { label: "Balances", href: "finanzas.html" },
        { label: "Actas", href: "actas.html" },
        { label: "Calendario 2027", href: "calendario-2027.html" }
      ]
    }
  };

  // Mapa completo de pestañas del portal (alineado con layout.js)
  const PAGE_CONTEXT = {
    index: {
      title: "Inicio",
      area: "Portal general",
      module: "inicio",
      summary: "Portada del CEFTA OASIS: acceso al Buzón FTA, estado de oficina, feria, delegados y canales oficiales.",
      checklist: "Revisá el banner de alerta, el modo de oficina (auto/abierta/cerrada) y los enlaces de contacto.",
      actions: [
        { label: "Fórmula", href: "formula-ejecutiva.html" },
        { label: "Oficina", href: "calendario-de-oficina.html" },
        { label: "Noticias", href: "noticias-y-novedades.html" },
        { label: "Buzón", href: "buzon-fta.html" }
      ]
    },
    "formula-ejecutiva": {
      title: "Fórmula Ejecutiva",
      area: "Presidencia y Sec. General",
      module: "formula",
      summary: "Resoluciones conjuntas y de CD (01/2026, 02/2026, 03/2026), proyectos, novedades y avisos ejecutivos.",
      checklist: "Verificá vigencia de resoluciones, firmantes y que la conducción transitoria de SAE esté clara.",
      actions: [
        { label: "Actas", href: "actas.html" },
        { label: "Votaciones CD", href: "votaciones-comision-directiva.html" },
        { label: "SAE", href: "asuntos-estudiantiles.html" }
      ]
    },
    "calendario-de-oficina": {
      title: "Calendario de oficina",
      area: "Atención presencial",
      module: "oficina",
      summary: "Grilla de guardias, ubicación interior bajo escaleras en FTA, trámites y excepciones.",
      checklist: "Confirmá el modo actual (soon/recess/active/special), turnos por día y coherencia con el footer.",
      actions: [
        { label: "Calendario 2027", href: "calendario-2027.html" },
        { label: "Inicio", href: "index.html" }
      ]
    },
    "cuerpo-de-delegados": {
      title: "Cuerpo de Delegados",
      area: "Representación por curso",
      module: "delegados",
      summary: "Padrón de titulares y suplentes por carrera/comisión, plenarias y convocatorias electorales.",
      checklist: "Chequeá turnos, comisiones vacantes y coordinación con SAE para convocatorias.",
      actions: [
        { label: "SAE", href: "asuntos-estudiantiles.html" },
        { label: "Asamblea", href: "asamblea-general.html" }
      ]
    },
    "asamblea-general": {
      title: "Asamblea General",
      area: "Órgano soberano",
      module: "asamblea",
      summary: "Convocatorias, temario, estado de sesión y enlace al tablero de votaciones.",
      checklist: "Verificá orden del día publicado, quórum/difusión previa y enlace a votaciones en vivo.",
      actions: [
        { label: "Vot. Asamblea", href: "votaciones-asambleas-generales.html" },
        { label: "Actas", href: "actas.html" }
      ]
    },
    "estatuto-y-transparencia": {
      title: "Estatuto y transparencia",
      area: "Marco normativo",
      summary: "Estatuto vigente, rendición de cuentas y accesos a documentos oficiales.",
      checklist: "Recordá alinear cualquier reforma estatutaria (prevista para marzo 2027) con actas y secretarías.",
      actions: [
        { label: "Finanzas", href: "finanzas.html" },
        { label: "Actas", href: "actas.html" }
      ]
    },
    "noticias-y-novedades": {
      title: "Noticias y novedades",
      area: "Comunicación",
      module: "noticias",
      summary: "Comunicados, anuncios fijados y novedades del Centro.",
      checklist: "Revisá fechas, categorías y que lo fijado coincida con Prensa y Difusión.",
      actions: [
        { label: "Prensa", href: "prensa-y-difusion.html" },
        { label: "Fórmula", href: "formula-ejecutiva.html" }
      ]
    },
    "archivo-historico": {
      title: "Archivo Histórico",
      area: "Memoria institucional",
      summary: "Registro de hitos, gestiones anteriores y memoria del CEFTA.",
      checklist: "Mantené referencias de gestiones (como Transición o Sacha Huasca) separadas de OASIS."
    },
    "asuntos-estudiantiles": {
      title: "Asuntos Estudiantiles",
      area: "Secretaría SAE",
      module: "sae",
      summary: "Becas, convocatorias, tutorías y defensa gremial. En conducción transitoria (Res. 02/2026).",
      checklist: "Controlá convocatorias vigentes, estado de tutorías y preguntas frecuentes.",
      actions: [
        { label: "Delegados", href: "cuerpo-de-delegados.html" },
        { label: "Bienestar", href: "bienestar-y-servicios.html" }
      ]
    },
    ambiente: {
      title: "Ambiente",
      area: "Secretaría de Ambiente",
      module: "amb",
      summary: "Campañas ambientales, puntos verdes, métricas y emprendimientos sustentables.",
      checklist: "Verificá campañas activas, nota de métricas y articulación con Feria Emprendedora.",
      actions: [
        { label: "Feria", href: "feria-emprendedora.html" },
        { label: "Oficina", href: "calendario-de-oficina.html" }
      ]
    },
    "prensa-y-difusion": {
      title: "Prensa y Difusión",
      area: "Comunicación oficial",
      module: "prensa",
      summary: "Alertas activas, avisos por categoría y FAQs de difusión.",
      checklist: "Evitá alertas duplicadas o enlaces rotos; chequeá coherencia con Noticias.",
      actions: [
        { label: "Noticias", href: "noticias-y-novedades.html" },
        { label: "Recreación", href: "recreacion-y-cultura.html" }
      ]
    },
    finanzas: {
      title: "Finanzas",
      area: "Balances y patrimonio",
      summary: "Libro de ingresos/egresos, movimientos EN_REVISION, comprobantes y aprobaciones.",
      checklist: "No apruebes egresos sin comprobante ni aval de Presidencia/Sec. General + Finanzas.",
      actions: [
        { label: "Estatuto", href: "estatuto-y-transparencia.html" },
        { label: "Actas", href: "actas.html" }
      ]
    },
    balances: {
      title: "Balances",
      area: "Finanzas y transparencia",
      summary: "Consulta de movimientos aprobados y control patrimonial.",
      checklist: "Verificá que lo publicado coincida con el libro aprobado en Finanzas.",
      actions: [{ label: "Finanzas", href: "finanzas.html" }]
    },
    actas: {
      title: "Actas",
      area: "Registro formal",
      module: "actas",
      summary: "Libro de actas, folios, sesiones activas y documentos por gestión.",
      checklist: "Cargá actas dentro de las 48 hs, revisá folio y vinculá resoluciones aprobadas.",
      actions: [
        { label: "Vot. CD", href: "votaciones-comision-directiva.html" },
        { label: "Fórmula", href: "formula-ejecutiva.html" }
      ]
    },
    "recreacion-y-cultura": {
      title: "Recreación y Cultura",
      area: "Eventos y deporte",
      module: "rec",
      summary: "Agenda cultural/deportiva, convocatorias y subcomisión (Res. 03/2026).",
      checklist: "Chequeá fechas, lugares y enlaces de inscripción antes de difundir.",
      actions: [
        { label: "Calendario 2027", href: "calendario-2027.html" },
        { label: "Prensa", href: "prensa-y-difusion.html" }
      ]
    },
    "ingreso-2027": {
      title: "Ingreso 2027",
      area: "Ingresantes",
      summary: "Orientación para nuevos estudiantes de la FTA, trámites y cursillo.",
      checklist: "Verificá que fechas y requisitos coincidan con Calendario 2027 y Carreras."
    },
    "votaciones-asambleas-generales": {
      title: "Votaciones Asambleas Generales",
      area: "Sesiones en vivo",
      module: "vot_asamblea",
      summary: "Estado de asamblea, orden del día, aprobados y propuestas de temas.",
      checklist: "Revisá propuestas pendientes del buzón y lo aprobado antes de pasar a Actas.",
      actions: [
        { label: "Asamblea", href: "asamblea-general.html" },
        { label: "Actas", href: "actas.html" }
      ]
    },
    "votaciones-comision-directiva": {
      title: "Votaciones Comisión Directiva",
      area: "Sesiones en vivo",
      module: "vot_cd",
      summary: "Resoluciones, votaciones nominales, órdenes del día y sesiones de CD.",
      checklist: "Confirmá quórum, mayorías y que cada votación tenga su respaldo en Actas.",
      actions: [
        { label: "Actas", href: "actas.html" },
        { label: "Fórmula", href: "formula-ejecutiva.html" }
      ]
    },
    "calendario-2027": {
      title: "Calendario 2027",
      area: "Cronograma integrado",
      module: "calendario_2027",
      summary: "Agenda FTA (Res. Decanal 225/2026) + CEFTA: mesas, cursado, asambleas y eventos.",
      checklist: "Mantené autoSort activo, revisá overrides/ocultos y evitá choques con sesiones.",
      actions: [
        { label: "Oficina", href: "calendario-de-oficina.html" },
        { label: "Ingreso 2027", href: "ingreso-2027.html" }
      ]
    },
    carreras: {
      title: "Carreras",
      area: "Oferta académica",
      summary: "Tecnicaturas y planes de estudio de la FTA (UPC).",
      checklist: "Contrastá correlatividades con Reglamento de Cursado y Simulador."
    },
    "reglamento-general-de-cursado": {
      title: "Reglamento de Cursado",
      area: "Normativa académica",
      summary: "Regularidad, promociones, asistencias y correlatividades.",
      checklist: "Útil para responder consultas de SAE y validar cálculos de asistencia."
    },
    "bienestar-y-servicios": {
      title: "Bienestar y servicios",
      area: "Vida estudiantil",
      summary: "Becas, Boleto Educativo Cordobés, protocolos y apoyos.",
      checklist: "Verificá vigencias provinciales y enlaces oficiales antes de responder."
    },
    "feria-emprendedora": {
      title: "Feria Emprendedora",
      area: "Emprendimientos",
      summary: "Inscripción de puestos, catálogo y articulación con Ambiente.",
      checklist: "Coordiná espacios de patio/pasillos con Oficina y Ambiente."
    },
    "guia-de-idiomas": {
      title: "Guía de idiomas",
      area: "Herramientas",
      summary: "Recursos y requisitos de acreditación para turismo."
    },
    "calculadora-de-asistencia": {
      title: "Calculadora de asistencia",
      area: "Herramientas",
      summary: "Cálculo de porcentaje de asistencia y regularidad."
    },
    "simulador-avance-carrera": {
      title: "Simulador de avance",
      area: "Herramientas",
      summary: "Seguimiento de materias aprobadas y avance del plan."
    },
    "portal-academico-y-apuntes": {
      title: "Banco de apuntes",
      area: "Herramientas",
      summary: "Bibliografía, programas y carpetas compartidas."
    },
    "biblioteca-del-centro": {
      title: "Biblioteca del Centro",
      area: "Herramientas",
      summary: "Préstamo y devolución de material físico."
    },
    colectivos: {
      title: "Colectivos",
      area: "Herramientas",
      summary: "Líneas y accesos hacia Campus Norte / FTA."
    },
    "buzon-fta": {
      title: "Buzón FTA",
      area: "Canal de reclamos",
      summary: "Recepción de consultas, reclamos y propuestas estudiantiles."
    }
  };

  let prefs = { voiceEnabled: false, minimized: false };
  let currentMemberId = null;
  let currentSession = null;
  let chatState = { greeted: false, messages: [] };
  let shellBuilt = false;
  let speakingObserverAttached = false;
  let isBusy = false;
  const apiCache = new Map();

  function getCurrentSlug() {
    const clean = String(window.location.pathname || "")
      .split("?")[0]
      .split("#")[0]
      .replace(/\/+$/, "");
    const last = (clean.split("/").pop() || "index.html").toLowerCase();
    return last.endsWith(".html") ? last.slice(0, -5) : last || "index";
  }

  function getPageCtx() {
    const slug = getCurrentSlug();
    return PAGE_CONTEXT[slug] || {
      title: document.title.split("|")[0].trim() || slug,
      area: "Portal CEFTA",
      summary: "Sección del portal estudiantil CEFTA OASIS.",
      checklist: "Revisá enlaces, vigencia de fechas y coherencia con Secretaría General.",
      actions: ASSISTANT_CONFIG[101].fallbackActions
    };
  }

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || "{}");
      prefs.voiceEnabled = Boolean(p.voiceEnabled);
      prefs.minimized = Boolean(p.minimized);
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function chatStorageKey(memberId) {
    return `oasis_assistant_chat_${memberId}`;
  }

  function loadChatState(memberId) {
    try {
      const raw = sessionStorage.getItem(chatStorageKey(memberId));
      if (!raw) return { greeted: false, messages: [] };
      const parsed = JSON.parse(raw);
      return {
        greeted: Boolean(parsed.greeted),
        messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-14) : []
      };
    } catch (_) {
      return { greeted: false, messages: [] };
    }
  }

  function saveChatState(memberId, state) {
    if (!memberId) return;
    try {
      sessionStorage.setItem(
        chatStorageKey(memberId),
        JSON.stringify({
          greeted: Boolean(state.greeted),
          messages: (state.messages || []).slice(-14)
        })
      );
    } catch (_) {}
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function speak(text) {
    const root = document.getElementById("oasis-member-assistant");
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(String(text || "").slice(0, 500));
    utter.lang = "es-AR";
    utter.rate = 1.02;

    utter.onstart = () => root && root.classList.add("is-speaking");
    utter.onend = () => root && root.classList.remove("is-speaking");
    utter.onerror = () => root && root.classList.remove("is-speaking");

    window.speechSynthesis.speak(utter);
  }

  async function fetchModuleData(mod) {
    if (!mod) return null;
    const cached = apiCache.get(mod);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

    try {
      const res = await fetch(`${API_URL}?module=${encodeURIComponent(mod)}&_ts=${Date.now()}`, {
        cache: "no-store"
      });
      if (!res.ok) return null;
      const json = await res.json();
      const data = json && (json.data || json.publicados || null);
      apiCache.set(mod, { ts: Date.now(), data });
      return data;
    } catch (_) {
      return null;
    }
  }

  async function fetchBalancesSummary(session) {
    const slug = getCurrentSlug();
    if (slug !== "finanzas" && slug !== "balances") return null;
    if (!session?.member?.id || !session?.pin) return null;

    const key = `balances:${session.member.id}`;
    const cached = apiCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "list_balances",
          memberId: Number(session.member.id),
          pin: session.pin
        })
      });
      if (!res.ok) return null;
      const json = await res.json();
      const items = Array.isArray(json?.items) ? json.items : [];
      const summary = {
        total: items.length,
        enRevision: items.filter((x) => x.status === "EN_REVISION").length,
        aprobados: items.filter((x) => x.status === "APROBADO").length
      };
      apiCache.set(key, { ts: Date.now(), data: summary });
      return summary;
    } catch (_) {
      return null;
    }
  }

  function summarizeLiveData(ctx, data, balSummary) {
    const parts = [];
    if (balSummary) {
      parts.push(
        `Balances: ${balSummary.total} visibles (${balSummary.enRevision} EN_REVISION, ${balSummary.aprobados} aprobados).`
      );
    }
    if (data && typeof data === "object" && !Array.isArray(data)) {
      if (data.updatedAt) {
        const d = new Date(data.updatedAt);
        if (!Number.isNaN(d.getTime())) {
          parts.push(
            `Última actualización: ${d.toLocaleDateString("es-AR")}${data.updatedBy ? ` por ${data.updatedBy}` : ""}.`
          );
        }
      }
      if (ctx.module === "actas" && Array.isArray(data.actas)) {
        parts.push(`${data.actas.length} actas cargadas${data.libro?.folio ? ` • Folio ${data.libro.folio}` : ""}.`);
      }
      if (ctx.module === "oficina") {
        parts.push(`Estado: ${data.statusMode || "sin definir"} • ${Array.isArray(data.shifts) ? data.shifts.length : 0} guardias.`);
      }
      if (ctx.module === "sae" && Array.isArray(data.convocatorias)) {
        parts.push(`${data.convocatorias.length} convocatorias • Tutorías: ${data.tutorias?.status || "soon"}.`);
      }
      if (ctx.module === "calendario_2027") {
        const extra = (data.centro?.length || 0) + (data.fta?.length || 0) + (data.cieu?.length || 0);
        parts.push(`${extra} eventos agregados en API.`);
      }
      if (ctx.module === "noticias" && Array.isArray(data.items)) {
        parts.push(`${data.items.length} noticias publicadas.`);
      }
    }
    return parts.join(" ");
  }

  function findMatchingPages(query) {
    const tokens = query.split(/\s+/).filter((t) => t.length >= 3);
    if (!tokens.length) return [];
    return Object.entries(PAGE_CONTEXT)
      .map(([slug, p]) => {
        const hay = `${slug} ${p.title} ${p.area} ${p.summary}`.toLowerCase();
        const score = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
        return { slug, p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }

  async function askAI(rawQuery, history, liveSummary) {
    const ctx = getPageCtx();
    const session = currentSession;
    if (!session?.member?.id || !session?.pin) return null;

    try {
      const res = await fetch(AI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: Number(session.member.id),
          pin: session.pin,
          message: rawQuery,
          history: history.slice(-8),
          pageContext: {
            title: ctx.title,
            area: ctx.area,
            summary: ctx.summary
          },
          liveSummary
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.ok && data.reply ? String(data.reply).trim() : null;
    } catch (_) {
      return null;
    }
  }

  function buildLocalFallback(cfg, rawQuery, ctx, modData, balSummary, liveNote) {
    const q = String(rawQuery || "").trim().toLowerCase();

    if (!q || q.includes("esta pestaña") || q.includes("resum") || q.includes("acá") || q.includes("aqui")) {
      return `${ctx.title} (${ctx.area}): ${ctx.summary} ${liveNote ? liveNote + " " : ""}Checklist: ${ctx.checklist}`.trim();
    }
    if (q.includes("balance") || q.includes("plata") || q.includes("gasto") || q.includes("finanza") || q.includes("aval")) {
      return `En Finanzas: ${cfg.rules[0]} ${balSummary ? liveNote : "Abrí finanzas.html con tu sesión para ver el conteo EN_REVISION."}`;
    }
    if (q.includes("sae") || q.includes("beca") || q.includes("tutoria") || q.includes("delegado")) {
      return `SAE y representación: ${cfg.rules[1]} ${ctx.module === "sae" && liveNote ? liveNote : ""}`.trim();
    }
    if (q.includes("acta") || q.includes("resolu") || q.includes("folio") || q.includes("vot")) {
      return `Actas y resoluciones: ${cfg.rules[2]} ${liveNote || ""}`.trim();
    }
    if (q.includes("oficina") || q.includes("guardia") || q.includes("horario")) {
      const mode = modData?.statusMode || "sin definir";
      return `Oficina FTA (esquina interior bajo escaleras): modo "${mode}". ${modData?.gridTitle || ""}`.trim();
    }
    if (q.includes("calendario") || q.includes("2027") || q.includes("mesa")) {
      return "Calendario 2027 integra Res. Decanal 225/2026 con eventos de CEFTA. Revisá orden cronológico y overrides antes de guardar.";
    }

    const matches = findMatchingPages(q);
    if (matches.length) {
      const list = matches.map((m) => `${m.p.title} (${m.slug}.html)`).join(", ");
      const top = matches[0].p;
      return `Sobre "${rawQuery.trim()}", la sección más relacionada es ${top.title}: ${top.summary} Otras pestañas afines: ${list}.`;
    }

    return `${cfg.rules[Math.floor(Math.random() * cfg.rules.length)]} Si querés, preguntame por esta pestaña ("${ctx.title}") o por otra secretaría.`;
  }

  async function buildReply(cfg, rawQuery) {
    const ctx = getPageCtx();
    const [modData, balSummary] = await Promise.all([
      fetchModuleData(ctx.module),
      fetchBalancesSummary(currentSession)
    ]);
    const liveNote = summarizeLiveData(ctx, modData, balSummary);

    const aiReply = await askAI(rawQuery, chatState.messages, liveNote);
    if (aiReply) return aiReply;

    return buildLocalFallback(cfg, rawQuery, ctx, modData, balSummary, liveNote);
  }

  function injectStyles() {
    if (document.getElementById("oasis-assistant-styles")) return;
    const style = document.createElement("style");
    style.id = "oasis-assistant-styles";
    style.textContent = `
      @keyframes oaFloat {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-3px) rotate(-0.6deg); }
      }
      @keyframes oaTalk {
        0%, 100% { transform: translateY(0px) scale(1.03) rotate(0deg); }
        25% { transform: translateY(-4px) scale(1.07) rotate(-1.5deg); }
        75% { transform: translateY(-2px) scale(1.06) rotate(1.5deg); }
      }
      #oasis-member-assistant {
        position: fixed; right: 20px; bottom: 20px; z-index: 9990;
        font-family: "Plus Jakarta Sans", system-ui, sans-serif;
        display: flex; flex-direction: column; align-items: flex-end; gap: 10px;
      }
      .oa-card {
        width: 360px; max-width: calc(100vw - 32px);
        background: #fff; border: 1.5px solid #e5e7eb; border-top: 4px solid #7a0e19;
        border-radius: 18px; box-shadow: 0 18px 42px rgba(0,0,0,0.2); padding: 14px;
      }
      #oasis-member-assistant.is-minimized .oa-card { display: none; }
      .oa-head { display: flex; align-items: center; gap: 11px; margin-bottom: 8px; }
      .oa-avatar-wrap {
        width: 52px; height: 52px; border-radius: 14px; padding: 2px;
        background: linear-gradient(135deg, #7a0e19, #0d6355);
        flex-shrink: 0; animation: oaFloat 3.4s ease-in-out infinite;
      }
      .oa-avatar {
        width: 100%; height: 100%; border-radius: 12px; object-fit: cover;
        background: #ffffff; display: block;
      }
      #oasis-member-assistant.is-speaking .oa-avatar-wrap {
        animation: oaTalk 0.45s ease-in-out infinite;
        box-shadow: 0 0 0 5px rgba(122, 14, 25, 0.2);
      }
      .oa-title { font-weight: 800; font-size: 0.96rem; color: #1c1e21; margin: 0; }
      .oa-sub { font-size: 0.72rem; color: #5a6069; margin: 2px 0 0 0; font-weight: 600; }
      .oa-status {
        margin-left: auto; font-size: 0.66rem; font-weight: 800; text-transform: uppercase;
        padding: 3px 8px; border-radius: 999px; background: #eaf4f2; color: #0d6355;
      }
      #oasis-member-assistant.is-speaking .oa-status { background: #fdf2f3; color: #7a0e19; }
      .oa-ctx-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        background: #fdf2f3; border: 1px solid #f3d5d8; border-radius: 10px;
        padding: 5px 9px; margin-bottom: 8px; font-size: 0.72rem; color: #7a0e19; font-weight: 700;
      }
      .oa-ctx-btn {
        border: 0; background: #7a0e19; color: #fff; border-radius: 6px;
        padding: 3px 8px; font-size: 0.68rem; font-weight: 700; cursor: pointer;
      }
      .oa-thread {
        max-height: 185px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
        background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 12px;
        padding: 9px; margin-bottom: 8px;
      }
      .oa-msg {
        font-size: 0.81rem; line-height: 1.44; padding: 7px 10px; border-radius: 10px;
        word-break: break-word; white-space: pre-line;
      }
      .oa-msg.bot { background: #fff; border: 1px solid #e5e7eb; color: #1c1e21; }
      .oa-msg.user { background: #eaf4f2; color: #094a40; align-self: flex-end; max-width: 88%; font-weight: 600; }
      .oa-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
      .oa-chip {
        border: 1px solid #d1d5db; background: #fff; color: #374151;
        border-radius: 999px; padding: 4px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer;
      }
      .oa-chip:hover { border-color: #7a0e19; color: #7a0e19; }
      .oa-ask-row { display: flex; gap: 6px; margin-bottom: 8px; }
      .oa-input {
        flex: 1; min-width: 0; border: 1px solid #cbd5e1; border-radius: 8px;
        padding: 6px 9px; font-size: 0.8rem; font-family: inherit;
      }
      .oa-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 9px; }
      .oa-link {
        font-size: 0.72rem; font-weight: 700; text-decoration: none;
        padding: 4px 8px; border-radius: 8px; background: #eaf4f2; color: #0d6355;
      }
      .oa-footer { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .oa-btn {
        border: 1px solid #cbd5e1; background: #fff; color: #1c1e21;
        border-radius: 8px; padding: 5px 8px; font-size: 0.72rem; font-weight: 700; cursor: pointer;
      }
      .oa-btn.primary { background: #7a0e19; border-color: #7a0e19; color: #fff; }
      .oa-fab {
        width: 64px; height: 64px; border-radius: 50%; border: 2.5px solid #7a0e19;
        background: #fff; padding: 2px; overflow: hidden; cursor: pointer;
        box-shadow: 0 12px 26px rgba(0,0,0,0.24); animation: oaFloat 3.4s ease-in-out infinite;
      }
      .oa-fab img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; }
    `;
    document.head.appendChild(style);
  }

  function appendMessage(role, text) {
    chatState.messages.push({ role, text });
    if (chatState.messages.length > 14) {
      chatState.messages = chatState.messages.slice(-14);
    }
    saveChatState(currentMemberId, chatState);
  }

  function renderThread(host) {
    const thread = host.querySelector("#oa-thread");
    if (!thread) return;
    thread.innerHTML = chatState.messages
      .map((m) => `<div class="oa-msg ${m.role === "user" ? "user" : "bot"}">${esc(m.text)}</div>`)
      .join("");
    thread.scrollTop = thread.scrollHeight;
  }

  function renderActions(host, cfg) {
    const ctx = getPageCtx();
    const list = (ctx.actions && ctx.actions.length ? ctx.actions : cfg.fallbackActions).slice(0, 4);
    const box = host.querySelector("#oa-actions");
    if (box) {
      box.innerHTML = list
        .map((a) => `<a class="oa-link" href="${esc(a.href)}">${esc(a.label)} →</a>`)
        .join("");
    }
    const ctxLabel = host.querySelector("#oa-ctx-label");
    if (ctxLabel) ctxLabel.textContent = `Pestaña: ${ctx.title}`;
  }

  function setStatus(host, label) {
    const pill = host && host.querySelector("#oa-status-pill");
    if (pill) pill.textContent = label;
  }

  function buildShell(cfg) {
    let host = document.getElementById("oasis-member-assistant");
    if (!host) {
      host = document.createElement("div");
      host.id = "oasis-member-assistant";
      document.body.appendChild(host);
    }
    host.className = prefs.minimized ? "is-minimized" : "";

    const quickChips = [
      "Resumir esta pestaña",
      "¿Qué revisar en balances?",
      "Estado de SAE",
      "Actas y folios"
    ];

    host.innerHTML = `
      <div class="oa-card" role="region" aria-label="${esc(cfg.roleLabel)}">
        <div class="oa-head">
          <div class="oa-avatar-wrap">
            <img class="oa-avatar" src="${esc(cfg.avatar)}" alt="${esc(cfg.name)}">
          </div>
          <div>
            <p class="oa-title">${esc(cfg.name)}</p>
            <p class="oa-sub">${esc(cfg.roleLabel)}</p>
          </div>
          <span class="oa-status" id="oa-status-pill">Listo</span>
        </div>

        <div class="oa-ctx-bar">
          <span id="oa-ctx-label">Pestaña: —</span>
          <button type="button" class="oa-ctx-btn" id="oa-ctx-summary-btn">Ver estado</button>
        </div>

        <div class="oa-thread" id="oa-thread" aria-live="polite"></div>

        <div class="oa-chips">
          ${quickChips.map((q) => `<button type="button" class="oa-chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")}
        </div>

        <form class="oa-ask-row" id="oa-ask-form">
          <input class="oa-input" id="oa-ask-input" type="text" placeholder="Preguntale a Luciano...">
          <button type="submit" class="oa-btn" id="oa-send-btn">Enviar</button>
        </form>

        <div class="oa-actions" id="oa-actions"></div>

        <div class="oa-footer">
          <button type="button" class="oa-btn primary" id="oa-speak-btn">Hablar</button>
          <div style="display:flex; gap:5px;">
            <button type="button" class="oa-btn" id="oa-copy-btn" title="Copiar última respuesta">Copiar</button>
            <button type="button" class="oa-btn" id="oa-clear-btn" title="Limpiar chat">Limpiar</button>
            <button type="button" class="oa-btn" id="oa-voice-toggle">${prefs.voiceEnabled ? "Voz: ON" : "Voz: OFF"}</button>
            <button type="button" class="oa-btn" id="oa-min-btn">Min</button>
          </div>
        </div>
      </div>

      <button type="button" class="oa-fab" id="oa-fab-btn" title="Abrir ${esc(cfg.name)}" aria-label="Abrir asistente de ${esc(cfg.name)}">
        <img src="${esc(cfg.avatar)}" alt="${esc(cfg.name)}">
      </button>
    `;

    if (!speakingObserverAttached) {
      const observer = new MutationObserver(() => {
        if (isBusy) return;
        const speaking = host.classList.contains("is-speaking");
        setStatus(host, speaking ? "Hablando" : "Listo");
      });
      observer.observe(host, { attributes: true, attributeFilter: ["class"] });
      speakingObserverAttached = true;
    }

    const sendQuery = async (text) => {
      const clean = String(text || "").trim();
      if (!clean || isBusy) return;
      isBusy = true;
      setStatus(host, "Pensando");
      appendMessage("user", clean);
      renderThread(host);

      const reply = await buildReply(cfg, clean);
      appendMessage("bot", reply);
      renderThread(host);
      isBusy = false;
      setStatus(host, host.classList.contains("is-speaking") ? "Hablando" : "Listo");
      if (prefs.voiceEnabled) speak(reply);
    };

    host.querySelectorAll("[data-q]").forEach((btn) => {
      btn.onclick = () => sendQuery(btn.dataset.q);
    });

    host.querySelector("#oa-ctx-summary-btn").onclick = () => sendQuery("Resumir esta pestaña");

    host.querySelector("#oa-ask-form").onsubmit = (e) => {
      e.preventDefault();
      const inp = host.querySelector("#oa-ask-input");
      const val = inp.value;
      inp.value = "";
      sendQuery(val);
    };

    host.querySelector("#oa-copy-btn").onclick = () => {
      const lastBot = [...chatState.messages].reverse().find((m) => m.role === "bot");
      if (!lastBot || !navigator.clipboard) return;
      navigator.clipboard.writeText(lastBot.text).catch(() => {});
    };

    host.querySelector("#oa-clear-btn").onclick = () => {
      chatState = { greeted: true, messages: [{ role: "bot", text: cfg.greeting }] };
      saveChatState(currentMemberId, chatState);
      renderThread(host);
    };

    host.querySelector("#oa-speak-btn").onclick = () => {
      prefs.voiceEnabled = true;
      savePrefs();
      host.querySelector("#oa-voice-toggle").textContent = "Voz: ON";
      const lastBot = [...chatState.messages].reverse().find((m) => m.role === "bot");
      if (lastBot) speak(lastBot.text);
    };

    host.querySelector("#oa-voice-toggle").onclick = () => {
      prefs.voiceEnabled = !prefs.voiceEnabled;
      savePrefs();
      host.querySelector("#oa-voice-toggle").textContent = prefs.voiceEnabled ? "Voz: ON" : "Voz: OFF";
      if (!prefs.voiceEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        host.classList.remove("is-speaking");
      }
    };

    host.querySelector("#oa-min-btn").onclick = () => {
      prefs.minimized = true;
      savePrefs();
      host.classList.add("is-minimized");
    };

    host.querySelector("#oa-fab-btn").onclick = () => {
      prefs.minimized = !prefs.minimized;
      savePrefs();
      host.classList.toggle("is-minimized", prefs.minimized);
    };

    shellBuilt = true;
  }

  async function renderForSession(session) {
    currentSession = session;
    const memberId = Number(session?.member?.id || 0);
    const cfg = ASSISTANT_CONFIG[memberId];
    const existing = document.getElementById("oasis-member-assistant");

    if (!cfg || !session?.pin) {
      if (existing) existing.remove();
      currentMemberId = null;
      shellBuilt = false;
      speakingObserverAttached = false;
      chatState = { greeted: false, messages: [] };
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      return;
    }

    injectStyles();
    const isNewLogin = currentMemberId !== memberId;
    currentMemberId = memberId;

    if (!shellBuilt || !existing) {
      buildShell(cfg);
    }

    const host = document.getElementById("oasis-member-assistant");
    renderActions(host, cfg);

    if (isNewLogin) {
      chatState = loadChatState(memberId);
    }

    if (!chatState.greeted || !chatState.messages.length) {
      const ctx = getPageCtx();
      const [modData, balSummary] = await Promise.all([
        fetchModuleData(ctx.module),
        fetchBalancesSummary(session)
      ]);
      const liveNote = summarizeLiveData(ctx, modData, balSummary);
      chatState = {
        greeted: true,
        messages: [
          {
            role: "bot",
            text: `${cfg.greeting} Estás en ${ctx.title}: ${ctx.summary}${liveNote ? " " + liveNote : ""}`
          }
        ]
      };
      saveChatState(memberId, chatState);
      if (isNewLogin && prefs.voiceEnabled) speak(cfg.greeting);
    }

    renderThread(host);
  }

  loadPrefs();

  if (window.oasisCD && typeof window.oasisCD.onSessionChange === "function") {
    window.oasisCD.onSessionChange(renderForSession);
  } else {
    window.addEventListener("oasis:session-change", (e) => renderForSession(e.detail));
    window.addEventListener("DOMContentLoaded", () => {
      const s = window.oasisCD && window.oasisCD.getSession ? window.oasisCD.getSession() : null;
      renderForSession(s);
    });
  }
})();
