(function () {
  // ===== APP INSTALABLE (PWA) =====
  (function activarApp() {
    function agregar(selector, etiqueta, atributos) {
      if (document.querySelector(selector)) return;
      const el = document.createElement(etiqueta);
      Object.assign(el, atributos);
      document.head.appendChild(el);
    }
    agregar('link[rel="manifest"]', "link", { rel: "manifest", href: "manifest.json" });
    agregar('meta[name="theme-color"]', "meta", { name: "theme-color", content: "#7a0006" });
    agregar('link[rel="apple-touch-icon"]', "link", { rel: "apple-touch-icon", href: "icon-192.png" });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  })();

  // ===== 0. ASEGURAR VIEWPORT MÓVIL EN TODAS LAS PÁGINAS =====
  (function ensureViewport() {
    let meta = document.querySelector('meta[name="viewport"]');
    const desired = "width=device-width, initial-scale=1.0, viewport-fit=cover";
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "viewport";
      meta.content = desired;
      document.head.insertBefore(meta, document.head.firstChild);
    } else if (
      !/width\s*=\s*device-width/i.test(meta.content) ||
      /initial-scale\s*=\s*0\./i.test(meta.content)
    ) {
      meta.content = desired;
    }
  })();

  // ===== CONFIGURACIÓN DEL PORTAL CD =====
  const PORTAL_API_URL = "https://oasis-portal-cd.vercel.app/api/portal";
  const SESSION_STORAGE_KEY = "oasis_cd_session";
  const OFFICE_STORAGE_KEY = "oasis_oficina_v1";
  const INICIO_STORAGE_KEY = "oasis_inicio_v1";
  const OFFICE_POLL_MS = 60000;
  const EXEC_IDS = new Set([101, 102]);
  const BUZON_VIEWERS = new Set([101, 102, 103]); // Presidencia, Secretaría General y Asuntos Estudiantiles
  const FERIA_VIEWERS = new Set([101, 102, 104, 105]); // Presidencia, Sec. General, Recreación y Cultura, Ambiente
  const ASAMBLEA_EDITORS = new Set([101, 102]); // Sumá 108 si Actas también edita Asamblea
  const NOTICIAS_EDITORS = new Set([101, 102]); // Sumá 107 si Prensa y Difusión también edita Noticias
  const ACTAS_EDITORS = new Set([101, 102, 108]);
  const ESTATUTO_EDITORS = new Set([101, 102, 108]); // Presidencia, Sec. General y Actas
  const CALENDARIO_EDITORS = new Set([101, 102]);
  const CENTER_EMAIL = "centrodeestudiantes.fta@upc.edu.ar";

  if (!document.getElementById("oasis-google-fonts")) {
    const fontLink = document.createElement("link");
    fontLink.id = "oasis-google-fonts";
    fontLink.rel = "stylesheet";
    fontLink.href =
      "https://fonts.googleapis.com/css2?family=Outfit:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(fontLink);
  }

  if (!document.getElementById("oasis-layout-styles")) {
    const style = document.createElement("style");
    style.id = "oasis-layout-styles";
    style.textContent = `
      html, body {
        max-width: 100%;
        overflow-x: clip;
        margin: 0;
        padding: 0;
        -webkit-text-size-adjust: 100%;
      }

      /* ===== HEADER / MENÚ SUPERIOR ===== */
      .oasis-header-wrap {
        --oh-burgundy: #7a0e19;
        --oh-burgundy-dark: #5c0912;
        --oh-green: #0d6355;
        --oh-green-dark: #094a40;
        --oh-text: #1c1e21;
        --oh-muted: #525860;
        --oh-border: #e5e7eb;
        --oh-soft: #f8f9fa;
        --oh-surface: #ffffff;

        position: sticky;
        top: 0;
        z-index: 1000;
        width: 100%;
        background: var(--oh-surface);
        border-bottom: 1px solid rgba(0, 0, 0, 0.06);
        box-shadow: none;
        font-family: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }

      .oasis-header-wrap *,
      .oasis-header-wrap *::before,
      .oasis-header-wrap *::after {
        box-sizing: border-box;
      }

      .oasis-header-wrap a:focus-visible,
      .oasis-header-wrap button:focus-visible,
      .oasis-header-wrap input:focus-visible,
      .oasis-header-wrap select:focus-visible {
        outline: 3px solid #f59e0b;
        outline-offset: 2px;
      }

      .oasis-header-inner {
        max-width: 1360px;
        width: 100%;
        margin: 0 auto;
        padding: 8px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-width: 0;
      }

      .oasis-h-logo {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        text-decoration: none;
        flex-shrink: 0;
        min-width: 0;
        border-radius: 10px;
        padding: 2px 4px;
        transition: transform 0.18s ease;
      }
      .oasis-h-logo:hover { transform: scale(1.02); }
      .oasis-h-logo img {
        height: 36px;
        width: auto;
        display: block;
        border-radius: 8px;
        flex-shrink: 0;
      }
      .oasis-h-brand {
        display: flex;
        flex-direction: column;
        line-height: 1.08;
        min-width: 0;
      }
      .oasis-h-brand strong {
        font-family: "Outfit", "Inter", sans-serif;
        font-size: 0.92rem;
        font-weight: 800;
        color: var(--oh-burgundy);
        letter-spacing: -0.01em;
        white-space: nowrap;
      }
      .oasis-h-brand span {
        font-size: 0.64rem;
        font-weight: 700;
        color: var(--oh-green);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }

      .oasis-nav {
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        justify-content: center;
        min-width: 0;
      }
      .oasis-nav-list {
        display: flex;
        align-items: center;
        gap: 3px;
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .oasis-nav-item { position: relative; }

      .oasis-nav-link {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid #eef0f2;
        background: #f8f9fa;
        color: var(--oh-text);
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
      }
      .oasis-nav-link:hover,
      .oasis-nav-item.open > .oasis-nav-link {
        background: #fdf2f3;
        border-color: #f1c6cb;
        color: var(--oh-burgundy);
      }
      .oasis-nav-link.is-active {
        background: #fdf2f3;
        border-color: #f1c6cb;
        color: var(--oh-burgundy);
        box-shadow: inset 0 -2px 0 var(--oh-burgundy);
      }
      .oasis-caret {
        display: inline-block;
        font-size: 0.68rem;
        transition: transform 0.2s ease;
      }
      .oasis-nav-item.open > .oasis-nav-link .oasis-caret {
        transform: rotate(180deg);
      }

      .oasis-dropdown {
        position: absolute;
        top: calc(100% + 10px);
        left: 0;
        min-width: 280px;
        background: #ffffff;
        border: 1px solid var(--oh-border);
        border-top: 3px solid var(--oh-burgundy);
        border-radius: 16px;
        padding: 8px;
        list-style: none;
        margin: 0;
        box-shadow: 0 18px 40px rgba(17, 19, 24, 0.12);
        opacity: 0;
        visibility: hidden;
        transform: translateY(8px) scale(0.98);
        transform-origin: top left;
        transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.2s;
        z-index: 1005;
      }
      .oasis-nav-item:last-child .oasis-dropdown {
        left: auto;
        right: 0;
        transform-origin: top right;
      }
      .oasis-dropdown.cols-2 {
        min-width: 460px;
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 4px;
      }
      .oasis-nav-item.open > .oasis-dropdown {
        opacity: 1;
        visibility: visible;
        transform: translateY(0) scale(1);
      }
      .oasis-dropdown a {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 9px 11px;
        border-radius: 10px;
        text-decoration: none;
        color: var(--oh-text);
        transition: background 0.15s ease, transform 0.15s ease;
      }
      .oasis-dropdown a:hover {
        background: var(--oh-soft);
        transform: translateX(2px);
      }
      .oasis-dd-ico {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: #fdf2f3;
        color: var(--oh-burgundy);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.95rem;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .oasis-dropdown.green-accent { border-top-color: var(--oh-green); }
      .oasis-dropdown.green-accent .oasis-dd-ico {
        background: #eaf4f2;
        color: var(--oh-green);
      }
      .oasis-dd-text strong {
        display: block;
        font-size: 0.85rem;
        font-weight: 700;
        color: var(--oh-text);
        line-height: 1.25;
      }
      .oasis-dropdown a:hover .oasis-dd-text strong { color: var(--oh-burgundy); }
      .oasis-dropdown.green-accent a:hover .oasis-dd-text strong { color: var(--oh-green); }
      .oasis-dd-text small {
        display: block;
        font-size: 0.74rem;
        color: var(--oh-muted);
        margin-top: 2px;
        line-height: 1.3;
      }

      .oasis-h-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .oasis-icon-btn {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        border: 1px solid var(--oh-border);
        background: #ffffff;
        color: var(--oh-text);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.16s ease;
        padding: 0;
        flex-shrink: 0;
      }
      .oasis-icon-btn:hover {
        border-color: var(--oh-burgundy);
        color: var(--oh-burgundy);
        background: #fdf2f3;
      }
      .oasis-icon-btn[aria-expanded="true"] {
        background: var(--oh-burgundy);
        border-color: var(--oh-burgundy);
        color: #ffffff;
      }

      .oasis-cd-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 6px 9px;
        border-radius: 8px;
        border: 1.5px solid var(--oh-burgundy);
        background: #ffffff;
        color: var(--oh-burgundy);
        font-family: inherit;
        font-size: 0.77rem;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.18s ease;
        line-height: 1;
        flex-shrink: 0;
      }
      .oasis-cd-btn:hover {
        background: #fdf2f3;
        transform: translateY(-1px);
      }
      .oasis-cd-btn.is-logged {
        background: var(--oh-burgundy);
        color: #ffffff;
        border-color: var(--oh-burgundy);
      }
      .oasis-cd-btn.is-logged:hover {
        background: var(--oh-burgundy-dark);
      }
      .oasis-edit-btn {
        border-color: var(--oh-green);
        color: var(--oh-green);
        background: #eaf4f2;
      }
      .oasis-edit-btn:hover {
        background: var(--oh-green);
        color: #ffffff;
      }
      #oh-btn-edit-page.is-allowed {
        display: inline-flex !important;
        visibility: visible !important;
        opacity: 1 !important;
      }

      .oasis-cta-buzon {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 7px 11px;
        border-radius: 8px;
        background: var(--oh-green);
        color: #ffffff;
        font-size: 0.77rem;
        font-weight: 700;
        text-decoration: none;
        white-space: nowrap;
        transition: background 0.18s ease, transform 0.18s ease;
        flex-shrink: 0;
      }
      .oasis-cta-buzon:hover {
        background: var(--oh-green-dark);
        color: #ffffff;
        transform: translateY(-1px);
      }

      @media (max-width: 1320px) {
        .oasis-h-brand span { display: none; }
        .oasis-nav-link { padding: 6px 6px; font-size: 0.76rem; }
      }

      @media (max-width: 1220px) {
        .oasis-cta-buzon .cta-txt { display: none; }
        .oasis-cta-buzon::after { content: "Buzón"; }
      }

      .oasis-utility-bar {
        display: none;
        border-top: 1px solid var(--oh-border);
        background: var(--oh-soft);
        padding: 12px 20px;
      }
      .oasis-utility-bar.open {
        display: block;
        animation: oh-slide 0.2s ease;
      }
      @keyframes oh-slide {
        from { opacity: 0; transform: translateY(-6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .oasis-utility-inner { max-width: 900px; margin: 0 auto; }
      .oasis-quick-search-box { position: relative; }
      .oasis-quick-search-input {
        width: 100%;
        padding: 10px 16px 10px 40px;
        border-radius: 12px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        font-family: inherit;
        font-size: 0.92rem;
        color: var(--oh-text);
      }
      .oasis-quick-search-input:focus {
        border-color: var(--oh-burgundy);
        outline: none;
        box-shadow: 0 0 0 3px rgba(122, 14, 25, 0.12);
      }
      .oasis-quick-search-ico {
        position: absolute;
        left: 14px;
        top: 50%;
        transform: translateY(-50%);
        pointer-events: none;
        color: var(--oh-muted);
      }
      .oasis-search-results {
        margin-top: 8px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 8px;
        max-height: 240px;
        overflow-y: auto;
      }
      .oasis-search-results a {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background: #ffffff;
        border: 1px solid var(--oh-border);
        border-radius: 10px;
        text-decoration: none;
        color: var(--oh-text);
        font-size: 0.84rem;
        font-weight: 700;
      }
      .oasis-search-results a:hover {
        border-color: var(--oh-burgundy);
        color: var(--oh-burgundy);
        background: #fdf2f3;
      }
      .oasis-a11y-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .oasis-a11y-btns { display: flex; flex-wrap: wrap; gap: 8px; }
      .oasis-a11y-btn {
        padding: 7px 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: var(--oh-text);
        font-family: inherit;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
      }
      .oasis-a11y-btn:hover { border-color: var(--oh-burgundy); color: var(--oh-burgundy); }
      .oasis-a11y-btn.active { background: var(--oh-burgundy); color: #ffffff; border-color: var(--oh-burgundy); }

      /* ===== MODAL GENÉRICO FLOTANTE DE EDICIÓN (TODAS LAS PESTAÑAS) ===== */
      .oasis-modal-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.68);
        z-index: 9998;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .oasis-modal-backdrop.show { display: flex; }
      .oasis-modal-box {
        background: #ffffff;
        border-radius: 20px;
        width: 100%;
        max-width: 880px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        text-align: left;
      }
      .oasis-modal-box * { box-sizing: border-box; }
      .oasis-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 20px;
        border-bottom: 1px solid #e5e7eb;
        background: #fdf2f3;
        flex-shrink: 0;
      }
      .oasis-modal-head h2 {
        margin: 0;
        font-family: "Outfit", sans-serif;
        font-size: 1.12rem;
        font-weight: 800;
        color: #7a0e19;
      }
      .oasis-modal-close {
        min-width: 40px;
        min-height: 40px;
        border: 0;
        background: transparent;
        font-size: 1.6rem;
        font-weight: 800;
        color: #1c1e21;
        cursor: pointer;
        line-height: 1;
        border-radius: 8px;
      }
      .oasis-modal-close:hover { background: rgba(122, 14, 25, 0.08); }
      .oasis-modal-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-x: hidden;
        overflow-y: auto;
        padding: 20px;
        background: #ffffff;
      }
      .oasis-modal-foot {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 14px 20px;
        border-top: 1px solid #e5e7eb;
        background: #f8f9fa;
        flex-shrink: 0;
        min-width: 0;
      }
      .oasis-modal-save-btn {
        position: relative;
        z-index: 3;
        flex: 0 0 auto;
        display: inline-flex !important;
        opacity: 1 !important;
        visibility: visible !important;
        min-height: 40px;
        padding: 8px 16px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.86rem;
        cursor: pointer;
        background: #7a0e19;
        color: #ffffff;
        border: 1.5px solid #7a0e19;
      }
      .oasis-modal-save-btn.is-green {
        background: #0d6355;
        border-color: #0d6355;
        color: #ffffff;
      }

      /* ===== MODAL LOGIN COMISIÓN DIRECTIVA ===== */
      .oasis-cd-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 17, 21, 0.65);
        backdrop-filter: blur(4px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 9999;
        font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .oasis-cd-backdrop.open { display: flex; }
      .oasis-cd-modal {
        width: 100%;
        max-width: 420px;
        background: #ffffff;
        color: #1c1e21;
        border-radius: 18px;
        border-top: 5px solid #7a0e19;
        padding: 24px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        position: relative;
        animation: oh-slide 0.2s ease;
      }
      .oasis-cd-modal * { box-sizing: border-box; }
      .oasis-cd-close {
        position: absolute;
        top: 14px;
        right: 14px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 1px solid #e5e7eb;
        background: #f8f9fa;
        color: #525860;
        font-size: 1rem;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .oasis-cd-close:hover { background: #fdf2f3; color: #7a0e19; border-color: #7a0e19; }
      .oasis-cd-eyebrow {
        display: inline-block;
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #0d6355;
        background: #eaf4f2;
        padding: 4px 10px;
        border-radius: 999px;
        margin-bottom: 10px;
      }
      .oasis-cd-modal h3 {
        margin: 0 0 6px;
        font-family: "Outfit", sans-serif;
        font-size: 1.3rem;
        color: #1c1e21;
      }
      .oasis-cd-modal p {
        margin: 0 0 18px;
        font-size: 0.88rem;
        color: #525860;
        line-height: 1.45;
      }
      .oasis-cd-label {
        display: block;
        font-size: 0.8rem;
        font-weight: 700;
        color: #1c1e21;
        margin-bottom: 6px;
      }
      .oasis-cd-field {
        width: 100%;
        padding: 11px 12px;
        border-radius: 10px;
        border: 1.5px solid #d1d5db;
        background: #f9fafb;
        color: #1c1e21;
        font-family: inherit;
        font-size: 0.92rem;
        margin-bottom: 14px;
      }
      .oasis-cd-field:focus {
        outline: none;
        border-color: #7a0e19;
        background: #ffffff;
        box-shadow: 0 0 0 3px rgba(122, 14, 25, 0.12);
      }
      .oasis-cd-submit {
        width: 100%;
        padding: 12px;
        border-radius: 10px;
        border: 0;
        background: #7a0e19;
        color: #ffffff;
        font-family: inherit;
        font-size: 0.92rem;
        font-weight: 800;
        cursor: pointer;
        transition: background 0.18s ease;
      }
      .oasis-cd-submit:hover { background: #5c0912; }
      .oasis-cd-submit:disabled { opacity: 0.6; cursor: not-allowed; }
      .oasis-cd-logout {
        width: 100%;
        padding: 11px;
        border-radius: 10px;
        border: 1.5px solid #d1d5db;
        background: #ffffff;
        color: #1c1e21;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 700;
        cursor: pointer;
      }
      .oasis-cd-logout:hover { border-color: #7a0e19; color: #7a0e19; background: #fdf2f3; }
      .oasis-cd-error {
        margin-top: 10px;
        font-size: 0.84rem;
        font-weight: 700;
        color: #b91c1c;
        min-height: 18px;
      }
      .oasis-cd-profile-box {
        background: #f8f9fa;
        border: 1px solid #e5e7eb;
        border-left: 4px solid #0d6355;
        border-radius: 12px;
        padding: 14px;
        margin-bottom: 16px;
        font-size: 0.88rem;
      }
      .oasis-cd-profile-box strong { display: block; font-size: 1rem; color: #1c1e21; margin-bottom: 2px; }
      .oasis-cd-profile-box span { color: #525860; font-size: 0.82rem; }

      .oasis-menu-toggle {
        display: none;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        border: 1px solid var(--oh-border);
        background: #ffffff;
        color: var(--oh-burgundy);
        font-size: 1.15rem;
        font-weight: 800;
        cursor: pointer;
        align-items: center;
        justify-content: center;
        padding: 0;
        flex-shrink: 0;
      }
      .oasis-sr-only, .of-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      @media (max-width: 1200px) {
        .oasis-menu-toggle { display: inline-flex !important; visibility: visible !important; opacity: 1 !important; }
        .oasis-h-brand span { display: none; }
        .oasis-cd-btn .cd-txt { display: none; }
        .oasis-nav {
          display: none;
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          width: 100%;
          max-width: 100%;
          background: #ffffff;
          border-top: 1px solid var(--oh-border);
          border-bottom: 2px solid var(--oh-burgundy);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.14);
          padding: 12px 16px 22px;
          max-height: calc(100vh - 68px);
          overflow-y: auto;
          overflow-x: hidden;
          justify-content: flex-start;
        }
        .oasis-nav.open { display: block; animation: oh-slide 0.2s ease; }
        .oasis-nav-list {
          flex-direction: column;
          align-items: stretch;
          gap: 4px;
          width: 100%;
        }
        .oasis-nav-item { width: 100%; min-width: 0; }
        .oasis-nav-link {
          width: 100%;
          justify-content: space-between;
          padding: 11px 10px;
          font-size: 0.95rem;
          white-space: normal;
        }
        .oasis-dropdown,
        .oasis-dropdown.cols-2 {
          position: static;
          width: auto;
          min-width: 0;
          max-width: 100%;
          display: none;
          grid-template-columns: 1fr;
          box-shadow: none;
          border: 0;
          border-left: 3px solid var(--oh-burgundy);
          border-radius: 0;
          margin: 4px 0 8px 10px;
          padding: 4px 0 4px 10px;
          opacity: 1;
          visibility: visible;
          transform: none;
        }
        .oasis-dropdown.green-accent { border-left-color: var(--oh-green); }
        .oasis-nav-item.open > .oasis-dropdown { display: grid; }
      }

      @media (max-width: 768px) {
        .oasis-header-inner { padding: 8px 10px; gap: 6px; }
        .oasis-h-logo img { height: 30px; }
        .oasis-h-brand strong { font-size: 0.82rem; }
        .oasis-h-actions { gap: 4px; }
        .oasis-icon-btn { width: 30px; height: 30px; font-size: 0.78rem; }
        .oasis-cd-btn {
          width: 30px;
          height: 30px;
          padding: 0;
          border: 1px solid var(--oh-border);
          background: #ffffff;
          box-shadow: none;
        }
        .oasis-cd-btn.oasis-edit-btn {
          background: #eaf4f2;
          border-color: var(--oh-green);
          color: var(--oh-green);
        }
        .oasis-cd-btn .cd-txt { display: none; }
        .oasis-cta-buzon { padding: 6px 8px; font-size: 0.72rem; }
        .oasis-menu-toggle {
          display: inline-flex !important;
          visibility: visible !important;
          opacity: 1 !important;
          width: 32px;
          height: 32px;
          font-size: 1.05rem;
        }

        main [style*="grid-template-columns"],
        section [style*="grid-template-columns"] {
          grid-template-columns: 1fr !important;
        }
      }

      @media (max-width: 400px) {
        .oasis-h-brand strong { font-size: 0.74rem; }
        .oasis-cta-buzon .cta-txt { display: none; }
        .oasis-cta-buzon::after { content: "Buzón"; }
      }

      /* ===== FOOTER / PIE DE PÁGINA ===== */
      .oasis-footer {
        --of-burgundy: #7a0e19;
        --of-burgundy-hover: #991321;
        --of-emerald: #0d6355;
        --of-emerald-hover: #117a69;
        --of-bg: #16171b;
        --of-surface: #212228;
        --of-border: rgba(255, 255, 255, 0.14);
        --of-text: #ffffff;
        --of-muted: #d1d5db;

        font-family: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: var(--of-bg) !important;
        color: var(--of-text) !important;
        width: 100%;
        position: relative;
        margin: 0;
        border-top: 4px solid var(--of-burgundy);
        overflow-x: clip;
      }

      .oasis-footer *,
      .oasis-footer *::before,
      .oasis-footer *::after {
        box-sizing: border-box;
      }

      .oasis-footer h2,
      .oasis-footer h3 {
        font-family: "Outfit", "Inter", "Plus Jakarta Sans", sans-serif;
        color: #ffffff !important;
      }

      .oasis-footer a:focus-visible,
      .oasis-footer button:focus-visible {
        outline: 3px solid #f59e0b;
        outline-offset: 2px;
        border-radius: 6px;
      }

      .oasis-footer-inner {
        max-width: 1240px;
        margin: 0 auto;
        padding: 52px 24px 28px;
      }

      .oasis-footer-grid {
        display: grid;
        grid-template-columns: 1.35fr 1fr 1fr 1fr;
        gap: 34px;
        margin-bottom: 36px;
      }

      .oasis-f-brand {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
        text-decoration: none !important;
      }
      .oasis-f-brand img {
        max-height: 46px;
        width: auto;
        border-radius: 10px;
        display: block;
      }
      .oasis-f-brand-title {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 800;
        color: #ffffff !important;
        letter-spacing: 0.02em;
        line-height: 1.15;
      }
      .oasis-f-brand-sub {
        display: block;
        font-size: 0.78rem;
        color: #9eead9 !important;
        font-weight: 700;
      }
      .oasis-f-desc {
        font-size: 0.87rem;
        line-height: 1.6;
        color: var(--of-muted) !important;
        margin: 0 0 16px;
      }

      .oasis-f-sede {
        font-size: 0.84rem;
        color: #f3f4f6 !important;
        line-height: 1.55;
        padding: 14px 16px;
        background: var(--of-surface);
        border: 1px solid var(--of-border);
        border-left: 4px solid var(--of-emerald);
        border-radius: 12px;
      }
      .oasis-f-sede-row { margin: 0 0 6px 0; }
      .oasis-f-sede-row:last-child { margin-bottom: 0; }
      .oasis-f-sede a {
        color: #86efac !important;
        text-decoration: underline !important;
        text-underline-offset: 3px;
        font-weight: 700;
      }
      .oasis-f-sede a:hover { color: #ffffff !important; }

      .oasis-f-copy-btn {
        background: #2b3a3a;
        border: 1px solid #4b6363;
        color: #9eead9 !important;
        font-family: inherit;
        font-size: 0.76rem;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 6px;
        cursor: pointer;
        margin-left: 6px;
        transition: background 0.16s ease, color 0.16s ease;
      }
      .oasis-f-copy-btn:hover {
        background: var(--of-emerald);
        border-color: var(--of-emerald);
        color: #ffffff !important;
      }

      .oasis-f-live {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.78rem;
        font-weight: 700;
        color: #e5e7eb;
        margin-bottom: 6px;
      }
      .oasis-f-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ef4444;
        display: inline-block;
        flex-shrink: 0;
      }
      .oasis-f-dot.open {
        background: #22c55e;
        box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.3);
      }
      .oasis-f-dot.amber {
        background: #f59e0b;
        box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25);
      }

      .oasis-f-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 16px;
      }
      .oasis-footer a.oasis-f-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 17px;
        border-radius: 999px;
        font-size: 0.84rem;
        font-weight: 700;
        text-decoration: none !important;
        color: #ffffff !important;
        background: var(--of-emerald) !important;
        border: 1px solid rgba(255, 255, 255, 0.15);
        transition: background 0.18s ease, transform 0.18s ease;
      }
      .oasis-footer a.oasis-f-pill.burgundy { background: var(--of-burgundy) !important; }
      .oasis-footer a.oasis-f-pill:hover {
        background: var(--of-emerald-hover) !important;
        transform: translateY(-2px);
      }
      .oasis-footer a.oasis-f-pill.burgundy:hover {
        background: var(--of-burgundy-hover) !important;
      }

      .oasis-f-col h3 {
        font-size: 0.8rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #ffffff !important;
        margin: 0 0 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--of-border);
      }
      .oasis-f-links {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 9px;
      }
      .oasis-f-links a {
        color: #e5e7eb !important;
        text-decoration: none !important;
        font-size: 0.87rem;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 3px 0;
        transition: color 0.16s ease, transform 0.16s ease;
      }
      .oasis-f-links a .of-link-txt {
        border-bottom: 1px solid transparent;
        transition: border-color 0.16s ease;
      }
      .oasis-f-links a:hover {
        color: #ffffff !important;
        transform: translateX(4px);
      }
      .oasis-f-links a:hover .of-link-txt {
        border-bottom-color: rgba(255, 255, 255, 0.5);
      }

      .oasis-footer-bottom {
        border-top: 1px solid var(--of-border);
        padding-top: 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        font-size: 0.82rem;
        color: var(--of-muted) !important;
      }
      .oasis-f-bottom-right {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
      }
      .oasis-f-legal { display: flex; flex-wrap: wrap; gap: 16px; }
      .oasis-f-legal a {
        color: #e5e7eb !important;
        text-decoration: underline !important;
        text-underline-offset: 3px;
        text-decoration-color: rgba(255, 255, 255, 0.35) !important;
      }
      .oasis-f-legal a:hover {
        color: #ffffff !important;
        text-decoration-color: #ffffff !important;
      }

      .oasis-f-top-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 999px;
        background: var(--of-surface);
        border: 1px solid var(--of-border);
        color: #ffffff !important;
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
      }
      .oasis-f-top-btn:hover {
        background: var(--of-burgundy);
        border-color: var(--of-burgundy);
        transform: translateY(-2px);
      }

      .oasis-f-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(16px);
        background: #111318;
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.2);
        padding: 10px 20px;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 700;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
        z-index: 10000;
      }
      .oasis-f-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }

      @media (max-width: 980px) {
        .oasis-footer-grid { grid-template-columns: 1fr 1fr; }
      }
      @media (max-width: 600px) {
        .oasis-footer-grid { grid-template-columns: 1fr; gap: 28px; }
        .oasis-footer-inner { padding: 40px 20px 24px; }
        .oasis-footer-bottom { flex-direction: column; align-items: flex-start; }
      }

      @media (prefers-reduced-motion: reduce) {
        .oasis-h-logo,
        .oasis-nav-link,
        .oasis-caret,
        .oasis-dropdown,
        .oasis-dropdown a,
        .oasis-icon-btn,
        .oasis-cd-btn,
        .oasis-cta-buzon,
        .oasis-f-links a,
        .oasis-f-links a .of-link-txt,
        .oasis-footer a.oasis-f-pill,
        .oasis-f-copy-btn,
        .oasis-f-top-btn,
        .oasis-f-toast { transition: none; }
        .oasis-utility-bar.open,
        .oasis-nav.open,
        .oasis-cd-modal { animation: none; }
      }
    `;
    document.head.appendChild(style);
  }

  // ===== NORMALIZACIÓN DE RUTA =====
  function normalizePageSlug(rawPath) {
    const clean = String(rawPath || "")
      .split("?")[0]
      .split("#")[0]
      .replace(/\/+$/, "");
    const last = (clean.split("/").pop() || "index.html").toLowerCase();
    return last.endsWith(".html") ? last.slice(0, -5) : last;
  }

  const currentSlug = normalizePageSlug(window.location.pathname || "index.html");

  // ===== CONTRATO DE SESIÓN UNIFICADO =====
  function normalizeSession(rawSession) {
    if (!rawSession || typeof rawSession !== "object") return null;
    const memberSrc =
      rawSession.member && typeof rawSession.member === "object"
        ? rawSession.member
        : rawSession.user && typeof rawSession.user === "object"
        ? rawSession.user
        : rawSession;

    const id = Number(memberSrc.id ?? memberSrc.memberId ?? rawSession.memberId);
    if (!Number.isFinite(id) || id <= 0) return null;

    const pin = String(
      rawSession.pin ??
        memberSrc.pin ??
        sessionStorage.getItem("oasis_cd_pin") ??
        localStorage.getItem("oasis_cd_pin") ??
        ""
    ).trim();

    return {
      member: {
        id,
        name: String(memberSrc.name || `Miembro ${id}`).trim(),
        role: String(memberSrc.role || "cd").trim(),
        area: String(memberSrc.area || "Comisión Directiva").trim(),
      },
      pin,
    };
  }

  function readStoredSession() {
    for (const store of [localStorage, sessionStorage]) {
      for (const key of [SESSION_STORAGE_KEY, "oasisSession", "oasis_session", "oasisUser"]) {
        try {
          const raw = store.getItem(key);
          if (!raw) continue;
          const normalized = normalizeSession(JSON.parse(raw));
          if (normalized) return normalized;
        } catch (_) {}
      }
    }
    return null;
  }

  const sessionListeners = new Set();

  function getSession() {
    return readStoredSession();
  }

  function getMemberInfo(session = getSession()) {
    const norm = normalizeSession(session);
    return norm ? norm.member : null;
  }

  function getMemberId(session = getSession()) {
    const info = getMemberInfo(session);
    return info ? info.id : NaN;
  }

  function getPin(session = getSession()) {
    const norm = normalizeSession(session);
    return norm ? norm.pin : "";
  }

  function canEdit(allowedIds, session = getSession()) {
    const id = getMemberId(session);
    if (!Number.isFinite(id)) return false;
    if (allowedIds instanceof Set) return allowedIds.has(id);
    if (Array.isArray(allowedIds)) return allowedIds.map(Number).includes(id);
    return EXEC_IDS.has(id);
  }

  function isExec(session = getSession()) {
    return canEdit(EXEC_IDS, session);
  }

  function hasAnyCdSession(session = getSession()) {
    return Number.isFinite(getMemberId(session));
  }

  function emitSessionChange(session) {
    const normalized = normalizeSession(session);
    sessionListeners.forEach((fn) => {
      try { fn(normalized); } catch (_) {}
    });
    window.dispatchEvent(new CustomEvent("oasis:session-change", { detail: normalized }));
  }

  function setSession(rawSession) {
    const normalized = normalizeSession(rawSession);
    try {
      if (normalized) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
        if (normalized.pin) {
          sessionStorage.setItem("oasis_cd_pin", normalized.pin);
          localStorage.setItem("oasis_cd_pin", normalized.pin);
        }
      } else {
        for (const key of [SESSION_STORAGE_KEY, "oasisSession", "oasis_session", "oasisUser", "oasis_cd_pin"]) {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        }
      }
    } catch (_) {}
    updateCdUI();
    emitSessionChange(normalized);
  }

  function clearSession() {
    setSession(null);
  }

  function onSessionChange(callback, { immediate = true } = {}) {
    if (typeof callback !== "function") return () => {};
    sessionListeners.add(callback);
    if (immediate) {
      try { callback(getSession()); } catch (_) {}
    }
    return () => sessionListeners.delete(callback);
  }

  function trapFocus(e, container) {
    if (e.key !== "Tab" || !container) return;
    const focusables = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    const visible = Array.from(focusables).filter((el) => el.offsetParent !== null);
    if (!visible.length) return;
    const first = visible[0];
    const last = visible[visible.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // 3. HTML del Header
  const headerHTML = `
    <header class="oasis-header-wrap" id="oasis-header">
      <div class="oasis-header-inner">
        <a href="index.html" class="oasis-h-logo" aria-label="CEFTA OASIS — Volver a la página de inicio">
          <img src="https://oasiscefta.odoo.com/web/image/440-c516bb04/IMG-20261030-WA0053.png" alt="">
          <div class="oasis-h-brand">
            <strong>CEFTA OASIS</strong>
            <span>FTA • UPC 2026–2027</span>
          </div>
        </a>

        <nav class="oasis-nav" id="oasis-nav" aria-label="Navegación principal del portal">
          <ul class="oasis-nav-list">
            <li class="oasis-nav-item"><a href="index.html" class="oasis-nav-link">Inicio</a></li>
            <li class="oasis-nav-item">
              <button type="button" class="oasis-nav-link" aria-expanded="false" aria-haspopup="true" aria-controls="dd-institucional">
                Institucional <span class="oasis-caret" aria-hidden="true">▾</span>
              </button>
              <ul class="oasis-dropdown cols-2" id="dd-institucional">
                <li><a href="formula-ejecutiva.html"><span class="oasis-dd-ico" aria-hidden="true">🏛️</span><span class="oasis-dd-text"><strong>Fórmula Ejecutiva</strong><small>Presidencia, Sec. General y resoluciones</small></span></a></li>
                <li><a href="calendario-de-oficina.html"><span class="oasis-dd-ico" aria-hidden="true">🗓️</span><span class="oasis-dd-text"><strong>Calendario de oficina</strong><small>Horarios de guardia y trámites</small></span></a></li>
                <li><a href="cuerpo-de-delegados.html"><span class="oasis-dd-ico" aria-hidden="true">🤝</span><span class="oasis-dd-text"><strong>Cuerpo de Delegados</strong><small>Representación por carrera y curso</small></span></a></li>
                <li><a href="asamblea-general.html"><span class="oasis-dd-ico" aria-hidden="true">📣</span><span class="oasis-dd-text"><strong>Asamblea General</strong><small>Órgano soberano de estudiantes</small></span></a></li>
                <li><a href="estatuto-y-transparencia.html"><span class="oasis-dd-ico" aria-hidden="true">📜</span><span class="oasis-dd-text"><strong>Estatuto y transparencia</strong><small>Articulado oficial y descargas</small></span></a></li>
                <li><a href="noticias-y-novedades.html"><span class="oasis-dd-ico" aria-hidden="true">📰</span><span class="oasis-dd-text"><strong>Noticias y novedades</strong><small>Comunicados y anuncios recientes</small></span></a></li>
                <li><a href="archivo-historico.html"><span class="oasis-dd-ico" aria-hidden="true">🕰️</span><span class="oasis-dd-text"><strong>Archivo Histórico</strong><small>Hitos y memoria institucional</small></span></a></li>
              </ul>
            </li>
            <li class="oasis-nav-item">
              <button type="button" class="oasis-nav-link" aria-expanded="false" aria-haspopup="true" aria-controls="dd-secretarias">
                Secretarías <span class="oasis-caret" aria-hidden="true">▾</span>
              </button>
              <ul class="oasis-dropdown cols-2 green-accent" id="dd-secretarias">
                <li><a href="asuntos-estudiantiles.html"><span class="oasis-dd-ico" aria-hidden="true">🎓</span><span class="oasis-dd-text"><strong>Asuntos Estudiantiles</strong><small>Becas, cursado y defensa gremial</small></span></a></li>
                <li><a href="ambiente.html"><span class="oasis-dd-ico" aria-hidden="true">🌿</span><span class="oasis-dd-text"><strong>Ambiente</strong><small>Sustentabilidad y territorio</small></span></a></li>
                <li><a href="prensa-y-difusion.html"><span class="oasis-dd-ico" aria-hidden="true">📢</span><span class="oasis-dd-text"><strong>Prensa y Difusión</strong><small>Comunicación oficial y redes</small></span></a></li>
                <li><a href="finanzas.html"><span class="oasis-dd-ico" aria-hidden="true">💼</span><span class="oasis-dd-text"><strong>Finanzas</strong><small>Balances y control patrimonial</small></span></a></li>
                <li><a href="actas.html"><span class="oasis-dd-ico" aria-hidden="true">🗂️</span><span class="oasis-dd-text"><strong>Actas</strong><small>Registro formal y archivo</small></span></a></li>
                <li><a href="recreacion-y-cultura.html"><span class="oasis-dd-ico" aria-hidden="true">🎨</span><span class="oasis-dd-text"><strong>Recreación y Cultura</strong><small>Eventos, talleres y deporte</small></span></a></li>
              </ul>
            </li>
            <li class="oasis-nav-item"><a href="ingreso-2027.html" class="oasis-nav-link">Ingreso 2027</a></li>
            <li class="oasis-nav-item">
              <button type="button" class="oasis-nav-link" aria-expanded="false" aria-haspopup="true" aria-controls="dd-sesiones">
                Sesiones en vivo <span class="oasis-caret" aria-hidden="true">▾</span>
              </button>
              <ul class="oasis-dropdown" id="dd-sesiones">
                <li><a href="votaciones-asambleas-generales.html"><span class="oasis-dd-ico" aria-hidden="true">🗳️</span><span class="oasis-dd-text"><strong>Asambleas Generales</strong><small>Tablero de votaciones en vivo</small></span></a></li>
                <li><a href="votaciones-comision-directiva.html"><span class="oasis-dd-ico" aria-hidden="true">⚖️</span><span class="oasis-dd-text"><strong>Comisión Directiva</strong><small>Sesiones, quórum y mayoría</small></span></a></li>
              </ul>
            </li>
            <li class="oasis-nav-item">
              <button type="button" class="oasis-nav-link" aria-expanded="false" aria-haspopup="true" aria-controls="dd-vida">
                Vida estudiantil <span class="oasis-caret" aria-hidden="true">▾</span>
              </button>
              <ul class="oasis-dropdown green-accent" id="dd-vida">
                <li><a href="calendario-2027.html"><span class="oasis-dd-ico" aria-hidden="true">📅</span><span class="oasis-dd-text"><strong>Calendario 2027</strong><small>Fechas académicas y mesas</small></span></a></li>
                <li><a href="carreras.html"><span class="oasis-dd-ico" aria-hidden="true">🧭</span><span class="oasis-dd-text"><strong>Carreras</strong><small>Oferta académica y planes</small></span></a></li>
                <li><a href="reglamento-general-de-cursado.html"><span class="oasis-dd-ico" aria-hidden="true">📘</span><span class="oasis-dd-text"><strong>Reglamento de Cursado</strong><small>Condiciones y correlatividades</small></span></a></li>
                <li><a href="bienestar-y-servicios.html"><span class="oasis-dd-ico" aria-hidden="true">🚌</span><span class="oasis-dd-text"><strong>Bienestar y servicios</strong><small>Becas, boleto y protocolo UPC</small></span></a></li>
                <li><a href="feria-emprendedora.html"><span class="oasis-dd-ico" aria-hidden="true">🛍️</span><span class="oasis-dd-text"><strong>Feria Emprendedora</strong><small>Catálogo e inscripción</small></span></a></li>
              </ul>
            </li>
            <li class="oasis-nav-item">
              <button type="button" class="oasis-nav-link" aria-expanded="false" aria-haspopup="true" aria-controls="dd-herramientas">
                Herramientas <span class="oasis-caret" aria-hidden="true">▾</span>
              </button>
              <ul class="oasis-dropdown cols-2" id="dd-herramientas">
                <li><a href="guia-de-idiomas.html"><span class="oasis-dd-ico" aria-hidden="true">🗣️</span><span class="oasis-dd-text"><strong>Guía de idiomas</strong><small>Recursos y acreditación</small></span></a></li>
                <li><a href="calculadora-de-asistencia.html"><span class="oasis-dd-ico" aria-hidden="true">🧮</span><span class="oasis-dd-text"><strong>Calculadora de asistencia</strong><small>Calculá tu % de regularidad</small></span></a></li>
                <li><a href="simulador-avance-carrera.html"><span class="oasis-dd-ico" aria-hidden="true">📈</span><span class="oasis-dd-text"><strong>Simulador de avance</strong><small>Seguimiento de materias aprobadas</small></span></a></li>
                <li><a href="portal-academico-y-apuntes.html"><span class="oasis-dd-ico" aria-hidden="true">📂</span><span class="oasis-dd-text"><strong>Banco de apuntes</strong><small>Bibliografía y programas</small></span></a></li>
                <li><a href="biblioteca-del-centro.html"><span class="oasis-dd-ico" aria-hidden="true">📚</span><span class="oasis-dd-text"><strong>Biblioteca del Centro</strong><small>Préstamo de material físico</small></span></a></li>
                <li><a href="colectivos.html"><span class="oasis-dd-ico" aria-hidden="true">🚏</span><span class="oasis-dd-text"><strong>Colectivos</strong><small>Líneas hacia la FTA</small></span></a></li>
              </ul>
            </li>
          </ul>
        </nav>

        <div class="oasis-h-actions">
          <button type="button" class="oasis-icon-btn" id="oh-btn-search" aria-label="Buscar sección en el portal" aria-expanded="false" aria-controls="oh-panel-search" title="Buscar en el portal">
            <span aria-hidden="true">🔍</span>
          </button>
          <button type="button" class="oasis-icon-btn" id="oh-btn-a11y" aria-label="Opciones de accesibilidad y tamaño de texto" aria-expanded="false" aria-controls="oh-panel-a11y" title="Accesibilidad">
            <span aria-hidden="true">Aa</span>
          </button>
          <button type="button" class="oasis-cd-btn oasis-edit-btn" id="oh-btn-edit-page" style="display:none;" title="Editar esta página">
            <span aria-hidden="true">✏️</span>
            <span class="cd-txt">Editar</span>
          </button>
          <button type="button" class="oasis-cd-btn" id="oh-btn-cd" title="Acceso Comisión Directiva">
            <span aria-hidden="true">🔐</span>
            <span class="cd-txt" id="oh-cd-btn-txt">Acceso CD</span>
          </button>
          <a href="buzon-fta.html" class="oasis-cta-buzon">
            <span aria-hidden="true">📩</span>
            <span class="cta-txt">Buzón FTA</span>
          </a>
          <button type="button" class="oasis-menu-toggle" id="oh-menu-toggle" aria-label="Abrir menú de navegación" aria-expanded="false" aria-controls="oasis-nav">
            <span aria-hidden="true">☰</span>
          </button>
        </div>
      </div>

      <div class="oasis-utility-bar" id="oh-panel-search" role="region" aria-label="Buscador rápido del portal">
        <div class="oasis-utility-inner">
          <div class="oasis-quick-search-box">
            <label for="oh-search-input" class="oasis-sr-only">Buscar sección o herramienta del portal</label>
            <span class="oasis-quick-search-ico" aria-hidden="true">🔍</span>
            <input type="search" id="oh-search-input" class="oasis-quick-search-input" placeholder="¿Qué estás buscando? (ej: apuntes, becas, estatuto, colectivos, simulador...)">
          </div>
          <div class="oasis-search-results" id="oh-search-results" aria-live="polite"></div>
        </div>
      </div>

      <div class="oasis-utility-bar" id="oh-panel-a11y" role="region" aria-label="Herramientas de accesibilidad">
        <div class="oasis-utility-inner oasis-a11y-row">
          <strong style="font-size:0.88rem; color:var(--oh-text);">Tamaño de lectura en el portal:</strong>
          <div class="oasis-a11y-btns">
            <button type="button" class="oasis-a11y-btn" data-font="100">Normal (100%)</button>
            <button type="button" class="oasis-a11y-btn" data-font="112">Grande (112%)</button>
            <button type="button" class="oasis-a11y-btn" data-font="125">Muy grande (125%)</button>
          </div>
        </div>
      </div>
    </header>

    <div class="oasis-cd-backdrop" id="oasis-cd-backdrop" role="dialog" aria-modal="true" aria-labelledby="oasis-cd-title">
      <div class="oasis-cd-modal">
        <button type="button" class="oasis-cd-close" id="oasis-cd-close" aria-label="Cerrar ventana">×</button>
        <div id="oasis-cd-login-view">
          <span class="oasis-cd-eyebrow">Comisión Directiva</span>
          <h3 id="oasis-cd-title">Ingreso de perfil</h3>
          <p>Seleccioná tu cargo e ingresá tu PIN individual para habilitar la edición en la web.</p>
          <label class="oasis-cd-label" for="oasis-cd-select">Cargo / Secretaría</label>
          <select id="oasis-cd-select" class="oasis-cd-field">
            <option value="101">Presidencia — Luciano Villarreal</option>
            <option value="102">Secretaría General — Florencia Salguero</option>
            <option value="103">Asuntos Estudiantiles — Vacante</option>
            <option value="104">Recreación y Cultura — Guillermo Sosa</option>
            <option value="105">Ambiente — Giselle Echegaray</option>
            <option value="106">Finanzas — Braian Boissonnet</option>
            <option value="107">Prensa y Difusión — Abigail Gómez</option>
            <option value="108">Actas — Melisa Robledo</option>
          </select>
          <label class="oasis-cd-label" for="oasis-cd-pin">PIN individual</label>
          <input id="oasis-cd-pin" type="password" inputmode="numeric" class="oasis-cd-field" placeholder="Ingresá tu PIN">
          <button type="button" class="oasis-cd-submit" id="oasis-cd-submit">Ingresar</button>
          <div class="oasis-cd-error" id="oasis-cd-error"></div>
        </div>
        <div id="oasis-cd-session-view" style="display:none;">
          <span class="oasis-cd-eyebrow">Sesión activa</span>
          <h3>Perfil conectado</h3>
          <p>Ya estás logueado dentro del portal web de O.A.S.I.S.</p>
          <div class="oasis-cd-profile-box">
            <strong id="oasis-cd-prof-name">—</strong>
            <span id="oasis-cd-prof-area">—</span>
          </div>
          <button type="button" class="oasis-cd-logout" id="oasis-cd-logout">Cerrar sesión</button>
        </div>
      </div>
    </div>
  `;

  // 4. HTML del Footer
  const footerHTML = `
    <footer class="oasis-footer" aria-label="Pie de página del Portal Estudiantil CEFTA OASIS">
      <div class="oasis-footer-inner">
        <div class="oasis-footer-grid">
          <div>
            <a href="index.html" class="oasis-f-brand" aria-label="CEFTA OASIS — Ir a la página principal">
              <img src="https://oasiscefta.odoo.com/web/image/440-c516bb04/IMG-20261030-WA0053.png" alt="" loading="lazy">
              <div>
                <h2 class="oasis-f-brand-title">CEFTA • OASIS</h2>
                <span class="oasis-f-brand-sub">Gestión 2026–2027</span>
              </div>
            </a>
            <p class="oasis-f-desc">
              Centro de Estudiantes de la Facultad de Turismo y Ambiente (UPC). Representación gremial, transparencia y comunidad activa.
            </p>
            <div class="oasis-f-sede">
              <div class="oasis-f-live">
                <span class="oasis-f-dot" id="of-office-dot" aria-hidden="true"></span>
                <span id="of-office-status">Atención L a V: 9–12 y 14–17 hs (Córdoba)</span>
              </div>
              <p class="oasis-f-sede-row">
                <span aria-hidden="true">📍 </span><strong>Sede FTA:</strong> Av. Cárcano 3590, Bº Chateau Carreras, Córdoba.
                <button type="button" class="oasis-f-copy-btn" id="of-copy-addr">Copiar dirección</button>
              </p>
              <p class="oasis-f-sede-row">
                <span aria-hidden="true">✉️ </span><strong>Correo oficial:</strong> <a href="mailto:centrodeestudiantes.fta@upc.edu.ar">centrodeestudiantes.fta@upc.edu.ar</a>
                <button type="button" class="oasis-f-copy-btn" id="of-copy-mail">Copiar correo</button>
              </p>
              <p class="oasis-f-sede-row">
                <span aria-hidden="true">🕒 </span><strong>Oficina:</strong> <a href="calendario-de-oficina.html">Ver calendario de oficina <span aria-hidden="true">→</span></a>
              </p>
            </div>
            <div class="oasis-f-actions">
              <a href="buzon-fta.html" class="oasis-f-pill burgundy">
                <span aria-hidden="true">✉️</span> Buzón FTA
              </a>
              <a href="https://wa.me/message/JJN66WZN6Y5NL1" target="_blank" rel="noopener noreferrer" class="oasis-f-pill">
                <span aria-hidden="true">💬</span> Escribinos por WhatsApp <span class="of-sr-only">(abre en una nueva pestaña)</span>
              </a>
            </div>
          </div>

          <nav class="oasis-f-col" aria-labelledby="of-col-recursos">
            <h3 id="of-col-recursos">Recursos y Vida Estudiantil</h3>
            <ul class="oasis-f-links">
              <li><a href="https://drive.google.com/drive/folders/1MtTOZn8ucCPYUMGNRu1s1vzxdcGwcUpA?usp=sharing" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📂</span><span class="of-link-txt">Banco digital de apuntes</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://docs.google.com/spreadsheets/d/1OKaZrFg_dRfyl3i2G6jul3qdYfNhwgrcpoVkV9pXhOo/edit?usp=sharing" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📚</span><span class="of-link-txt">Biblioteca física</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://www.cba.gov.ar/boleto-cordobes/" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🚌</span><span class="of-link-txt">Boleto Educativo</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="feria-emprendedora.html"><span aria-hidden="true">🛍️</span><span class="of-link-txt">Stand en la Feria</span></a></li>
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSdiixcYeyiHQ8PVOHu0whdPCzYEK4VBvl89mFRxp2VG2kCjkg/viewform?usp=sharing&amp;ouid=114880313985043029218" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🌱</span><span class="of-link-txt">Emprendimientos verdes</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
            </ul>
          </nav>

          <nav class="oasis-f-col" aria-labelledby="of-col-comunidad">
            <h3 id="of-col-comunidad">Participación y Comunidad</h3>
            <ul class="oasis-f-links">
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSeDNJ_MoZ0krwWTx7dhHrlI0aPnS1-CMO3i1lKlJrBDSU7NWQ/viewform?usp=sharing&amp;ouid=114880313985043029218" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">♻️</span><span class="of-link-txt">Campañas ambientales</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSfBxbuQyEksQEXJTHagEZFsUS48wLLl-oikoaKqaJrxmcui7A/viewform?usp=sharing&amp;ouid=114880313985043029218" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">💡</span><span class="of-link-txt">Proponer actividades</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSdG0l9a3HFy0gaZEZxi44JBQEifYUAn_iuwB6t-EyL11ET8MA/viewform?usp=sharing&amp;ouid=114880313985043029218" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">⚽</span><span class="of-link-txt">Equipos FTA</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://whatsapp.com/channel/0029VbDsi8u3gvWgDqp1640f" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📢</span><span class="of-link-txt">Canal de WhatsApp</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://www.instagram.com/ce.oasis.fta?dlrf=M2I1eHdtYXcwN2J3" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📷</span><span class="of-link-txt">Instagram @ce.oasis.fta</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
            </ul>
          </nav>

          <nav class="oasis-f-col" aria-labelledby="of-col-transparencia">
            <h3 id="of-col-transparencia">Transparencia y Actas</h3>
            <ul class="oasis-f-links">
              <li><a href="https://drive.google.com/file/d/1bw9AnISU8pPgtxGnBOlxstrMBijb85dJ/view" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📜</span><span class="of-link-txt">Estatuto</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://drive.google.com/drive/folders/1WH3zSZ1ZnPPuIy1O8HgqV4fmzLblsFbB?usp=sharing" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📊</span><span class="of-link-txt">Balances</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://docs.google.com/document/d/1mgBNy69N7SpxMiqHXzZvv4LMC1D_4SQ3qAGLc1ACt90/edit?usp=sharing" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📖</span><span class="of-link-txt">Libro de Actas digital</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLScm-L2TRCWYtpgkYvv_rSE18SPMgYrmwgWl48oF1slCBZHFHQ/viewform?usp=sharing&amp;ouid=114880313985043029218" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📝</span><span class="of-link-txt">Solicitud de actas</span><span class="of-sr-only">(abre en una nueva pestaña)</span></a></li>
            </ul>
          </nav>
        </div>

        <div class="oasis-footer-bottom">
          <span>© 2026 Centro de Estudiantes de la Facultad de Turismo y Ambiente (CEFTA) – Universidad Provincial de Córdoba. Gestión OASIS.</span>
          <div class="oasis-f-bottom-right">
            <div class="oasis-f-legal"><a href="/privacy">Protección de Datos y Términos</a></div>
            <button type="button" class="oasis-f-top-btn" id="of-scroll-top" aria-label="Volver al inicio de la página">
              <span aria-hidden="true">↑</span> Volver arriba
            </button>
          </div>
        </div>
      </div>
      <div class="oasis-f-toast" id="of-toast" role="status" aria-live="polite"></div>
    </footer>
  `;

  // 5. Inyectar en los slots
  const hSlot = document.getElementById("oasis-header-slot");
  const fSlot = document.getElementById("oasis-footer-slot");
  if (hSlot) hSlot.innerHTML = headerHTML;
  if (fSlot) fSlot.innerHTML = footerHTML;

  // Exponer contrato global antes de despachar eventos
  window.oasisCD = {
    apiUrl: PORTAL_API_URL,
    execIds: EXEC_IDS,
    buzonViewers: BUZON_VIEWERS,
    feriaViewers: FERIA_VIEWERS,
    asambleaEditors: ASAMBLEA_EDITORS,
    noticiasEditors: NOTICIAS_EDITORS,
    actasEditors: ACTAS_EDITORS,
    estatutoEditors: ESTATUTO_EDITORS,
    calendarioEditors: CALENDARIO_EDITORS,
    email: CENTER_EMAIL,
    getSession,
    getMemberInfo,
    getMemberId,
    getPin,
    canEdit,
    isExec,
    hasAnyCdSession,
    setSession,
    clearSession,
    onSessionChange,
    openModal: () => openCdModal(),
    closeModal: () => closeCdModal(),
  };

  // 6. Lógica del Header
  const header = document.getElementById("oasis-header");
  const editPageBtn = document.getElementById("oh-btn-edit-page");
  const cdBtn = document.getElementById("oh-btn-cd");
  const cdBtnTxt = document.getElementById("oh-cd-btn-txt");
  const cdBackdrop = document.getElementById("oasis-cd-backdrop");
  const cdClose = document.getElementById("oasis-cd-close");
  const cdLoginView = document.getElementById("oasis-cd-login-view");
  const cdSessionView = document.getElementById("oasis-cd-session-view");
  const cdSelect = document.getElementById("oasis-cd-select");
  const cdPin = document.getElementById("oasis-cd-pin");
  const cdSubmit = document.getElementById("oasis-cd-submit");
  const cdLogout = document.getElementById("oasis-cd-logout");
  const cdError = document.getElementById("oasis-cd-error");
  const cdProfName = document.getElementById("oasis-cd-prof-name");
  const cdProfArea = document.getElementById("oasis-cd-prof-area");
  let lastCdFocusedEl = null;

  function detectPageFlags() {
    const slug = normalizePageSlug(window.location.pathname || "index.html");
    return {
      slug,
      isInicio:
        slug === "index" ||
        slug === "" ||
        Boolean(document.getElementById("ohf-admin-backdrop") || window.OASIS_INICIO_EDITOR),
      isAsamblea:
        slug === "asamblea-general" ||
        Boolean(window.OASIS_ASSEMBLY_EDITOR),
      isNoticias:
        slug === "noticias-y-novedades" ||
        slug === "noticias" ||
        Boolean(window.OASIS_NOTICIAS_EDITOR),
      isVotAsamblea:
        slug === "votaciones-asambleas-generales" ||
        Boolean(window.OASIS_VOT_ASAMBLEA_EDITOR),
      isVotCd:
        slug === "votaciones-comision-directiva" ||
        Boolean(window.OASIS_VOT_CD_EDITOR),
      isActas:
        slug === "actas" ||
        Boolean(window.OASIS_ACTAS_EDITOR),
      isEstatuto:
        slug === "estatuto-y-transparencia" ||
        slug === "estatuto" ||
        Boolean(document.getElementById("oest-cd-backdrop") || window.OASIS_ESTATUTO_EDITOR),
      isBuzon:
        slug === "buzon-fta" ||
        Boolean(window.OASIS_BUZON_PANEL),
      isFeria:
        slug === "feria-emprendedores" ||
        slug === "feria-emprendedora" ||
        Boolean(window.OASIS_FERIA_PANEL),
      isCalendario:
        slug === "calendario-2027" ||
        Boolean(document.getElementById("cal-editor-backdrop") || window.OASIS_CAL_2027_EDITOR),
    };
  }

  function updateEditPageButton(session) {
    if (!editPageBtn) return;
    // El lápiz aparece en todas las pestañas cuando hay sesión activa de CD.
    // Los permisos finos por módulo se validan al guardar o dentro de cada editor.
    const allowed = hasAnyCdSession(session);
    editPageBtn.classList.toggle("is-allowed", allowed);
    editPageBtn.style.display = allowed ? "inline-flex" : "none";
  }

  window.addEventListener("DOMContentLoaded", () => updateEditPageButton(getSession()));
  window.addEventListener("load", () => updateEditPageButton(getSession()));

  function updateCdUI() {
    const session = getSession();
    const member = getMemberInfo(session);
    if (cdBtn && cdBtnTxt && cdLoginView && cdSessionView) {
      if (member) {
        const firstName = String(member.name || "").split(" ")[0] || "CD";
        cdBtn.classList.add("is-logged");
        cdBtnTxt.textContent = firstName;
        cdLoginView.style.display = "none";
        cdSessionView.style.display = "block";
        if (cdProfName) cdProfName.textContent = member.name;
        if (cdProfArea) cdProfArea.textContent = `${member.area} • Rol: ${member.role}`;
      } else {
        cdBtn.classList.remove("is-logged");
        cdBtnTxt.textContent = "Acceso CD";
        cdLoginView.style.display = "block";
        cdSessionView.style.display = "none";
      }
    }
    updateEditPageButton(session);
  }

  function openCdModal() {
    if (!cdBackdrop) return;
    lastCdFocusedEl = document.activeElement;
    if (cdError) cdError.textContent = "";
    updateCdUI();
    cdBackdrop.classList.add("open");
    if (!getSession() && cdPin) cdPin.focus();
    else if (cdClose) cdClose.focus();
  }

  function closeCdModal() {
    if (!cdBackdrop || !cdBackdrop.classList.contains("open")) return;
    cdBackdrop.classList.remove("open");
    if (lastCdFocusedEl && typeof lastCdFocusedEl.focus === "function") {
      lastCdFocusedEl.focus();
    }
  }

  function tryOpenEditor(editorObj, eventName) {
    if (editorObj && typeof editorObj.open === "function") {
      editorObj.open();
      return true;
    }
    window.dispatchEvent(new CustomEvent(eventName, { detail: { session: getSession() } }));
    return false;
  }

  if (editPageBtn) {
    editPageBtn.addEventListener("click", () => {
      const session = getSession();
      if (!hasAnyCdSession(session)) {
        openCdModal();
        return;
      }
      const p = detectPageFlags();
      let handled = false;
      if (p.isInicio) handled = tryOpenEditor(window.OASIS_INICIO_EDITOR, "oasis:open-inicio-editor");
      else if (p.isAsamblea) handled = tryOpenEditor(window.OASIS_ASSEMBLY_EDITOR, "oasis:open-assembly-editor");
      else if (p.isNoticias) handled = tryOpenEditor(window.OASIS_NOTICIAS_EDITOR, "oasis:open-noticias-editor");
      else if (p.isVotAsamblea) handled = tryOpenEditor(window.OASIS_VOT_ASAMBLEA_EDITOR, "oasis:open-vot-asamblea-editor");
      else if (p.isVotCd) handled = tryOpenEditor(window.OASIS_VOT_CD_EDITOR, "oasis:open-vot-cd-editor");
      else if (p.isActas) handled = tryOpenEditor(window.OASIS_ACTAS_EDITOR, "oasis:open-actas-editor");
      else if (p.isEstatuto) handled = tryOpenEditor(window.OASIS_ESTATUTO_EDITOR, "oasis:open-estatuto-editor");
      else if (p.isBuzon) handled = tryOpenEditor(window.OASIS_BUZON_PANEL, "oasis:open-buzon-panel");
      else if (p.isFeria) handled = tryOpenEditor(window.OASIS_FERIA_PANEL, "oasis:open-feria-panel");
      else if (p.isCalendario) handled = tryOpenEditor(window.OASIS_CAL_2027_EDITOR, "oasis:open-cal-2027-editor");

      window.dispatchEvent(
        new CustomEvent("oasis:open-page-editor", {
          detail: { slug: p.slug, session, member: getMemberInfo(session), handled },
        })
      );

      if (!handled && !p.isInicio && !p.isAsamblea && !p.isNoticias && !p.isVotAsamblea && !p.isVotCd && !p.isActas && !p.isEstatuto && !p.isBuzon && !p.isFeria && !p.isCalendario) {
        showToast("Esta pestaña aún no tiene panel flotante migrado.");
      }
    });
  }

  if (header) {
    const nav = document.getElementById("oasis-nav");
    const menuToggle = document.getElementById("oh-menu-toggle");
    const dropdownItems = Array.from(header.querySelectorAll(".oasis-nav-item")).filter(
      (li) => li.querySelector(".oasis-dropdown")
    );

    header.querySelectorAll(".oasis-nav a[href]").forEach((link) => {
      const hrefSlug = normalizePageSlug(link.getAttribute("href"));
      if (hrefSlug === currentSlug) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
        const parentItem = link.closest(".oasis-nav-item");
        if (parentItem) {
          const parentBtn = parentItem.querySelector("button.oasis-nav-link");
          if (parentBtn) parentBtn.classList.add("is-active");
        }
      }
    });

    function closeAllDropdowns(exceptItem) {
      dropdownItems.forEach((item) => {
        if (item !== exceptItem) {
          item.classList.remove("open");
          const btn = item.querySelector("button.oasis-nav-link");
          if (btn) btn.setAttribute("aria-expanded", "false");
        }
      });
    }

    dropdownItems.forEach((item) => {
      const btn = item.querySelector("button.oasis-nav-link");
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !item.classList.contains("open");
        closeAllDropdowns(item);
        item.classList.toggle("open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    });

    const btnSearch = document.getElementById("oh-btn-search");
    const panelSearch = document.getElementById("oh-panel-search");
    const searchInput = document.getElementById("oh-search-input");
    const searchResults = document.getElementById("oh-search-results");
    const btnA11y = document.getElementById("oh-btn-a11y");
    const panelA11y = document.getElementById("oh-panel-a11y");

    function closeUtilityPanels() {
      if (panelSearch) panelSearch.classList.remove("open");
      if (btnSearch) btnSearch.setAttribute("aria-expanded", "false");
      if (panelA11y) panelA11y.classList.remove("open");
      if (btnA11y) btnA11y.setAttribute("aria-expanded", "false");
    }

    if (menuToggle && nav) {
      menuToggle.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("open");
        if (isOpen) closeUtilityPanels();
        menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        menuToggle.setAttribute(
          "aria-label",
          isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"
        );
      });
    }

    function toggleUtility(btn, panel, otherBtn, otherPanel) {
      const willOpen = !panel.classList.contains("open");
      if (otherPanel) otherPanel.classList.remove("open");
      if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      panel.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen && nav && nav.classList.contains("open")) {
        nav.classList.remove("open");
        if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
      }
      return willOpen;
    }

    if (btnSearch && panelSearch) {
      btnSearch.addEventListener("click", () => {
        const opened = toggleUtility(btnSearch, panelSearch, btnA11y, panelA11y);
        if (opened && searchInput) searchInput.focus();
      });
    }

    if (btnA11y && panelA11y) {
      btnA11y.addEventListener("click", () => {
        toggleUtility(btnA11y, panelA11y, btnSearch, panelSearch);
      });
    }

    const navLinksData = Array.from(
      header.querySelectorAll("#oasis-nav a[href], .oasis-cta-buzon")
    ).map((a) => ({
      title: (a.querySelector("strong") ? a.querySelector("strong").textContent : a.textContent).trim(),
      desc: a.querySelector("small") ? a.querySelector("small").textContent.trim() : "Acceso directo",
      href: a.getAttribute("href"),
    }));

    function renderSearchResults(query) {
      if (!searchResults) return;
      const q = query.trim().toLowerCase();
      searchResults.replaceChildren();
      if (!q) return;

      const matches = navLinksData.filter(
        (item) =>
          item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
      );

      if (matches.length === 0) {
        const emptyMsg = document.createElement("span");
        emptyMsg.style.cssText = "font-size:0.84rem; color:#525860; padding:6px 0;";
        emptyMsg.textContent =
          'No encontramos esa sección. Probá con "apuntes", "becas", "estatuto" o "colectivos".';
        searchResults.appendChild(emptyMsg);
        return;
      }

      matches.slice(0, 8).forEach((m) => {
        const link = document.createElement("a");
        link.href = m.href;
        const label = document.createElement("span");
        label.textContent = m.title;
        link.appendChild(label);
        searchResults.appendChild(link);
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
    }

    const a11yBtns = header.querySelectorAll(".oasis-a11y-btn");
    function setFontSize(pct) {
      const valid = ["100", "112", "125"].includes(String(pct)) ? String(pct) : "100";
      document.documentElement.style.fontSize = valid + "%";
      try { localStorage.setItem("oasis_font_pct", valid); } catch (e) {}
      a11yBtns.forEach((b) => b.classList.toggle("active", b.dataset.font === valid));
    }

    const savedPct = (() => {
      try { return localStorage.getItem("oasis_font_pct"); } catch (e) { return null; }
    })() || "100";
    setFontSize(savedPct);
    a11yBtns.forEach((b) => b.addEventListener("click", () => setFontSize(b.dataset.font)));

    document.addEventListener("click", (e) => {
      if (!header.contains(e.target)) closeAllDropdowns(null);
    });

    window.addEventListener("storage", (e) => {
      if (!e.key || [SESSION_STORAGE_KEY, "oasisSession", "oasis_session", "oasisUser"].includes(e.key)) {
        updateCdUI();
        emitSessionChange(getSession());
      }
      if (!e.key || e.key === OFFICE_STORAGE_KEY || e.key === INICIO_STORAGE_KEY) {
        syncOfficeFromStorageAndRender();
      }
    });

    if (cdBtn) cdBtn.addEventListener("click", openCdModal);
    if (cdClose) cdClose.addEventListener("click", closeCdModal);
    if (cdBackdrop) {
      cdBackdrop.addEventListener("click", (e) => {
        if (e.target === cdBackdrop) closeCdModal();
      });
    }

    if (cdSubmit) {
      cdSubmit.addEventListener("click", async () => {
        if (cdError) cdError.textContent = "";
        const pin = cdPin ? cdPin.value.trim() : "";
        if (!pin) {
          if (cdError) cdError.textContent = "Ingresá tu PIN individual.";
          return;
        }
        cdSubmit.disabled = true;
        cdSubmit.textContent = "Verificando...";
        try {
          const res = await fetch(PORTAL_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "login",
              memberId: Number(cdSelect.value),
              pin,
            }),
          });
          let data = null;
          try { data = await res.json(); } catch (_) {}
          if (!res.ok || !data || !data.ok) {
            if (cdError) cdError.textContent = (data && data.error) || "PIN o perfil incorrecto.";
            return;
          }
          setSession({ member: data.member, pin });
          if (cdPin) cdPin.value = "";
          showToast(`¡Bienvenido/a, ${String(data.member.name || "").split(" ")[0]}!`);
        } catch {
          if (cdError) cdError.textContent = "Error de red o CORS. Revisá /api/portal en Vercel.";
        } finally {
          cdSubmit.disabled = false;
          cdSubmit.textContent = "Ingresar";
        }
      });
    }

    if (cdPin) {
      cdPin.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && cdSubmit) cdSubmit.click();
      });
    }

    if (cdLogout) {
      cdLogout.addEventListener("click", () => {
        clearSession();
        closeCdModal();
        showToast("Sesión cerrada.");
      });
    }

    updateCdUI();
    emitSessionChange(getSession());

    document.addEventListener("keydown", (e) => {
      if (cdBackdrop && cdBackdrop.classList.contains("open")) {
        if (e.key === "Escape") {
          closeCdModal();
        } else {
          trapFocus(e, cdBackdrop);
        }
        return;
      }
      if (e.key === "Escape") {
        closeAllDropdowns(null);
        closeUtilityPanels();
        if (nav && nav.classList.contains("open")) {
          nav.classList.remove("open");
          if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.focus();
          }
        }
      }
    });
  }

  // 7. Lógica del Footer (estado de oficina sincronizado con API + turnos reales)
  let footerOfficeMode = null;
  let footerOfficeShifts = [];
  let footerInicioOverride = "auto";

  function mapOfficeStatusMode(statusMode) {
    const v = String(statusMode || "").trim().toLowerCase();
    if (v === "soon" || v === "proximamente" || v === "próximamente") return "soon";
    if (v === "recess" || v === "receso") return "recess";
    if (v === "open" || v === "abierta" || v === "abierto") return "open";
    if (v === "closed" || v === "cerrada" || v === "cerrado") return "closed";
    if (v === "active" || v === "activo" || v === "special" || v === "auto" || v === "clock") return "clock";
    return null;
  }

  function readLocalOfficeData() {
    try {
      const raw = localStorage.getItem(OFFICE_STORAGE_KEY);
      if (!raw) return { mode: null, shifts: [] };
      const parsed = JSON.parse(raw);
      return {
        mode: mapOfficeStatusMode(parsed?.statusMode || parsed?.mode || parsed?.status),
        shifts: Array.isArray(parsed?.shifts) ? parsed.shifts : [],
      };
    } catch (_) {
      return { mode: null, shifts: [] };
    }
  }

  function readLocalInicioOverride() {
    try {
      const raw = localStorage.getItem(INICIO_STORAGE_KEY);
      if (!raw) return "auto";
      const parsed = JSON.parse(raw);
      return parsed?.officeMode || "auto";
    } catch (_) {
      return "auto";
    }
  }

  function getCordobaNow() {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Argentina/Cordoba",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const dayMap = { Mon: "Lunes", Tue: "Martes", Wed: "Miércoles", Thu: "Jueves", Fri: "Viernes" };
      const hour = parseInt(map.hour, 10) % 24;
      return {
        isWeekday: ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(map.weekday),
        day: dayMap[map.weekday] || "",
        mins: hour * 60 + parseInt(map.minute, 10),
      };
    } catch (_) {
      const now = new Date();
      const dayMap = { 1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes" };
      const d = now.getDay();
      return {
        isWeekday: d >= 1 && d <= 5,
        day: dayMap[d] || "",
        mins: now.getHours() * 60 + now.getMinutes(),
      };
    }
  }

  function isShiftOpenNow(shifts) {
    const now = getCordobaNow();
    if (!now.day || !Array.isArray(shifts) || !shifts.length) return false;
    return shifts.some((s) => {
      if (s.day !== now.day) return false;
      const m = String(s.time || "").match(/(\d{1,2}):(\d{2})\s*(?:a|-|–|—|al)\s*(\d{1,2}):(\d{2})/i);
      if (!m) return false;
      const start = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      const end = parseInt(m[3], 10) * 60 + parseInt(m[4], 10);
      return now.mins >= start && now.mins <= end;
    });
  }

  function isOpenByDefaultClock() {
    const now = getCordobaNow();
    return now.isWeekday && ((now.mins >= 540 && now.mins < 720) || (now.mins >= 840 && now.mins < 1020));
  }

  function renderFooterOfficeStatus() {
    const dot = document.getElementById("of-office-dot");
    const statusTxt = document.getElementById("of-office-status");
    if (!dot || !statusTxt) return;

    dot.className = "oasis-f-dot";
    const localOfi = readLocalOfficeData();
    const syncedMode = footerOfficeMode || localOfi.mode;
    const syncedShifts = footerOfficeShifts.length ? footerOfficeShifts : localOfi.shifts;
    const override = footerInicioOverride || "auto";
    const mode = override === "auto" ? (syncedMode || "clock") : override;

    if (mode === "soon") {
      dot.classList.add("amber");
      statusTxt.textContent = "Grilla 2027 en definición • Ver oficina";
      return;
    }
    if (mode === "recess") {
      dot.classList.add("amber");
      statusTxt.textContent = "Receso • Sin guardias fijas";
      return;
    }
    if (mode === "open") {
      dot.classList.add("open");
      statusTxt.textContent = "Oficina abierta ahora • Ver horarios";
      return;
    }
    if (mode === "closed") {
      statusTxt.textContent = "Oficina cerrada • Ver horarios";
      return;
    }

    const isOpen = Array.isArray(syncedShifts) && syncedShifts.length
      ? isShiftOpenNow(syncedShifts)
      : isOpenByDefaultClock();
    if (isOpen) {
      dot.classList.add("open");
      statusTxt.textContent = "Oficina abierta ahora • Ver horarios";
    } else {
      statusTxt.textContent = "Oficina cerrada ahora • Ver horarios";
    }
  }

  function syncOfficeFromStorageAndRender() {
    const localOfi = readLocalOfficeData();
    footerOfficeMode = localOfi.mode;
    footerOfficeShifts = localOfi.shifts;
    footerInicioOverride = readLocalInicioOverride();
    renderFooterOfficeStatus();
  }

  async function fetchFooterOfficeStatus() {
    if (detectPageFlags().isInicio) {
      syncOfficeFromStorageAndRender();
      return;
    }
    try {
      const [rOfi, rIni] = await Promise.all([
        fetch(`${PORTAL_API_URL}?module=oficina&_ts=${Date.now()}`, { cache: "no-store" }),
        fetch(`${PORTAL_API_URL}?module=inicio&_ts=${Date.now()}`, { cache: "no-store" }),
      ]);

      if (rOfi.ok) {
        const jOfi = await rOfi.json().catch(() => null);
        const payload = jOfi && (jOfi.data || jOfi);
        const rawMode = payload?.statusMode || payload?.mode || payload?.status;
        const mapped = mapOfficeStatusMode(rawMode);
        if (mapped) {
          footerOfficeMode = mapped;
          footerOfficeShifts = Array.isArray(payload?.shifts) ? payload.shifts : [];
          try {
            const cachedOfi = JSON.parse(localStorage.getItem(OFFICE_STORAGE_KEY) || "{}");
            localStorage.setItem(
              OFFICE_STORAGE_KEY,
              JSON.stringify({ ...cachedOfi, statusMode: rawMode, shifts: footerOfficeShifts })
            );
          } catch (_) {}
        }
      }

      if (rIni.ok) {
        const jIni = await rIni.json().catch(() => null);
        const pIni = jIni && (jIni.data || jIni);
        if (pIni && typeof pIni.officeMode === "string") {
          footerInicioOverride = pIni.officeMode;
          try {
            const cachedIni = JSON.parse(localStorage.getItem(INICIO_STORAGE_KEY) || "{}");
            localStorage.setItem(
              INICIO_STORAGE_KEY,
              JSON.stringify({ ...cachedIni, officeMode: pIni.officeMode })
            );
          } catch (_) {}
        }
      }

      renderFooterOfficeStatus();
    } catch (_) {
      renderFooterOfficeStatus();
    }
  }

  syncOfficeFromStorageAndRender();
  fetchFooterOfficeStatus();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) fetchFooterOfficeStatus();
  });
  setInterval(() => {
    if (!document.hidden) fetchFooterOfficeStatus();
  }, OFFICE_POLL_MS);

  const toast = document.getElementById("of-toast");
  let toastTimer;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function bindCopyButton(btnId, textToCopy, buttonFeedback, toastMessage) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener("click", () => {
      const onCopied = () => {
        const prev = btn.dataset.prev || btn.textContent;
        btn.dataset.prev = prev;
        btn.textContent = buttonFeedback;
        showToast(toastMessage);
        clearTimeout(btn._timer);
        btn._timer = setTimeout(() => { btn.textContent = prev; }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(textToCopy)
          .then(onCopied)
          .catch(() => showToast("No se pudo copiar"));
      } else {
        const ta = document.createElement("textarea");
        ta.value = textToCopy;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); onCopied(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  bindCopyButton(
    "of-copy-addr",
    "Av. Cárcano 3590, Bº Chateau Carreras, Córdoba",
    "¡Copiada!",
    "¡Dirección de la sede copiada!"
  );
  bindCopyButton(
    "of-copy-mail",
    CENTER_EMAIL,
    "¡Copiado!",
    "¡Correo del Centro copiado!"
  );

  const topBtn = document.getElementById("of-scroll-top");
  if (topBtn) {
    topBtn.addEventListener("click", () => {
      const reduceMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
})();
