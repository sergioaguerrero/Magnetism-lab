/* ===== Catálogo bibliográfico verificado con DOIs, fichas oficiales y secciones exactas OpenStax ===== */
(function () {
  const OS_BASE = 'https://openstax.org/books/f%C3%ADsica-universitaria-volumen-2/pages/';

  /* Secciones exactas verificadas (HTTP 200) de OpenStax Física Universitaria Vol. 2 (CC BY 4.0) */
  const OS_SECTIONS = {
    '11.1': {
      label: '§11.1 Magnetismo',
      url: OS_BASE + '11-1-el-magnetismo-y-sus-descubrimientos-historicos'
    },
    '11.2': {
      label: '§11.2 Campos y líneas magnéticas',
      url: OS_BASE + '11-2-campos-y-lineas-magneticas'
    },
    '11.3': {
      label: '§11.3 Movimiento de una partícula cargada',
      url: OS_BASE + '11-3-movimiento-de-una-particula-cargada-en-un-campo-magnetico'
    },
    '11.5': {
      label: '§11.5 Fuerza y torque en un bucle',
      url: OS_BASE + '11-5-fuerza-y-torque-en-un-bucle-de-corriente'
    },
    '11.7': {
      label: '§11.7 Aplicaciones (selector y espectrómetro)',
      url: OS_BASE + '11-7-aplicaciones-de-las-fuerzas-y-campos-magneticos'
    },
    '12.1': {
      label: '§12.1 Ley de Biot-Savart',
      url: OS_BASE + '12-1-la-ley-de-biot-savart'
    },
    '12.2': {
      label: '§12.2 Cable recto delgado',
      url: OS_BASE + '12-2-campo-magnetico-debido-a-un-cable-recto-delgado'
    },
    '12.3': {
      label: '§12.3 Fuerza entre corrientes paralelas',
      url: OS_BASE + '12-3-fuerza-magnetica-entre-dos-corrientes-paralelas'
    },
    '12.4': {
      label: '§12.4 Bucle de corriente',
      url: OS_BASE + '12-4-campo-magnetico-de-un-bucle-de-corriente'
    },
    '12.6': {
      label: '§12.6 Solenoides y toroides',
      url: OS_BASE + '12-6-solenoides-y-toroides'
    },
    '13.1': {
      label: '§13.1 Flujo magnético y ley de Faraday',
      url: OS_BASE + '13-1-ley-de-faraday'
    },
    '16.1': {
      label: '§16.1 Ecuaciones de Maxwell (∇·B = 0)',
      url: OS_BASE + '16-1-ecuaciones-de-maxwell-y-ondas-electromagneticas'
    }
  };

  const CATALOG = {
    OS: {
      id: 'OS',
      short: 'OpenStax (2021)',
      full: 'Ling, S. J., Sanny, J., &amp; Moebs, W. (2021). <i>Física universitaria volumen 2</i>. OpenStax, Rice University (acceso abierto CC BY 4.0).',
      links: []
    },
    YF: {
      id: 'YF',
      short: 'Young & Freedman (2018)',
      full: 'Young, H. D., &amp; Freedman, R. A. (2018). <i>Física universitaria con física moderna</i> (Vol. 2, 14.ª ed.). Pearson Educación. ISBN 978-607-32-4440-4.',
      links: [
        { label: 'Registro WorldCat (ISBN)', url: 'https://search.worldcat.org/search?q=bn:9786073244404' }
      ]
    },
    GR: {
      id: 'GR',
      short: 'Griffiths (2017)',
      full: 'Griffiths, D. J. (2017). <i>Introduction to Electrodynamics</i> (4th ed.). Cambridge University Press.',
      links: [
        { label: 'DOI: 10.1017/9781108333511', url: 'https://doi.org/10.1017/9781108333511' }
      ]
    },
    SJ: {
      id: 'SJ',
      short: 'Serway & Jewett (2018)',
      full: 'Serway, R. A., &amp; Jewett, J. W. (2018). <i>Física para ciencias e ingeniería</i> (Vol. 2, 10.ª ed.). Cengage Learning. ISBN 978-607-526-670-1.',
      links: [
        { label: 'Registro WorldCat (ISBN)', url: 'https://search.worldcat.org/search?q=bn:9786075266701' }
      ]
    },
    BO: {
      id: 'BO',
      short: 'Boris (1970)',
      full: 'Boris, J. P. (1970). Relativistic plasma simulation—Optimization of a hybrid code. En <i>Proceedings of the Fourth Conference on Numerical Simulation of Plasmas</i> (pp. 3–67). Naval Research Laboratory, Washington, D.C.',
      links: [
        { label: 'Registro NASA/ADS', url: 'https://ui.adsabs.harvard.edu/abs/1970nspc.proc....3B/abstract' }
      ]
    },
    BL: {
      id: 'BL',
      short: 'Birdsall & Langdon (2004)',
      full: 'Birdsall, C. K., &amp; Langdon, A. B. (2004). <i>Plasma Physics via Computer Simulation</i>. Taylor &amp; Francis / CRC Press.',
      links: [
        { label: 'Ficha Routledge', url: 'https://www.routledge.com/Plasma-Physics-via-Computer-Simulation/Birdsall-Langdon/p/book/9780750310253' },
        { label: 'DOI: 10.1201/9781315275048', url: 'https://doi.org/10.1201/9781315275048' }
      ]
    },
    CO: {
      id: 'CO',
      short: 'BIPM (2019) / CODATA (2021)',
      full: 'Bureau International des Poids et Mesures (2019). <i>El Sistema Internacional de Unidades (SI)</i> (9.ª ed.); Tiesinga, E., Mohr, P. J., Newell, D. B., &amp; Taylor, B. N. (2021). CODATA Recommended Values of the Fundamental Physical Constants: 2018. <i>Reviews of Modern Physics</i>, 93(2), 025010.',
      links: [
        { label: 'Folleto SI (BIPM)', url: 'https://www.bipm.org/en/publications/si-brochure' },
        { label: 'DOI: 10.1103/RevModPhys.93.025010', url: 'https://doi.org/10.1103/RevModPhys.93.025010' }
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

  /* Construye la bibliografía del tema activo con enlaces directos a DOIs y secciones exactas OpenStax */
  function renderBibliography() {
    const listEl = $('refs-list');
    const secEl = $('sec-refs');
    if (!listEl || !secEl) return;

    const usedIds = [];
    const seen = new Set();
    const osSecs = [];
    const seenOsSecs = new Set();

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
        if (id === 'OS' && secAttr) {
          secAttr.split(',').forEach((s) => {
            const key = s.trim();
            if (OS_SECTIONS[key] && !seenOsSecs.has(key)) {
              seenOsSecs.add(key);
              osSecs.push(key);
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
        const links =
          id === 'OS'
            ? osSecs.map((k) => OS_SECTIONS[k])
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

  /* Opción A: clic en la cita debajo de la fórmula -> scroll suave + resalte en la bibliografía */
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

  Sim.refs = { CATALOG, OS_SECTIONS, eq, inline, renderBibliography, bindCitationClicks };
})();
