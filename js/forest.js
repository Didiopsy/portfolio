// ============================================
// FORÊT ENNEIGÉE & BRUMEUSE
// 1. Génère des branches de sapin enneigées en SVG
// 2. Fait tomber la neige dans un <canvas> plein écran
// 3. Effet de parallaxe léger au scroll
// ============================================
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const f = (v) => v.toFixed(1);

  // Générateur pseudo-aléatoire "seedé" : même seed → même branche à chaque visite
  const createRandom = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ── 1. BRANCHES DE SAPIN ─────────────────────
  // Une branche est construite pointant vers la droite (origine 0,0),
  // puis inversée si elle vient de la droite de l'écran.
  // Structure : rameau principal → rameaux secondaires → petits rameaux.
  // Chaque rameau porte des aiguilles (traits fins) et de la neige sur le dessus.
  const growTwig = (rand, o, out) => {
    const { x, y, angle, length, droop, level, needle, density = 2 } = o;
    const seg = level === 0 ? 7 : 5;
    const n = Math.max(3, Math.ceil(length / seg));
    const step = length / n;

    // Colonne vertébrale du rameau : s'infléchit sous le poids de la neige
    const spine = [];
    let a = angle;
    let px = x;
    let py = y;
    for (let i = 0; i <= n; i++) {
      spine.push({ x: px, y: py, a });
      a += droop / n + (rand() - 0.5) * (level === 0 ? 0.02 : 0.08);
      px += Math.cos(a) * step;
      py += Math.sin(a) * step;
    }

    // Bois : une tige qui s'affine vers la pointe
    const base = level === 0 ? length * 0.011 : level === 1 ? 2.4 : 1.2;
    const upperEdge = [];
    const lowerEdge = [];
    spine.forEach((p, i) => {
      const w = (base * (1 - (i / n) * 0.8)) / 2;
      const nx = -Math.sin(p.a);
      const ny = Math.cos(p.a);
      upperEdge.push([p.x - nx * w, p.y - ny * w]);
      lowerEdge.push([p.x + nx * w, p.y + ny * w]);
    });
    out.stems.push([...upperEdge, ...lowerEdge.reverse()]);

    // Aiguilles : de part et d'autre, inclinées vers l'avant, plus courtes à la pointe
    spine.forEach((p, i) => {
      const t = i / n;
      if (level === 0 && t < 0.04) return;
      const taper = t > 0.8 ? 0.45 + ((1 - t) / 0.2) * 0.55 : 1;
      const perSide = level === 2 ? 1 : density;
      for (const s of [-1, 1]) {
        for (let k = 0; k < perSide; k++) {
          const along = step * rand();
          const sx = p.x + Math.cos(p.a) * along;
          const sy = p.y + Math.sin(p.a) * along;
          const dir = p.a + s * (0.7 + rand() * 0.6);
          const len = needle * taper * (0.7 + rand() * 0.45);
          const ex = sx + Math.cos(dir) * len;
          const ey = sy + Math.sin(dir) * len;
          // s = -1 : aiguilles du dessus (éclairées), s = 1 : du dessous (dans l'ombre)
          (s < 0 ? out.top : out.bottom).push([sx, sy, ex, ey]);
          if (s < 0 && rand() < 0.06) out.frost.push([ex, ey, 0.7 + rand() * 0.8]);
        }
      }
    });

    // Neige : des paquets irréguliers posés sur le dessus (bombés au milieu,
    // fins aux extrémités), séparés par des trous, seulement là où le rameau
    // est assez horizontal pour la retenir
    if (level < 2) {
      let i = Math.ceil(n * 0.05) + Math.floor(rand() * 4);
      while (i < n * 0.9) {
        const clumpLen = 3 + Math.floor(rand() * (level === 0 ? 9 : 6));
        const size = needle * (0.22 + rand() * 0.3);
        const clump = [];
        for (let j = 0; j < clumpLen && i + j < n; j++) {
          const p = spine[i + j];
          const flatness = Math.cos(p.a);
          if (flatness < 0.5) break;
          const t = (i + j) / n;
          const tipFade = t > 0.7 ? ((1 - t) / 0.3) * 0.6 + 0.4 : 1;
          const bulge = Math.pow(Math.sin(Math.PI * (j + 0.5) / clumpLen), 0.6);
          const thick = size * bulge * tipFade * Math.sqrt(flatness) * (0.85 + rand() * 0.3);
          const ux = Math.sin(p.a);
          const uy = -Math.cos(p.a); // normale vers le haut
          const lift = needle * 0.08; // la neige repose sur les aiguilles
          clump.push({
            outer: [p.x + ux * (thick + lift), p.y + uy * (thick + lift)],
            light: [p.x + ux * (thick * 0.45 + lift), p.y + uy * (thick * 0.45 + lift)],
            inner: [p.x - ux * thick * 0.15, p.y - uy * thick * 0.15],
          });
        }
        if (clump.length >= 3) out.snow.push(clump);
        i += clumpLen + 1 + Math.floor(rand() * 5); // trou avant le paquet suivant
      }
    }

    // Rameaux enfants, alternés, plus longs près de la base (silhouette triangulaire)
    if (level < 2) {
      const spacing = level === 0 ? 0.045 : 0.16;
      let side = rand() < 0.5 ? 1 : -1;
      for (let t = level === 0 ? 0.06 : 0.12; t < 0.9; t += spacing * (0.8 + rand() * 0.4)) {
        const p = spine[Math.round(t * n)];
        side = -side;
        const childLength = level === 0
          ? length * 0.3 * (1 - t * 0.78) * (0.8 + rand() * 0.35)
          : length * 0.32 * (1 - t * 0.6);
        growTwig(rand, {
          x: p.x,
          y: p.y,
          angle: p.a + side * (0.55 + rand() * 0.35),
          length: childLength,
          droop: droop * 0.5 + (level === 0 ? 0.25 : 0.15),
          level: level + 1,
          needle: needle * (level === 0 ? 0.85 : 0.75),
          density,
        }, out);
      }
    }
  };

  // Tracé lissé (courbes quadratiques) pour des coussins de neige arrondis
  const smoothPath = (pts) => {
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const pt = ([px, py]) => `${f(px)},${f(py)}`;
    let d = `M${pt(mid(pts[0], pts[1]))}`;
    for (let i = 1; i <= pts.length; i++) {
      const p = pts[i % pts.length];
      d += `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % pts.length]))}`;
    }
    return d + "Z";
  };

  const buildBranch = ({ side, plane, top, width, angle, droop, seed, depth, speed, density = 2, extraClass = "" }) => {
    const rand = createRandom(seed);
    const out = { stems: [], top: [], bottom: [], frost: [], snow: [] };
    const length = 1000;
    growTwig(rand, { x: 0, y: 0, angle, length, droop, level: 0, needle: 24, density }, out);

    // Inversion horizontale pour les branches qui viennent de la droite
    const m = side === "right" ? -1 : 1;
    const X = (v) => v * m;

    // Cadre (viewBox) ajusté à la branche
    const xs = [];
    const ys = [];
    out.stems.flat().forEach(([px, py]) => { xs.push(X(px)); ys.push(py); });
    [...out.top, ...out.bottom].forEach(([sx, sy, ex, ey]) => { xs.push(X(sx), X(ex)); ys.push(sy, ey); });
    out.snow.flat().forEach((r) => { xs.push(X(r.outer[0])); ys.push(r.outer[1]); });
    const pad = 8;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const vbW = Math.max(...xs) + pad - minX;
    const vbH = Math.max(...ys) + pad - minY;

    // Construction des tracés
    const lines = (list) => list.map(([sx, sy, ex, ey]) => `M${f(X(sx))},${f(sy)}L${f(X(ex))},${f(ey)}`).join("");
    const poly = (pts) => "M" + pts.map(([px, py]) => `${f(X(px))},${f(py)}`).join("L") + "Z";
    const flipPts = (pts) => pts.map(([px, py]) => [X(px), py]);
    const dot = ([cx, cy, r]) => `M${f(X(cx) - r)},${f(cy)}a${f(r)},${f(r)} 0 1 0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1 0 ${f(-r * 2)},0`;
    const shadowOffset = 3;

    const layers = [
      ["needles-bottom", lines(out.bottom)],
      ["stem", out.stems.map(poly).join("")],
      ["needles-top", lines(out.top)],
      ["frost", out.frost.map(dot).join("")],
      ["snow-shadow", out.snow.map((run) => smoothPath(flipPts([
        ...run.map((r) => [r.outer[0], r.outer[1] + shadowOffset]),
        ...run.map((r) => [r.inner[0], r.inner[1] + shadowOffset]).reverse(),
      ]))).join("")],
      ["snow", out.snow.map((run) => smoothPath(flipPts([
        ...run.map((r) => r.outer),
        ...run.map((r) => r.inner).reverse(),
      ]))).join("")],
      ["snow-light", out.snow.map((run) => smoothPath(flipPts([
        ...run.map((r) => r.outer),
        ...run.map((r) => r.light).reverse(),
      ]))).join("")],
    ];

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `${f(minX)} ${f(minY)} ${f(vbW)} ${f(vbH)}`);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", `branch from-${side} plane-${plane} ${extraClass}`.trim());
    Object.assign(svg.style, {
      top,
      width,
      aspectRatio: `${vbW} / ${vbH}`,
      // Le balancement pivote autour du point d'attache (0,0)
      transformOrigin: `${f((-minX / vbW) * 100)}% ${f((-minY / vbH) * 100)}%`,
    });
    svg.style.setProperty("--sway-duration", `${f(8 + rand() * 5)}s`);
    svg.style.setProperty("--sway-delay", `-${f(rand() * 8)}s`);
    if (depth !== undefined) svg.dataset.depth = depth;
    if (speed !== undefined) svg.dataset.speed = speed;

    layers.forEach(([cls, d]) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("class", cls);
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  };

  // Branches du hero : elles traversent toute la largeur de l'écran
  const HERO_BRANCHES = [
    { side: "right", plane: "far",   top: "-6vw",  width: "max(96vw, 620px)",  angle: 0.02,  droop: 0.22, seed: 41, depth: 0.25 },
    { side: "left",  plane: "mid",   top: "-17vw", width: "max(112vw, 720px)", angle: -0.04, droop: 0.24, seed: 7,  depth: 0.1 },
    { side: "right", plane: "front", top: "72%",   width: "max(122vw, 780px)", angle: -0.06, droop: 0.26, seed: 3,  depth: -0.2 },
  ];

  const scene = document.querySelector(".hero-scene");
  if (scene) {
    const firstFog = scene.querySelector(".fog");
    HERO_BRANCHES.forEach((config) => {
      const branch = buildBranch(config);
      // Les branches lointaines passent derrière la brume
      if (config.plane === "far" && firstFog) scene.insertBefore(branch, firstFog);
      else scene.append(branch);
    });
  }

  // Branches dans tout le contenu : 3 par section, des deux côtés,
  // à 3 profondeurs (lointaine = floue et lente, proche = sombre et rapide).
  // Moins d'aiguilles (density: 1) pour garder la page fluide.
  const SECTION_BRANCHES = [
    { plane: "mid",  sameSide: true,  top: "2%",  width: "clamp(320px, 54vw, 860px)", angle: 0.06,  droop: 0.28, speed: 0.25 },
    { plane: "far",  sameSide: false, top: "38%", width: "clamp(280px, 44vw, 700px)", angle: 0.1,   droop: 0.3,  speed: 0.12 },
    { plane: "near", sameSide: true,  top: "74%", width: "clamp(240px, 34vw, 540px)", angle: -0.04, droop: 0.26, speed: 0.4 },
  ];

  const sections = document.querySelectorAll("main > section:not(#hero)");
  sections.forEach((section, i) => {
    const isLast = i === sections.length - 1;
    const mainSide = i % 2 ? "left" : "right";
    const otherSide = mainSide === "left" ? "right" : "left";
    SECTION_BRANCHES.forEach((config, k) => {
      // Pas de branche basse dans la dernière section : elle toucherait le footer
      if (isLast && k === SECTION_BRANCHES.length - 1) return;
      section.prepend(buildBranch({
        ...config,
        side: config.sameSide ? mainSide : otherSide,
        angle: config.angle + ((i + k) % 3) * 0.04,
        seed: 100 + i * 13 + k * 7,
        density: 1,
        extraClass: "section-branch",
      }));
    });
  });

  if (reduceMotion) return;

  // ── 2. CHUTE DE NEIGE ────────────────────────
  const canvas = document.querySelector(".snowfall");
  const hero = document.querySelector("#hero");

  if (canvas) {
    const ctx = canvas.getContext("2d");
    let flakes = [];
    let w = 0;
    let h = 0;
    let running = false;
    let time = 0;

    // 3 plans de profondeur : les flocons proches sont plus gros, plus rapides, plus nets
    const DEPTHS = [
      { size: [0.6, 1.3], speed: [0.25, 0.5], alpha: 0.35 },
      { size: [1.2, 2.1], speed: [0.5, 0.9], alpha: 0.55 },
      { size: [2.0, 3.2], speed: [0.9, 1.4], alpha: 0.75 },
    ];
    const between = ([a, b]) => a + Math.random() * (b - a);

    const spawn = (anywhere) => {
      const layer = Math.random() < 0.5 ? 0 : Math.random() < 0.7 ? 1 : 2;
      const d = DEPTHS[layer];
      return {
        layer,
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: between(d.size),
        vy: between(d.speed),
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.005 + Math.random() * 0.015,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(220, Math.round((w * h) / 7000));
      flakes = Array.from({ length: target }, () => spawn(true));
    };

    // Plus dense sur le hero, plus discrète sur le contenu pour rester lisible
    const heroVisibility = () => {
      if (!hero) return 0;
      const rect = hero.getBoundingClientRect();
      return Math.max(0, Math.min(1, rect.bottom / rect.height));
    };

    const draw = () => {
      if (!running) return;
      time += 1;
      ctx.clearRect(0, 0, w, h);

      const intensity = 0.35 + 0.65 * heroVisibility();
      const wind = Math.sin(time / 600) * 0.35; // vent qui tourne lentement

      // Un seul tracé par plan = beaucoup plus rapide que fill() par flocon
      DEPTHS.forEach((d, layer) => {
        ctx.beginPath();
        for (const fl of flakes) {
          if (fl.layer !== layer) continue;
          fl.sway += fl.swaySpeed;
          fl.y += fl.vy;
          fl.x += wind * (layer + 1) * 0.5 + Math.sin(fl.sway) * 0.3;

          if (fl.y > h + 10) Object.assign(fl, spawn(false));
          if (fl.x > w + 10) fl.x = -10;
          if (fl.x < -10) fl.x = w + 10;

          ctx.moveTo(fl.x + fl.r, fl.y);
          ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
        }
        ctx.fillStyle = `rgba(240, 246, 250, ${d.alpha * intensity})`;
        ctx.fill();
      });

      requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      requestAnimationFrame(draw);
    };

    resize();
    start();

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });

    // Pause quand l'onglet n'est pas affiché (économise la batterie)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) running = false;
      else start();
    });
  }

  // ── 3. PARALLAXE ─────────────────────────────
  const layers = document.querySelectorAll("#hero [data-depth]");
  const sectionBranches = document.querySelectorAll(".section-branch[data-speed]");
  let ticking = false;

  const updateParallax = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    if (y < vh * 1.2) {
      layers.forEach((el) => {
        el.style.translate = `0 ${(y * Number(el.dataset.depth)).toFixed(1)}px`;
      });
    }
    // Les branches des sections glissent à leur propre vitesse
    sectionBranches.forEach((el) => {
      const rect = el.parentElement.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - vh / 2) * Number(el.dataset.speed);
      el.style.translate = `0 ${offset.toFixed(1)}px`;
    });
    ticking = false;
  };
  updateParallax();

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateParallax);
    }
  }, { passive: true });
})();
