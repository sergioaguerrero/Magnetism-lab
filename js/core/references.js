/* ===== Catálogo bibliográfico 100% de acceso abierto (OpenStax, Caltech, MIT, arXiv, BIPM/NIST) ===== */
(function () {
  const OS_BASE = 'https://openstax.org/books/f%C3%ADsica-universitaria-volumen-2/pages/';
  const FL_BASE = 'https://www.feynmanlectures.caltech.edu/';
  const MIT_BASE = 'https://web.mit.edu/8.02t/www/802TEAL3D/visualizations/coursenotes/modules/';

  const SECTION_MAPS = {
    OS: {
      '11.1': { label: '§11.1 Magnetismo', url: OS_BASE + '11-1-el-magnetismo-y-sus-descubrimientos-historicos' },
      '11.2': { label: '§11.2 Campos y líneas magnéticas', url: OS_BASE + '11-2-campos-y-lineas-magneticas' },
      '11.3': { label: '§11.3 Movimiento de una partícula cargada', url: OS_BASE + '11-3-movimiento-de-una-particula-cargada-en-un-campo-magnetico' },
      '11.5': { label: '§11.5 Fuerza y torque en un bucle', url: OS_BASE + '11-5-fuerza-y-torque-en-un-bucle-de-corriente' },
      '11.7': { label: '§11.7 Aplicaciones (selector y espectrómetro)', url: OS_BASE + '11-7-aplicaciones-de-las-fuerzas-y-campos-magneticos' },
      '12.1': { label: '§12.1 Ley de Biot-Savart', url: OS_BASE + '12-1-la-ley-de-biot-savart' },
      '12.2': { label: '§12.2 Cable recto delgado', url: OS_BASE + '12-2-campo-magnetico-debido-a-un-cable-recto-delgado' },
      '12.3': { label: '§12.3 Fuerza entre corrientes paralelas', url: OS_BASE + '12-3-fuerza-magnetica-entre-dos-corrientes-paralelas' },
      '12.4': { label: '§12.4 Bucle de corriente', url: OS_BASE + '12-4-campo-magnetico-de-un-bucle-de-corriente' },
      '12.6': { label: '§12.6 Solenoides y toroides', url: OS_BASE + '12-6-solenoides-y-toroides' },
      '13.1': { label: '§13.1 Flujo magnético y ley de Faraday', url: OS_BASE + '13-1-ley-de-faraday' },
      '16.1': { label: '§16.1 Ecuaciones de Maxwell (∇·B = 0)', url: OS_BASE + '16-1-ecuaciones-de-maxwell-y-ondas-electromagneticas' }
    },
    FL: {
      '13': { label: 'Cap. 13 Magnetostatics (Caltech)', url: FL_BASE + 'II_13.html' },
      '14': { label: 'Cap. 14 Magnetic Field in Various Situations', url: FL_BASE + 'II_14.html' },
      '15': { label: 'Cap. 15 The Vector Potential', url: FL_BASE + 'II_15.html' },
      '29': { label: 'Cap. 29 Motion of Charges in E and B', url: FL_BASE + 'II_29.html' }
    },
    MIT: {
      '8': { label: 'Cap. 8 Introduction to Magnetic Fields (PDF)', url: MIT_BASE + 'guide08.pdf' },
      '9': { label: 'Cap. 9 Sources of Magnetic Fields (PDF)', url: MIT_BASE + 'guide09.pdf' },
      '10': { label: 'Cap. 10 Faraday\'s Law & Magnetic Flux (PDF)', url: MIT_BASE + 'guide10.pdf' }
    }
  };

  const CATALOG = {
    OS: {
      id: 'OS',
      short: 'OpenStax (2021)',
      full: 'Ling, S. J., Sanny, J., &amp; Moebs, W. (2021). <i>Física universitaria volumen 2</i>. OpenStax, Rice University (acceso abierto CC BY 4.0).',
      links: []
    },
    FL: {
      id: 'FL',
      short: 'Feynman et al. (Caltech)',
      full: 'Feynman, R. P., Leighton, R. B., &amp; Sands, M. (2013). <i>The Feynman Lectures on Physics, Vol. II: Mainly Electromagnetism and Matter</i>. California Institute of Technology (edición abierta oficial).',
      links: []
    },
    MIT: {
      id: 'MIT',
      short: 'MIT 8.02 (Liao et al.)',
      full: 'Liao, S., Dourmashkin, P., &amp; Belcher, J. (2004). <i>8.02 Physics II: Electricity and Magnetism (TEAL Course Notes)</i>. Massachusetts Institute of Technology (acceso abierto).',
      links: []
    },
    QN: {
      id: 'QN',
      short: 'Qin et al. (2013)',
      full: 'Qin, H., Zhang, S., Xiao, J., Liu, J., Sun, Y., &amp; Tang, W. M. (2013). Why is Boris algorithm so good? <i>Physics of Plasmas</i>, 20(8), 084503 (análisis del algoritmo de J. P. Boris, 1970).',
      links: [
        { label: 'Artículo abierto (arXiv:1304.6020)', url: 'https://arxiv.org/abs/1304.6020' },
        { label: 'PDF gratuito (arXiv)', url: 'https://arxiv.org/pdf/1304.6020' }
      ]
    },
    SI: {
      id: 'SI',
      short: 'BIPM / NIST CODATA',
      full: 'Bureau International des Poids et Mesures (2019). <i>El Sistema Internacional de Unidades (SI)</i> (9.ª ed.); NIST Reference on Constants, Units, and Uncertainty (CODATA).',
      links: [
        { label: 'Folleto SI gratuito (BIPM)', url: 'https://www.bipm.org/en/publications/si-brochure' },
        { label: 'Constantes CODATA (NIST)', url: 'https://physics.nist.gov/cuu/Constants/index.html' }
      ]
    }
  };

  /* Renderiza una ecuación en bloque con citas clicables que llevan a la entrada en Referencias */
  function eq(tex, citations) {
    const cites = (citations || [])
      .map(([id, loc, secKey]) => {
        const entry = CATALOG[id];
        if (!entry) return '';
        const label = loc ? `${entry.short}, ${loc}` : entry.short;
        const secAttr = secKey ? ` data-sec="${secKey}"` : '';
        return `<button type="button" class="cite-link" data-ref="${id}"${secAttr}>${label}</button>`;
      })
      .filter(Boolean)
      .join('<span class="cite-sep">·</span>');

    return (
      `<figure class="eq-block">` +
      `<div class="eq-math">$$${tex}$$</div>` +
      (cites ? `<figcaption class="eq-cite">${cites}</figcaption>` : '') +
      `</figure>`
    );
  }

  /* Renderiza una cita breve en línea para notas o algoritmos */
  function inline(id, loc, secKey) {
    const entry = CATALOG[id];
    if (!entry) return '';
    const label = loc ? `${entry.short}, ${loc}` : entry.short;
    const secAttr = secKey ? ` data-sec="${secKey}"` : '';
    return `<button type="button" class="cite-inline" data-ref="${id}"${secAttr}>(${label})</button>`;
  }

  /* Construye la bibliografía del tema activo con enlaces directos 100% gratuitos a cada capítulo/sección */
  function renderBibliography() {
    const listEl = $('refs-list');
    const secEl = $('sec-refs');
    if (!listEl || !secEl) return;

    const usedIds = [];
    const seen = new Set();
    const usedSecsBySource = {};

    ['th', 'explain-body'].forEach((containerId) => {
      const container = $(containerId);
      if (!container || typeof container.querySelectorAll !== 'function') return;
      container.querySelectorAll('[data-ref]').forEach((el) => {
        const id = el.getAttribute('data-ref');
        if (id && CATALOG[id] && !seen.has(id)) {
          seen.add(id);
          usedIds.push(id);
        }
        const secAttr = el.getAttribute('data-sec');
        if (id && SECTION_MAPS[id] && secAttr) {
          if (!usedSecsBySource[id]) usedSecsBySource[id] = [];
          secAttr.split(',').forEach((s) => {
            const key = s.trim();
            if (SECTION_MAPS[id][key] && !usedSecsBySource[id].includes(key)) {
              usedSecsBySource[id].push(key);
            }
          });
        }
      });
    });

    if (usedIds.length === 0) {
      secEl.hidden = true;
      listEl.innerHTML = '';
      return;
    }

    secEl.hidden = false;
    listEl.innerHTML = usedIds
      .map((id) => {
        const entry = CATALOG[id];
        const dynSecs = usedSecsBySource[id] || [];
        const links =
          SECTION_MAPS[id] && dynSecs.length > 0
            ? dynSecs.map((k) => SECTION_MAPS[id][k])
            : entry.links || [];

        const linksHtml =
          links.length > 0
            ? `<div class="ref-links">${links
                .map(
                  (lk) =>
                    `<a class="ref-ext" href="${lk.url}" target="_blank" rel="noopener noreferrer">${lk.label}<span class="ref-arrow" aria-hidden="true">↗</span></a>`
                )
                .join('')}</div>`
            : '';

        return (
          `<li id="ref-${id}" class="ref-item">` +
          `<div class="ref-body"><span class="ref-key">[${id}]</span> <span class="ref-text">${entry.full}</span></div>` +
          linksHtml +
          `</li>`
        );
      })
      .join('');
  }

  /* Opción A: clic en cita bajo ecuación -> scroll suave y resalte en la lista bibliográfica */
  function bindCitationClicks(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;
    rootEl.querySelectorAll('[data-ref]').forEach((link) => {
      link.onclick = (e) => {
        e.preventDefault();
        const id = link.getAttribute('data-ref');
        const target = $('ref-' + id);
        if (!target) return;
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        target.classList.add('is-highlighted');
        setTimeout(() => target.classList.remove('is-highlighted'), 1400);
      };
    });
  }

  Sim.refs = { CATALOG, SECTION_MAPS, eq, inline, renderBibliography, bindCitationClicks };
})();
