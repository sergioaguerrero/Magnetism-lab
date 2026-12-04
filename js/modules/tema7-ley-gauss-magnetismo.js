/* ===== Tema 7: Ley de Gauss del magnetismo (∮ B · dA = 0, semiesfera en B uniforme y balance en cubo) ===== */
(function () {
  if (!Sim.scene || !Sim.scene.webglReady) return;

  const gF = new THREE.Group();
  scene.add(gF);

  const refGrp = new THREE.Group();
  const srcGrp = new THREE.Group();
  const linesGrp = new THREE.Group();
  const gaussGrp = new THREE.Group();
  gF.add(refGrp, srcGrp, linesGrp, gaussGrp);

  function rebuildRef() {
    Sim.scene.clearGroup(refGrp);
    refGrp.add(Sim.viz.createGrid({ size: 22, majorStep: 4, minorStep: 2, plane: 'xz' }));
    refGrp.add(Sim.viz.createAxes(10, { tickStep: 2, unitLabel: '1 div = 2 cm' }));
  }
  rebuildRef();

  const SF = {
    source: 'dipolo',
    surf: 'esfera',
    I: 10,
    B0: 300,
    phiCara: 0.12,
    Rg: 5.5,
    gx: 0,
    gy: 3.0
  };

  const cfgF = [
    {
      k: 'source',
      t: 'Escenario / fuente magnética',
      keepSliders: true,
      opts: {
        'Imán de barra (dipolo N–S)': 'dipolo',
        'Espira circular de corriente': 'espira',
        'Campo uniforme B₀ (+Y)': 'uniforme',
        'Cubo con flujo conocido en 1 cara': 'cubo_cara'
      },
      onSelect(val) {
        if (val === 'uniforme') {
          SF.surf = 'semiesfera';
          SF.Rg = 5.0;
          SF.B0 = 300;
          SF.gx = 0;
          SF.gy = 0;
        } else if (val === 'cubo_cara') {
          SF.surf = 'caja';
          SF.gx = 0;
          SF.gy = 0;
        }
      }
    },
    {
      k: 'surf',
      t: 'Superficie gaussiana $S$',
      keepSliders: true,
      opts: {
        'Esfera cerrada (radio R_g)': 'esfera',
        'Caja / cubo cerrado (lado 2·R_g)': 'caja',
        'Semiesfera cerrada (radio R_g)': 'semiesfera'
      },
      show: () => SF.source !== 'cubo_cara'
    },
    {
      k: 'I',
      t: 'Intensidad $I$',
      u: 'A',
      min: 1,
      max: 20,
      step: 0.5,
      free: true,
      hardMin: 0.1,
      show: () => SF.source === 'dipolo' || SF.source === 'espira'
    },
    {
      k: 'B0',
      t: 'Campo uniforme $B_0$ ($+Y$)',
      u: 'mT',
      min: 10,
      max: 1000,
      step: 10,
      free: true,
      hardMin: 0,
      show: () => SF.source === 'uniforme'
    },
    {
      k: 'phiCara',
      t: 'Flujo saliente por cara 1',
      u: 'Wb',
      type: 'sci',
      show: () => SF.source === 'cubo_cara'
    },
    {
      k: 'Rg',
      t: 'Radio / semilado $R_g$',
      u: 'cm',
      min: 3,
      max: 9,
      step: 0.5,
      free: true,
      hardMin: 0.5
    },
    {
      k: 'gx',
      t: 'Centro $x_g$',
      u: 'cm',
      min: -7,
      max: 7,
      step: 0.5,
      show: () => SF.source !== 'cubo_cara'
    },
    {
      k: 'gy',
      t: 'Centro $y_g$',
      u: 'cm',
      min: -7,
      max: 7,
      step: 0.5,
      show: () => SF.source !== 'cubo_cara'
    }
  ];

  let SG = { m: [], d: [] };
  let liveGauss = { phiOut: 0, phiIn: 0, phiNet: 0, phiBase: null, phiCurva: null };
  let gaussHandle = null;

  function formatFlux(phiWb) {
    const a = Math.abs(phiWb);
    if (a === 0 || a >= 0.01) return [fm(phiWb), 'Wb'];
    if (a >= 1e-4) return [fm(phiWb * 1e3), 'mWb'];
    return [fm(phiWb * 1e6), 'μWb'];
  }

  function buildSourceSegments() {
    SG = { m: [], d: [] };
    if (SF.source === 'uniforme' || SF.source === 'cubo_cara') return;

    const addRing = (radius, yCenter, nSeg) => {
      for (let i = 0; i < nSeg; i++) {
        const a0 = (2 * Math.PI * i) / nSeg;
        const a1 = (2 * Math.PI * (i + 1)) / nSeg;
        const p0 = V(radius * Math.cos(a0), yCenter, -radius * Math.sin(a0));
        const p1 = V(radius * Math.cos(a1), yCenter, -radius * Math.sin(a1));
        SG.m.push(p0.clone().add(p1).multiplyScalar(0.5));
        SG.d.push(p1.clone().sub(p0));
      }
    };

    if (SF.source === 'espira') {
      addRing(4.0, 0, 72);
    } else {
      const nRings = 9;
      const Lmag = 6.0;
      for (let k = 0; k < nRings; k++) {
        const y = -Lmag / 2 + (Lmag * k) / (nRings - 1);
        addRing(1.6, y, 36);
      }
    }
  }

  function Bf(p) {
    if (SF.source === 'uniforme') {
      return V(0, SF.B0 * 1e-3, 0);
    }
    let x = 0;
    let y = 0;
    let z = 0;
    const soft = 0.45;
    for (let i = 0; i < SG.m.length; i++) {
      const m = SG.m[i];
      const d = SG.d[i];
      const rx = p.x - m.x;
      const ry = p.y - m.y;
      const rz = p.z - m.z;
      const r2 = rx * rx + ry * ry + rz * rz + soft;
      const k = 1 / (r2 * Math.sqrt(r2));
      x += (d.y * rz - d.z * ry) * k;
      y += (d.z * rx - d.x * rz) * k;
      z += (d.x * ry - d.y * rx) * k;
    }
    const scaleFactor = SF.source === 'dipolo' ? 0.55 : 1.0;
    const c = ((MU0 * SF.I * scaleFactor) / (4 * Math.PI)) * 1e4;
    return V(x * c, y * c, z * c);
  }

  function renderSourceAndFieldLines() {
    Sim.scene.clearGroup(srcGrp);
    Sim.scene.clearGroup(linesGrp);
    const pal = Sim.scene.getPalette();

    if (SF.source === 'cubo_cara') return;

    if (SF.source === 'uniforme') {
      [-6, -3, 0, 3, 6].forEach((x) => {
        [-4, 0, 4].forEach((z) => {
          linesGrp.add(
            Sim.viz.createVector(V(0, 1, 0), V(x, -6.5, z), 13.5, pal.B, {
              radius: 0.025,
              headLength: 0.38,
              headRadius: 0.1
            })
          );
        });
      });
      return;
    }

    if (SF.source === 'espira') {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(4.0, 0.2, 16, 72),
        new THREE.MeshStandardMaterial({ color: pal.I, roughness: 0.4, metalness: 0.24 })
      );
      torus.rotation.x = Math.PI / 2;
      srcGrp.add(torus);
      srcGrp.add(Sim.viz.createVector(V(0, 0, -1), V(4.0, 0, 0), 2.1, pal.vxb, { radius: 0.055 }));
      srcGrp.add(Sim.viz.createVector(V(0, 0, 1), V(-4.0, 0, 0), 2.1, pal.vxb, { radius: 0.055 }));
    } else {
      const geoHalf = new THREE.CylinderGeometry(1.5, 1.5, 3.0, 28);
      const north = new THREE.Mesh(
        geoHalf,
        new THREE.MeshStandardMaterial({ color: pal.F, roughness: 0.48, metalness: 0.12 })
      );
      north.position.set(0, 1.5, 0);

      const south = new THREE.Mesh(
        geoHalf,
        new THREE.MeshStandardMaterial({ color: pal.south, roughness: 0.48, metalness: 0.12 })
      );
      south.position.set(0, -1.5, 0);
      srcGrp.add(north, south);

      const nLbl = Sim.viz.createLabel('N', { color: '#faf9f5', worldHeight: 0.78, depthTest: false });
      const sLbl = Sim.viz.createLabel('S', { color: '#faf9f5', worldHeight: 0.78, depthTest: false });
      if (nLbl) {
        nLbl.position.set(0, 1.6, 1.6);
        srcGrp.add(nLbl);
      }
      if (sLbl) {
        sLbl.position.set(0, -1.6, 1.6);
        srcGrp.add(sLbl);
      }

      srcGrp.add(Sim.viz.createVector(V(0, 1, 0), V(0, -2.5, 0), 5.2, pal.mu, { radius: 0.072, label: 'μ' }));
    }

    const lineMat = new THREE.LineBasicMaterial({ color: pal.B, transparent: true, opacity: 0.56 });
    const seeds = SF.source === 'espira' ? [-2.4, -1.2, 0, 1.2, 2.4] : [-1.0, -0.45, 0.45, 1.0];
    seeds.forEach((r0) => {
      [0, Math.PI / 2].forEach((phiPlane) => {
        const s0 = V(r0 * Math.cos(phiPlane), 0, r0 * Math.sin(phiPlane));
        [1, -1].forEach((dir) => {
          const pts = [s0.clone()];
          let p = s0.clone();
          for (let k = 0; k < 220; k++) {
            const b1 = Bf(p);
            const m1 = b1.length();
            if (m1 < 1e-12) break;
            const step1 = b1.divideScalar(m1).multiplyScalar(0.35 * dir);
            const bMid = Bf(p.clone().addScaledVector(step1, 0.5));
            const mMid = bMid.length();
            if (mMid < 1e-12) break;
            p = p.clone().add(bMid.divideScalar(mMid).multiplyScalar(0.35 * dir));
            if (p.length() > 16) break;
            pts.push(p);
            if (k > 15 && p.distanceTo(s0) < 0.4) break;
          }
          if (pts.length > 1) {
            linesGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
          }
        });
      });
    });
  }

  function integrateClosedSurface() {
    const cx = SF.gx;
    const cy = SF.gy;
    const cz = 0;
    const R = SF.Rg;
    const Rvis = Math.min(8.5, Math.max(2.5, R));

    let phiOut = 0;
    let phiIn = 0;
    let phiBase = null;
    let phiCurva = null;
    const sampleArrows = [];

    if (SF.surf === 'semiesfera') {
      const Nth = 18;
      const Nph = 36;
      const dTh = (Math.PI / 2) / Nth;
      const dPh = (2 * Math.PI) / Nph;
      const Rm = R * 1e-2;
      phiCurva = 0;
      phiBase = 0;

      /* Cúpula curva superior (y >= cy, normal hacia afuera) */
      for (let i = 0; i < Nth; i++) {
        const th = (i + 0.5) * dTh;
        const sTh = Math.sin(th);
        const cTh = Math.cos(th);
        const dA = Rm * Rm * sTh * dTh * dPh;
        for (let j = 0; j < Nph; j++) {
          const ph = (j + 0.5) * dPh;
          const n = V(sTh * Math.cos(ph), cTh, sTh * Math.sin(ph));
          const posPhys = V(cx + R * n.x, cy + R * n.y, cz + R * n.z);
          const posVis = V(cx + Rvis * n.x, cy + Rvis * n.y, cz + Rvis * n.z);
          const B = Bf(posPhys);
          const Bn = B.dot(n);
          const dPhi = Bn * dA;
          phiCurva += dPhi;
          if (dPhi >= 0) phiOut += dPhi;
          else phiIn += dPhi;

          if (i % 5 === 2 && j % 6 === 0) {
            sampleArrows.push({ pos: posVis, n, B, Bn });
          }
        }
      }

      /* Base plana circular en y = cy (normal exterior apunta hacia −Y) */
      const Nr = 16;
      const dR = Rm / Nr;
      const nBase = V(0, -1, 0);
      for (let i = 0; i < Nr; i++) {
        const rr = (i + 0.5) * dR;
        const rVis = ((i + 0.5) / Nr) * Rvis;
        const dA = rr * dR * dPh;
        for (let j = 0; j < Nph; j++) {
          const ph = (j + 0.5) * dPh;
          const posPhys = V(cx + (rr * 100) * Math.cos(ph), cy, cz + (rr * 100) * Math.sin(ph));
          const posVis = V(cx + rVis * Math.cos(ph), cy, cz + rVis * Math.sin(ph));
          const B = Bf(posPhys);
          const Bn = B.dot(nBase);
          const dPhi = Bn * dA;
          phiBase += dPhi;
          if (dPhi >= 0) phiOut += dPhi;
          else phiIn += dPhi;

          if ((i === 4 || i === 11) && j % 9 === 0) {
            sampleArrows.push({ pos: posVis, n: nBase, B, Bn });
          }
        }
      }

      return { phiOut, phiIn, phiBase, phiCurva, sampleArrows };
    }

    if (SF.surf === 'esfera') {
      const Nth = 24;
      const Nph = 36;
      const dTh = Math.PI / Nth;
      const dPh = (2 * Math.PI) / Nph;
      const Rm = R * 1e-2;

      for (let i = 0; i < Nth; i++) {
        const th = (i + 0.5) * dTh;
        const sTh = Math.sin(th);
        const cTh = Math.cos(th);
        const dA = Rm * Rm * sTh * dTh * dPh;

        for (let j = 0; j < Nph; j++) {
          const ph = (j + 0.5) * dPh;
          const n = V(sTh * Math.cos(ph), cTh, sTh * Math.sin(ph));
          const posPhys = V(cx + R * n.x, cy + R * n.y, cz + R * n.z);
          const posVis = V(cx + Rvis * n.x, cy + Rvis * n.y, cz + Rvis * n.z);
          const B = Bf(posPhys);
          const Bn = B.dot(n);
          const dPhi = Bn * dA;
          if (dPhi >= 0) phiOut += dPhi;
          else phiIn += dPhi;

          if (i % 4 === 2 && j % 6 === 0) {
            sampleArrows.push({ pos: posVis, n, B, Bn });
          }
        }
      }
    } else {
      const M = 16;
      const step = (2 * R) / M;
      const stepVis = (2 * Rvis) / M;
      const dA = step * 1e-2 * (step * 1e-2);
      const faces = [
        { n: V(1, 0, 0), u: V(0, 1, 0), v: V(0, 0, 1) },
        { n: V(-1, 0, 0), u: V(0, 1, 0), v: V(0, 0, -1) },
        { n: V(0, 1, 0), u: V(1, 0, 0), v: V(0, 0, 1) },
        { n: V(0, -1, 0), u: V(1, 0, 0), v: V(0, 0, -1) },
        { n: V(0, 0, 1), u: V(1, 0, 0), v: V(0, 1, 0) },
        { n: V(0, 0, -1), u: V(-1, 0, 0), v: V(0, 1, 0) }
      ];

      faces.forEach((f) => {
        for (let i = 0; i < M; i++) {
          const u = -R + (i + 0.5) * step;
          const uVis = -Rvis + (i + 0.5) * stepVis;
          for (let j = 0; j < M; j++) {
            const v = -R + (j + 0.5) * step;
            const vVis = -Rvis + (j + 0.5) * stepVis;
            const posPhys = V(cx, cy, cz)
              .addScaledVector(f.n, R)
              .addScaledVector(f.u, u)
              .addScaledVector(f.v, v);
            const posVis = V(cx, cy, cz)
              .addScaledVector(f.n, Rvis)
              .addScaledVector(f.u, uVis)
              .addScaledVector(f.v, vVis);
            const B = Bf(posPhys);
            const Bn = B.dot(f.n);
            const dPhi = Bn * dA;
            if (dPhi >= 0) phiOut += dPhi;
            else phiIn += dPhi;

            if ((i === 4 || i === 11) && (j === 4 || j === 11)) {
              sampleArrows.push({ pos: posVis, n: f.n, B, Bn });
            }
          }
        }
      });
    }

    return { phiOut, phiIn, phiBase, phiCurva, sampleArrows };
  }

  function onF() {
    buildSourceSegments();
    renderSourceAndFieldLines();
    Sim.scene.clearGroup(gaussGrp);
    const pal = Sim.scene.getPalette();

    const cx = SF.source === 'cubo_cara' ? 0 : SF.gx;
    const cy = SF.source === 'cubo_cara' ? 0 : SF.gy;
    const R = SF.Rg;
    const Rvis = Math.min(8.5, Math.max(2.5, R));

    if (SF.source === 'cubo_cara') {
      const boxGeo = new THREE.BoxGeometry(2 * Rvis, 2 * Rvis, 2 * Rvis);
      const mesh = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({
          color: pal.fluxNeg,
          transparent: true,
          opacity: 0.12,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(boxGeo),
        new THREE.LineBasicMaterial({ color: pal.gaussSurf, transparent: true, opacity: 0.75 })
      );
      /* Cara 1 (+X) resaltada */
      const face1 = new THREE.Mesh(
        new THREE.PlaneGeometry(2 * Rvis, 2 * Rvis),
        new THREE.MeshStandardMaterial({
          color: SF.phiCara >= 0 ? pal.fluxPos : pal.fluxNeg,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      face1.rotation.y = Math.PI / 2;
      face1.position.set(Rvis + 0.02, 0, 0);
      gaussHandle = null;
      gaussGrp.add(mesh, edges, face1);

      const outSign = SF.phiCara >= 0 ? 1 : -1;
      [-Rvis * 0.45, Rvis * 0.45].forEach((yy) => {
        [-Rvis * 0.45, Rvis * 0.45].forEach((zz) => {
          gaussGrp.add(
            Sim.viz.createVector(V(outSign, 0, 0), V(Rvis, yy, zz), 2.1, outSign > 0 ? pal.fluxPos : pal.fluxNeg, {
              radius: 0.052
            })
          );
        });
      });
      /* Flechas en las otras 5 caras indicando el flujo compensador */
      [V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)].forEach((n) => {
        const pos = n.clone().multiplyScalar(Rvis);
        gaussGrp.add(
          Sim.viz.createVector(n.clone().multiplyScalar(-outSign), pos, 1.8, outSign > 0 ? pal.fluxNeg : pal.fluxPos, {
            radius: 0.045
          })
        );
      });

      const phi1 = SF.phiCara;
      const phiOtras5 = -phi1;
      liveGauss = {
        phiOut: Math.max(phi1, phiOtras5),
        phiIn: Math.min(phi1, phiOtras5),
        phiNet: 0,
        phiBase: null,
        phiCurva: null,
        phi1,
        phiOtras5
      };

      ro([
        ['Flujo cara 1 ($\\Phi_1$)', (phi1 >= 0 ? '+' : '') + fm(phi1), 'Wb', { primary: true }],
        ['Flujo otras 5 caras ($\\Phi_{2\\text{–}6}$)', (phiOtras5 >= 0 ? '+' : '') + fm(phiOtras5), 'Wb', { primary: true }],
        ['Flujo total $\\oint_S \\vec{B}\\cdot d\\vec{A}$', '0', 'Wb'],
        ['Arista del cubo ($2R_g$)', fm(2 * R), 'cm'],
        ['Dependencia del tamaño', 'Ninguna (∮ B·dA = 0 ∀ dimensiones)']
      ]);
      return;
    }

    const surfMat = new THREE.MeshStandardMaterial({
      color: pal.gaussSurf,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: pal.gaussSurf,
      wireframe: true,
      transparent: true,
      opacity: 0.24
    });

    if (SF.surf === 'semiesfera') {
      const hemiGeo = new THREE.SphereGeometry(Rvis, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const dome = new THREE.Mesh(hemiGeo, surfMat);
      const domeWire = new THREE.Mesh(hemiGeo, wireMat);
      dome.position.set(cx, cy, 0);
      domeWire.position.set(cx, cy, 0);

      const baseDisc = new THREE.Mesh(
        new THREE.CircleGeometry(Rvis, 48),
        new THREE.MeshStandardMaterial({
          color: pal.fluxNeg,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      baseDisc.rotation.x = Math.PI / 2;
      baseDisc.position.set(cx, cy, 0);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(Rvis, 0.08, 12, 64),
        new THREE.MeshStandardMaterial({ color: pal.gaussSurf })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, cy, 0);

      gaussHandle = dome;
      gaussGrp.add(dome, domeWire, baseDisc, rim);
    } else if (SF.surf === 'esfera') {
      const sphGeo = new THREE.SphereGeometry(Rvis, 24, 16);
      const mesh = new THREE.Mesh(sphGeo, surfMat);
      const wire = new THREE.Mesh(sphGeo, wireMat);
      mesh.position.set(cx, cy, 0);
      wire.position.set(cx, cy, 0);
      gaussHandle = mesh;
      gaussGrp.add(mesh, wire);
    } else {
      const boxGeo = new THREE.BoxGeometry(2 * Rvis, 2 * Rvis, 2 * Rvis);
      const mesh = new THREE.Mesh(boxGeo, surfMat);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(boxGeo),
        new THREE.LineBasicMaterial({ color: pal.gaussSurf, transparent: true, opacity: 0.65 })
      );
      mesh.position.set(cx, cy, 0);
      edges.position.set(cx, cy, 0);
      gaussHandle = mesh;
      gaussGrp.add(mesh, edges);
    }

    const { phiOut, phiIn, phiBase, phiCurva, sampleArrows } = integrateClosedSurface();

    sampleArrows.forEach(({ pos, B, Bn }) => {
      const m = B.length();
      if (m < 1e-12) return;
      const color = Bn >= 0 ? pal.fluxPos : pal.fluxNeg;
      gaussGrp.add(
        Sim.viz.createVector(B.clone().divideScalar(m), pos, 1.4, color, {
          radius: 0.04,
          headLength: 0.42,
          headRadius: 0.13
        })
      );
    });

    const phiNetNum = phiOut + phiIn;
    const denom = Math.max(phiOut, Math.abs(phiIn), 1e-15);
    const relRes = (Math.abs(phiNetNum) / denom) * 100;
    liveGauss = { phiOut, phiIn, phiNet: phiNetNum, phiBase, phiCurva };

    if (SF.surf === 'semiesfera') {
      const fBase = formatFlux(phiBase);
      const fCurva = formatFlux(phiCurva);
      const fNet = formatFlux(phiNetNum);
      ro([
        ['Flujo por la base ($\\Phi_{\\text{base}}$)', fBase[0], fBase[1], { primary: true }],
        ['Flujo parte curva ($\\Phi_{\\text{curva}}$)', '+' + fCurva[0], fCurva[1], { primary: true }],
        ['Flujo base (Wb)', fm(phiBase), 'Wb'],
        ['Balance total $\\Phi_{\\text{base}} + \\Phi_{\\text{curva}}$', `${fNet[0]} ${fNet[1]} (${fm(relRes)} %)`],
        ['Valor teórico $\\oint_S \\vec{B}\\cdot d\\vec{A}$', '0', 'Wb'],
        ['Carga magnética $q_m$', '0 (∇·B = 0)']
      ]);
      return;
    }

    const fOut = formatFlux(phiOut);
    const fIn = formatFlux(Math.abs(phiIn));
    const fNet = formatFlux(phiNetNum);
    const surfLabel = SF.surf === 'esfera' ? 'Esfera' : 'Caja';
    const srcLabel = SF.source === 'dipolo' ? 'Imán N–S' : SF.source === 'espira' ? 'Espira' : 'B uniforme';

    ro([
      ['Flujo saliente $\\Phi_{\\text{sal}}$', '+' + fOut[0], fOut[1], { primary: true }],
      ['Flujo entrante $\\Phi_{\\text{ent}}$', '−' + fIn[0], fIn[1], { primary: true }],
      ['Balance numérico', `${fNet[0]} ${fNet[1]} (${fm(relRes)} %)`],
      ['Valor teórico $\\oint_S \\vec{B}\\cdot d\\vec{A}$', '0', 'Wb'],
      ['Superficie $S$', `${surfLabel} · ${srcLabel}`],
      ['Carga magnética $q_m$', '0 (∇·B = 0)']
    ]);
  }

  Sim.registerModule({
    id: 'ley-gauss',
    title: '7 · Ley de Gauss del magnetismo',
    group: gF,
    canPause: false,
    cameraPos: [14.5, 10.5, 21.5],
    state: SF,
    getLive() {
      return liveGauss;
    },
    getDragTarget() {
      if (!gaussHandle || SF.source === 'cubo_cara') return null;
      return {
        object: gaussHandle,
        hint: 'Arrastra la superficie S en el plano XY',
        getPos: () => V(SF.gx, SF.gy, 0),
        setPos: (x, y) => {
          SF.gx = x;
          SF.gy = y;
          onF();
        },
        bounds: { minX: -7, maxX: 7, minY: -7, maxY: 7, step: 0.5 }
      };
    },
    getPlotData() {
      const c = Sim.scene.getPalette().css;
      const peak = Math.max(Math.abs(liveGauss.phiOut), Math.abs(liveGauss.phiIn), 1e-12);
      const scale = peak >= 0.01 ? 1 : peak >= 1e-4 ? 1e3 : 1e6;
      const unit = peak >= 0.01 ? 'Wb' : peak >= 1e-4 ? 'mWb' : 'μWb';
      const outU = liveGauss.phiOut * scale;
      const inU = liveGauss.phiIn * scale;
      const netU = liveGauss.phiNet * scale;
      return {
        kind: 'balance',
        title: 'Balance de flujo en superficie S',
        unit,
        bars: [
          { label: SF.surf === 'semiesfera' ? 'Φ curva' : SF.source === 'cubo_cara' ? 'Φ cara 1' : 'Φ saliente', val: outU, color: c.B, text: '+' + fm(outU) },
          { label: SF.surf === 'semiesfera' ? 'Φ base' : SF.source === 'cubo_cara' ? 'Φ otras 5' : 'Φ entrante', val: inU, color: c.F, text: '−' + fm(Math.abs(inU)) },
          { label: 'Φ neto', val: netU, color: c.v, text: fm(netU) }
        ]
      };
    },
    theory:
      '<p>Las líneas de campo magnético son curvas cerradas sin principio ni fin. Por ello, el flujo magnético neto a través de cualquier superficie cerrada $S$ es idénticamente nulo, independientemente de su forma o dimensiones:</p>' +
      Sim.refs.eq('\\oint_S \\vec{B} \\cdot d\\vec{A} = 0 \\iff \\nabla \\cdot \\vec{B} = 0', [
        ['OS', '§16.1', '16.1'],
        ['FL', 'Vol. II, Cap. 13', '13'],
        ['MIT', 'Cap. 9', '9']
      ]) +
      '<p>Para una superficie cerrada dividida en regiones (como una semiesfera = cúpula + base plana, o un cubo = cara 1 + otras 5 caras), el flujo neto saliente por una parte debe compensarse exactamente con el flujo entrante por el resto.</p>',
    activate() {
      build(cfgF, SF, onF);
      onF();
    },
    reset() {
      onF();
    },
    onThemeChange() {
      rebuildRef();
      onF();
    }
  });
})();
