/* ===== Desarrollo analítico contextual por tema con citas abiertas verificadas por ecuación ===== */
(function () {
  const eq = (tex, cites) => (Sim.refs ? Sim.refs.eq(tex, cites) : `$$${tex}$$`);
  const cite = (id, loc, sec) => (Sim.refs ? Sim.refs.inline(id, loc, sec) : '');

  function fmTex(x) {
    if (x === 0 || !isFinite(x) || Math.abs(x) < 1e-30) return '0';
    const a = Math.abs(x);
    if (a >= 0.001 && a < 1e4) {
      return String(+x.toPrecision(4));
    }
    const exp = Math.floor(Math.log10(a));
    const mant = +(x / Math.pow(10, exp)).toPrecision(3);
    return `${mant}\\times 10^{${exp}}`;
  }

  function vecTex(v) {
    return `(${fmTex(v.x)}\\,\\hat{i} + ${fmTex(v.y)}\\,\\hat{j} + ${fmTex(v.z)}\\,\\hat{k})`;
  }

  /* Tema 1: producto vectorial, Lorentz 3D, problema inverso, imán/corte y dipolo terrestre */
  function buildTema1(S, mod) {
    const live = mod.getLive ? mod.getLive() : {};

    if (S.modo === 'iman') {
      const bxMt = live.bLocal ? live.bLocal.x * 1e3 : 0;
      const byMt = live.bLocal ? live.bLocal.y * 1e3 : 0;
      const bMagMt = live.bMag ? live.bMag * 1e3 : 0;
      const angDeg = live.angDeg || 0;
      const rCm = Math.hypot(S.px, S.py);

      return `
        <p>La brújula se encuentra en $(x, y) = (${S.px}\\text{ cm},\\, ${S.py}\\text{ cm})$, a distancia $r = ${fmTex(rCm)}\\text{ cm}$ del centro del ${S.cortar === 'cortado' ? 'par de imanes resultantes tras cortar el imán original en dos' : 'imán de barra orientado sobre el eje $Y$'}.</p>
        ${eq(`\\vec{B}(x,y) = (${fmTex(bxMt)}\\,\\hat{i} + ${fmTex(byMt)}\\,\\hat{j})\\text{ mT}, \\qquad |\\vec{B}| = ${fmTex(bMagMt)}\\text{ mT}`, [
          ['OS', '§11.1–11.2', '11.1,11.2'],
          ['MIT', 'Cap. 8', '8']
        ])}
        ${eq(`\\alpha = \\operatorname{atan2}(B_y, B_x) = ${angDeg}^\\circ`, [['OS', '§11.2', '11.2']])}
        <ul class="analysis-list">
          <li><b>Línea de campo:</b> curva cuya tangente en cada punto indica la dirección y sentido de $\\vec{B}$ (de N a S fuera del imán, de S a N por dentro).</li>
          <li><b>Densidad de líneas:</b> mayor número de líneas por unidad de área perpendicular implica mayor intensidad $|\\vec{B}|$.</li>
          <li><b>Por qué no se cruzan:</b> si dos líneas se cortaran, $\\vec{B}$ tendría dos direcciones distintas en el mismo punto, lo cual es físicamente imposible.</li>
          <li><b>Al cortar el imán en dos:</b> ${S.cortar === 'cortado' ? 'se observa directamente en escena que' : 'si se divide por la mitad,'} aparecen <b>dos nuevos dipolos N–S completos</b>; nunca se obtiene un polo norte o sur aislado ($\\nabla\\cdot\\vec{B}=0$).</li>
        </ul>
      `;
    }

    if (S.modo === 'tierra') {
      const e = live.earth || { bMag: 31e-6, dipDeg: 0 };
      return `
        <p>En la latitud geográfica $\\phi = ${S.lat}^\\circ$ con eje dipolar inclinado $${S.tilt}^\\circ$, la aguja de la brújula (polo Norte rojo) experimenta un par $\\vec{\\tau} = \\vec{\\mu}\\times\\vec{B}$ que la alinea tangente al campo geomagnético local:</p>
        ${eq(`|\\vec{B}(\\phi)| = ${fmTex(e.bMag * 1e6)}\\text{ }\\mu\\text{T}, \\qquad I = ${e.dipDeg.toFixed(1)}^\\circ`, [
          ['OS', '§11.1', '11.1'],
          ['MIT', 'Cap. 8', '8']
        ])}
        <ul class="analysis-list">
          <li><b>Orientación norte–sur:</b> el extremo norte de la aguja es atraído hacia el <b>polo Sur magnético</b>, ubicado cerca del <b>polo Norte geográfico</b> (y el Norte magnético está cerca del Sur geográfico).</li>
          <li><b>Polos geográficos vs. magnéticos:</b> los polos geográficos definen el eje de rotación terrestre; los polos magnéticos están desplazados ($\\sim 11.5^\\circ$ en el modelo dipolar) y derivan lentamente con el tiempo.</li>
          <li><b>Limitaciones del modelo de dipolo:</b> el campo real presenta declinación e inclinación variables, anomalías locales de la corteza, componentes multipolares, compresión/cola por el viento solar (magnetosfera) e inversiones geomagnéticas a escala geológica.</li>
        </ul>
      `;
    }

    if (S.modo === 'vec3d' && live.vec3d) {
      const d = live.vec3d;
      return `
        <p>Con $q = ${fmTex(S.q3)}\\text{ C}$ y $m = ${fmTex(S.m3)}\\text{ kg}$, evaluando el producto vectorial exacto $\\vec{v}\\times\\vec{B}$ en componentes cartesianas:</p>
        ${eq(`\\vec{F} = q\\,(\\vec{v}\\times\\vec{B}) = ${vecTex(d.fVec)}\\text{ N}, \\qquad |\\vec{F}| = ${fmTex(d.fMag)}\\text{ N}`, [
          ['OS', '§11.2', '11.2'],
          ['FL', 'Vol. II, Cap. 13', '13']
        ])}
        ${eq(`\\vec{a} = \\frac{\\vec{F}}{m} = ${vecTex(d.aVec)}\\text{ m/s}^2, \\qquad |\\vec{a}| = ${fmTex(d.aMag)}\\text{ m/s}^2`, [
          ['OS', '§11.2', '11.2']
        ])}
        ${eq(`\\vec{F}\\cdot\\vec{v} = ${Math.abs(d.fDotV) < 1e-12 * Math.max(1, d.fMag * d.vMag) ? '0' : fmTex(d.fDotV)}\\text{ N}\\cdot\\text{m/s}, \\qquad \\theta(\\vec{v},\\vec{B}) = ${d.thDeg.toFixed(2)}^\\circ`, [
          ['MIT', 'Cap. 8', '8']
        ])}
        <p>Para magnitudes fijas $|\\vec{v}| = ${fmTex(d.vMag)}\\text{ m/s}$ y $|\\vec{B}| = ${fmTex(d.bMag)}\\text{ T}$, la aceleración varía como $a(\\theta) = a_{\\max}\\sin\\theta$ con $a_{\\max} = ${fmTex(d.aMax)}\\text{ m/s}^2$ ($\\theta=90^\\circ$) y $a_{\\min} = 0$ ($\\theta=0^\\circ, 180^\\circ$). Para $a = ${S.aRatio.toFixed(2)}\\,a_{\\max}$:</p>
        ${eq(`\\theta_1 = \\arcsin(${S.aRatio.toFixed(2)}) = ${d.ang1.toFixed(2)}^\\circ, \\qquad \\theta_2 = 180^\\circ - \\theta_1 = ${d.ang2.toFixed(2)}^\\circ`, [
          ['OS', '§11.2', '11.2']
        ])}
      `;
    }

    if (S.modo === 'inverso' && live.inv) {
      const iv = live.inv;
      if (iv.mode === 'hallar_B') {
        return `
          <p>Al invertir $\\vec{F} = q(\\vec{v}\\times\\vec{B})$ con $q = ${fmTex(iv.q)}\\text{ C}$, cualquier componente de $\\vec{B}$ paralela a $\\vec{v}$ cumple $\\vec{v}\\times\\vec{B}_\\parallel = \\vec{0}$ y queda <b>indeterminada</b> (${iv.freeLabel}). La componente perpendicular única es:</p>
          ${eq(`\\vec{B}_\\perp = \\frac{\\vec{F}\\times\\vec{v}}{q\\,|\\vec{v}|^2} = ${vecTex(iv.bPerp)}\\text{ T}`, [
            ['OS', '§11.2', '11.2'],
            ['MIT', 'Cap. 8', '8']
          ])}
          ${eq(`\\vec{B}\\cdot\\vec{F} = 0 \\implies \\angle(\\vec{B},\\vec{F}) = 90^\\circ`, [['OS', '§11.2', '11.2']])}
          <div class="analysis-note">Familia completa de soluciones: $\\vec{B} = \\text{${iv.bText}}\\text{ T}$.</div>
        `;
      }
      if (iv.mode === 'hallar_v') {
        return `
          <p>Al invertir $\\vec{F} = q(\\vec{v}\\times\\vec{B})$ con $q = ${fmTex(iv.q)}\\text{ C}$, cualquier componente de $\\vec{v}$ paralela a $\\vec{B}$ no produce fuerza magnética y queda <b>indeterminada</b> (${iv.freeLabel}). La componente perpendicular única es:</p>
          ${eq(`\\vec{v}_\\perp = \\frac{\\vec{B}\\times\\vec{F}}{q\\,|\\vec{B}|^2} = ${vecTex(iv.vPerp)}\\text{ m/s}`, [
            ['OS', '§11.2', '11.2'],
            ['MIT', 'Cap. 8', '8']
          ])}
          ${eq(`\\vec{v}\\cdot\\vec{F} = 0 \\implies \\angle(\\vec{v},\\vec{F}) = 90^\\circ`, [['OS', '§11.2', '11.2']])}
          <div class="analysis-note">Familia completa de soluciones: $\\vec{v} = \\text{${iv.vText}}\\text{ m/s}$.</div>
        `;
      }
      return `
        <p>Con dos velocidades no colineales $\\vec{v}_1$ y $\\vec{v}_2$ en el mismo campo uniforme, las dos ecuaciones vectoriales $\\vec{F}_1 = q_1(\\vec{v}_1\\times\\vec{B})$ y $\\vec{F}_2 = q_2(\\vec{v}_2\\times\\vec{B})$ determinan de forma <b>única</b> las tres componentes de $\\vec{B}$:</p>
        ${
          iv.bSol
            ? eq(`\\vec{B} = ${vecTex(iv.bSol)}\\text{ T}, \\qquad |\\vec{B}| = ${fmTex(iv.bSol.length())}\\text{ T}`, [
                ['OS', '§11.2', '11.2'],
                ['MIT', 'Cap. 8', '8']
              ]) +
              `<p>Evaluando sobre la partícula de prueba 3 ($q_3 = ${fmTex(S.invQ3)}\\text{ C}$):</p>` +
              eq(`\\vec{F}_3 = q_3\\,(\\vec{v}_3\\times\\vec{B}) = ${vecTex(iv.f3)}\\text{ N}, \\qquad |\\vec{F}_3| = ${fmTex(iv.f3.length())}\\text{ N}`, [
                ['OS', '§11.2', '11.2']
              ])
            : `<p>Las velocidades $\\vec{v}_1$ y $\\vec{v}_2$ son colineales (o nulas): el sistema no fija una solución única para $\\vec{B}$.</p>`
        }
      `;
    }

    const qSign = S.signo === 'pos' ? 1 : -1;
    const absQ = S.q * 1e-6;
    const v = S.v;
    const B = S.B * 1e-3;
    const thRad = (S.th * Math.PI) / 180;
    const sTh = Math.abs(Math.sin(thRad)) < 1e-12 ? 0 : Math.sin(thRad);
    const vxb = v * B * sTh;
    const FB = absQ * vxb;

    return `
      <p>Con $\\vec{B} = ${fmTex(S.B)}\\text{ mT}\\,\\hat{j}$ y velocidad $v = ${fmTex(v)}\\text{ m/s}$ inclinada $\\theta = ${S.th}^\\circ$ en el plano $XY$:</p>
      ${eq(`|\\vec{v}\\times\\vec{B}| = v\\,B\\,\\sin\\theta = (${fmTex(v)})\\,(${fmTex(B)})\\,(${sTh.toFixed(4)}) = ${fmTex(vxb)}\\text{ V/m}`, [
        ['OS', '§11.2', '11.2'],
        ['MIT', 'Cap. 8', '8']
      ])}
      ${eq(`|\\vec{F}_B| = |q|\\,|\\vec{v}\\times\\vec{B}| = (${fmTex(absQ)}\\text{ C})\\,(${fmTex(vxb)}\\text{ V/m}) = ${fmTex(FB)}\\text{ N}`, [
        ['FL', 'Vol. II, Cap. 13', '13'],
        ['SI', 'Definición SI']
      ])}
      <table class="calc-table">
        <thead><tr><th>Magnitud</th><th>Valor</th></tr></thead>
        <tbody>
          <tr><td>Factor geométrico $\\sin(${S.th}^\\circ)$</td><td>${sTh.toFixed(4)}</td></tr>
          <tr><td>Ortogonalidad $\\vec{F}_B\\cdot\\vec{v}$</td><td>$0$ (no altera la rapidez)</td></tr>
          <tr><td>Sentido de $\\vec{F}_B$</td><td>${sTh < 1e-3 ? 'F = 0' : qSign > 0 ? '+Z (q > 0)' : '−Z (q < 0)'}</td></tr>
        </tbody>
      </table>
    `;
  }

  /* Tema 2: contraste entre Biot-Savart discreto y solución analítica */
  function buildTema2(S, mod) {
    const xm = S.px * 1e-2;
    const ym = S.py * 1e-2;
    const rm = Math.hypot(xm, ym);
    const Rm = S.R * 1e-2;
    const Lm = S.L * 1e-2;
    const qvEq = S.I * 0.01;
    const live = mod.getLive ? mod.getLive() : { bMag: 0, bAna: null, errRel: null };

    let derivation = '';
    let note = '';

    if (S.geo === 'hilo') {
      const dm = Math.abs(xm);
      derivation =
        dm > 0.003
          ? `<p>A una distancia perpendicular $d = |x| = ${fmTex(dm)}\\text{ m}$ del conductor largo sobre el eje $Y$:</p>` +
            eq(`B = \\frac{\\mu_0\\,I}{2\\pi\\,d} = \\frac{(2\\times 10^{-7})\\,(${S.I})}{${fmTex(dm)}} = ${fmTex(((MU0 * S.I) / (2 * Math.PI * dm)) * 1e6)}\\text{ }\\mu\\text{T}`, [
              ['OS', '§12.2', '12.2'],
              ['FL', 'Vol. II, Cap. 13', '13'],
              ['MIT', 'Cap. 9', '9']
            ])
          : `<p>La sonda coincide con el eje del conductor ($d = 0$), donde la aproximación de hilo filiforme diverge.</p>`;
      note = 'El simulador discretiza un conductor finito de 240 cm; el pequeño residuo respecto a la fórmula de hilo infinito refleja los extremos del tramo.';
    } else if (S.geo === 'espira') {
      const r2y2 = Rm * Rm + ym * ym;
      derivation =
        Math.abs(S.px) < 0.05
          ? `<p>Sobre el eje de simetría ($x = 0$) a altura $y = ${fmTex(ym)}\\text{ m}$ de la espira de radio $R = ${fmTex(Rm)}\\text{ m}$:</p>` +
            eq(`B_y(y) = \\frac{\\mu_0\\,I\\,R^2}{2\\,(R^2 + y^2)^{3/2}} = \\frac{(4\\pi\\times 10^{-7})\\,(${S.I})\\,(${fmTex(Rm * Rm)})}{2\\,(${fmTex(r2y2)})^{3/2}} = ${fmTex((live.bAna || 0) * 1e6)}\\text{ }\\mu\\text{T}`, [
              ['OS', '§12.4', '12.4'],
              ['FL', 'Vol. II, Cap. 14', '14'],
              ['MIT', 'Cap. 9', '9']
            ])
          : `<p>Fuera del eje ($x = ${S.px}\\text{ cm} \\neq 0$) la integral de Biot-Savart involucra integrales elípticas; sitúa $x = 0\\text{ cm}$ para contrastar con la expresión axial cerrada.</p>`;
      note = `En el centro de la espira ($y = 0$), el campo alcanza su máximo $B_0 = \\mu_0 I / (2R)$ ${cite('OS', '§12.4', '12.4')}.`;
    } else if (S.geo === 'helmholtz') {
      const lp = (yy) => (MU0 * S.I * Rm * Rm) / (2 * Math.pow(Rm * Rm + yy * yy, 1.5));
      const b1 = lp(ym - Rm / 2);
      const b2 = lp(ym + Rm / 2);
      derivation =
        Math.abs(S.px) < 0.05
          ? `<p>Por superposición de las dos espiras situadas en $y = \\pm R/2$ ($R = ${S.R}\\text{ cm}$):</p>` +
            eq(`B_y = B_1 + B_2 = ${fmTex(b1 * 1e6)} + ${fmTex(b2 * 1e6)} = ${fmTex((b1 + b2) * 1e6)}\\text{ }\\mu\\text{T}`, [
              ['OS', '§12.4', '12.4'],
              ['MIT', 'Cap. 9', '9']
            ])
          : `<p>Desplaza la sonda a $x = 0\\text{ cm}$ para evaluar la superposición analítica sobre el eje de las bobinas.</p>`;
      note = 'Separar las bobinas una distancia igual a su radio anula la primera y segunda derivada de $B_y(y)$ en el origen, generando una región central casi uniforme.';
    } else if (S.geo === 'solenoide') {
      const nDens = S.N / Lm;
      const bInf = MU0 * nDens * S.I;
      derivation =
        `<p>Con $N = ${S.N}$ espiras en $L = ${S.L}\\text{ cm}$, la densidad lineal es $n = N/L = ${fmTex(nDens)}\\text{ m}^{-1}$:</p>` +
        eq(`B_{\\text{ideal}} = \\mu_0\\,n\\,I = (4\\pi\\times 10^{-7})\\,(${fmTex(nDens)})\\,(${S.I}) = ${fmTex(bInf * 1e6)}\\text{ }\\mu\\text{T}`, [
          ['OS', '§12.6', '12.6'],
          ['FL', 'Vol. II, Cap. 14', '14'],
          ['MIT', 'Cap. 9', '9']
        ]);
      note = `La fórmula $\\mu_0 n I$ supone un solenoide largo ($L \\gg R$) ${cite('OS', '§12.6', '12.6')}.`;
    } else if (S.geo === 'carga_mov') {
      const sinTh = rm > 1e-4 ? Math.abs(xm) / rm : 0;
      derivation =
        `<p>Una carga puntual con momento de corriente equivalente $q\\vec{v} = ${fmTex(qvEq)}\\text{ C}\\cdot\\text{m/s}\\,\\hat{j}$ produce en $(${S.px}, ${S.py}, 0)\\text{ cm}$:</p>` +
        eq(`|\\vec{B}_q| = \\frac{\\mu_0}{4\\pi}\\,\\frac{q\\,v\\,\\sin\\theta}{r^2} = ${live.bAna != null ? fmTex(live.bAna * 1e6) + '\\text{ }\\mu\\text{T}' : '\\text{singularidad en } r = 0'}`, [
          ['OS', '§12.1', '12.1'],
          ['FL', 'Vol. II, Cap. 13', '13']
        ]);
      note = 'El campo se anula sobre la línea de movimiento ($x = 0$, $\\sin\\theta = 0$) y es máximo en el plano perpendicular ($y = 0$).';
    } else {
      const sinTh = rm > 1e-4 ? Math.abs(xm) / rm : 0;
      derivation =
        `<p>Para un elemento aislado $I\\,\\Delta\\vec{l}$ ($\\Delta l = 0.01\\text{ m}$) en el origen, evaluado a distancia $r = ${fmTex(rm)}\\text{ m}$:</p>` +
        eq(`|\\Delta\\vec{B}| = \\frac{\\mu_0}{4\\pi}\\,\\frac{I\\,\\Delta l\\,\\sin\\theta}{r^2} = ${live.bAna != null ? fmTex(live.bAna * 1e6) + '\\text{ }\\mu\\text{T}' : '\\text{singularidad en } r = 0'}`, [
          ['OS', '§12.1', '12.1'],
          ['MIT', 'Cap. 9', '9']
        ]);
      note = 'Un elemento diferencial aislado no existe físicamente por conservación de la carga, pero constituye la base de superposición para cualquier circuito cerrado.';
    }

    return `
      ${derivation}
      <table class="calc-table">
        <thead><tr><th>Comparación en sonda</th><th>Valor</th></tr></thead>
        <tbody>
          <tr><td>Integración numérica $|\\vec{B}|$</td><td>${fmTex(live.bMag * 1e6)} μT</td></tr>
          <tr><td>Solución analítica</td><td>${live.bAna != null ? fmTex(live.bAna * 1e6) + ' μT' : 'Fuera de región válida'}</td></tr>
          <tr><td>Diferencia relativa</td><td>${live.errRel != null ? fmTex(live.errRel) + ' %' : '—'}</td></tr>
        </tbody>
      </table>
      <div class="analysis-note">${note}</div>
    `;
  }

  /* Tema 3: dos hilos paralelos o tramo recto en campo uniforme F = I(L × B) */
  function buildTema3(S) {
    if (S.modo === 'tramo_uniforme') {
      const thRad = (S.thu * Math.PI) / 180;
      const sTh = Math.abs(Math.sin(thRad)) < 1e-12 ? 0 : Math.sin(thRad);
      const Fmag = S.Iu * S.Lu * S.Bu * sTh;
      const sI = S.sentidoI === 'pos' ? 1 : -1;

      return `
        <h3>1. Obtención desde cargas móviles</h3>
        <p>Un tramo recto de sección $A$ y longitud $L$ contiene $N = n A L$ portadores con carga $q$ y velocidad de arrastre $\\vec{v}_d$. Como $I = n |q| v_d A$ y $\\vec{L}$ apunta en el sentido de la corriente convencional:</p>
        ${eq(`\\vec{F} = N q\\,(\\vec{v}_d\\times\\vec{B}) = (n A L) q\\,(\\vec{v}_d\\times\\vec{B}) = I\\,(\\vec{L}\\times\\vec{B})`, [
          ['OS', '§11.4–11.5', '11.5'],
          ['MIT', 'Cap. 8', '8']
        ])}
        <h3>2. Cálculo con parámetros actuales</h3>
        ${eq(`|\\vec{F}| = I\\,L\\,B\\,\\sin\\theta = (${fmTex(S.Iu)})\\,(${fmTex(S.Lu)})\\,(${fmTex(S.Bu)})\\,\\sin(${S.thu}^\\circ) = ${fmTex(Fmag)}\\text{ N}`, [
          ['OS', '§11.5', '11.5'],
          ['FL', 'Vol. II, Cap. 13', '13']
        ])}
        <div class="analysis-note"><b>Sentido absoluto de $\\vec{F}$:</b> conocer solo $I, L, B$ y el ángulo $\\theta$ únicamente fija la magnitud. Para determinar el sentido absoluto en 3D es imprescindible especificar la <b>dirección y sentido de la corriente ($\\vec{L}$)</b> y la <b>dirección y sentido de $\\vec{B}$</b> en un sistema de referencia (${sI > 0 ? 'con $+\\vec{L}$ resulta $+Z$' : 'al invertir a $-\\vec{L}$ la fuerza se invierte a $-Z$'}).</div>
      `;
    }

    const dm = S.d * 1e-2;
    const dlm = S.dl * 1e-2;
    const B1 = (MU0 * S.I1) / (2 * Math.PI * dm);
    const FperL = (MU0 * S.I1 * S.I2) / (2 * Math.PI * dm);
    const dF = FperL * dlm;
    const mismo = S.dir === 'mismo';

    return `
      <h3>1. Campo del primer conductor sobre el segundo</h3>
      <p>El hilo 1 ($I_1 = ${S.I1}\\text{ A}$ en $+Y$) genera a la distancia $d = ${fmTex(dm)}\\text{ m}$ un campo magnético dirigido en $-Z$:</p>
      ${eq(`B_1 = \\frac{\\mu_0\\,I_1}{2\\pi\\,d} = \\frac{(2\\times 10^{-7})\\,(${S.I1})}{${fmTex(dm)}} = ${fmTex(B1 * 1e6)}\\text{ }\\mu\\text{T}`, [
        ['OS', '§12.2', '12.2'],
        ['MIT', 'Cap. 9', '9']
      ])}
      <h3>2. Fuerza de Laplace sobre el segmento $\\Delta l = ${S.dl}\\text{ cm}$</h3>
      ${eq(`\\frac{F}{L} = I_2\\,B_1 = \\frac{\\mu_0\\,I_1\\,I_2}{2\\pi\\,d} = ${fmTex(FperL * 1e6)}\\text{ }\\mu\\text{N/m}`, [
        ['OS', '§12.3', '12.3'],
        ['FL', 'Vol. II, Cap. 13', '13']
      ])}
      ${eq(`\\Delta F = \\left(\\frac{F}{L}\\right)\\Delta l = (${fmTex(FperL)}\\text{ N/m})\\,(${fmTex(dlm)}\\text{ m}) = ${fmTex(dF * 1e6)}\\text{ }\\mu\\text{N}`, [
        ['OS', '§12.3', '12.3'],
        ['MIT', 'Cap. 9', '9']
      ])}
      <div class="analysis-note">${
        mismo
          ? 'Como ambas corrientes circulan en $+Y$, $\\hat{j}\\times(-\\hat{k}) = -\\hat{i}$ sobre el conductor 2 y $+\\hat{i}$ sobre el conductor 1: atracción mutua.'
          : 'Con $I_2$ invertida ($-Y$), $(-\\hat{j})\\times(-\\hat{k}) = +\\hat{i}$ sobre el conductor 2 y $-\\hat{i}$ sobre el conductor 1: repulsión mutua.'
      }</div>
    `;
  }

  /* Tema 4: estado instantáneo del rotor magnético */
  function buildTema4(S, mod) {
    const live = mod.getLive ? mod.getLive() : { curTh: (S.th0 * Math.PI) / 180, deg: S.th0 };
    const thDeg = Number(live.deg.toFixed(1));
    const thRad = live.curTh;

    const Lm = S.L * 1e-2;
    const Rm = Lm / 2;
    const A = S.shape === 'rect' ? Lm * Lm : Math.PI * Rm * Rm;
    const B = S.B * 1e-3;
    const mu = S.N * S.I * A;
    const sTh = Math.abs(Math.sin(thRad)) < 1e-12 ? 0 : Math.abs(Math.sin(thRad));
    const cTh = Math.abs(Math.cos(thRad)) < 1e-12 ? 0 : Math.cos(thRad);
    const tau = mu * B * sTh;
    const U = -mu * B * cTh;

    const eqState =
      Math.abs(thDeg) < 3
        ? 'Cerca del equilibrio estable ($\\theta = 0^\\circ$, mínimo de $U$).'
        : Math.abs(Math.abs(thDeg) - 180) < 5
          ? 'Cerca del equilibrio inestable ($\\theta = \\pm 180^\\circ$, máximo de $U$).'
          : 'El torque restaurador tiende a reducir $|\\theta|$ hacia $0^\\circ$.';

    return `
      <p>La espira (${S.shape === 'rect' ? `cuadrada de lado $L = ${S.L}\\text{ cm}$` : `circular de diámetro $L = ${S.L}\\text{ cm}$`}, $N = ${S.N}$) tiene área $A = ${fmTex(A * 1e4)}\\text{ cm}^2$ y momento dipolar:</p>
      ${eq(`|\\vec{\\mu}| = N\\,I\\,A = (${S.N})\\,(${S.I})\\,(${fmTex(A)}) = ${fmTex(mu)}\\text{ A}\\cdot\\text{m}^2`, [
        ['OS', '§11.5', '11.5'],
        ['MIT', 'Cap. 8', '8']
      ])}
      <p>En la orientación actual $\\theta = ${thDeg}^\\circ$ respecto a $\\vec{B} = ${S.B}\\text{ mT}\\,\\hat{i}$:</p>
      ${eq(`|\\vec{\\tau}| = \\mu\\,B\\,|\\sin\\theta| = ${fmTex(tau)}\\text{ N}\\cdot\\text{m}, \\qquad U = -\\mu\\,B\\,\\cos\\theta = ${fmTex(U)}\\text{ J}`, [
        ['OS', '§11.5', '11.5'],
        ['FL', 'Vol. II, Cap. 15', '15']
      ])}
      <div class="analysis-note">${eqState} Cada brazo vertical soporta $${fmTex(S.N * S.I * Lm * B)}\\text{ N}$, anulándose en traslación ($\\sum\\vec{F}=\\vec{0}$).</div>
    `;
  }

  /* Tema 5: régimen dinámico de Lorentz, 4 partículas, caja finita e inverso por arco */
  function buildTema5(S, mod) {
    const live = mod.getLive ? mod.getLive() : {};

    if (S.preset === 'cuatro_part') {
      const m = P.p[1];
      const q = P.p[0];
      const B = Math.max(1e-4, S.B * 1e-3);
      const v = S.v * 1e6;
      const r1 = (m * v) / (q * B);
      return `
        <p>Con igual masa $m$ y campo uniforme $\\vec{B}$ hacia dentro de la hoja ($-\\hat{k}$), el radio ciclotrónico satisface $r = m v / (|q| B)$:</p>
        <table class="calc-table">
          <thead><tr><th>Partícula</th><th>Radio</th><th>Trayectoria</th></tr></thead>
          <tbody>
            <tr><td>$+q,\\, v$</td><td>$r_1 = ${fmTex(r1)}\\text{ m}$</td><td>Curva en sentido antihorario</td></tr>
            <tr><td>$+q,\\, 2v$</td><td>$r_2 = 2r_1 = ${fmTex(2 * r1)}\\text{ m}$</td><td>Mismo sentido, doble radio</td></tr>
            <tr><td>$-q,\\, v$</td><td>$r_3 = r_1 = ${fmTex(r1)}\\text{ m}$</td><td>Igual radio, curvatura opuesta (horaria)</td></tr>
            <tr><td>Neutra ($q=0$)</td><td>$r_4 = \\infty$</td><td>Línea recta sin desviación ($\\vec{F}=\\vec{0}$)</td></tr>
          </tbody>
        </table>
      `;
    }

    if (S.preset === 'inverso_arco' && live.arc) {
      const a = live.arc;
      const phiDeg = S.arcAng;
      const rExpr =
        S.arcTipo === 'diametro'
          ? `r = \\frac{D}{2} = \\frac{${fmTex(S.arcDim * 1e-2)}}{2} = ${fmTex(a.r)}\\text{ m}`
          : `r = \\frac{s}{\\Delta\\varphi} = \\frac{${fmTex(S.arcDim * 1e-2)}}{${fmTex(a.phiRad)}} = ${fmTex(a.r)}\\text{ m}`;
      const senseTxt = a.bzSign > 0 ? 'fuera de la hoja ($+\\hat{k}$, $\\odot$)' : 'hacia dentro de la hoja ($-\\hat{k}$, $\\otimes$)';
      return `
        <p>A partir de la geometría del arco (giro $\\Delta\\varphi = ${phiDeg}^\\circ = ${fmTex(a.phiRad)}\\text{ rad}$), despejamos el radio $r$, la magnitud del campo magnético $|\\vec{B}|$ y el tiempo de tránsito $t$:</p>
        ${eq(rExpr, [['OS', '§11.3', '11.3']])}
        ${eq(`|\\vec{B}| = \\frac{m\\,v_0}{|q|\\,r} = ${fmTex(a.Bmag)}\\text{ T} = ${fmTex(a.Bmag * 1e3)}\\text{ mT}`, [
          ['OS', '§11.3', '11.3'],
          ['MIT', 'Cap. 8', '8']
        ])}
        ${eq(`t = \\frac{s}{v_0} = \\frac{r\\,\\Delta\\varphi}{v_0} = ${fmTex(a.tArc)}\\text{ s}`, [['OS', '§11.3', '11.3']])}
        <div class="analysis-note">Por la regla de la mano derecha sobre $\\vec{F} = q(\\vec{v}\\times\\vec{B})$, para una entrada vertical hacia arriba ($+\\hat{j}$) que se desvía hacia la ${S.arcSentido}, el campo perpendicular apunta <b>${senseTxt}</b>.</div>
      `;
    }

    const [q, m] = S.part === 'custom' ? [S.qCustom, Math.max(1e-35, Math.abs(S.mCustom))] : P[S.part] || P.e;
    const absQ = Math.abs(q);
    const v0 = S.v * 1e6;
    const thRad = (S.th * Math.PI) / 180;
    const sTh = Math.abs(Math.sin(thRad)) < 1e-12 ? 0 : Math.sin(thRad);
    const cTh = Math.abs(Math.cos(thRad)) < 1e-12 ? 0 : Math.cos(thRad);
    const vp = v0 * sTh;
    const vl = v0 * cTh;
    const B = S.B * 1e-3;
    const E = S.E * 1e3;
    const hasCyclo = absQ > 1e-30 && B > 1e-12;
    const r = hasCyclo ? (m * vp) / (absQ * B) : Infinity;
    const T = hasCyclo ? (2 * Math.PI * m) / (absQ * B) : Infinity;
    const pitch = isFinite(T) ? vl * T : Infinity;
    const vd = B > 1e-12 ? E / B : Infinity;
    const EkeV = (0.5 * m * v0 * v0) / E_;

    const regimeNotes = {
      ciclotron: 'Con $E = 0$ y $\\theta = 90^\\circ$, la fuerza magnética es estrictamente centrípeta ($|q|vB = mv^2/r \\implies r = mv/(|q|B)$) y no realiza trabajo ($W = \\int \\vec{F}\\cdot d\\vec{r} = 0$), manteniendo constante la rapidez.',
      helice: 'La velocidad se separa en una rotación circular gobernada por $v_\\perp$ y una traslación uniforme $v_\\parallel$ a lo largo de $+Y$: contraejemplo directo de que $\\vec{F}\\perp\\vec{B}$ no implica trayectoria perpendicular a $\\vec{B}$.',
      selector: 'Ajustando $v_0 = E/B$, la fuerza eléctrica $q\\vec{E}$ cancela exactamente a $q(\\vec{v}\\times\\vec{B})$ y la partícula atraviesa a velocidad constante.',
      espectrometro: 'Para igual rapidez y campo, el radio crece linealmente con $m/|q|$: la partícula $\\alpha$ ($4m_p, +2e$) tiene el doble de $m/|q|$ y describe el doble de radio que el protón.',
      deriva: 'Al diferir $v_0$ de $E/B$, el campo eléctrico varía la rapidez en cada tramo cambiando el radio instantáneo y originando una trayectoria cicloidal.',
      caja_finita: 'Una partícula que entra desde el exterior a una región cúbica con $\\vec{B}$ uniforme <b>no puede permanecer indefinidamente adentro</b>: su proyección perpendicular describe un arco circular que vuelve a cruzar una frontera, y si $v_\\parallel \\neq 0$ escapa además por una cara paralela al campo.',
      libre: 'Movimiento general bajo campos $\\vec{E}$ y $\\vec{B}$ uniformes. Si $\\vec{v} = \\text{cte}$ y $\\vec{B}=\\vec{0}$, necesariamente $\\vec{E}=\\vec{0}$; pero si $\\vec{E}=\\vec{0}$, $\\vec{B}$ no tiene por qué ser nulo (basta $\\vec{v}\\parallel\\vec{B}$).'
    };

    return `
      <p>${regimeNotes[S.preset] || regimeNotes.libre}</p>
      ${
        S.dV > 0 && absQ > 1e-30
          ? `<p>Acelerada desde el reposo por $\\Delta V = ${fmTex(S.dV)}\\text{ V}$:</p>` +
            eq(`\\frac{1}{2}m v_0^2 = |q|\\Delta V \\implies v_0 = \\sqrt{\\frac{2|q|\\Delta V}{m}} = ${fmTex(v0)}\\text{ m/s}`, [
              ['OS', '§11.3', '11.3']
            ])
          : ''
      }
      <table class="calc-table">
        <thead><tr><th>Parámetro orbital</th><th>Valor</th></tr></thead>
        <tbody>
          <tr><td>Velocidad perpendicular $v_\\perp$</td><td>${fmTex(vp)} m/s</td></tr>
          <tr><td>Velocidad paralela $v_\\parallel$</td><td>${fmTex(vl)} m/s</td></tr>
          <tr><td>Radio de Larmor $r$</td><td>${isFinite(r) ? fmTex(r) + ' m' : '∞ (rectilínea)'}</td></tr>
          <tr><td>Periodo ciclotrónico $T$</td><td>${isFinite(T) ? fmTex(T) + ' s' : '∞'}</td></tr>
          <tr><td>Paso de hélice $p = v_\\parallel T$</td><td>${isFinite(pitch) ? fmTex(pitch) + ' m' : '—'}</td></tr>
          <tr><td>Energía cinética inicial $E_k$</td><td>${fmTex(EkeV)} eV</td></tr>
        </tbody>
      </table>
      ${
        hasCyclo
          ? eq(`|q|\\,v_\\perp\\,B = \\frac{m\\,v_\\perp^2}{r} \\implies r = \\frac{m\\,v_\\perp}{|q|\\,B} = ${fmTex(r)}\\text{ m}, \\qquad T = \\frac{2\\pi\\,m}{|q|\\,B} = ${fmTex(T)}\\text{ s}`, [
              ['OS', '§11.3', '11.3'],
              ['FL', 'Vol. II, Cap. 29', '29'],
              ['MIT', 'Cap. 8', '8']
            ])
          : `<div class="analysis-note">Con ${absQ < 1e-30 ? '$q = 0$' : '$B = 0$'}, la fuerza magnética es nula ($\\vec{F}_B = \\vec{0}$). ${E === 0 ? 'Al ser también $E = 0$, la partícula viaja a velocidad constante.' : 'Solo actúa la fuerza eléctrica $q\\vec{E}$.'}</div>`
      }
      ${
        E > 0 && B > 1e-12
          ? `<p>Con campo eléctrico $E = ${fmTex(E)}\\text{ V/m}$, la velocidad de selector o deriva transversal resulta:</p>` +
            eq(`v_d = \\frac{E}{B} = ${fmTex(vd)}\\text{ m/s}`, [
              ['OS', '§11.7', '11.7'],
              ['FL', 'Vol. II, Cap. 29', '29']
            ])
          : ''
      }
      <div class="analysis-note">La ecuación de movimiento se integra con el esquema simpléctico de Boris ${cite('QN', 'arXiv:1304.6020')}, empleando las constantes CODATA de ${cite('SI', 'CODATA')}.</div>
    `;
  }

  /* Tema 6: proyección geométrica del área y criterio de signo */
  function buildTema6(S, mod) {
    const live = mod.getLive ? mod.getLive() : { curTh: (S.th * Math.PI) / 180, deg: S.th };
    const thDeg = Number(live.deg.toFixed(1));
    const thRad = live.curTh;

    const A =
      live.A !== undefined
        ? live.A
        : S.shape === 'disco'
          ? Math.PI * Math.pow((S.L * 1e-2) / 2, 2)
          : S.shape === 'rect'
            ? S.L * 1e-2 * (S.H * 1e-2)
            : S.Ad;
    const B = S.B * 1e-3;
    const cTh = Math.abs(Math.cos(thRad)) < 1e-12 ? 0 : Math.cos(thRad);
    const Aeff = A * cTh;
    const phi = B * Aeff;

    return `
      <p>Al inclinar la normal $\\hat{n}$ un ángulo $\\theta = ${thDeg}^\\circ$ respecto a $\\vec{B} = ${fmTex(B)}\\text{ T}\\,\\hat{i}$, el área geométrica $A = ${fmTex(A)}\\text{ m}^2$ ($${fmTex(A * 1e4)}\\text{ cm}^2$) proyecta una sección eficaz:</p>
      ${eq(`A_\\perp = A\\,\\cos\\theta = (${fmTex(A)}\\text{ m}^2)\\,(${cTh.toFixed(4)}) = ${fmTex(Aeff)}\\text{ m}^2`, [
        ['OS', '§13.1', '13.1'],
        ['MIT', 'Cap. 10', '10']
      ])}
      ${eq(`\\Phi_B = B\\,A\\,\\cos\\theta = (${fmTex(B)}\\text{ T})\\,(${fmTex(Aeff)}\\text{ m}^2) = ${fmTex(phi)}\\text{ Wb}`, [
        ['OS', '§13.1', '13.1'],
        ['MIT', 'Cap. 10', '10']
      ])}
      ${
        S.shape === 'area'
          ? `<p>Para multiplicar el flujo por un factor $${fmTex(S.kPhi)}$ sin cambiar $B$ ni $\\theta$, basta escalar el área en la misma proporción: $A' = ${fmTex(S.kPhi)}\\,A = ${fmTex(S.kPhi * A)}\\text{ m}^2$.</p>`
          : ''
      }
      <ul class="analysis-list">
        <li><b>$\\theta = 0^\\circ$ ($\\cos\\theta = 1$):</b> flujo positivo máximo ($\\Phi_{\\max} = BA$).</li>
        <li><b>$\\theta = \\pm 90^\\circ$ ($\\cos\\theta = 0$):</b> superficie paralela a $\\vec{B}$, flujo nulo.</li>
        <li><b>$|\\theta| > 90^\\circ$ ($\\cos\\theta < 0$):</b> las líneas entran por la cara $+\\hat{n}$ (flujo negativo).</li>
      </ul>
    `;
  }

  /* Tema 7: balance de flujo en superficie cerrada */
  function buildTema7(S, mod) {
    const Rgm = S.Rg * 1e-2;
    const live = mod.getLive ? mod.getLive() : { phiOut: 0, phiIn: 0, phiNet: 0 };

    if (S.source === 'cubo_cara') {
      const phi1 = S.phiCara;
      const phi5 = -phi1;
      return `
        <p>Por la ley de Gauss del magnetismo, el flujo total a través de las 6 caras del cubo cerrado es exactamente cero, sin importar la arista $a = 2R_g = ${fmTex(2 * S.Rg)}\\text{ cm}$:</p>
        ${eq(`\\Phi_{\\text{total}} = \\Phi_{\\text{cara 1}} + \\Phi_{\\text{otras 5}} = 0 \\implies \\Phi_{\\text{otras 5}} = -\\Phi_{\\text{cara 1}} = ${fmTex(phi5)}\\text{ Wb}`, [
          ['OS', '§16.1', '16.1'],
          ['FL', 'Vol. II, Cap. 13', '13']
        ])}
        <div class="analysis-note">No se necesitan las dimensiones del cubo porque $\\oint_S \\vec{B}\\cdot d\\vec{A} = 0$ es una ley topológica válida para cualquier volumen cerrado: todo el flujo que sale por una cara debe entrar por las cinco restantes.</div>
      `;
    }

    if (S.surf === 'semiesfera') {
      const baseAna = S.source === 'uniforme' ? -Math.PI * Rgm * Rgm * (S.B0 * 1e-3) : live.phiBase || 0;
      const curvaAna = S.source === 'uniforme' ? Math.PI * Rgm * Rgm * (S.B0 * 1e-3) : live.phiCurva || 0;
      return `
        <p>Para la semiesfera cerrada de radio $R = ${fmTex(S.Rg)}\\text{ cm}$ (${S.source === 'uniforme' ? `en campo uniforme $B_0 = ${fmTex(S.B0 * 1e-3)}\\text{ T}$ paralelo a su eje` : 'inmersa en el campo de la fuente'}):</p>
        ${eq(`\\Phi_{\\text{base}} = -\\pi R^2 B = ${fmTex(baseAna)}\\text{ Wb}, \\qquad \\Phi_{\\text{curva}} = +\\pi R^2 B = +${fmTex(Math.abs(curvaAna))}\\text{ Wb}`, [
          ['OS', '§16.1', '16.1'],
          ['MIT', 'Cap. 9', '9']
        ])}
        ${eq(`\\Phi_{\\text{total}} = \\Phi_{\\text{base}} + \\Phi_{\\text{curva}} = 0\\text{ Wb} \\quad (\\text{numérico: } ${fmTex(live.phiNet)}\\text{ Wb})`, [
          ['OS', '§16.1', '16.1'],
          ['FL', 'Vol. II, Cap. 13', '13']
        ])}
        <div class="analysis-note">Como el campo entra perpendicularmente por la base plana ($\\hat{n}_{\\text{base}}$ opuesta a $\\vec{B}$) y sale por la cúpula curva, la ley de Gauss magnética garantiza $\\Phi_{\\text{curva}} = -\\Phi_{\\text{base}}$ y $\\Phi_{\\text{total}} = 0$.</div>
      `;
    }

    const Atot = S.surf === 'esfera' ? 4 * Math.PI * Rgm * Rgm : 6 * Math.pow(2 * Rgm, 2);
    return `
      <p>Sobre la superficie cerrada $S$ (${S.surf === 'esfera' ? `esfera de radio $R_g = ${S.Rg}\\text{ cm}$` : `cubo de arista $2R_g = ${2 * S.Rg}\\text{ cm}$`}, área total $${fmTex(Atot * 1e4)}\\text{ cm}^2$) centrada en $(${S.gx}, ${S.gy}, 0)\\text{ cm}$:</p>
      ${eq(`\\Phi_{\\text{sal}} = +${fmTex(live.phiOut)}\\text{ Wb}, \\qquad \\Phi_{\\text{ent}} = -${fmTex(Math.abs(live.phiIn))}\\text{ Wb}`, [
        ['OS', '§11.2', '11.2'],
        ['MIT', 'Cap. 9', '9']
      ])}
      ${eq(`\\oint_S \\vec{B}\\cdot d\\vec{A} \\approx ${fmTex(live.phiNet)}\\text{ Wb} \\quad (\\text{teórico: } 0\\text{ Wb},\\; \\nabla\\cdot\\vec{B} = 0)`, [
        ['OS', '§16.1', '16.1'],
        ['FL', 'Vol. II, Cap. 13', '13']
      ])}
      <div class="analysis-note">Incluso envolviendo un único polo del imán, las líneas regresan por el interior de Sur a Norte manteniendo el balance nulo ${cite('FL', 'Vol. II, Cap. 13', '13')}.</div>
    `;
  }

  let lastSig = '';
  let pendingTimer = null;

  function isAnalysisOpen() {
    return document.body.classList.contains('analysis-open');
  }

  function update(mod, force) {
    const bodyEl = $('explain-body');
    if (!bodyEl || !mod) return;
    if (!force && !isAnalysisOpen()) return;

    const S = mod.state || {};
    const live = mod.getLive ? mod.getLive() : null;
    const liveKey =
      mod.id === 'torque-lazo' || mod.id === 'flujo-magnetico'
        ? live
          ? live.deg.toFixed(1)
          : ''
        : mod.id === 'ley-gauss'
          ? live
            ? `${live.phiOut.toPrecision(4)}:${live.phiIn.toPrecision(4)}`
            : ''
          : mod.id === 'fuentes-campo'
            ? live
              ? live.bMag.toPrecision(4)
              : ''
            : '';

    const sig = `${mod.id}:${JSON.stringify(S)}:${liveKey}`;
    if (!force && sig === lastSig) return;
    lastSig = sig;

    let html = '';
    if (mod.id === 'campo-magnetico') html = buildTema1(S, mod);
    else if (mod.id === 'fuentes-campo') html = buildTema2(S, mod);
    else if (mod.id === 'fuerza-corrientes') html = buildTema3(S);
    else if (mod.id === 'torque-lazo') html = buildTema4(S, mod);
    else if (mod.id === 'movimiento-particula') html = buildTema5(S, mod);
    else if (mod.id === 'flujo-magnetico') html = buildTema6(S, mod);
    else if (mod.id === 'ley-gauss') html = buildTema7(S, mod);

    bodyEl.innerHTML = html;
    if (Sim.ui && Sim.ui.renderMath) {
      Sim.ui.renderMath(bodyEl);
    }
    if (Sim.refs) {
      Sim.refs.renderBibliography();
      Sim.refs.bindCitationClicks(bodyEl);
    }
  }

  function scheduleUpdate(mod) {
    if (!isAnalysisOpen()) return;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => {
      update(mod, false);
    }, 75);
  }

  Sim.explainer = { update, scheduleUpdate };
})();
