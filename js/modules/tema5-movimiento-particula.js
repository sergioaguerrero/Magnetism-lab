/* ===== Tema 5: Movimiento de una partícula cargada en campos E y B (Integrador de Boris) ===== */
(function () {
  if (!Sim.scene || !Sim.scene.webglReady) return;

  const gA = new THREE.Group();
  scene.add(gA);

  const refGrp = new THREE.Group();
  gA.add(refGrp);

  function rebuildRef() {
    Sim.scene.clearGroup(refGrp);
    refGrp.add(Sim.viz.createGrid({ size: 16, majorStep: 4, minorStep: 2, plane: 'xz' }));
    refGrp.add(Sim.viz.createAxes(4.2, { tickStep: 1 }));
  }
  rebuildRef();

  const initPal = Sim.scene.getPalette();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 16),
    new THREE.MeshStandardMaterial({ color: initPal.south, roughness: 0.35, metalness: 0.12 })
  );
  gA.add(ball);

  const TN = 8000;
  const tp = new Float32Array(TN * 3);
  const tg = new THREE.BufferGeometry();
  const trail = { n: 0 };
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  tg.setDrawRange(0, 0);

  const trailMat = new THREE.LineBasicMaterial({ color: initPal.I });
  const tl = new THREE.Line(tg, trailMat);
  tl.frustumCulled = false;
  gA.add(tl);

  /* Vectores sólidos persistentes sobre la partícula */
  const vA = Sim.viz.createVector(V(1, 0, 0), V(), 1.9, initPal.v, { radius: 0.052, label: 'v', labelHeight: 0.45 });
  const bPartA = Sim.viz.createVector(V(0, 1, 0), V(), 1.75, initPal.B, { radius: 0.048, label: 'B', labelHeight: 0.45 });
  const vxbA = Sim.viz.createVector(V(0, 0, 1), V(), 1.75, initPal.vxb, { radius: 0.046, label: 'v×B', labelHeight: 0.42 });
  const fA = Sim.viz.createVector(V(1, 0, 0), V(), 1.95, initPal.F, { radius: 0.056, label: 'F', labelHeight: 0.45 });
  const feA = Sim.viz.createVector(V(0, 0, -1), V(), 1.8, initPal.mu, { radius: 0.048, label: 'F_E', labelHeight: 0.42 });
  gA.add(vA, bPartA, vxbA, fA, feA);

  const specGrp = new THREE.Group();
  const extraGrp = new THREE.Group();
  gA.add(specGrp, extraGrp);

  const Bg = new THREE.Group();
  const bgArrows = [];
  [
    [-3.5, -3.5],
    [3.5, -3.5],
    [-3.5, 3.5],
    [3.5, 3.5]
  ].forEach(([x, z]) => {
    const arr = Sim.viz.createVector(V(0, 1, 0), V(x, -1.5, z), 3, initPal.B, {
      radius: 0.024,
      headLength: 0.35,
      headRadius: 0.09
    });
    bgArrows.push(arr);
    Bg.add(arr);
  });
  gA.add(Bg);

  const SA = {
    preset: 'ciclotron',
    rhr: 'si',
    part: 'e',
    qCustom: 1.602e-19,
    mCustom: 1.673e-27,
    dV: 0,
    v: 5,
    th: 90,
    B: 2,
    E: 0,
    sp: 1,
    /* Parámetros del modo inverso por arco / semicircunferencia (P29, P30) */
    arcTipo: 'diametro',
    arcAng: 180,
    arcDim: 10.0,
    arcSentido: 'derecha',
    /* Parámetros del modo región cúbica finita (P20) */
    boxL: 4.5
  };

  function getParticleQM() {
    if (SA.part === 'custom') {
      return [SA.qCustom, Math.max(1e-35, Math.abs(SA.mCustom))];
    }
    return P[SA.part] || P.e;
  }

  function applyPreset(val) {
    SA.dV = 0;
    if (val === 'ciclotron') {
      SA.part = 'e';
      SA.v = 5;
      SA.th = 90;
      SA.B = 2;
      SA.E = 0;
    } else if (val === 'helice') {
      SA.part = 'p';
      SA.v = 6;
      SA.th = 55;
      SA.B = 5;
      SA.E = 0;
    } else if (val === 'selector') {
      SA.part = 'p';
      SA.v = 5;
      SA.th = 90;
      SA.B = 10;
      SA.E = 50;
    } else if (val === 'espectrometro') {
      SA.part = 'a';
      SA.v = 4;
      SA.th = 90;
      SA.B = 8;
      SA.E = 0;
    } else if (val === 'deriva') {
      SA.part = 'e';
      SA.v = 3;
      SA.th = 90;
      SA.B = 5;
      SA.E = 25;
    } else if (val === 'cuatro_part') {
      SA.part = 'p';
      SA.v = 4;
      SA.th = 90;
      SA.B = 20;
      SA.E = 0;
    } else if (val === 'caja_finita') {
      SA.part = 'p';
      SA.v = 4;
      SA.th = 90;
      SA.B = 15;
      SA.E = 0;
      SA.boxL = 4.5;
    } else if (val === 'inverso_arco') {
      SA.part = 'e';
      SA.v = 1.41;
      SA.th = 90;
      SA.E = 0;
      SA.arcTipo = 'diametro';
      SA.arcAng = 180;
      SA.arcDim = 10.0;
      SA.arcSentido = 'derecha';
    }
  }

  const isSpecialMode = () =>
    SA.preset === 'cuatro_part' || SA.preset === 'caja_finita' || SA.preset === 'inverso_arco';

  const cfgA = [
    {
      k: 'preset',
      t: 'Régimen de movimiento',
      opts: {
        'Ciclotrón (órbita circular)': 'ciclotron',
        'Hélice magnética (θ = 55°)': 'helice',
        'Selector de velocidades (v = E/B)': 'selector',
        'Espectrómetro de masas (α vs. p)': 'espectrometro',
        'Deriva E×B (cicloide)': 'deriva',
        'Comparación 4 partículas (+q, 2v, −q, neutra)': 'cuatro_part',
        'Región cúbica finita (B = 0 fuera)': 'caja_finita',
        'Inverso por arco / semicircunferencia (hallar B)': 'inverso_arco',
        'Configuración libre': 'libre'
      },
      onSelect(val) {
        applyPreset(val);
      }
    },
    {
      k: 'rhr',
      t: 'Vectores sobre la partícula',
      keepSliders: true,
      opts: {
        'Triedro completo (v, B, v×B, F)': 'si',
        'Solo v y F': 'no'
      },
      show: () => SA.preset !== 'cuatro_part' && SA.preset !== 'inverso_arco'
    },
    {
      k: 'part',
      t: 'Partícula',
      keepSliders: true,
      opts: {
        'Electrón (q = −e)': 'e',
        'Protón (q = +e)': 'p',
        'Partícula α (q = +2e)': 'a',
        'Neutra (q = 0)': 'n',
        'Personalizada (q, m)': 'custom'
      },
      show: () => SA.preset !== 'cuatro_part'
    },
    {
      k: 'qCustom',
      t: 'Carga personalizada $q$',
      u: 'C',
      type: 'sci',
      show: () => SA.part === 'custom' && SA.preset !== 'cuatro_part'
    },
    {
      k: 'mCustom',
      t: 'Masa personalizada $m$',
      u: 'kg',
      type: 'sci',
      hardMin: 1e-35,
      show: () => SA.part === 'custom' && SA.preset !== 'cuatro_part'
    },
    {
      k: 'dV',
      t: 'Voltaje acelerador $\\Delta V$ (0 = libre)',
      u: 'V',
      type: 'sci',
      hardMin: 0,
      show: () => !isSpecialMode() && SA.part !== 'n'
    },
    {
      k: 'v',
      t: 'Rapidez inicial $v_0$',
      u: '×10⁶ m/s',
      min: 0.1,
      max: 30,
      step: 0.1,
      free: true,
      hardMin: 1e-6
    },
    {
      k: 'th',
      t: 'Ángulo $\\theta(\\vec{v}, \\vec{B})$',
      u: '°',
      min: 0,
      max: 180,
      step: 1,
      show: () => SA.preset !== 'cuatro_part' && SA.preset !== 'inverso_arco'
    },
    {
      k: 'B',
      t: 'Campo $B$ ($+Y$)',
      u: 'mT',
      min: 0,
      max: 500,
      step: 0.5,
      free: true,
      hardMin: 0,
      show: () => SA.preset !== 'inverso_arco'
    },
    {
      k: 'E',
      t: 'Campo $E$ ($-Z$)',
      u: 'kV/m',
      min: 0,
      max: 200,
      step: 1,
      free: true,
      hardMin: 0,
      show: () => !isSpecialMode()
    },
    /* --- Controles específicos del modo inverso por arco --- */
    {
      k: 'arcTipo',
      t: 'Dato geométrico conocido',
      keepSliders: true,
      opts: {
        'Diámetro D (semicircunferencia)': 'diametro',
        'Longitud de arco s': 'arco'
      },
      onSelect(val) {
        if (val === 'diametro') {
          SA.arcAng = 180;
          SA.arcDim = 10.0;
        } else {
          SA.arcAng = 90;
          SA.arcDim = 1.18;
        }
      },
      show: () => SA.preset === 'inverso_arco'
    },
    {
      k: 'arcSentido',
      t: 'Desviación en el plano de la hoja',
      keepSliders: true,
      opts: {
        'Hacia la derecha (+X)': 'derecha',
        'Hacia la izquierda (−X)': 'izquierda'
      },
      show: () => SA.preset === 'inverso_arco'
    },
    {
      k: 'arcAng',
      t: 'Ángulo de giro $\\Delta\\varphi$',
      u: '°',
      min: 10,
      max: 360,
      step: 1,
      free: true,
      hardMin: 1,
      hardMax: 360,
      show: () => SA.preset === 'inverso_arco'
    },
    {
      k: 'arcDim',
      t: 'Diámetro $D$ o arco $s$',
      u: 'cm',
      min: 0.5,
      max: 30,
      step: 0.1,
      free: true,
      hardMin: 0.001,
      show: () => SA.preset === 'inverso_arco'
    },
    /* --- Control tamaño cubo finito --- */
    {
      k: 'boxL',
      t: 'Arista del cubo $L_{\\text{cubo}}$',
      u: 'u',
      min: 2.5,
      max: 8,
      step: 0.5,
      show: () => SA.preset === 'caja_finita'
    },
    { k: 'sp', t: 'Escala temporal', u: '×', min: 0.1, max: 4, step: 0.1 }
  ];

  let sim;
  let ekHist = [];
  const EK_MAX = 160;
  let multiSims = [];
  let boxStatus = { entered: false, exited: false, tInside: 0 };
  let liveArc = null;

  function syncThemeColors() {
    const pal = Sim.scene.getPalette();
    trailMat.color.setHex(pal.I);
    vA.setColor(pal.v);
    bPartA.setColor(pal.B);
    vxbA.setColor(pal.vxb);
    fA.setColor(pal.F);
    feA.setColor(pal.mu);
    bgArrows.forEach((a) => a.setColor(pal.B));
  }

  function buildSpectrometerReference(s) {
    Sim.scene.clearGroup(specGrp);
    if (SA.preset !== 'espectrometro' || !isFinite(s.s) || SA.B <= 0) return;

    const pal = Sim.scene.getPalette();
    const B = SA.B * 1e-3;
    const v = SA.v * 1e6;
    const [qp, mp] = P.p;
    const [qa, ma] = P.a;
    const rpVis = ((mp * v) / (qp * B)) * s.s;
    const raVis = ((ma * v) / (qa * B)) * s.s;

    const makeOrbitCircle = (rVis, color) => {
      const pts = [];
      const N = 72;
      for (let i = 0; i <= N; i++) {
        const a = (2 * Math.PI * i) / N;
        pts.push(V(rVis * Math.sin(a), 0, rVis * (1 - Math.cos(a))));
      }
      return new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 })
      );
    };

    specGrp.add(makeOrbitCircle(rpVis, pal.v));
    specGrp.add(makeOrbitCircle(raVis, pal.F));
  }

  function buildMultiParticles() {
    Sim.scene.clearGroup(extraGrp);
    multiSims = [];
    const pal = Sim.scene.getPalette();
    const m = P.p[1];
    const qBase = P.p[0];
    const B = Math.max(1e-4, SA.B * 1e-3);
    const vBase = SA.v * 1e6;
    const rBase = (m * vBase) / (qBase * B);
    const T = (2 * Math.PI * m) / (qBase * B);
    const scaleVis = 2.0 / rBase;

    const specs = [
      { label: '+q, v', q: qBase, v: vBase, color: pal.F },
      { label: '+q, 2v', q: qBase, v: 2 * vBase, color: pal.I },
      { label: '−q, v', q: -qBase, v: vBase, color: pal.south },
      { label: 'q = 0, v', q: 0, v: vBase, color: pal.axisLine }
    ];

    /* Referencia del campo entrante (−Z) o (+Y): usamos +Y con vista XZ o −Z en plano XY para calcar el taller ("hacia dentro de la hoja") */
    [-3.5, 0, 3.5].forEach((x) => {
      [-3.5, 0, 3.5].forEach((y) => {
        extraGrp.add(
          Sim.viz.createVector(V(0, 0, -1), V(x, y, 1.4), 2.8, pal.B, {
            radius: 0.022,
            headLength: 0.32,
            headRadius: 0.08
          })
        );
      });
    });

    specs.forEach((sp) => {
      const msh = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 18, 12),
        new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.35 })
      );
      const arr = new Float32Array(2400 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      geo.setDrawRange(0, 0);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: sp.color }));
      line.frustumCulled = false;

      const lbl = Sim.viz.createLabel(sp.label, { color: pal.labelInk, worldHeight: 0.45, depthTest: false });
      extraGrp.add(msh, line);
      if (lbl) extraGrp.add(lbl);

      const st = {
        q: sp.q,
        m,
        B: V(0, 0, -B),
        E: V(0, 0, 0),
        x: V(-3.8 / scaleVis, 0, 0),
        v: V(sp.v, 0, 0),
        dt: T / 140,
        t: 0,
        s: scaleVis,
        rAna: sp.q === 0 ? Infinity : (m * sp.v) / (Math.abs(sp.q) * B),
        mesh: msh,
        arr,
        geo,
        n: 0,
        lbl,
        label: sp.label
      };
      multiSims.push(st);
    });

    /* Pre-poblar una fracción corta para mostrar el arranque inmediato */
    multiSims.forEach((ms) => {
      for (let k = 0; k < 2; k++) {
        const i = ms.n++ * 3;
        ms.arr[i] = ms.x.x * ms.s;
        ms.arr[i + 1] = ms.x.y * ms.s;
        ms.arr[i + 2] = ms.x.z * ms.s;
        if (k === 0) boris(ms, ms.dt);
      }
      ms.geo.attributes.position.needsUpdate = true;
      ms.geo.setDrawRange(0, ms.n);
      ms.mesh.position.set(ms.x.x * ms.s, ms.x.y * ms.s, ms.x.z * ms.s);
      if (ms.lbl) ms.lbl.position.copy(ms.mesh.position).add(V(0, 0.42, 0));
    });
  }

  function buildFiniteCubeVisual() {
    Sim.scene.clearGroup(extraGrp);
    const pal = Sim.scene.getPalette();
    const L = SA.boxL;
    const boxGeo = new THREE.BoxGeometry(L, L, L);
    const mesh = new THREE.Mesh(
      boxGeo,
      new THREE.MeshStandardMaterial({
        color: pal.B,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeo),
      new THREE.LineBasicMaterial({ color: pal.B, transparent: true, opacity: 0.72 })
    );
    extraGrp.add(mesh, edges);

    [-L * 0.32, L * 0.32].forEach((x) => {
      [-L * 0.32, L * 0.32].forEach((z) => {
        extraGrp.add(
          Sim.viz.createVector(V(0, 1, 0), V(x, -L * 0.42, z), L * 0.84, pal.B, {
            radius: 0.025,
            headLength: 0.34,
            headRadius: 0.09
          })
        );
      });
    });
  }

  function buildInverseArcVisual() {
    Sim.scene.clearGroup(extraGrp);
    const pal = Sim.scene.getPalette();
    const [q, m] = getParticleQM();
    const absQ = Math.abs(q);
    const v0 = SA.v * 1e6;
    const phiRad = (SA.arcAng * Math.PI) / 180;
    const dimM = SA.arcDim * 1e-2;
    const r = SA.arcTipo === 'diametro' ? dimM / 2 : dimM / Math.max(1e-6, phiRad);
    const Bmag = absQ > 1e-30 && r > 1e-12 ? (m * v0) / (absQ * r) : 0;
    const arcLen = r * phiRad;
    const tArc = v0 > 1e-12 ? arcLen / v0 : 0;
    const Tfull = absQ > 1e-30 && Bmag > 1e-30 ? (2 * Math.PI * m) / (absQ * Bmag) : Infinity;

    /* Partícula entra hacia arriba (+Y) en el plano XY (hoja) y gira a la derecha (+X) o izquierda (-X):
       F = q(v × B). Con v = +v0 ĵ y B = Bz k̂: F = q v0 Bz î.
       Para girar a la derecha (+X): q·Bz > 0 => si q > 0, Bz > 0 (+k̂, saliendo); si q < 0, Bz < 0 (−k̂, entrando).
       Espera: revisemos P29! Electrón (q < 0), v = +v0 ĵ, gira hacia la derecha (+X):
       F_c debe apuntar hacia +î (centro a la derecha)!
       v × B = (ĵ) × (Bz k̂) = Bz î.
       F = q(v × B) = (-|q|) Bz î. Para que F apunte en +î, necesitamos Bz < 0 (hacia DENTRO de la hoja, -k̂)!
       ¡Verificación con regla de la mano derecha!: v arriba (+Y), B hacia dentro (-Z): v × B = (+Y)×(-Z) = (-X). Como electrón tiene q < 0, F = -(|q|)(v×B) = +X (derecha)!! EXACTAMENTE! */
    const turnSign = SA.arcSentido === 'derecha' ? 1 : -1;
    const qSign = q >= 0 ? 1 : -1;
    const bzSign = turnSign * qSign; /* >0 => +k̂ (fuera de la hoja), <0 => -k̂ (hacia dentro) */

    liveArc = { q, m, v0, phiRad, r, Bmag, arcLen, tArc, Tfull, turnSign, bzSign, phase: 0 };

    const rVis = 3.0;
    const cx = turnSign * rVis;
    const cy = -1.2;

    /* Región de campo perpendicular al plano XY */
    const region = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 6.2),
      new THREE.MeshBasicMaterial({
        color: pal.B,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    region.position.set(cx * 0.5, cy + 2.2, -0.05);
    extraGrp.add(region);

    /* Flechas de campo B saliendo (+Z) o entrando (-Z) */
    [-2.5, 0.5, 3.5].forEach((x) => {
      [cy + 0.6, cy + 3.2].forEach((y) => {
        extraGrp.add(
          Sim.viz.createVector(V(0, 0, bzSign), V(x, y, bzSign > 0 ? -0.9 : 0.9), 1.8, pal.B, {
            radius: 0.032,
            headLength: 0.36,
            headRadius: 0.1
          })
        );
      });
    });

    /* Arco exacto de ángulo Δφ */
    const pts = [];
    const N = 80;
    for (let i = 0; i <= N; i++) {
      const a = (phiRad * i) / N;
      const x = cx - turnSign * rVis * Math.cos(a);
      const y = cy + rVis * Math.sin(a);
      pts.push(V(x, y, 0));
    }
    extraGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: pal.I })));

    /* Radio de curvatura y centro */
    const centerDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      new THREE.MeshStandardMaterial({ color: pal.mu })
    );
    centerDot.position.set(cx, cy, 0);
    extraGrp.add(centerDot);
    extraGrp.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([V(cx, cy, 0), pts[0]]),
        new THREE.LineBasicMaterial({ color: pal.mu, transparent: true, opacity: 0.6 })
      )
    );

    /* Vectores de velocidad de entrada y salida */
    extraGrp.add(Sim.viz.createVector(V(0, 1, 0), pts[0], 2.2, pal.v, { radius: 0.065, label: 'v₀' }));
    const exitDir = V(turnSign * Math.sin(phiRad), Math.cos(phiRad), 0);
    extraGrp.add(Sim.viz.createVector(exitDir, pts[pts.length - 1], 2.2, pal.v, { radius: 0.065, label: 'v_f' }));
    extraGrp.add(Sim.viz.createVector(V(turnSign, 0, 0), pts[0], 2.0, pal.F, { radius: 0.072, label: 'F₀' }));

    const bSym = bzSign > 0 ? 'B (+k̂ · fuera de la hoja ⊙)' : 'B (−k̂ · dentro de la hoja ⊗)';
    const bLbl = Sim.viz.createLabel(bSym, { color: pal.css.B, worldHeight: 0.5, depthTest: false });
    if (bLbl) {
      bLbl.position.set(cx * 0.5, cy + 4.7, 0);
      extraGrp.add(bLbl);
    }

    ball.position.copy(pts[0]);
    ball.material.color.setHex(q > 0 ? pal.F : q < 0 ? pal.south : pal.axisLine);
  }

  const MANUAL_KEYS = new Set(['part', 'v', 'th', 'B', 'E', 'dV', 'qCustom', 'mCustom']);

  function initA(changedKey) {
    if (changedKey && MANUAL_KEYS.has(changedKey) && SA.preset !== 'libre' && !isSpecialMode()) {
      SA.preset = 'libre';
      if (Sim.ui && Sim.ui.syncControls) Sim.ui.syncControls();
    }

    const [q, m] = getParticleQM();

    /* Si se cambia ΔV (> 0) o partícula con ΔV > 0, calcular v0 por conservación de energía */
    if (!isSpecialMode() && SA.dV > 0 && Math.abs(q) > 1e-30 && (changedKey === 'dV' || changedKey === 'part' || changedKey === 'qCustom' || changedKey === 'mCustom')) {
      const vCalc = Math.sqrt((2 * Math.abs(q) * SA.dV) / m);
      SA.v = vCalc / 1e6;
      if (Sim.ui && Sim.ui.syncControls) Sim.ui.syncControls();
    } else if (changedKey === 'v' && SA.dV > 0) {
      SA.dV = 0;
      if (Sim.ui && Sim.ui.syncControls) Sim.ui.syncControls();
    }

    syncThemeColors();
    Sim.scene.clearGroup(specGrp);
    Sim.scene.clearGroup(extraGrp);
    multiSims = [];
    liveArc = null;
    boxStatus = { entered: false, exited: false, tInside: 0 };

    const showSingle = SA.preset !== 'cuatro_part' && SA.preset !== 'inverso_arco';
    ball.visible = SA.preset !== 'cuatro_part';
    tl.visible = showSingle;
    Bg.visible = showSingle && SA.preset !== 'caja_finita' && SA.B > 0;
    vA.visible = showSingle;
    bPartA.visible = showSingle;
    vxbA.visible = showSingle;
    fA.visible = showSingle;
    feA.visible = showSingle;

    if (SA.preset === 'cuatro_part') {
      buildMultiParticles();
      sim = multiSims[0];
      ekHist = [[0, (0.5 * P.p[1] * Math.pow(SA.v * 1e6, 2)) / E_]];
      roA();
      return;
    }

    if (SA.preset === 'inverso_arco') {
      buildInverseArcVisual();
      sim = {
        q,
        m,
        B: V(0, 0, liveArc.bzSign * liveArc.Bmag),
        E: V(0, 0, 0),
        x: V(),
        v: V(0, liveArc.v0, 0),
        dt: Math.max(1e-15, liveArc.tArc / 120),
        t: 0,
        s: 3.0 / Math.max(1e-12, liveArc.r),
        Ek0: 0.5 * m * liveArc.v0 * liveArc.v0,
        v0: liveArc.v0,
        th: Math.PI / 2,
        acc: 0
      };
      ekHist = [[0, sim.Ek0 / E_]];
      roA();
      return;
    }

    const B = SA.B * 1e-3;
    const E = SA.E * 1e3;
    const v = SA.v * 1e6;
    const th = (SA.th * Math.PI) / 180;
    const hasCyclo = Math.abs(q) > 1e-30 && B > 1e-12;
    const T = hasCyclo ? (2 * Math.PI * m) / (Math.abs(q) * B) : Infinity;
    const rc = hasCyclo ? (m * v) / (Math.abs(q) * B) : Infinity;

    let sVis;
    let dtStep;
    if (hasCyclo && isFinite(rc) && rc > 1e-15) {
      const rVis = 2.5 * Math.max(0.35, Math.min(2.6, Math.pow((SA.v / 5) * (2 / Math.max(0.1, SA.B)), 0.32)));
      sVis = rVis / rc;
      dtStep = T / 120;
    } else {
      sVis = 1.0 / Math.max(1e-6, v * 1e-6);
      dtStep = 1e-6 / 60;
    }

    const startX = SA.preset === 'caja_finita' ? V((-SA.boxL * 0.72) / sVis, 0, 0) : V();
    const startV =
      SA.preset === 'caja_finita'
        ? V(v * Math.sin(th), v * Math.cos(th), 0)
        : V(v * Math.sin(th), v * Math.cos(th), 0);

    sim = {
      q,
      m,
      B: V(0, B, 0),
      E: V(0, 0, -E),
      x: startX,
      v: startV,
      dt: dtStep,
      t: 0,
      s: sVis,
      Ek0: 0.5 * m * v * v,
      v0: v,
      th,
      acc: 0
    };

    trail.n = 0;
    ekHist = [[0, sim.Ek0 / E_]];
    const pal = Sim.scene.getPalette();
    ball.material.color.setHex(q > 0 ? pal.F : q < 0 ? pal.south : pal.axisLine);
    if (!Sim.freeCam) {
      const off = cam.position.clone().sub(ctl.target);
      if (off.lengthSq() > 0.01) {
        ctl.target.set(0, 0, 0);
        cam.position.copy(off);
      }
    }
    if (SA.preset === 'caja_finita') {
      buildFiniteCubeVisual();
    } else {
      buildSpectrometerReference(sim);
    }
    pushT();
    visA();
    roA();
  }

  function isInsideBox(xPhys, sVis) {
    const h = SA.boxL / 2;
    return Math.abs(xPhys.x * sVis) <= h && Math.abs(xPhys.y * sVis) <= h && Math.abs(xPhys.z * sVis) <= h;
  }

  function boris(s, dt, useFiniteBox) {
    const bEff = useFiniteBox && !isInsideBox(s.x, s.s) ? V(0, 0, 0) : s.B;
    if (useFiniteBox) {
      const inside = isInsideBox(s.x, s.s);
      if (inside) {
        boxStatus.entered = true;
        boxStatus.tInside += dt;
      } else if (boxStatus.entered) {
        boxStatus.exited = true;
      }
    }
    if (Math.abs(s.q) < 1e-30) {
      s.x.addScaledVector(s.v, dt);
      s.t += dt;
      return;
    }
    const qm = ((s.q / s.m) * dt) / 2;
    const vm = s.v.clone().addScaledVector(s.E, qm);
    const t = bEff.clone().multiplyScalar(qm);
    const sv = t.clone().multiplyScalar(2 / (1 + t.lengthSq()));
    const vpr = vm.clone().add(vm.clone().cross(t));
    const vpl = vm.clone().add(vpr.cross(sv));
    s.v.copy(vpl.addScaledVector(s.E, qm));
    s.x.addScaledVector(s.v, dt);
    s.t += dt;
  }

  function pushT() {
    if (trail.n === TN) {
      tp.copyWithin(0, 3);
      trail.n--;
    }
    const i = trail.n++ * 3;
    tp[i] = sim.x.x * sim.s;
    tp[i + 1] = sim.x.y * sim.s;
    tp[i + 2] = sim.x.z * sim.s;
  }

  function visA() {
    if (SA.preset === 'cuatro_part' || SA.preset === 'inverso_arco') return;
    const s = sim;
    const p = s.x.clone().multiplyScalar(s.s);
    tg.attributes.position.needsUpdate = true;
    tg.setDrawRange(0, trail.n);
    ball.position.copy(p);

    const bEff = SA.preset === 'caja_finita' && !isInsideBox(s.x, s.s) ? V(0, 0, 0) : s.B;

    const vLen = s.v.length();
    vA.visible = vLen > 1e-9;
    if (vA.visible) {
      vA.position.copy(p);
      vA.setDirection(s.v.clone().divideScalar(vLen));
    }

    const showRhr = SA.rhr === 'si';
    bPartA.visible = showRhr && bEff.length() > 1e-12;
    if (bPartA.visible) {
      bPartA.position.copy(p);
      bPartA.setDirection(V(0, 1, 0));
    }

    const vxb = s.v.clone().cross(bEff);
    const vxbLen = vxb.length();
    vxbA.visible = showRhr && vxbLen > 1e-12;
    if (vxbA.visible) {
      vxbA.position.copy(p);
      vxbA.setDirection(vxb.clone().divideScalar(vxbLen));
    }

    const FE = s.E.clone().multiplyScalar(s.q);
    const feLen = FE.length();
    feA.visible = showRhr && feLen > 1e-25;
    if (feA.visible) {
      feA.position.copy(p);
      feA.setDirection(FE.clone().divideScalar(feLen));
    }

    const F = s.E.clone().add(vxb).multiplyScalar(s.q);
    const thr = 1e-5 * Math.max(1e-25, Math.abs(s.q) * (s.v0 * bEff.y + Math.abs(s.E.z)));
    const fLen = F.length();
    fA.visible = fLen > thr;
    if (fA.visible) {
      fA.position.copy(p);
      fA.setDirection(F.divideScalar(fLen));
    }
    if (Bg.visible) Bg.position.set(p.x, 0, p.z);
  }

  function roA() {
    if (SA.preset === 'cuatro_part' && multiSims.length === 4) {
      const r1 = multiSims[0].rAna;
      const r2 = multiSims[1].rAna;
      const r3 = multiSims[2].rAna;
      ro([
        ['Radio $+q, v$ ($r_1$)', fm(r1), 'm', { primary: true }],
        ['Radio $+q, 2v$ ($r_2 = 2r_1$)', fm(r2), 'm', { primary: true }],
        ['Radio $-q, v$ ($r_3 = r_1$)', `${fm(r3)} m (giro opuesto)`],
        ['Partícula neutra ($q = 0$)', 'Rectilínea (r = ∞)'],
        ['Campo $\\vec{B}$ (entrante)', `${fm(SA.B)} mT (−k̂)`]
      ]);
      return;
    }

    if (SA.preset === 'inverso_arco' && liveArc) {
      const bStr = liveArc.Bmag >= 0.01 ? [fm(liveArc.Bmag), 'T'] : [fm(liveArc.Bmag * 1e3), 'mT'];
      const sentidoTxt =
        liveArc.bzSign > 0 ? '+k̂ (saliendo de la hoja ⊙)' : '−k̂ (entrando a la hoja ⊗)';
      ro([
        ['Campo requerido $|\\vec{B}|$', bStr[0], bStr[1], { primary: true }],
        ['Tiempo de recorrido $t$', fm(liveArc.tArc), 's', { primary: true }],
        ['Sentido de $\\vec{B}$', sentidoTxt],
        ['Radio de curvatura $r$', fm(liveArc.r * 1e2), 'cm'],
        ['Longitud de arco $s$', fm(liveArc.arcLen * 1e2), 'cm'],
        ['Periodo completo $T$', isFinite(liveArc.Tfull) ? fm(liveArc.Tfull) : '∞', isFinite(liveArc.Tfull) ? 's' : '']
      ]);
      return;
    }

    const s = sim;
    const v = s.v0;
    const sTh = Math.abs(Math.sin(s.th)) < 1e-12 ? 0 : Math.sin(s.th);
    const cTh = Math.abs(Math.cos(s.th)) < 1e-12 ? 0 : Math.cos(s.th);
    const vp = v * sTh;
    const vl = v * cTh;
    const B = s.B.y;
    const E = Math.abs(s.E.z);
    const hasCyclo = Math.abs(s.q) > 1e-30 && B > 1e-12;
    const T = hasCyclo ? (2 * Math.PI * s.m) / (Math.abs(s.q) * B) : Infinity;
    const Ek = 0.5 * s.m * s.v.lengthSq();
    const rGyro = hasCyclo ? (s.m * vp) / (Math.abs(s.q) * B) : Infinity;
    const mqRatio = Math.abs(s.q) > 1e-30 ? s.m / Math.abs(s.q) : Infinity;
    const Fmag = s.E.clone().add(s.v.clone().cross(s.B)).multiplyScalar(s.q).length();
    const aMag = Fmag / s.m;

    const rows = [
      ['Radio de Larmor $r$', isFinite(rGyro) ? fm(rGyro) : '∞ (recta)', isFinite(rGyro) ? 'm' : '', { primary: true }],
      ['Energía cinética $E_k$', fm(Ek / E_), 'eV', { primary: true }],
      ['Periodo $T$', isFinite(T) ? fm(T) : '∞', isFinite(T) ? 's' : ''],
      ['Frecuencia $f$', isFinite(T) ? fm(1 / T) : '0', 'Hz'],
      ['Paso de hélice $p$', isFinite(T) ? fm(vl * T) : '—', isFinite(T) ? 'm' : ''],
      ['Fuerza $|\\vec{F}|$ / $|\\vec{a}|$', `${fm(Fmag)} N · ${fm(aMag)} m/s²`],
      ['Deriva $v_d = E/B$', B > 1e-12 ? fm(E / B) : '—', B > 1e-12 ? 'm/s' : ''],
      ['Relación $m/|q|$', isFinite(mqRatio) ? fm(mqRatio) : '∞', isFinite(mqRatio) ? 'kg/C' : ''],
      ['Deriva de $E_k$', E ? 'E realiza trabajo' : fm((Ek / Math.max(1e-35, s.Ek0) - 1) * 100) + ' %']
    ];
    if (SA.preset === 'caja_finita') {
      const stTxt = boxStatus.exited
        ? 'Salió del cubo (no queda atrapada)'
        : boxStatus.entered
          ? 'Dentro de la región cúbica'
          : 'Aproximándose al cubo';
      rows.unshift(['Estado en el cubo', stTxt]);
    }
    ro(rows);
  }

  Sim.registerModule({
    id: 'movimiento-particula',
    title: '5 · Movimiento de partícula cargada',
    group: gA,
    canPause: true,
    canFollow: true,
    cameraPos: [7.5, 5.2, 8.5],
    state: SA,
    getLive() {
      if (SA.preset === 'inverso_arco' && liveArc) {
        return { p: ball.position, v: sim.v, B: sim.B, E: sim.E, F: V(), q: sim.q, m: sim.m, s: sim.s, arc: liveArc };
      }
      const F = sim.E.clone().add(sim.v.clone().cross(sim.B)).multiplyScalar(sim.q);
      return { p: ball.position, v: sim.v, B: sim.B, E: sim.E, F, q: sim.q, m: sim.m, s: sim.s, boxStatus, multiSims };
    },
    getPlotData() {
      if (!sim) return null;
      const c = Sim.scene.getPalette().css;
      if (SA.preset === 'inverso_arco' && liveArc) {
        const pts = [];
        for (let deg = 30; deg <= 360; deg += 10) {
          const rad = (deg * Math.PI) / 180;
          const dimM = SA.arcDim * 1e-2;
          const r = SA.arcTipo === 'diametro' ? dimM / 2 : dimM / rad;
          const bMt = Math.abs(liveArc.q) > 1e-30 ? ((liveArc.m * liveArc.v0) / (Math.abs(liveArc.q) * r)) * 1e3 : 0;
          pts.push([deg, bMt]);
        }
        return {
          title: 'Campo requerido B(Δφ)',
          xLabel: 'Δφ (°)',
          yUnit: 'mT',
          xMin: 30,
          xMax: 360,
          yMin: 0,
          series: [{ label: '|B| necesario', color: c.B, pts }],
          marker: { x: SA.arcAng, y: liveArc.Bmag * 1e3, color: c.F }
        };
      }
      const tScale = sim.t > 1e-6 ? 1e6 : 1e9;
      const tUnit = sim.t > 1e-6 ? 'μs' : 'ns';
      const pts = ekHist.map(([t, ek]) => [t * tScale, ek]);
      const last = pts[pts.length - 1] || [0, sim.Ek0 / E_];
      return {
        title: 'Energía cinética E_k(t)',
        xLabel: `t (${tUnit})`,
        yUnit: 'eV',
        xMin: pts.length > 1 ? pts[0][0] : 0,
        xMax: pts.length > 1 ? Math.max(pts[pts.length - 1][0], pts[0][0] + 1e-3) : 1,
        series: [{ label: 'E_k(t)', color: c.I, pts }],
        marker: { x: last[0], y: last[1], color: c.F }
      };
    },
    applyPreset(p) {
      SA.preset = p;
      applyPreset(p);
      build(cfgA, SA, initA);
      initA();
    },
    theory:
      '<p>La trayectoria de una carga $q$ de masa $m$ en campos electromagnéticos uniformes obedece la fuerza de Lorentz; igualando la fuerza magnética a la fuerza centrípeta $|q|v_\\perp B = m v_\\perp^2 / r$ se obtiene el radio de Larmor:</p>' +
      Sim.refs.eq('\\vec{F} = q\\,(\\vec{E} + \\vec{v} \\times \\vec{B}), \\qquad r = \\frac{m\\,v_\\perp}{|q|\\,B}, \\qquad T = \\frac{2\\pi\\,m}{|q|\\,B}', [
        ['OS', '§11.3, §11.7', '11.3,11.7'],
        ['FL', 'Vol. II, Cap. 29', '29'],
        ['MIT', 'Cap. 8', '8']
      ]) +
      '<p>Si la partícula parte del reposo y se acelera con una diferencia de potencial $\\Delta V$, adquiere $v_0 = \\sqrt{2|q|\\Delta V / m}$. Cuando $E = 0$, la energía cinética permanece constante; en una región cúbica finita con $B$ uniforme dentro y $0$ fuera, una partícula que ingresa desde el exterior siempre vuelve a cruzar una cara y no puede quedar atrapada indefinidamente.</p>',
    activate() {
      build(cfgA, SA, initA);
      initA();
    },
    reset() {
      initA();
    },
    onThemeChange() {
      rebuildRef();
      syncThemeColors();
      if (sim) {
        const pal = Sim.scene.getPalette();
        ball.material.color.setHex(sim.q > 0 ? pal.F : sim.q < 0 ? pal.south : pal.axisLine);
        if (SA.preset === 'cuatro_part') buildMultiParticles();
        else if (SA.preset === 'caja_finita') buildFiniteCubeVisual();
        else if (SA.preset === 'inverso_arco') buildInverseArcVisual();
        else buildSpectrometerReference(sim);
      }
    },
    update(paused, fr, dt) {
      if (!paused) {
        const step = Math.min(dt || 1 / 60, 0.05);
        if (SA.preset === 'cuatro_part') {
          multiSims.forEach((ms) => {
            for (let k = 0; k < Math.max(1, Math.round(2 * SA.sp)); k++) {
              boris(ms, ms.dt, false);
              if (ms.n < 2400) {
                const i = ms.n++ * 3;
                ms.arr[i] = ms.x.x * ms.s;
                ms.arr[i + 1] = ms.x.y * ms.s;
                ms.arr[i + 2] = ms.x.z * ms.s;
              }
            }
            ms.geo.attributes.position.needsUpdate = true;
            ms.geo.setDrawRange(0, ms.n);
            ms.mesh.position.set(ms.x.x * ms.s, ms.x.y * ms.s, ms.x.z * ms.s);
            if (ms.lbl) ms.lbl.position.copy(ms.mesh.position).add(V(0, 0.42, 0));
          });
          if (fr % 6 === 0) roA();
          return;
        }
        if (SA.preset === 'inverso_arco' && liveArc) {
          liveArc.phase = (liveArc.phase + 0.38 * SA.sp * step) % 1;
          const a = liveArc.phiRad * liveArc.phase;
          const rVis = 3.0;
          const cx = liveArc.turnSign * rVis;
          const cy = -1.2;
          ball.position.set(cx - liveArc.turnSign * rVis * Math.cos(a), cy + rVis * Math.sin(a), 0);
          return;
        }
        sim.acc += 120 * SA.sp * step;
        let n = Math.min(20, Math.floor(sim.acc));
        sim.acc -= n;
        while (n--) {
          boris(sim, sim.dt, SA.preset === 'caja_finita');
          pushT();
        }
        if (fr % 3 === 0) {
          const ekEv = (0.5 * sim.m * sim.v.lengthSq()) / E_;
          ekHist.push([sim.t, ekEv]);
          if (ekHist.length > EK_MAX) ekHist.shift();
        }
        if (!Sim.freeCam && SA.preset !== 'caja_finita') {
          const o = ctl.target.clone();
          ctl.target.lerp(ball.position, 0.03);
          cam.position.add(ctl.target.clone().sub(o));
        }
      }
      visA();
      if (fr % 6 === 0) {
        roA();
        if (!paused && Sim.plot && Sim.activeMod) Sim.plot.render(Sim.activeMod);
      }
    }
  });
})();
