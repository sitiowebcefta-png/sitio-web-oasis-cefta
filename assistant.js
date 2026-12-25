(function () {
  const ASSISTANT_CONFIG = {
    101: {
      name: "Luciano",
      roleLabel: "Asistente de Presidencia",
      avatar: "assets/avatars/101.jpg",
      greeting: "Hola, soy Luciano. ¿Revisamos resoluciones, balances, actas o el seguimiento de las secretarías?",
      tips: [
        "Recordá que compras o gastos requieren aval de Presidencia o Secretaría General + Finanzas + comprobante.",
        "La conducción transitoria de Asuntos Estudiantiles sigue bajo seguimiento conjunto con Secretaría General.",
        "Chequeá que las actas se registren dentro de las 48 hs y que el Calendario 2027 mantenga el orden cronológico."
      ],
      quickReplies: [
        {
          q: "¿Qué revisar en balances?",
          a: "Controlá los movimientos EN_REVISION, verificá comprobantes y confirmá que todo egreso tenga aval antes de aprobar."
        },
        {
          q: "Estado de SAE",
          a: "Asuntos Estudiantiles está en conducción transitoria de Presidencia y Secretaría General (Res. 02/2026); conviene mantener al día convocatorias y delegados."
        },
        {
          q: "Resoluciones y actas",
          a: "Revisá folios, quórum y fechas de sesiones ordinarias para que lo votado en CD o Asamblea quede reflejado."
        }
      ],
      actions: [
        { label: "Fórmula", href: "formula-ejecutiva.html" },
        { label: "Balances", href: "balances.html" },
        { label: "Actas", href: "actas.html" },
        { label: "Calendario 2027", href: "calendario-2027.html" }
      ]
    }
  };

  const STORAGE_KEY = "oasis_assistant_prefs_v2";
  let voiceEnabled = false;
  let minimized = false;
  let currentMemberId = null;
  let currentMessage = "";

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      voiceEnabled = Boolean(p.voiceEnabled);
      minimized = Boolean(p.minimized);
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ voiceEnabled, minimized }));
    } catch (_) {}
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function speak(text) {
    const root = document.getElementById("oasis-member-assistant");
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "es-AR";
    utter.rate = 1.02;

    utter.onstart = () => root && root.classList.add("is-speaking");
    utter.onend = () => root && root.classList.remove("is-speaking");
    utter.onerror = () => root && root.classList.remove("is-speaking");

    window.speechSynthesis.speak(utter);
  }

  function answerQuestion(cfg, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return cfg.greeting;

    if (q.includes("balance") || q.includes("plata") || q.includes("gasto") || q.includes("finanza")) {
      return cfg.quickReplies[0].a;
    }
    if (q.includes("sae") || q.includes("estudiante") || q.includes("delegado") || q.includes("beca")) {
      return cfg.quickReplies[1].a;
    }
    if (q.includes("acta") || q.includes("resolu") || q.includes("vot") || q.includes("folio")) {
      return cfg.quickReplies[2].a;
    }
    if (q.includes("calendario") || q.includes("2027") || q.includes("fecha") || q.includes("mesa")) {
      return "En Calendario 2027 podés editar eventos base o agregados y mantener el orden cronológico por mes y día.";
    }
    return cfg.tips[Math.floor(Math.random() * cfg.tips.length)];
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
        width: 340px; max-width: calc(100vw - 32px);
        background: #fff; border: 1.5px solid #e5e7eb; border-top: 4px solid #7a0e19;
        border-radius: 18px; box-shadow: 0 18px 42px rgba(0,0,0,0.2); padding: 14px;
      }
      #oasis-member-assistant.is-minimized .oa-card { display: none; }
      .oa-head { display: flex; align-items: center; gap: 11px; margin-bottom: 10px; }
      .oa-avatar-wrap {
        width: 56px; height: 56px; border-radius: 14px; padding: 2px;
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
      .oa-sub { font-size: 0.74rem; color: #5a6069; margin: 2px 0 0 0; font-weight: 600; }
      .oa-status {
        margin-left: auto; font-size: 0.68rem; font-weight: 800; text-transform: uppercase;
        padding: 3px 8px; border-radius: 999px; background: #eaf4f2; color: #0d6355;
      }
      #oasis-member-assistant.is-speaking .oa-status {
        background: #fdf2f3; color: #7a0e19;
      }
      .oa-bubble {
        background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 12px;
        padding: 10px 12px; font-size: 0.84rem; line-height: 1.48; color: #1c1e21;
        margin-bottom: 9px;
      }
      .oa-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 9px; }
      .oa-chip {
        border: 1px solid #d1d5db; background: #fff; color: #374151;
        border-radius: 999px; padding: 4px 9px; font-size: 0.72rem; font-weight: 700; cursor: pointer;
      }
      .oa-chip:hover { border-color: #7a0e19; color: #7a0e19; }
      .oa-ask-row { display: flex; gap: 6px; margin-bottom: 9px; }
      .oa-input {
        flex: 1; min-width: 0; border: 1px solid #cbd5e1; border-radius: 8px;
        padding: 6px 9px; font-size: 0.8rem; font-family: inherit;
      }
      .oa-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
      .oa-link {
        font-size: 0.74rem; font-weight: 700; text-decoration: none;
        padding: 4px 9px; border-radius: 8px; background: #eaf4f2; color: #0d6355;
      }
      .oa-footer { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .oa-btn {
        border: 1px solid #cbd5e1; background: #fff; color: #1c1e21;
        border-radius: 8px; padding: 5px 9px; font-size: 0.74rem; font-weight: 700; cursor: pointer;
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

  function renderForSession(session) {
    const memberId = Number(session?.member?.id || 0);
    const cfg = ASSISTANT_CONFIG[memberId];
    const existing = document.getElementById("oasis-member-assistant");

    if (!cfg || !session?.pin) {
      if (existing) existing.remove();
      currentMemberId = null;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      return;
    }

    injectStyles();
    const isNewLogin = currentMemberId !== memberId;
    currentMemberId = memberId;

    if (isNewLogin || !currentMessage) {
      const tip = cfg.tips[Math.floor(Math.random() * cfg.tips.length)] || "";
      currentMessage = `${cfg.greeting} ${tip}`.trim();
    }

    const host = existing || document.createElement("div");
    host.id = "oasis-member-assistant";
    host.className = minimized ? "is-minimized" : "";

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

        <div class="oa-bubble" id="oa-bubble-text">${esc(currentMessage)}</div>

        <div class="oa-chips">
          ${cfg.quickReplies.map((r, i) => `<button type="button" class="oa-chip" data-qr="${i}">${esc(r.q)}</button>`).join("")}
        </div>

        <form class="oa-ask-row" id="oa-ask-form">
          <input class="oa-input" id="oa-ask-input" type="text" placeholder="Preguntale a Luciano...">
          <button type="submit" class="oa-btn">Enviar</button>
        </form>

        <div class="oa-actions">
          ${cfg.actions.map(a => `<a class="oa-link" href="${esc(a.href)}">${esc(a.label)} →</a>`).join("")}
        </div>

        <div class="oa-footer">
          <button type="button" class="oa-btn primary" id="oa-speak-btn">Hablar</button>
          <div style="display:flex; gap:6px;">
            <button type="button" class="oa-btn" id="oa-voice-toggle">${voiceEnabled ? "Voz: ON" : "Voz: OFF"}</button>
            <button type="button" class="oa-btn" id="oa-min-btn">Minimizar</button>
          </div>
        </div>
      </div>

      <button type="button" class="oa-fab" id="oa-fab-btn" title="Abrir ${esc(cfg.name)}" aria-label="Abrir asistente de ${esc(cfg.name)}">
        <img src="${esc(cfg.avatar)}" alt="${esc(cfg.name)}">
      </button>
    `;

    if (!existing) document.body.appendChild(host);

    const bubble = host.querySelector("#oa-bubble-text");
    const statusPill = host.querySelector("#oa-status-pill");

    const syncSpeakingState = () => {
      const speaking = host.classList.contains("is-speaking");
      if (statusPill) statusPill.textContent = speaking ? "Hablando" : "Listo";
    };

    const observer = new MutationObserver(syncSpeakingState);
    observer.observe(host, { attributes: true, attributeFilter: ["class"] });

    host.querySelectorAll("[data-qr]").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.qr);
        const reply = cfg.quickReplies[idx]?.a || cfg.greeting;
        currentMessage = reply;
        bubble.textContent = reply;
        if (voiceEnabled) speak(reply);
      };
    });

    host.querySelector("#oa-ask-form").onsubmit = (e) => {
      e.preventDefault();
      const inp = host.querySelector("#oa-ask-input");
      const reply = answerQuestion(cfg, inp.value);
      inp.value = "";
      currentMessage = reply;
      bubble.textContent = reply;
      if (voiceEnabled) speak(reply);
    };

    host.querySelector("#oa-speak-btn").onclick = () => {
      voiceEnabled = true;
      savePrefs();
      host.querySelector("#oa-voice-toggle").textContent = "Voz: ON";
      speak(currentMessage);
    };

    host.querySelector("#oa-voice-toggle").onclick = () => {
      voiceEnabled = !voiceEnabled;
      savePrefs();
      host.querySelector("#oa-voice-toggle").textContent = voiceEnabled ? "Voz: ON" : "Voz: OFF";
      if (!voiceEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        host.classList.remove("is-speaking");
      }
    };

    host.querySelector("#oa-min-btn").onclick = () => {
      minimized = true;
      savePrefs();
      host.classList.add("is-minimized");
    };

    host.querySelector("#oa-fab-btn").onclick = () => {
      minimized = !minimized;
      savePrefs();
      host.classList.toggle("is-minimized", minimized);
    };

    if (isNewLogin && voiceEnabled) {
      speak(cfg.greeting);
    }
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
