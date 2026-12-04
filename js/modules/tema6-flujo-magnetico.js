/* ===== Tema 6: Flujo magnético a través de una superficie (Φ = B·A·cos θ) ===== */
(function () {
  if (!Sim.scene || !Sim.scene.webglReady) return;

  const gE = new THREE.Group();
  scene.add(gE);

  const refGrp = new THREE.Group();
  const surfGrp = new THREE.Group();
  const linesGrp = new THREE.Group();
  const vecGrp = new THREE.Group();
  const projGrp = new THREE.Group();
  gE.add(refGrp, surfGrp, linesGrp, vecGrp, projGrp);

  function rebuildRef() {
    Sim.scene.clearGroup(refGrp);
    refGrp.add(Sim.viz.createGrid({ size: 22, majorStep: 4, minorStep: 2, plane: 'xz' }));
    refGrp.add(Sim.viz.createAxes(9.5, { tickStep: 2, unitLabel: '1 div = 2 cm' }));
  }
  rebuildRef();

  const SE = {
    shape: 'disco',
    mode: 'manual',
    th: 35,
    B: 80,
    L: 10,
    H: 20,
    Ad: 0.015,
    kPhi: 2,
    w: 1.0
  };

  let curTh = (SE.th * Math.PI) / 180;

  const cfgE = [
    {
      k: 'shape',
      t: 'Superficie',
      keepSliders: true,
      opts: {
        'Disco circular (diámetro L)': 'disco',
        'Rectángulo (a × b)': 'rect',
        'Área plana directa A': 'area'
      }
    },
    {
      k: 'mode',
      t: 'Orientación',
      keepSliders: true,
      opts: {
        'Manual (ángulo θ)': 'manual',
        'Rotación continua (ωt)': 'rotacion'
      }
    },
    { k: 'th', t: 'Ángulo $\\theta(\\hat{n}, \\vec{B})$', u: '°', min: -180, max: 180, step: 1 },
    { k: 'B', t: 'Campo $B$ ($+X$)', u: 'mT', min: 10, max: 1000, step: 10, free: true, hardMin: 0 },
    {
      k: 'L',
      t: 'Dimensión $L$ / ancho $a$',
      u: 'cm',
      min: 4,
      max: 25,
      step: 0.5,
      free: true,
      hardMin: 0.1,
      show: () => SE.shape === 'disco' || SE.shape === 'rect'
    },
    {
      k: 'H',
      t: 'Alto $b$',
      u: 'cm',
      min: 4,
      max: 25,
      step: 0.5,
      free: true,
      hardMin: 0.1,
      show: () => SE.shape === 'rect'
    },
    {
      k: 'Ad',
      t: 'Área plana $A$',
      u: 'm²',
      type: 'sci',
      hardMin: 1e-8,
      show: () => SE.shape === 'area'
    },
    {
      k: 'kPhi',
      t: 'Factor de flujo objetivo',
      u: '×',
      min: 0.5,
      max: 5,
      step: 0.5,
      free: true,
      hardMin: 0.01,
      show: () => SE.shape === 'area'
    },
    {
      k: 'w',
      t: 'Velocidad angular $\\omega$',
      u: 'rad/s',
      min: 0.2,
      max: 3,
      step: 0.1,
      show: () => SE.mode === 'rotacion'
    }
  ];

  const initPal = Sim.scene.getPalette();
  const hitSphereGeo = new THREE.SphereGeometry(0.18, 12, 10);
  hitSphereGeo._shared = true;
  const hitMat = new THREE.MeshStandardMaterial({ color: initPal.fluxPos, roughness: 0.35, metalness: 0.1 });
  hitMat._shared = true;

  const nArrow = Sim.viz.createVector(V(1, 0, 0), V(0, 0, 0), 5.4, initPal.mu, { radius: 0.082, label: 'n̂' });
  const bArrow = Sim.viz.createVector(V(1, 0, 0), V(0, 0, 0), 5.4, initPal.B, { radius: 0.075, label: 'B' });

  const ARC_STEPS = 28;
  const arcPositions = new Float32Array((ARC_STEPS + 1) * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
  const arcMat = new THREE.LineBasicMaterial({ color: initPal.arc });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  vecGrp.add(nArrow, bArrow, arcLine);

  const PROJ_MAX = 49;
  const projPositions = new Float32Array(PROJ_MAX * 3);
  const projGeo = new THREE.BufferGeometry();
  projGeo.setAttribute('position', new THREE.BufferAttribute(projPositions, 3));
  const projMat = new THREE.LineBasicMaterial({ color: initPal.fluxPos, transparent: true, opacity: 0.78 });
  const projLine = new THREE.Line(projGeo, projMat);
  projGrp.add(projLine);

  let surfFrame = null;
  let surfMat = null;
  let wireMat = null;
  let cachedSurfKey = '';

  let pool = [];
  let cachedGridN = -1;

  function getPhysAreaM2() {
    if (SE.shape === 'disco') {
      const r = (SE.L * 1e-2) / 2;
      return Math.PI * r * r;
    }
    if (SE.shape === 'rect') {
      return SE.L * 1e-2 * (SE.H * 1e-2);
    }
    return Math.max(1e-8, SE.Ad);
  }

  /* Semidimensiones visuales acotadas al visor 3D (wVis en Z, hVis en Y) */
  function getVisHalfDims() {
    if (SE.shape === 'disco') {
      const r = Math.min(6.2, Math.max(2.0, SE.L / 2));
      return { hw: r, hh: r };
    }
    if (SE.shape === 'rect') {
      const maxDim = Math.max(SE.L, SE.H, 1e-3);
      const scale = maxDim > 12 ? 12 / maxDim : 1;
      return {
        hw: Math.max(1.5, (SE.L * scale) / 2),
        hh: Math.max(1.5, (SE.H * scale) / 2)
      };
    }
    const sideCm = Math.sqrt(Math.max(1e-8, SE.Ad)) * 100;
    const h = Math.min(6.0, Math.max(2.0, sideCm / 2));
    return { hw: h, hh: h };
  }

  function formatFlux(phiWb) {
    const a = Math.abs(phiWb);
    if (a === 0 || a >= 0.01) return [fm(phiWb), 'Wb'];
    if (a >= 1e-4) return [fm(phiWb * 1e3), 'mWb'];
    return [fm(phiWb * 1e6), 'μWb'];
  }

  function ensureSurface() {
    const pal = Sim.scene.getPalette();
    const { hw, hh } = getVisHalfDims();
    const key = `${SE.shape}:${hw.toFixed(2)}:${hh.toFixed(2)}:${Sim.scene.isDarkTheme() ? 'd' : 'l'}`;
    if (key === cachedSurfKey && surfFrame) return;
    cachedSurfKey = key;

    Sim.scene.clearGroup(surfGrp);
    surfFrame = new THREE.Group();

    surfMat = new THREE.MeshStandardMaterial({
      color: pal.fluxPos,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: pal.I, roughness: 0.42, metalness: 0.22 });
    wireMat = null;

    if (SE.shape === 'disco') {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(hw, 48), surfMat);
      disc.rotation.y = Math.PI / 2;
      surfFrame.add(disc);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(hw, 0.13, 14, 64), rimMat);
      ring.rotation.y = Math.PI / 2;
      surfFrame.add(ring);
    } else {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh, 4, 4), surfMat);
      plane.rotation.y = Math.PI / 2;
      surfFrame.add(plane);

      wireMat = new THREE.MeshBasicMaterial({ color: pal.fluxPos, wireframe: true, transparent: true, opacity: 0.35 });
      const wireGrid = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh, 4, 4), wireMat);
      wireGrid.rotation.y = Math.PI / 2;
      surfFrame.add(wireGrid);

      const corners = [V(0, -hh, hw), V(0, hh, hw), V(0, hh, -hw), V(0, -hh, -hw), V(0, -hh, hw)];
      surfFrame.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(corners),
          new THREE.LineBasicMaterial({ color: pal.I })
        )
      );
    }

    [
      [-hw * 0.45, -hh * 0.45],
      [hw * 0.45, -hh * 0.45],
      [-hw * 0.45, hh * 0.45],
      [hw * 0.45, hh * 0.45]
    ].forEach(([u, v]) => {
      surfFrame.add(Sim.viz.createVector(V(1, 0, 0), V(0, v, u), 1.45, pal.mu, { radius: 0.034, headLength: 0.36, headRadius: 0.1 }));
    });

    surfGrp.add(surfFrame);
  }

  function ensureLinePool(nGrid) {
    if (nGrid === cachedGridN && pool.length > 0) return;
    cachedGridN = nGrid;

    Sim.scene.clearGroup(linesGrp);
    pool = [];
    const span = 6.5;
    const pal = Sim.scene.getPalette();

    for (let iy = -nGrid; iy <= nGrid; iy++) {
      for (let iz = -nGrid; iz <= nGrid; iz++) {
        const y = (iy / nGrid) * span;
        const z = (iz / nGrid) * span;

        const lineMat = new THREE.LineBasicMaterial({ color: pal.B, transparent: true, opacity: 0.18 });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-10, y, z), V(10, y, z)]), lineMat);
        const arrow = Sim.viz.createVector(V(1, 0, 0), V(8.4, y, z), 1.4, pal.B, {
          radius: 0.025,
          headLength: 0.34,
          headRadius: 0.095
        });
        const dot = new THREE.Mesh(hitSphereGeo, hitMat);
        dot.visible = false;

        linesGrp.add(line, arrow, dot);
        pool.push({ y, z, lineMat, arrow, dot });
      }
    }
  }

  function calcNumericalFlux(th) {
    const M = 64;
    const nVec = V(Math.cos(th), 0, Math.sin(th));
    const Bvec = V(SE.B * 1e-3, 0, 0);
    const Bdn = Bvec.dot(nVec);

    if (SE.shape === 'disco') {
      const h = (SE.L * 1e-2) / 2;
      const step = (2 * h) / M;
      const dA = step * step;
      let cells = 0;
      for (let i = 0; i < M; i++) {
        const u = -h + (i + 0.5) * step;
        for (let j = 0; j < M; j++) {
          const v = -h + (j + 0.5) * step;
          if (u * u + v * v <= h * h) cells++;
        }
      }
      return Bdn * cells * dA;
    }

    const wM = SE.shape === 'rect' ? SE.L * 1e-2 : Math.sqrt(Math.max(1e-8, SE.Ad));
    const hM = SE.shape === 'rect' ? SE.H * 1e-2 : wM;
    const dA = (wM / M) * (hM / M);
    return Bdn * M * M * dA;
  }

  function updateScene(updateRo) {
    const pal = Sim.scene.getPalette();
    ensureSurface();

    const nGrid = Math.max(2, Math.min(5, Math.round(1 + Math.min(SE.B, 200) / 45)));
    ensureLinePool(nGrid);

    const { hw, hh } = getVisHalfDims();
    const cTh = Math.cos(curTh);
    const sTh = Math.sin(curTh);

    let fluxColor = pal.fluxZero;
    if (cTh > 0.02) fluxColor = pal.fluxPos;
    else if (cTh < -0.02) fluxColor = pal.fluxNeg;

    surfFrame.rotation.y = -curTh;
    surfMat.color.setHex(fluxColor);
    surfMat.opacity = 0.22 + 0.2 * Math.abs(cTh);
    if (wireMat) wireMat.color.setHex(fluxColor);

    nArrow.setDirection(V(cTh, 0, sTh));
    nArrow.setColor(pal.mu);
    bArrow.setColor(pal.B);

    arcMat.color.setHex(pal.arc);
    if (Math.abs(curTh) > 0.03) {
      arcLine.visible = true;
      for (let i = 0; i <= ARC_STEPS; i++) {
        const a = (curTh * i) / ARC_STEPS;
        arcPositions[i * 3] = 2.6 * Math.cos(a);
        arcPositions[i * 3 + 1] = 0;
        arcPositions[i * 3 + 2] = 2.6 * Math.sin(a);
      }
      arcGeo.attributes.position.needsUpdate = true;
    } else {
      arcLine.visible = false;
    }

    const projX = -10;
    projMat.color.setHex(fluxColor);
    if (SE.shape === 'disco') {
      const Np = 48;
      for (let i = 0; i <= Np; i++) {
        const a = (2 * Math.PI * i) / Np;
        projPositions[i * 3] = projX;
        projPositions[i * 3 + 1] = hh * Math.sin(a);
        projPositions[i * 3 + 2] = hw * Math.cos(a) * cTh;
      }
      projGeo.setDrawRange(0, Np + 1);
    } else {
      const hz = hw * cTh;
      const rectPts = [
        [projX, -hh, hz],
        [projX, hh, hz],
        [projX, hh, -hz],
        [projX, -hh, -hz],
        [projX, -hh, hz]
      ];
      for (let i = 0; i < rectPts.length; i++) {
        projPositions[i * 3] = rectPts[i][0];
        projPositions[i * 3 + 1] = rectPts[i][1];
        projPositions[i * 3 + 2] = rectPts[i][2];
      }
      projGeo.setDrawRange(0, 5);
    }
    projGeo.attributes.position.needsUpdate = true;

    hitMat.color.setHex(fluxColor);
    const totalLines = pool.length;
    let piercingLines = 0;

    for (let idx = 0; idx < pool.length; idx++) {
      const item = pool[idx];
      let pierces = false;
      let xInt = 0;

      if (Math.abs(cTh) > 1e-3) {
        const u = item.z / cTh;
        const v = item.y;
        pierces =
          SE.shape === 'disco'
            ? u * u + v * v <= hw * hw
            : Math.abs(u) <= hw && Math.abs(v) <= hh;
        if (pierces) {
          xInt = -u * sTh;
          piercingLines++;
        }
      }

      const lineColor = pierces ? fluxColor : pal.B;
      item.lineMat.color.setHex(lineColor);
      item.lineMat.opacity = pierces ? 0.78 : 0.16;
      item.arrow.setColor(lineColor);
      item.arrow.setLength(1.4, pierces ? 0.44 : 0.3, pierces ? 0.12 : 0.08);

      if (pierces && Math.abs(xInt) <= 10) {
        item.dot.visible = true;
        item.dot.position.set(xInt, item.y, item.z);
      } else {
        item.dot.visible = false;
      }
    }

    if (!updateRo) return;

    const A = getPhysAreaM2();
    const B = SE.B * 1e-3;
    const Aeff = A * cTh;
    const phiAna = B * A * cTh;
    const phiNum = calcNumericalFlux(curTh);
    const errRel = Math.abs(phiAna) > 1e-12 ? (Math.abs(phiNum - phiAna) / Math.abs(phiAna)) * 100 : 0;
    const deg = ((curTh * 180) / Math.PI).toFixed(1);

    let signLabel = 'Nulo (B ⊥ n̂)';
    if (cTh > 0.01) signLabel = 'Positivo (+Φ_B)';
    else if (cTh < -0.01) signLabel = 'Negativo (−Φ_B)';

    const fDisp = formatFlux(phiAna);
    const fNumDisp = formatFlux(phiNum);

    const rows = [
      ['Flujo analítico $\\Phi_B$', fDisp[0], fDisp[1], { primary: true }],
      ['Flujo en Webers $\\Phi_B$', fm(phiAna), 'Wb', { primary: true }],
      ['Área proyectada $A\\cos\\theta$', fm(Aeff * 1e4), 'cm²'],
      ['Signo del flujo', signLabel],
      ['Ángulo $\\theta$ ($\\cos\\theta$)', `${deg}° (${cTh.toFixed(3)})`],
      ['Área geométrica $A$', `${fm(A)} m² (${fm(A * 1e4)} cm²)`],
      ['Flujo numérico ($64\\times 64$)', `${fNumDisp[0]} ${fNumDisp[1]} (${fm(errRel)} %)`],
      ['Líneas interceptadas', `${piercingLines} / ${totalLines}`]
    ];
    if (SE.shape === 'area') {
      const targetA = A * SE.kPhi;
      rows.splice(3, 0, [`Área para flujo $\\times ${fm(SE.kPhi)}$`, `${fm(targetA)} m² (${fm(targetA * 1e4)} cm²)`]);
    }
    ro(rows);
  }

  function initE() {
    curTh = (SE.th * Math.PI) / 180;
    updateScene(true);
  }

  Sim.registerModule({
    id: 'flujo-magnetico',
    title: '6 · Flujo magnético',
    group: gE,
    canPause: true,
    cameraPos: [12, 10.5, 17.5],
    state: SE,
    getLive() {
      return {
        curTh,
        deg: (curTh * 180) / Math.PI,
        A: getPhysAreaM2()
      };
    },
    getPlotData() {
      const c = Sim.scene.getPalette().css;
      const A = getPhysAreaM2();
      const phiMaxWb = SE.B * 1e-3 * A;
      const scale = phiMaxWb >= 0.01 ? 1 : phiMaxWb >= 1e-4 ? 1e3 : 1e6;
      const unit = phiMaxWb >= 0.01 ? 'Wb' : phiMaxWb >= 1e-4 ? 'mWb' : 'μWb';
      const phiMax = phiMaxWb * scale;
      const pts = [];
      for (let deg = -180; deg <= 180; deg += 4) {
        pts.push([deg, phiMax * Math.cos((deg * Math.PI) / 180)]);
      }
      const curDeg = (curTh * 180) / Math.PI;
      const curPhi = phiMax * Math.cos(curTh);
      return {
        title: 'Flujo magnético Φ_B(θ)',
        xLabel: 'θ (°)',
        yUnit: unit,
        xMin: -180,
        xMax: 180,
        yMin: -Math.max(1e-6, phiMax * 1.15),
        yMax: Math.max(1e-6, phiMax * 1.15),
        series: [{ label: 'Φ_B = BA·cos θ', color: c.B, pts }],
        marker: { x: curDeg, y: curPhi, color: curPhi >= 0 ? c.B : c.F }
      };
    },
    theory:
      '<p>El flujo magnético a través de una superficie abierta $S$ mide el paso neto de líneas de campo respecto a la orientación definida por el vector normal $\\hat{n}$:</p>' +
      Sim.refs.eq('\\Phi_B = \\int_S \\vec{B} \\cdot d\\vec{A} = B\\,A\\,\\cos\\theta \\qquad [1\\text{ Wb} = 1\\text{ T}\\cdot\\text{m}^2]', [
        ['OS', '§13.1', '13.1'],
        ['MIT', 'Cap. 10', '10']
      ]) +
      '<p>El flujo es máximo cuando $\\vec{B}\\parallel\\hat{n}$ ($\\theta = 0^\\circ$, $\\Phi_{\\max} = BA$) y nulo cuando $\\vec{B}\\perp\\hat{n}$ ($\\theta = 90^\\circ$). Sin cambiar $B$ ni $\\theta$, el flujo es directamente proporcional al área $A$.</p>',
    activate() {
      build(cfgE, SE, initE);
      initE();
    },
    reset() {
      initE();
    },
    onThemeChange() {
      rebuildRef();
      cachedSurfKey = '';
      updateScene(false);
    },
    update(paused, fr, dt) {
      if (!paused && SE.mode === 'rotacion') {
        const step = Math.min(dt || 1 / 60, 0.05);
        curTh += SE.w * step;
        if (curTh > Math.PI) curTh -= 2 * Math.PI;
        SE.th = Math.round((curTh * 180) / Math.PI);
        const shouldRo = fr % 4 === 0;
        updateScene(shouldRo);
        if (shouldRo && Sim.ui && Sim.ui.syncControls) {
          Sim.ui.syncControls();
        }
        if (shouldRo && Sim.plot && Sim.activeMod) {
          Sim.plot.render(Sim.activeMod);
        }
        if (fr % 15 === 0 && Sim.explainer && Sim.activeMod) {
          Sim.explainer.scheduleUpdate(Sim.activeMod);
        }
      }
    }
  });
})();
