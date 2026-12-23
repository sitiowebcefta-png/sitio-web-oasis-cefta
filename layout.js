(function () {
  const style = document.createElement("style");
  style.textContent = `
    .oasis-header { --burgundy:#8f1422; --emerald:#0d7a68; --text-nav:#222226; --border-nav:#ececef; background:#fff; border-bottom:1px solid var(--border-nav); position:relative; z-index:1000; width:100%; font-family:"Plus Jakarta Sans",sans-serif; }
    .oasis-header * { box-sizing:border-box; }
    .oasis-h-top { display:flex; align-items:center; justify-content:center; padding:14px 20px 6px; position:relative; }
    .oasis-h-logo img { max-height:44px; width:auto; display:block; }
    .oasis-menu-toggle { display:none; position:absolute; right:20px; background:none; border:1px solid #d1d5db; border-radius:8px; padding:6px 10px; font-size:1.1rem; cursor:pointer; }
    .oasis-nav { max-width:1280px; margin:0 auto; padding:0 16px; }
    .oasis-nav-list { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; justify-content:center; gap:4px 10px; }
    .oasis-nav-item { position:relative; }
    .oasis-nav-link { display:inline-flex; align-items:center; gap:5px; padding:12px 10px; color:var(--text-nav); text-decoration:none; font-size:0.9rem; font-weight:500; cursor:pointer; background:none; border:none; font-family:inherit; }
    .oasis-nav-link:hover, .oasis-nav-item:hover > .oasis-nav-link { color:var(--burgundy); }
    .oasis-dropdown { display:none; position:absolute; top:100%; left:0; min-width:240px; background:#fff; border:1px solid #e5e7eb; border-radius:6px; box-shadow:0 10px 25px rgba(0,0,0,0.12); padding:6px 0; margin:0; list-style:none; z-index:1001; }
    .oasis-nav-item:hover > .oasis-dropdown, .oasis-nav-item.open > .oasis-dropdown { display:block; }
    .oasis-dropdown li a { display:block; padding:9px 16px; color:#374151; text-decoration:none; font-size:0.88rem; }
    .oasis-dropdown li a:hover { background:var(--burgundy); color:#fff; }
    @media (max-width:900px) {
      .oasis-h-top { justify-content:flex-start; padding:12px 16px; }
      .oasis-menu-toggle { display:block; }
      .oasis-nav { display:none; padding:8px 16px 16px; border-top:1px solid var(--border-nav); }
      .oasis-nav.open { display:block; }
      .oasis-nav-list { flex-direction:column; align-items:stretch; gap:0; }
      .oasis-nav-link { width:100%; justify-content:space-between; padding:12px 4px; border-bottom:1px solid #f3f4f6; }
      .oasis-dropdown { position:static; box-shadow:none; border:none; background:#f9fafb; padding-left:12px; }
    }
    .oasis-footer { --burgundy:#8f1422; --emerald:#0d7a68; --bg-foot:#1b1b20; --surface-foot:#26262c; --border-foot:rgba(255,255,255,0.14); --muted-foot:#d1d5db; background:var(--bg-foot); color:#fff; width:100%; border-top:3px solid var(--burgundy); font-family:"Plus Jakarta Sans",sans-serif; }
    .oasis-footer * { box-sizing:border-box; }
    .oasis-footer-inner { max-width:1220px; margin:0 auto; padding:48px 24px 28px; }
    .oasis-footer-grid { display:grid; grid-template-columns:1.25fr 1fr 1fr 1fr; gap:32px; margin-bottom:32px; }
    .oasis-f-brand { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
    .oasis-f-brand img { max-height:46px; border-radius:8px; }
    .oasis-f-sede { font-size:0.82rem; color:#e5e7eb; padding:12px 14px; background:var(--surface-foot); border-left:3px solid var(--emerald); border-radius:10px; }
    .oasis-f-sede a { color:#6ee7b7; text-decoration:none; font-weight:700; }
    .oasis-f-col h5 { font-size:0.78rem; text-transform:uppercase; letter-spacing:0.1em; margin:0 0 12px; padding-bottom:8px; border-bottom:1px solid var(--border-foot); color:#fff; }
    .oasis-f-links { list-style:none; padding:0; margin:0; display:grid; gap:9px; }
    .oasis-f-links a { color:#e5e7eb; text-decoration:none; font-size:0.86rem; }
    .oasis-footer-bottom { border-top:1px solid var(--border-foot); padding-top:18px; font-size:0.8rem; color:var(--muted-foot); }
    @media (max-width:960px) { .oasis-footer-grid { grid-template-columns:1fr 1fr; } }
    @media (max-width:580px) { .oasis-footer-grid { grid-template-columns:1fr; } }
  `;
  document.head.appendChild(style);

  const headerHTML = `
    <header class="oasis-header">
      <div class="oasis-h-top">
        <a href="index.html" class="oasis-h-logo">
          <img src="https://oasiscefta.odoo.com/web/image/440-c516bb04/IMG-20261030-WA0053.png" alt="Logo OASIS">
        </a>
        <button class="oasis-menu-toggle" aria-label="Abrir menú" onclick="document.querySelector('.oasis-nav').classList.toggle('open')">☰</button>
      </div>
      <nav class="oasis-nav">
        <ul class="oasis-nav-list">
          <li class="oasis-nav-item"><a href="index.html" class="oasis-nav-link">Inicio</a></li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Institucional ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="formula-ejecutiva.html">Fórmula Ejecutiva</a></li>
              <li><a href="calendario-de-oficina.html">Calendario de oficina</a></li>
              <li><a href="cuerpo-de-delegados.html">Cuerpo de Delegados</a></li>
              <li><a href="asamblea-general.html">Asamblea General de Estudiantes</a></li>
              <li><a href="estatuto-y-transparencia.html">Estatuto y transparencia</a></li>
              <li><a href="noticias-y-novedades.html">Noticias y novedades</a></li>
              <li><a href="archivo-historico.html">Archivo Histórico</a></li>
            </ul>
          </li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Secretarías ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="asuntos-estudiantiles.html">Asuntos Estudiantiles</a></li>
              <li><a href="ambiente.html">Ambiente</a></li>
              <li><a href="prensa-y-difusion.html">Prensa y Difusión</a></li>
              <li><a href="finanzas.html">Finanzas</a></li>
              <li><a href="actas.html">Actas</a></li>
              <li><a href="recreacion-y-cultura.html">Recreación y Cultura</a></li>
            </ul>
          </li>
          <li class="oasis-nav-item"><a href="ingreso-2027.html" class="oasis-nav-link">Ingreso 2027</a></li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Sesiones y Asambleas en vivo ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="votaciones-asambleas-generales.html">Votaciones Asambleas Generales</a></li>
              <li><a href="votaciones-comision-directiva.html">Votaciones Sesiones de la Comisión Directiva</a></li>
            </ul>
          </li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Vida estudiantil ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="calendario-2027.html">Calendario 2027</a></li>
              <li><a href="carreras.html">Carreras</a></li>
              <li><a href="reglamento-general-de-cursado.html">Reglamento General de Cursado</a></li>
              <li><a href="bienestar-y-servicios.html">Bienestar y servicios</a></li>
              <li><a href="feria-emprendedora.html">Feria Emprendedora</a></li>
            </ul>
          </li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Herramientas ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="guia-de-idiomas.html">Guía de idiomas</a></li>
              <li><a href="calculadora-de-asistencia.html">Calculadora de asistencia</a></li>
              <li><a href="simulador-avance-carrera.html">Simulador de avance de carrera</a></li>
              <li><a href="portal-academico-y-apuntes.html">Portal académico y apuntes</a></li>
              <li><a href="biblioteca-del-centro.html">Biblioteca del Centro</a></li>
              <li><a href="colectivos.html">Colectivos</a></li>
            </ul>
          </li>
          <li class="oasis-nav-item">
            <button class="oasis-nav-link" onclick="this.parentElement.classList.toggle('open')">Atención y contactos ▾</button>
            <ul class="oasis-dropdown">
              <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSe6iarC892ExKG3YONW9O1UDRPwMLbv7kABK_Sl83uEDyHZ3Q/viewform?usp=header" target="_blank" rel="noopener">Buzón FTA</a></li>
            </ul>
          </li>
        </ul>
      </nav>
    </header>
  `;

  const footerHTML = `
    <footer class="oasis-footer">
      <div class="oasis-footer-inner">
        <div class="oasis-footer-grid">
          <div>
            <div class="oasis-f-brand">
              <img src="https://oasiscefta.odoo.com/web/image/440-c516bb04/IMG-20261030-WA0053.png" alt="Logo OASIS">
              <div><strong>CEFTA • OASIS</strong><br><span style="font-size:0.78rem;color:#d1d5db;">Gestión 2026–2027</span></div>
            </div>
            <div class="oasis-f-sede">
              📍 <strong>Sede FTA:</strong> Av. Cárcano 3590, Córdoba.<br>
              🕒 <a href="calendario-de-oficina.html">Calendario de oficina →</a>
            </div>
          </div>
          <div class="oasis-f-col"><h5>Institucional</h5><ul class="oasis-f-links"><li><a href="formula-ejecutiva.html">Fórmula Ejecutiva</a></li><li><a href="cuerpo-de-delegados.html">Cuerpo de Delegados</a></li><li><a href="estatuto-y-transparencia.html">Estatuto y transparencia</a></li></ul></div>
          <div class="oasis-f-col"><h5>Comunidad</h5><ul class="oasis-f-links"><li><a href="https://whatsapp.com/channel/0029VbDsi8u3gvWgDqp1640f" target="_blank" rel="noopener">Canal de WhatsApp</a></li><li><a href="https://www.instagram.com/ce.oasis.fta?dlrf=M2I1eHdtYXcwN2J3" target="_blank" rel="noopener">@ce.oasis.fta</a></li></ul></div>
          <div class="oasis-f-col"><h5>Contacto</h5><ul class="oasis-f-links"><li><a href="https://docs.google.com/forms/d/e/1FAIpQLSe6iarC892ExKG3YONW9O1UDRPwMLbv7kABK_Sl83uEDyHZ3Q/viewform?usp=header" target="_blank" rel="noopener">Buzón FTA</a></li><li><a href="index.html">Inicio</a></li></ul></div>
        </div>
        <div class="oasis-footer-bottom">© 2026 CEFTA – Universidad Provincial de Córdoba. Gestión OASIS.</div>
      </div>
    </footer>
  `;

  const hSlot = document.getElementById("oasis-header-slot");
  const fSlot = document.getElementById("oasis-footer-slot");
  if (hSlot) hSlot.innerHTML = headerHTML;
  if (fSlot) fSlot.innerHTML = footerHTML;
})();
