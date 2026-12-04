/* ===== Tema 1: Campo magnético (F_B = q v × B, Lorentz 3D, inverso, imán/corte y dipolo terrestre) ===== */
(function () {
  if (!Sim.scene || !Sim.scene.webglReady) return;

  const g0 = new THREE.Group();
  scene.add(g0);

  const refGrp = new THREE.Group();
  const mainGrp = new THREE.Group();
  g0.add(refGrp, mainGrp);

  function rebuildRef() {
    Sim.scene.clearGroup(refGrp);
    refGrp.add(Sim.viz.createGrid({ size: 16, majorStep: 4, minorStep: 2, plane: 'xz' }));
    refGrp.add(Sim.viz.createAxes(7.5, { tickStep: 2, unitLabel: '1 div = 2 cm' }));
  }
  rebuildRef();

  const S0 = {
    modo: 'vectorial',
    /* Subtema 1: ángulo θ */
    signo: 'pos',
    q: 5,
    v: 12,
    B: 150,
    th: 90,
    /* Subtema 2: Lorentz 3D por componentes + aceleración */
    part3: 'custom',
    q3: -2e-6,
    m3: 1.81e-3,
    vx: 3e4,
    vy: 4e4,
    vz: 0,
    Bx: 0,
    By: 0,
    Bz: 0.5,
    aRatio: 0.25,
    /* Subtema 3: Problema inverso (hallar B, hallar v, sistema de 2 partículas) */
    invModo: 'hallar_B',
    invQ: 7.8e-6,
    ivx: 0,
    ivy: -3800,
    ivz: 0,
    ibx: 0,
    iby: 0,
    ibz: -1.25,
    ifx: 7.6e-3,
    ify: 0,
    ifz: -5.2e-3,
    invQ1: E_,
    iv1x: 1500,
    iv1y: 0,
    iv1z: 0,
    if1x: 0,
    if1y: 2.25e-16,
    if1z: 0,
    invQ2: -E_,
    iv2x: 0,
    iv2y: 0,
    iv2z: -4750,
    if2x: 0,
    if2y: 8.5e-16,
    if2z: 0,
    invQ3: -E_,
    iv3x: 0,
    iv3y: -3200,
    iv3z: 0,
    /* Subtema 4: Imán de barra y brújula 3D */
    cortar: 'entero',
    px: 4,
    py: 3,
    /* Subtema 5: Dipolo terrestre */
    lat: 45,
    tilt: 11.5
  };

  function solve3x3(A, b) {
    const M = [
      [A[0][0], A[0][1], A[0][2], b[0]],
      [A[1][0], A[1][1], A[1][2], b[1]],
      [A[2][0], A[2][1], A[2][2], b[2]]
    ];
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      if (Math.abs(M[piv][col]) < 1e-12) return null;
      if (piv !== col) {
        const tmp = M[col];
        M[col] = M[piv];
        M[piv] = tmp;
      }
      const div = M[col][col];
      for (let c = col; c < 4; c++) M[col][c] /= div;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let c = col; c < 4; c++) M[r][c] -= f * M[col][c];
      }
    }
    return V(M[0][3], M[1][3], M[2][3]);
  }

  function identifyFreeAxis(dirVec, sym) {
    const len = dirVec.length();
    if (len < 1e-30) return 'Indeterminado (vector nulo)';
    const u = dirVec.clone().divideScalar(len);
    if (Math.abs(Math.abs(u.x) - 1) < 1e-6) return `${sym}_x (cualquier valor real)`;
    if (Math.abs(Math.abs(u.y) - 1) < 1e-6) return `${sym}_y (cualquier valor real)`;
    if (Math.abs(Math.abs(u.z) - 1) < 1e-6) return `${sym}_z (cualquier valor real)`;
    return `Componente paralela a (${fm(u.x)}, ${fm(u.y)}, ${fm(u.z)})`;
  }

  function formatWithFreeAxis(perpVec, refVec, sym) {
    const len = refVec.length();
    if (len < 1e-30) return 'Indeterminado';
    const u = refVec.clone().divideScalar(len);
    const sx = Math.abs(Math.abs(u.x) - 1) < 1e-6 ? `${sym}_x` : fm(perpVec.x);
    const sy = Math.abs(Math.abs(u.y) - 1) < 1e-6 ? `${sym}_y` : fm(perpVec.y);
    const sz = Math.abs(Math.abs(u.z) - 1) < 1e-6 ? `${sym}_z` : fm(perpVec.z);
    if (sx === `${sym}_x` || sy === `${sym}_y` || sz === `${sym}_z`) {
      return `(${sx}, ${sy}, ${sz})`;
    }
    return `(${fm(perpVec.x)}, ${fm(perpVec.y)}, ${fm(perpVec.z)}) + λ·(${fm(u.x)}, ${fm(u.y)}, ${fm(u.z)})`;
  }

  const cfg0 = [
    {
      k: 'modo',
      t: 'Subtema',
      keepSliders: true,
      opts: {
        'Fuerza F = q(v × B) (ángulo θ)': 'vectorial',
        'Lorentz 3D (componentes y aceleración)': 'vec3d',
        'Problema inverso (hallar B o v)': 'inverso',
        'Imán de barra y brújula 3D': 'iman',
        'Dipolo terrestre y brújula': 'tierra'
      }
    },
    /* --- Subtema 1: vectorial ángulo θ --- */
    {
      k: 'signo',
      t: 'Signo de la carga $q$',
      keepSliders: true,
      opts: {
        'Positiva (q > 0)': 'pos',
        'Negativa (q < 0)': 'neg'
      },
      show: () => S0.modo === 'vectorial'
    },
    {
      k: 'q',
      t: 'Carga $|q|$',
      u: 'μC',
      min: 1,
      max: 25,
      step: 1,
      free: true,
      hardMin: 1e-18,
      show: () => S0.modo === 'vectorial'
    },
    {
      k: 'v',
      t: 'Rapidez $v$',
      u: 'm/s',
      min: 1,
      max: 40,
      step: 1,
      free: true,
      hardMin: 0,
      show: () => S0.modo === 'vectorial'
    },
    {
      k: 'B',
      t: 'Campo magnético $B$',
      u: 'mT',
      min: 10,
      max: 500,
      step: 10,
      free: true,
      hardMin: 0,
      show: () => S0.modo === 'vectorial' || S0.modo === 'iman'
    },
    {
      k: 'th',
      t: 'Ángulo $\\theta(\\vec{v}, \\vec{B})$',
      u: '°',
      min: 0,
      max: 180,
      step: 1,
      show: () => S0.modo === 'vectorial'
    },
    /* --- Subtema 2: Lorentz 3D --- */
    {
      k: 'part3',
      t: 'Partícula de referencia',
      keepSliders: true,
      opts: {
        'Personalizada (q, m)': 'custom',
        'Protón (+e, m_p)': 'p',
        'Electrón (−e, m_e)': 'e',
        'Partícula α (+2e, m_α)': 'a'
      },
      onSelect(val) {
        if (val !== 'custom' && P[val]) {
          S0.q3 = P[val][0];
          S0.m3 = P[val][1];
        }
      },
      show: () => S0.modo === 'vec3d'
    },
    { k: 'q3', t: 'Carga $q$', u: 'C', type: 'sci', show: () => S0.modo === 'vec3d' },
    { k: 'm3', t: 'Masa $m$', u: 'kg', type: 'sci', hardMin: 1e-35, show: () => S0.modo === 'vec3d' },
    { k: 'v3', t: 'Velocidad $\\vec{v}$', u: 'm/s', type: 'vec3', keys: ['vx', 'vy', 'vz'], show: () => S0.modo === 'vec3d' },
    { k: 'B3', t: 'Campo $\\vec{B}$', u: 'T', type: 'vec3', keys: ['Bx', 'By', 'Bz'], show: () => S0.modo === 'vec3d' },
    {
      k: 'aRatio',
      t: 'Fracción objetivo $a / a_{\\max}$',
      u: '',
      min: 0,
      max: 1,
      step: 0.01,
      free: true,
      hardMin: 0,
      hardMax: 1,
      show: () => S0.modo === 'vec3d'
    },
    /* --- Subtema 3: Problema inverso --- */
    {
      k: 'invModo',
      t: 'Tipo de problema inverso',
      keepSliders: true,
      opts: {
        'Hallar B (dados q, v, F)': 'hallar_B',
        'Hallar v (dados q, B, F)': 'hallar_v',
        'Hallar B único (2 partículas + prueba)': 'dos_particulas'
      },
      onSelect(val) {
        if (val === 'hallar_B') {
          S0.invQ = 7.8e-6;
          S0.ivx = 0;
          S0.ivy = -3800;
          S0.ivz = 0;
          S0.ifx = 7.6e-3;
          S0.ify = 0;
          S0.ifz = -5.2e-3;
        } else if (val === 'hallar_v') {
          S0.invQ = -5.6e-9;
          S0.ibx = 0;
          S0.iby = 0;
          S0.ibz = -1.25;
          S0.ifx = -3.4e-7;
          S0.ify = 7.4e-7;
          S0.ifz = 0;
        }
      },
      show: () => S0.modo === 'inverso'
    },
    {
      k: 'invQ',
      t: 'Carga $q$',
      u: 'C',
      type: 'sci',
      show: () => S0.modo === 'inverso' && S0.invModo !== 'dos_particulas'
    },
    {
      k: 'invV',
      t: 'Velocidad $\\vec{v}$',
      u: 'm/s',
      type: 'vec3',
      keys: ['ivx', 'ivy', 'ivz'],
      show: () => S0.modo === 'inverso' && S0.invModo === 'hallar_B'
    },
    {
      k: 'invB',
      t: 'Campo $\\vec{B}$',
      u: 'T',
      type: 'vec3',
      keys: ['ibx', 'iby', 'ibz'],
      show: () => S0.modo === 'inverso' && S0.invModo === 'hallar_v'
    },
    {
      k: 'invF',
      t: 'Fuerza medida $\\vec{F}$',
      u: 'N',
      type: 'vec3',
      keys: ['ifx', 'ify', 'ifz'],
      show: () => S0.modo === 'inverso' && S0.invModo !== 'dos_particulas'
    },
    { k: 'invQ1', t: 'Partícula 1 · Carga $q_1$', u: 'C', type: 'sci', show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invV1', t: 'Partícula 1 · $\\vec{v}_1$', u: 'm/s', type: 'vec3', keys: ['iv1x', 'iv1y', 'iv1z'], show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invF1', t: 'Partícula 1 · $\\vec{F}_1$', u: 'N', type: 'vec3', keys: ['if1x', 'if1y', 'if1z'], show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invQ2', t: 'Partícula 2 · Carga $q_2$', u: 'C', type: 'sci', show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invV2', t: 'Partícula 2 · $\\vec{v}_2$', u: 'm/s', type: 'vec3', keys: ['iv2x', 'iv2y', 'iv2z'], show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invF2', t: 'Partícula 2 · $\\vec{F}_2$', u: 'N', type: 'vec3', keys: ['if2x', 'if2y', 'if2z'], show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invQ3', t: 'Prueba 3 · Carga $q_3$', u: 'C', type: 'sci', show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    { k: 'invV3', t: 'Prueba 3 · $\\vec{v}_3$', u: 'm/s', type: 'vec3', keys: ['iv3x', 'iv3y', 'iv3z'], show: () => S0.modo === 'inverso' && S0.invModo === 'dos_particulas' },
    /* --- Subtema 4: Imán de barra --- */
    {
      k: 'cortar',
      t: 'Estado del imán',
      keepSliders: true,
      opts: {
        'Imán entero (N–S)': 'entero',
        'Cortado en dos (N–S | N–S)': 'cortado'
      },
      show: () => S0.modo === 'iman'
    },
    {
      k: 'px',
      t: 'Brújula $x$',
      u: 'cm',
      min: -8,
      max: 8,
      step: 0.5,
      show: () => S0.modo === 'iman'
    },
    {
      k: 'py',
      t: 'Brújula $y$',
      u: 'cm',
      min: -8,
      max: 8,
      step: 0.5,
      show: () => S0.modo === 'iman'
    },
    /* --- Subtema 5: Dipolo terrestre --- */
    {
      k: 'lat',
      t: 'Latitud de la brújula $\\phi$',
      u: '°',
      min: -85,
      max: 85,
      step: 1,
      show: () => S0.modo === 'tierra'
    },
    {
      k: 'tilt',
      t: 'Inclinación eje magnético',
      u: '°',
      min: 0,
      max: 25,
      step: 0.5,
      show: () => S0.modo === 'tierra'
    }
  ];

  function calcMagnetField(p) {
    const poles =
      S0.cortar === 'cortado'
        ? [
            { y: 4.3, s: 1 },
            { y: 1.5, s: -1 },
            { y: -1.5, s: 1 },
            { y: -4.3, s: -1 }
          ]
        : [
            { y: 3.0, s: 1 },
            { y: -3.0, s: -1 }
          ];
    const bVec = V(0, 0, 0);
    poles.forEach(({ y, s }) => {
      const r = V(p.x, p.y - y, p.z);
      const d = Math.max(0.75, r.length());
      bVec.addScaledVector(r, s / (d * d * d));
    });
    const scale = S0.B * 1e-3 * 18;
    return bVec.multiplyScalar(scale);
  }

  function calcEarthField(p, tiltRad) {
    /* Dipolo magnético terrestre: Sur magnético cerca del Norte geográfico (+Y) -> momento μ apunta hacia -Y inclinado */
    const mDir = V(Math.sin(tiltRad), -Math.cos(tiltRad), 0);
    const r = p.length();
    if (r < 0.5) return mDir.clone().multiplyScalar(60e-6);
    const rHat = p.clone().divideScalar(r);
    const B0 = 31e-6; /* ~31 μT en el ecuador magnético (R_E = 4.2 unidades) */
    const scale = B0 * Math.pow(4.2 / r, 3);
    const md = mDir.dot(rHat);
    return rHat.multiplyScalar(3 * md).sub(mDir).multiplyScalar(scale);
  }

  let liveMagnet = { pp: V(S0.px, S0.py, 0), bLocal: V(0, 1, 0), bMag: 0, angDeg: 0 };
  let liveVec3d = null;
  let liveInv = null;
  let liveEarth = null;
  let compassHandle = null;

  function drawUnitVectorWithLabel(vec, color, label, len, origin) {
    const m = vec.length();
    if (m < 1e-30) return;
    mainGrp.add(
      Sim.viz.createVector(vec.clone().divideScalar(m), origin || V(0, 0, 0), len, color, {
        radius: 0.08,
        label
      })
    );
  }

  function on0(changedKey) {
    if (changedKey && (changedKey === 'q3' || changedKey === 'm3') && S0.part3 !== 'custom') {
      S0.part3 = 'custom';
      if (Sim.ui && Sim.ui.syncControls) Sim.ui.syncControls();
    }

    Sim.scene.clearGroup(mainGrp);
    compassHandle = null;
    const pal = Sim.scene.getPalette();

    if (S0.modo === 'vectorial') {
      const qSign = S0.signo === 'pos' ? 1 : -1;
      const qC = qSign * S0.q * 1e-6;
      const v = S0.v;
      const B = S0.B * 1e-3;
      const thRad = (S0.th * Math.PI) / 180;
      const sTh = Math.abs(Math.sin(thRad)) < 1e-12 ? 0 : Math.sin(thRad);
      const cTh = Math.abs(Math.cos(thRad)) < 1e-12 ? 0 : Math.cos(thRad);

      [-5, 0, 5].forEach((x) => {
        [-5, 5].forEach((z) => {
          mainGrp.add(
            Sim.viz.createVector(V(0, 1, 0), V(x, -3.5, z), 7, pal.B, {
              radius: 0.028,
              headLength: 0.42,
              headRadius: 0.11
            })
          );
        });
      });

      const chargeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 24, 16),
        new THREE.MeshStandardMaterial({
          color: qSign > 0 ? pal.F : pal.south,
          roughness: 0.42,
          metalness: 0.1
        })
      );
      mainGrp.add(chargeMesh);

      const bLen = 4.6;
      const vLen = 4.6;
      const bDir = V(0, 1, 0);
      const vDir = V(sTh, cTh, 0);

      mainGrp.add(Sim.viz.createVector(bDir, V(0, 0, 0), bLen, pal.B, { radius: 0.08, label: 'B' }));
      mainGrp.add(Sim.viz.createVector(vDir, V(0, 0, 0), vLen, pal.v, { radius: 0.08, label: 'v' }));

      if (sTh > 0.02) {
        const pB = bDir.clone().multiplyScalar(bLen * 0.72);
        const pV = vDir.clone().multiplyScalar(vLen * 0.72);
        const pSum = pB.clone().add(pV);
        const paraGeo = new THREE.BufferGeometry().setFromPoints([
          V(0, 0, 0), pV, pSum, V(0, 0, 0), pSum, pB
        ]);
        paraGeo.computeVertexNormals();
        mainGrp.add(
          new THREE.Mesh(
            paraGeo,
            new THREE.MeshBasicMaterial({
              color: pal.vxb,
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
              depthWrite: false
            })
          )
        );
        mainGrp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), pV, pSum, pB, V(0, 0, 0)]),
            new THREE.LineBasicMaterial({ color: pal.vxb, transparent: true, opacity: 0.65 })
          )
        );

        const vxbLen = Math.max(1.2, 4.6 * sTh);
        mainGrp.add(
          Sim.viz.createVector(V(0, 0, 1), V(0, 0, 0), vxbLen, pal.vxb, {
            radius: 0.072,
            label: 'v×B'
          })
        );

        const fDir = V(0, 0, qSign);
        const fOrigin = qSign > 0 ? V(0, 0.24, 0) : V(0, 0, 0);
        mainGrp.add(
          Sim.viz.createVector(fDir, fOrigin, vxbLen * 1.1, pal.F, {
            radius: 0.088,
            label: 'F_B'
          })
        );
      }

      if (S0.th > 2) {
        const arcPts = [];
        for (let i = 0; i <= 28; i++) {
          const a = (thRad * i) / 28;
          arcPts.push(V(1.9 * Math.sin(a), 1.9 * Math.cos(a), 0));
        }
        mainGrp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(arcPts),
            new THREE.LineBasicMaterial({ color: pal.arc })
          )
        );
      }

      const vxbMag = v * B * sTh;
      const Fmag = Math.abs(qC) * vxbMag;
      const fDisplay = Fmag >= 1e-2 ? [fm(Fmag), 'N'] : Fmag >= 1e-5 ? [fm(Fmag * 1e3), 'mN'] : [fm(Fmag * 1e6), 'μN'];

      ro([
        ['Fuerza $|\\vec{F}_B|$', fDisplay[0], fDisplay[1], { primary: true }],
        ['Producto $|\\vec{v}\\times\\vec{B}|$', fm(vxbMag), 'V/m', { primary: true }],
        ['Carga $q$', (qSign > 0 ? '+' : '−') + fm(S0.q), 'μC'],
        ['Campo $|\\vec{B}|$', fm(S0.B), 'mT'],
        ['Ángulo $\\theta$ ($\\sin\\theta$)', `${S0.th}° (${sTh.toFixed(3)})`],
        ['Ortogonalidad $\\vec{F}_B\\cdot\\vec{v}$', '0', 'N·m/s'],
        ['Dirección de $\\vec{F}_B$', sTh < 1e-3 ? 'Nula (v ∥ B)' : qSign > 0 ? '+Z (paralela a v×B)' : '−Z (opuesta a v×B)']
      ]);
      return;
    }

    if (S0.modo === 'vec3d') {
      const vVec = V(S0.vx, S0.vy, S0.vz);
      const bVec = V(S0.Bx, S0.By, S0.Bz);
      const vxb = vVec.clone().cross(bVec);
      const fVec = vxb.clone().multiplyScalar(S0.q3);
      const mSafe = Math.max(1e-35, Math.abs(S0.m3));
      const aVec = fVec.clone().divideScalar(mSafe);

      const vMag = vVec.length();
      const bMag = bVec.length();
      const fMag = fVec.length();
      const aMag = aVec.length();
      const fDotV = fVec.dot(vVec);
      const fDotB = fVec.dot(bVec);
      const cosTh = vMag > 1e-30 && bMag > 1e-30 ? Math.max(-1, Math.min(1, vVec.dot(bVec) / (vMag * bMag))) : 1;
      const thDeg = (Math.acos(cosTh) * 180) / Math.PI;
      const aMax = (Math.abs(S0.q3) * vMag * bMag) / mSafe;
      const ratio = Math.max(0, Math.min(1, S0.aRatio));
      const ang1 = (Math.asin(ratio) * 180) / Math.PI;
      const ang2 = 180 - ang1;

      liveVec3d = { vVec, bVec, vxb, fVec, aVec, vMag, bMag, fMag, aMag, fDotV, fDotB, thDeg, aMax, ang1, ang2 };

      const chargeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 24, 16),
        new THREE.MeshStandardMaterial({
          color: S0.q3 > 0 ? pal.F : S0.q3 < 0 ? pal.south : pal.axisLine,
          roughness: 0.42,
          metalness: 0.1
        })
      );
      mainGrp.add(chargeMesh);

      drawUnitVectorWithLabel(vVec, pal.v, 'v', 4.6);
      drawUnitVectorWithLabel(bVec, pal.B, 'B', 4.6);

      if (vxb.length() > 1e-30 && vMag > 1e-30 && bMag > 1e-30) {
        const pV = vVec.clone().normalize().multiplyScalar(3.3);
        const pB = bVec.clone().normalize().multiplyScalar(3.3);
        const pSum = pV.clone().add(pB);
        const paraGeo = new THREE.BufferGeometry().setFromPoints([
          V(0, 0, 0), pV, pSum, V(0, 0, 0), pSum, pB
        ]);
        paraGeo.computeVertexNormals();
        mainGrp.add(
          new THREE.Mesh(
            paraGeo,
            new THREE.MeshBasicMaterial({
              color: pal.vxb,
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
              depthWrite: false
            })
          )
        );
        mainGrp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), pV, pSum, pB, V(0, 0, 0)]),
            new THREE.LineBasicMaterial({ color: pal.vxb, transparent: true, opacity: 0.6 })
          )
        );
        drawUnitVectorWithLabel(vxb, pal.vxb, 'v×B', 3.8);
        drawUnitVectorWithLabel(fVec, pal.F, 'F, a', 5.0, S0.q3 > 0 ? V(0, 0.22, 0) : V(0, 0, 0));
      }

      ro([
        ['Magnitud $|\\vec{F}|$', fm(fMag), 'N', { primary: true }],
        ['Aceleración $|\\vec{a}|$', fm(aMag), 'm/s²', { primary: true }],
        ['Vector $\\vec{F}$ (î, ĵ, k̂)', fmVec(fVec), 'N'],
        ['Vector $\\vec{a}$ (î, ĵ, k̂)', fmVec(aVec), 'm/s²'],
        ['Producto $\\vec{F}\\cdot\\vec{v}$', Math.abs(fDotV) < 1e-12 * Math.max(1, fMag * vMag) ? '0' : fm(fDotV), 'N·m/s'],
        ['Ángulo $\\theta(\\vec{v}, \\vec{B})$', thDeg.toFixed(2), '°'],
        ['Aceleración máx. / mín.', `${fm(aMax)} / 0`, 'm/s²'],
        [`Ángulos para $a = ${ratio.toFixed(2)}\\,a_{\\max}$`, Math.abs(ang1 - ang2) < 0.05 ? `${ang1.toFixed(2)}°` : `${ang1.toFixed(2)}° y ${ang2.toFixed(2)}°`]
      ]);
      return;
    }

    if (S0.modo === 'inverso') {
      const chargeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 24, 16),
        new THREE.MeshStandardMaterial({ color: pal.vxb, roughness: 0.42, metalness: 0.12 })
      );
      mainGrp.add(chargeMesh);

      if (S0.invModo === 'hallar_B') {
        const q = S0.invQ;
        const vVec = V(S0.ivx, S0.ivy, S0.ivz);
        const fVec = V(S0.ifx, S0.ify, S0.ifz);
        const v2 = vVec.lengthSq();
        const fDotV = fVec.dot(vVec);
        const fMag = fVec.length();
        const vMag = vVec.length();
        const consistent = v2 > 1e-30 && Math.abs(q) > 1e-30 && Math.abs(fDotV) <= 1e-3 * Math.max(1e-30, fMag * vMag);
        const bPerp = v2 > 1e-30 && Math.abs(q) > 1e-30 ? fVec.clone().cross(vVec).divideScalar(q * v2) : V();
        const bDotF = bPerp.dot(fVec);
        const freeLabel = identifyFreeAxis(vVec, 'B');
        const bText = formatWithFreeAxis(bPerp, vVec, 'B');

        liveInv = { mode: 'hallar_B', q, vVec, fVec, bPerp, bDotF, consistent, freeLabel, bText };

        drawUnitVectorWithLabel(vVec, pal.v, 'v', 4.6);
        drawUnitVectorWithLabel(fVec, pal.F, 'F', 4.6);
        drawUnitVectorWithLabel(bPerp, pal.B, 'B_⊥', 4.6);

        if (vMag > 1e-30 && bPerp.length() > 1e-30) {
          const bTip = bPerp.clone().normalize().multiplyScalar(4.6);
          const vHat = vVec.clone().normalize();
          const linePts = [bTip.clone().addScaledVector(vHat, -4.5), bTip.clone().addScaledVector(vHat, 4.5)];
          const dashMat = new THREE.LineDashedMaterial({ color: pal.B, dashSize: 0.35, gapSize: 0.2, transparent: true, opacity: 0.85 });
          const dashLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), dashMat);
          dashLine.computeLineDistances();
          mainGrp.add(dashLine);
        }

        ro([
          ['Campo $\\vec{B}$ posible', bText, 'T', { primary: true }],
          ['Indeterminada', freeLabel, '', { primary: true }],
          ['Mínimo $|\\vec{B}_\\perp|$', fm(bPerp.length()), 'T'],
          ['Producto $\\vec{B}\\cdot\\vec{F}$', Math.abs(bDotF) < 1e-12 * Math.max(1, bPerp.length() * fMag) ? '0' : fm(bDotF), 'T·N'],
          ['Ángulo $(\\vec{B}, \\vec{F})$', consistent ? '90° (ortogonales)' : 'F · v ≠ 0 (inconsistente)']
        ]);
      } else if (S0.invModo === 'hallar_v') {
        const q = S0.invQ;
        const bVec = V(S0.ibx, S0.iby, S0.ibz);
        const fVec = V(S0.ifx, S0.ify, S0.ifz);
        const b2 = bVec.lengthSq();
        const fDotB = fVec.dot(bVec);
        const fMag = fVec.length();
        const bMag = bVec.length();
        const consistent = b2 > 1e-30 && Math.abs(q) > 1e-30 && Math.abs(fDotB) <= 1e-3 * Math.max(1e-30, fMag * bMag);
        const vPerp = b2 > 1e-30 && Math.abs(q) > 1e-30 ? bVec.clone().cross(fVec).divideScalar(q * b2) : V();
        const vDotF = vPerp.dot(fVec);
        const freeLabel = identifyFreeAxis(bVec, 'v');
        const vText = formatWithFreeAxis(vPerp, bVec, 'v');

        liveInv = { mode: 'hallar_v', q, bVec, fVec, vPerp, vDotF, consistent, freeLabel, vText };

        drawUnitVectorWithLabel(bVec, pal.B, 'B', 4.6);
        drawUnitVectorWithLabel(fVec, pal.F, 'F', 4.6);
        drawUnitVectorWithLabel(vPerp, pal.v, 'v_⊥', 4.6);

        if (bMag > 1e-30 && vPerp.length() > 1e-30) {
          const vTip = vPerp.clone().normalize().multiplyScalar(4.6);
          const bHat = bVec.clone().normalize();
          const linePts = [vTip.clone().addScaledVector(bHat, -4.5), vTip.clone().addScaledVector(bHat, 4.5)];
          const dashMat = new THREE.LineDashedMaterial({ color: pal.v, dashSize: 0.35, gapSize: 0.2, transparent: true, opacity: 0.85 });
          const dashLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), dashMat);
          dashLine.computeLineDistances();
          mainGrp.add(dashLine);
        }

        ro([
          ['Velocidad $\\vec{v}$ posible', vText, 'm/s', { primary: true }],
          ['Indeterminada', freeLabel, '', { primary: true }],
          ['Rapidez mínima $|\\vec{v}_\\perp|$', fm(vPerp.length()), 'm/s'],
          ['Producto $\\vec{v}\\cdot\\vec{F}$', Math.abs(vDotF) < 1e-12 * Math.max(1, vPerp.length() * fMag) ? '0' : fm(vDotF), 'N·m/s'],
          ['Ángulo $(\\vec{v}, \\vec{F})$', consistent ? '90° (ortogonales)' : 'F · B ≠ 0 (inconsistente)']
        ]);
      } else {
        /* Sistema de 2 partículas en el mismo campo uniforme B + predicción para partícula 3 */
        const v1 = V(S0.iv1x, S0.iv1y, S0.iv1z);
        const f1 = V(S0.if1x, S0.if1y, S0.if1z);
        const v2 = V(S0.iv2x, S0.iv2y, S0.iv2z);
        const f2 = V(S0.if2x, S0.if2y, S0.if2z);
        const v3 = V(S0.iv3x, S0.iv3y, S0.iv3z);

        const m1 = v1.length();
        const m2 = v2.length();
        let bSol = null;
        let f3 = V();
        let resid = 0;

        if (m1 > 1e-30 && m2 > 1e-30 && Math.abs(S0.invQ1) > 1e-30 && Math.abs(S0.invQ2) > 1e-30) {
          const u1 = v1.clone().divideScalar(m1);
          const u2 = v2.clone().divideScalar(m2);
          const w1 = f1.clone().divideScalar(S0.invQ1 * m1);
          const w2 = f2.clone().divideScalar(S0.invQ2 * m2);

          const A = [
            [2 - u1.x * u1.x - u2.x * u2.x, -(u1.x * u1.y + u2.x * u2.y), -(u1.x * u1.z + u2.x * u2.z)],
            [-(u1.y * u1.x + u2.y * u2.x), 2 - u1.y * u1.y - u2.y * u2.y, -(u1.y * u1.z + u2.y * u2.z)],
            [-(u1.z * u1.x + u2.z * u2.x), -(u1.z * u1.y + u2.z * u2.y), 2 - u1.z * u1.z - u2.z * u2.z]
          ];
          const rhs = w1.clone().cross(u1).add(w2.clone().cross(u2));
          bSol = solve3x3(A, [rhs.x, rhs.y, rhs.z]);
          if (bSol) {
            f3 = v3.clone().cross(bSol).multiplyScalar(S0.invQ3);
            const r1 = v1.clone().cross(bSol).multiplyScalar(S0.invQ1).sub(f1).length() / Math.max(1e-30, f1.length());
            const r2 = v2.clone().cross(bSol).multiplyScalar(S0.invQ2).sub(f2).length() / Math.max(1e-30, f2.length());
            resid = Math.max(r1, r2) * 100;
          }
        }

        liveInv = { mode: 'dos_particulas', v1, f1, v2, f2, v3, bSol, f3, resid };

        if (bSol) {
          drawUnitVectorWithLabel(bSol, pal.B, 'B', 5.0);
          drawUnitVectorWithLabel(v1, pal.v, 'v₁', 3.4);
          drawUnitVectorWithLabel(v2, pal.mu, 'v₂', 3.4);
          drawUnitVectorWithLabel(v3, pal.I, 'v₃', 3.8);
          drawUnitVectorWithLabel(f3, pal.F, 'F₃', 4.6);
        }

        ro([
          ['Campo único $\\vec{B}$', bSol ? fmVec(bSol) : 'Indeterminado (v₁ ∥ v₂)', bSol ? 'T' : '', { primary: true }],
          ['Fuerza $\\vec{F}_3$ (prueba)', bSol ? fmVec(f3) : '—', bSol ? 'N' : '', { primary: true }],
          ['Magnitud $|\\vec{B}|$', bSol ? fm(bSol.length()) : '—', bSol ? 'T' : ''],
          ['Magnitud $|\\vec{F}_3|$', bSol ? fm(f3.length()) : '—', bSol ? 'N' : ''],
          ['Residuo del sistema', bSol ? fm(resid) : '—', bSol ? '%' : '']
        ]);
      }
      return;
    }

    if (S0.modo === 'tierra') {
      const tiltRad = (S0.tilt * Math.PI) / 180;
      const latRad = (S0.lat * Math.PI) / 180;
      const R_E = 4.2;

      /* Esfera terrestre traslúcida + malla de paralelos y meridianos */
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(R_E, 32, 24),
        new THREE.MeshStandardMaterial({
          color: pal.south,
          transparent: true,
          opacity: 0.16,
          roughness: 0.6,
          depthWrite: false
        })
      );
      const wireGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(R_E + 0.02, 18, 12),
        new THREE.MeshBasicMaterial({
          color: pal.axisLine,
          wireframe: true,
          transparent: true,
          opacity: 0.22
        })
      );
      mainGrp.add(globe, wireGlobe);

      /* Eje de rotación geográfico (NG arriba, SG abajo) */
      mainGrp.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([V(0, -6.5, 0), V(0, 6.5, 0)]),
          new THREE.LineBasicMaterial({ color: pal.axisY })
        )
      );
      const ngLbl = Sim.viz.createLabel('NG', { color: pal.labelInk, worldHeight: 0.62, depthTest: false });
      const sgLbl = Sim.viz.createLabel('SG', { color: pal.labelInk, worldHeight: 0.62, depthTest: false });
      if (ngLbl) {
        ngLbl.position.set(0, 6.95, 0);
        mainGrp.add(ngLbl);
      }
      if (sgLbl) {
        sgLbl.position.set(0, -6.95, 0);
        mainGrp.add(sgLbl);
      }

      /* Imán dipolar interno inclinado: Sur magnético (azul) arriba cerca de NG, Norte magnético (rojo) abajo cerca de SG */
      const magGrp = new THREE.Group();
      magGrp.rotation.z = tiltRad;
      const barGeo = new THREE.BoxGeometry(0.95, 2.2, 0.95);
      const topSouth = new THREE.Mesh(barGeo, new THREE.MeshStandardMaterial({ color: pal.south, roughness: 0.45 }));
      topSouth.position.set(0, 1.1, 0);
      const botNorth = new THREE.Mesh(barGeo, new THREE.MeshStandardMaterial({ color: pal.F, roughness: 0.45 }));
      botNorth.position.set(0, -1.1, 0);
      magGrp.add(topSouth, botNorth);
      mainGrp.add(magGrp);

      const smPos = V(-Math.sin(tiltRad) * 5.2, Math.cos(tiltRad) * 5.2, 0);
      const nmPos = smPos.clone().negate();
      const smLbl = Sim.viz.createLabel('S_mag', { color: pal.css.south, worldHeight: 0.56, depthTest: false });
      const nmLbl = Sim.viz.createLabel('N_mag', { color: pal.css.F, worldHeight: 0.56, depthTest: false });
      if (smLbl) {
        smLbl.position.copy(smPos);
        mainGrp.add(smLbl);
      }
      if (nmLbl) {
        nmLbl.position.copy(nmPos);
        mainGrp.add(nmLbl);
      }

      /* Líneas de campo geomagnético saliendo de N_mag (sur geográfico) hacia S_mag (norte geográfico) */
      const lineMat = new THREE.LineBasicMaterial({ color: pal.B, transparent: true, opacity: 0.62 });
      [5.8, 7.6].forEach((Lval) => {
        [0, Math.PI, Math.PI / 2, -Math.PI / 2].forEach((az) => {
          const pts = [];
          for (let i = 0; i <= 60; i++) {
            const lm = -Math.PI / 2 + 0.18 + ((Math.PI - 0.36) * i) / 60;
            const rr = Lval * Math.cos(lm) * Math.cos(lm);
            if (rr < R_E * 0.85) continue;
            const pLoc = V(rr * Math.cos(lm) * Math.cos(az), rr * Math.sin(lm), rr * Math.cos(lm) * Math.sin(az));
            pLoc.applyAxisAngle(V(0, 0, 1), tiltRad);
            pts.push(pLoc);
          }
          if (pts.length > 2) {
            mainGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
          }
        });
      });

      /* Brújula en la superficie terrestre en la latitud φ */
      const cPos = V((R_E + 0.45) * Math.cos(latRad), (R_E + 0.45) * Math.sin(latRad), 0);
      const bLocal = calcEarthField(cPos, tiltRad);
      const bMag = bLocal.length();
      const bDir = bMag > 1e-12 ? bLocal.clone().divideScalar(bMag) : V(0, 1, 0);

      const pivot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        new THREE.MeshStandardMaterial({ color: pal.vxb, roughness: 0.4 })
      );
      pivot.position.copy(cPos);
      mainGrp.add(pivot);
      mainGrp.add(Sim.viz.createVector(bDir, cPos, 2.2, pal.F, { radius: 0.08, label: 'N aguja' }));
      mainGrp.add(Sim.viz.createVector(bDir.clone().negate(), cPos, 1.6, pal.south, { radius: 0.065 }));
      mainGrp.add(Sim.viz.createVector(bDir, cPos, 3.1, pal.B, { radius: 0.045, label: 'B' }));

      const rHat = cPos.clone().normalize();
      const bRad = bLocal.dot(rHat);
      const bTan = Math.sqrt(Math.max(0, bMag * bMag - bRad * bRad));
      const dipDeg = (Math.atan2(-bRad, bTan) * 180) / Math.PI;
      liveEarth = { cPos, bLocal, bMag, dipDeg };

      ro([
        ['Campo geomagnético $|\\vec{B}|$', fm(bMag * 1e6), 'μT', { primary: true }],
        ['Inclinación magnética $I$', dipDeg.toFixed(1), '°', { primary: true }],
        ['Polo cerca del NG', 'Sur magnético (S_mag)'],
        ['Inclinación del dipolo', `${S0.tilt}° (declinación)`],
        ['Latitud geográfica $\\phi$', `${S0.lat}°`]
      ]);
      return;
    }

    /* Subtema 4: Imán de barra (entero o cortado en dos) y brújula 3D */
    if (S0.cortar === 'cortado') {
      const geoPiece = new THREE.BoxGeometry(2.1, 1.4, 1.3);
      const pieces = [
        { yN: 3.6, yS: 2.2 },
        { yN: -2.2, yS: -3.6 }
      ];
      pieces.forEach(({ yN, yS }) => {
        const north = new THREE.Mesh(geoPiece, new THREE.MeshStandardMaterial({ color: pal.F, roughness: 0.48, metalness: 0.12 }));
        north.position.set(0, yN, 0);
        const south = new THREE.Mesh(geoPiece, new THREE.MeshStandardMaterial({ color: pal.south, roughness: 0.48, metalness: 0.12 }));
        south.position.set(0, yS, 0);
        mainGrp.add(north, south);

        const nL = Sim.viz.createLabel('N', { color: '#faf9f5', worldHeight: 0.72, depthTest: false });
        const sL = Sim.viz.createLabel('S', { color: '#faf9f5', worldHeight: 0.72, depthTest: false });
        if (nL) {
          nL.position.set(0, yN, 0.72);
          mainGrp.add(nL);
        }
        if (sL) {
          sL.position.set(0, yS, 0.72);
          mainGrp.add(sL);
        }
      });
    } else {
      const geoHalf = new THREE.BoxGeometry(2.1, 3.0, 1.3);
      const north = new THREE.Mesh(geoHalf, new THREE.MeshStandardMaterial({ color: pal.F, roughness: 0.48, metalness: 0.12 }));
      north.position.set(0, 1.5, 0);
      const south = new THREE.Mesh(geoHalf, new THREE.MeshStandardMaterial({ color: pal.south, roughness: 0.48, metalness: 0.12 }));
      south.position.set(0, -1.5, 0);
      mainGrp.add(north, south);

      const nLbl = Sim.viz.createLabel('N', { color: '#faf9f5', worldHeight: 0.85, depthTest: false });
      const sLbl = Sim.viz.createLabel('S', { color: '#faf9f5', worldHeight: 0.85, depthTest: false });
      if (nLbl) {
        nLbl.position.set(0, 1.8, 0.72);
        mainGrp.add(nLbl);
      }
      if (sLbl) {
        sLbl.position.set(0, -1.8, 0.72);
        mainGrp.add(sLbl);
      }
    }

    const lineMat = new THREE.LineBasicMaterial({ color: pal.B, transparent: true, opacity: 0.62 });
    const ySeeds = S0.cortar === 'cortado' ? [-2.9, 0, 2.9] : [0];
    const xSeeds = S0.cortar === 'cortado' ? [-2.4, -1.4, 1.4, 2.4] : [-2.8, -1.6, -0.7, 0.7, 1.6, 2.8];
    const insideMagnet = (p) => {
      if (Math.abs(p.x) >= 1.08) return false;
      if (S0.cortar === 'cortado') {
        return (p.y > 1.45 && p.y < 4.35) || (p.y > -4.35 && p.y < -1.45);
      }
      return Math.abs(p.y) < 3.0;
    };

    ySeeds.forEach((y0) => {
      xSeeds.forEach((x0) => {
        const s0 = V(x0, y0, 0);
        if (insideMagnet(s0)) return;
        [1, -1].forEach((dir) => {
          const pts = [s0.clone()];
          let p = s0.clone();
          for (let k = 0; k < 120; k++) {
            const b = calcMagnetField(p);
            if (b.length() < 1e-9) break;
            p = p.clone().add(b.normalize().multiplyScalar(0.28 * dir));
            if (p.length() > 12 || insideMagnet(p)) break;
            pts.push(p);
          }
          if (pts.length > 1) {
            mainGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
          }
        });
      });
    });

    const pp = V(S0.px, S0.py, 0);
    const bLocal = calcMagnetField(pp);
    const bMag = bLocal.length();
    const bDir = bMag > 1e-12 ? bLocal.clone().divideScalar(bMag) : V(0, 1, 0);

    const compassPivot = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 12),
      new THREE.MeshStandardMaterial({ color: pal.vxb, roughness: 0.4, metalness: 0.2 })
    );
    compassPivot.position.copy(pp);
    mainGrp.add(compassPivot);

    compassHandle = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 12, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    compassHandle.position.copy(pp);
    mainGrp.add(compassHandle);

    mainGrp.add(Sim.viz.createVector(bDir, pp, 2.5, pal.F, { radius: 0.085 }));
    mainGrp.add(Sim.viz.createVector(bDir.clone().negate(), pp, 2.0, pal.south, { radius: 0.075 }));
    mainGrp.add(Sim.viz.createVector(bDir, pp, 3.6, pal.B, { radius: 0.048, label: 'B' }));

    const angDeg = Number(((Math.atan2(bDir.y, bDir.x) * 180) / Math.PI).toFixed(1));
    liveMagnet = { pp, bLocal, bMag, angDeg };

    ro([
      ['Campo local $|\\vec{B}|$', fm(bMag * 1e3), 'mT', { primary: true }],
      ['Orientación aguja $\\alpha$', String(angDeg), '°', { primary: true }],
      ['Polos presentes', S0.cortar === 'cortado' ? '2 dipolos (N–S | N–S)' : '1 dipolo (N–S)'],
      ['Posición $(x, y)$', `(${S0.px}, ${S0.py})`, 'cm'],
      ['Componentes $(B_x, B_y)$', `${fm(bLocal.x * 1e3)}, ${fm(bLocal.y * 1e3)}`, 'mT']
    ]);
  }

  Sim.registerModule({
    id: 'campo-magnetico',
    title: '1 · Campo magnético',
    group: g0,
    canPause: false,
    cameraPos: [10.5, 7.5, 14.5],
    state: S0,
    getLive() {
      return {
        ...liveMagnet,
        vec3d: liveVec3d,
        inv: liveInv,
        earth: liveEarth
      };
    },
    getDragTarget() {
      if (S0.modo !== 'iman' || !compassHandle) return null;
      return {
        object: compassHandle,
        hint: 'Arrastra la brújula en el plano XY',
        getPos: () => V(S0.px, S0.py, 0),
        setPos: (x, y) => {
          S0.px = x;
          S0.py = y;
          on0();
        },
        bounds: { minX: -8, maxX: 8, minY: -8, maxY: 8, step: 0.5 }
      };
    },
    getPlotData() {
      const c = Sim.scene.getPalette().css;
      if (S0.modo === 'vectorial') {
        const qC = S0.q * 1e-6;
        const B = S0.B * 1e-3;
        const fPeak = qC * S0.v * B;
        const scale = fPeak >= 1e-2 ? 1 : fPeak >= 1e-5 ? 1e3 : 1e6;
        const unit = fPeak >= 1e-2 ? 'N' : fPeak >= 1e-5 ? 'mN' : 'μN';
        const pts = [];
        for (let deg = 0; deg <= 180; deg += 3) {
          pts.push([deg, fPeak * Math.sin((deg * Math.PI) / 180) * scale]);
        }
        const curF = fPeak * Math.sin((S0.th * Math.PI) / 180) * scale;
        return {
          title: 'Fuerza magnética |F_B(θ)|',
          xLabel: 'θ (°)',
          yUnit: unit,
          xMin: 0,
          xMax: 180,
          yMin: 0,
          series: [{ label: '|F_B| = |q|vB·sin θ', color: c.F, pts }],
          marker: { x: S0.th, y: curF, color: c.F }
        };
      }
      if (S0.modo === 'vec3d' && liveVec3d) {
        const aMax = liveVec3d.aMax;
        const target = S0.aRatio * aMax;
        const pts = [];
        const refPts = [];
        for (let deg = 0; deg <= 180; deg += 3) {
          pts.push([deg, aMax * Math.sin((deg * Math.PI) / 180)]);
          refPts.push([deg, target]);
        }
        return {
          title: 'Aceleración |a(θ)| y fracción objetivo',
          xLabel: 'θ (°)',
          yUnit: 'm/s²',
          xMin: 0,
          xMax: 180,
          yMin: 0,
          series: [
            { label: '|a(θ)| = a_max·sin θ', color: c.F, pts },
            { label: `Objetivo (${(S0.aRatio * 100).toFixed(0)}%)`, color: c.v, pts: refPts, dashed: true }
          ],
          marker: { x: liveVec3d.thDeg, y: liveVec3d.aMag, color: c.F }
        };
      }
      if (S0.modo === 'inverso') {
        return null;
      }
      if (S0.modo === 'tierra') {
        const tiltRad = (S0.tilt * Math.PI) / 180;
        const pts = [];
        for (let lat = -85; lat <= 85; lat += 5) {
          const rad = (lat * Math.PI) / 180;
          const bU = calcEarthField(V(4.65 * Math.cos(rad), 4.65 * Math.sin(rad), 0), tiltRad).length() * 1e6;
          pts.push([lat, bU]);
        }
        return {
          title: 'Intensidad geomagnética |B(φ)|',
          xLabel: 'Latitud φ (°)',
          yUnit: 'μT',
          xMin: -85,
          xMax: 85,
          yMin: 0,
          series: [{ label: '|B| dipolar terrestre', color: c.B, pts }],
          marker: { x: S0.lat, y: liveEarth ? liveEarth.bMag * 1e6 : 31, color: c.F }
        };
      }
      const pts = [];
      for (let x = -8; x <= 8; x += 0.4) {
        const bMt = calcMagnetField(V(x, S0.py, 0)).length() * 1e3;
        pts.push([+x.toFixed(2), bMt]);
      }
      return {
        title: `Perfil |B(x)| en y = ${S0.py} cm`,
        xLabel: 'x (cm)',
        yUnit: 'mT',
        xMin: -8,
        xMax: 8,
        yMin: 0,
        series: [{ label: '|B(x)| dipolar', color: c.B, pts }],
        marker: { x: S0.px, y: liveMagnet.bMag * 1e3, color: c.F }
      };
    },
    theory:
      '<p>La fuerza magnética sobre una carga puntual $q$ que se desplaza con velocidad $\\vec{v}$ en un campo $\\vec{B}$ define operacionalmente el vector de inducción magnética:</p>' +
      Sim.refs.eq('\\vec{F}_B = q\\,(\\vec{v} \\times \\vec{B}), \\qquad |\\vec{F}_B| = |q|\\,v\\,B\\,\\sin\\theta, \\qquad \\vec{a} = \\frac{\\vec{F}_B}{m}', [
        ['OS', '§11.2', '11.2'],
        ['FL', 'Vol. II, Cap. 13', '13'],
        ['MIT', 'Cap. 8', '8']
      ]) +
      '<p>Al ser resultado de un producto vectorial, $\\vec{F}_B \\perp \\vec{v}$ y $\\vec{F}_B \\perp \\vec{B}$ ($\\vec{F}_B\\cdot\\vec{v} = 0$): un campo magnético estático por sí solo cambia la dirección de $\\vec{v}$ pero no su rapidez. A diferencia de $\\vec{E}$ (paralelo a $\\vec{F}_E$ sobre $q>0$), $\\vec{B}$ es perpendicular a $\\vec{F}_B$.</p>' +
      '<p>Las líneas de campo magnético son tangentes a $\\vec{B}$ en cada punto, su mayor densidad indica mayor intensidad y nunca se cruzan (el campo en un punto tiene dirección única). Al cortar un imán en dos surgen dos dipolos N–S completos porque no existen monopolos magnéticos ($\\nabla\\cdot\\vec{B}=0$).</p>',
    activate() {
      build(cfg0, S0, on0);
      on0();
    },
    reset() {
      on0();
    },
    onThemeChange() {
      rebuildRef();
      on0();
    }
  });
})();
