(() => {
  const loader = document.querySelector(".loader");
  window.addEventListener("load", () => setTimeout(() => loader.classList.add("done"), 650));
  setTimeout(() => loader.classList.add("done"), 2200);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveal = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.13 },
    );
    reveal.forEach((el) => observer.observe(el));
  } else reveal.forEach((el) => el.classList.add("visible"));
  const nav = document.querySelector(".nav"),
    toggle = document.querySelector(".menu-toggle");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  });
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }),
  );
  const sections = [...document.querySelectorAll("main section[id]")],
    links = [...nav.querySelectorAll('a[href^="#"]')];
  const activeObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => l.classList.toggle("active", l.hash === "#" + e.target.id));
        }
      }),
    { rootMargin: "-35% 0px -55% 0px" },
  );
  sections.forEach((s) => activeObserver.observe(s));
  const glow = document.querySelector(".pointer-glow");
  let mx = innerWidth / 2,
    my = innerHeight / 2,
    gx = mx,
    gy = my;
  const fine = matchMedia("(pointer:fine)").matches;
  if (!reduced && fine) {
    addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
    });
    const move = () => {
      gx += (mx - gx) * 0.08;
      gy += (my - gy) * 0.08;
      glow.style.left = gx + "px";
      glow.style.top = gy + "px";
      requestAnimationFrame(move);
    };
    move();
  }
  // Three-dimensional particle volume, projected with perspective into the hero.
  const canvas = document.querySelector(".space-canvas"),
    ctx = canvas.getContext("2d", { alpha: true });
  let w = 0,
    h = 0,
    dpr = 1,
    points = [],
    frame = 0,
    scrollY = 0;
  const hero = document.querySelector(".hero");
  function resize() {
    const r = hero.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = innerWidth < 650 ? 58 : 125;
    points = Array.from({ length: n }, () => ({
      x: (Math.random() - 0.5) * w * 1.9,
      y: (Math.random() - 0.5) * h * 1.8,
      z: Math.random() * 950 + 40,
      size: Math.random() * 1.7 + 0.35,
      phase: Math.random() * 6.28,
      speed: Math.random() * 0.004 + 0.001,
    }));
  }
  resize();
  addEventListener("resize", resize, { passive: true });
  addEventListener(
    "scroll",
    () => {
      scrollY = window.scrollY;
    },
    { passive: true },
  );
  function project(p, t) {
    const x = p.x + Math.sin(t * 0.0004 + p.phase) * 17 + (mx - w / 2) * -0.035;
    const y = p.y + Math.cos(t * 0.00035 + p.phase) * 15 + (my - h / 2) * -0.035;
    const z = ((((p.z - t * p.speed * 35) % 950) + 950) % 950) + 40;
    const f = 550 / (550 + z);
    return { x: w * 0.55 + x * f, y: h * 0.48 + y * f, z, f };
  }
  function draw(t) {
    if (!ctx || document.hidden) {
      requestAnimationFrame(draw);
      return;
    }
    frame++;
    ctx.clearRect(0, 0, w, h);
    const projected = points.map((p) => project(p, t));
    for (let i = 0; i < projected.length; i++) {
      const a = projected[i];
      for (let j = i + 1; j < projected.length; j++) {
        const b = projected[j],
          dx = a.x - b.x,
          dy = a.y - b.y,
          dist = Math.hypot(dx, dy);
        if (dist < 78) {
          ctx.strokeStyle = `rgba(255,35,67,${(1 - dist / 78) * Math.min(a.f, b.f) * 0.29})`;
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    for (const p of projected) {
      const alpha = Math.min(0.75, p.f * 1.1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.f * 2.3), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${p.z < 260 ? 95 : 42},${p.z < 260 ? 113 : 65},${alpha})`;
      ctx.shadowColor = "#ff1744";
      ctx.shadowBlur = p.z < 260 ? 9 : 3;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (!reduced) requestAnimationFrame(draw);
  }
  if (!reduced) requestAnimationFrame(draw);
  else {
    canvas.style.opacity = ".35";
    draw(0);
  }
  // Soft magnetic tilt follows the pointer without rotating the text.
  if (!reduced && fine) {
    const tiltTargets = [
      ...document.querySelectorAll(".portrait-frame,.mock-window,.floating-card"),
    ];
    tiltTargets.forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--rx", `${-y * 9}deg`);
        el.style.setProperty("--ry", `${x * 10}deg`);
        el.classList.add("tilting");
      });
      el.addEventListener("pointerleave", () => el.classList.remove("tilting"));
    });
  }
  // Scroll depth and section arrival cues.
  const progress = document.querySelector(".scroll-progress");
  let ticking = false;
  addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const max = document.documentElement.scrollHeight - innerHeight;
          progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
          document.body.style.setProperty("--scroll-y", `${scrollY * 0.025}px`);
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true },
  );
  // Keep the former red 3D data network alive beneath the editor windows.
  const netCanvas = document.querySelector(".network-canvas"),
    netCtx = netCanvas?.getContext("2d");
  let netW = 0,
    netH = 0,
    netDpr = 1,
    netClock = 0,
    netLast = 0,
    netNodes = [],
    netClusters = [];
  function netResize() {
    netW = innerWidth;
    netH = innerHeight;
    netDpr = Math.min(devicePixelRatio || 1, 1.5);
    netCanvas.width = netW * netDpr;
    netCanvas.height = netH * netDpr;
    netCanvas.style.width = netW + "px";
    netCanvas.style.height = netH + "px";
    netCtx.setTransform(netDpr, 0, 0, netDpr, 0, 0);
    netNodes = Array.from({ length: innerWidth < 650 ? 42 : 78 }, () => ({
      x: (Math.random() - 0.5) * netW * 1.8,
      y: (Math.random() - 0.5) * netH * 1.7,
      z: Math.random() * 1300 + 70,
      v: 0.25 + Math.random() * 0.7,
      r: 0.7 + Math.random() * 1.1,
    }));
    const anchors =
      innerWidth < 650
        ? [
            [0.13, 0.25],
            [0.87, 0.28],
            [0.15, 0.76],
            [0.86, 0.74],
          ]
        : [
            [0.1, 0.25],
            [0.9, 0.29],
            [0.13, 0.76],
            [0.87, 0.74],
            [0.51, 0.19],
            [0.5, 0.82],
          ];
    netClusters = anchors.map(([ax, ay], k) => {
      const count = 9,
        verts = [];
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count),
          theta = Math.PI * (1 + Math.sqrt(5)) * i,
          scale = 0.72 + Math.random() * 0.48;
        verts.push({
          x: Math.cos(theta) * Math.sin(phi) * scale,
          y: Math.cos(phi) * scale,
          z: Math.sin(theta) * Math.sin(phi) * scale,
        });
      }
      const edgeSet = new Set(),
        edges = [];
      for (let i = 0; i < count; i++) {
        const near = verts
          .map((v, j) => ({
            j,
            d: Math.hypot(v.x - verts[i].x, v.y - verts[i].y, v.z - verts[i].z),
          }))
          .filter((v) => v.j !== i)
          .sort((a, b) => a.d - b.d)
          .slice(0, 3);
        for (const n of near) {
          const key = [Math.min(i, n.j), Math.max(i, n.j)].join("-");
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push(key.split("-").map(Number));
          }
        }
      }
      return {
        ax,
        ay,
        verts,
        edges,
        radius: Math.min(netW, netH) * (0.2 + Math.random() * 0.11),
        z: 150 + k * 95,
        phase: Math.random() * 6.28,
      };
    });
  }
  netResize();
  addEventListener("resize", netResize, { passive: true });
  function netDraw(t) {
    if (!netCtx) return;
    if (!reduced && !document.hidden) netClock += Math.min(40, t - netLast || 16);
    netLast = t;
    const c = netCtx,
      cx = netW * 0.5 + Math.sin(netClock * 0.00015) * netW * 0.035,
      cy = netH * 0.5 + Math.cos(netClock * 0.00017) * netH * 0.025;
    c.clearRect(0, 0, netW, netH);
    for (const group of netClusters) {
      const ay = netClock * 0.00023 + group.phase,
        ax = netClock * 0.00017 + group.phase * 0.7,
        cyaw = Math.cos(ay),
        syaw = Math.sin(ay),
        cp = Math.cos(ax),
        sp = Math.sin(ax),
        spin = Math.sin(netClock * 0.00013 + group.phase) * 0.18,
        projected = group.verts.map((v) => {
          let x = v.x * cyaw + v.z * syaw,
            z = -v.x * syaw + v.z * cyaw,
            y = v.y * cp - z * sp;
          z = v.y * sp + z * cp;
          const xx = x * Math.cos(spin) - y * Math.sin(spin),
            yy = x * Math.sin(spin) + y * Math.cos(spin),
            depth = Math.max(45, group.z + z * group.radius),
            f = 720 / (720 + depth);
          return {
            x: group.ax * netW + xx * group.radius * f,
            y: group.ay * netH + yy * group.radius * f,
            depth,
            f,
          };
        });
      for (let i = 0; i < group.edges.length; i++) {
        const [ai, bi] = group.edges[i],
          a = projected[ai],
          b = projected[bi],
          near = 1 - Math.min(1, (a.depth + b.depth) / 2100);
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.strokeStyle = `rgba(255,28,67,${0.18 + near * 0.35})`;
        c.lineWidth = 0.75 + near * 1.1;
        c.shadowColor = "#ff1744";
        c.shadowBlur = near * 9;
        c.stroke();
        c.shadowBlur = 0;
        const q = (netClock * 0.00042 + i * 0.13 + group.phase) % 1;
        if (q < 0.72) {
          const u = q / 0.72;
          c.beginPath();
          c.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 1.15 + near * 0.65, 0, Math.PI * 2);
          c.fillStyle = `rgba(255,105,128,${0.4 + near * 0.5})`;
          c.shadowColor = "#ff1744";
          c.shadowBlur = 12;
          c.fill();
          c.shadowBlur = 0;
        }
      }
      for (const p of projected) {
        const near = 1 - Math.min(1, p.depth / 1800);
        c.beginPath();
        c.arc(p.x, p.y, 2 + near * 1.8, 0, Math.PI * 2);
        const red = 75 + Math.floor(near * 25);
        const green = 100 + Math.floor(near * 24);
        const alpha = 0.5 + near * 0.4;
        c.fillStyle = `rgba(255,${red},${green},${alpha})`;
        c.shadowColor = "#ff1744";
        c.shadowBlur = 9 + near * 12;
        c.fill();
        c.shadowBlur = 0;
      }
    }
    const pts = netNodes.map((n) => {
      n.z -= n.v * (reduced ? 0 : 0.62);
      if (n.z < 35) {
        n.z = 1370;
        n.x = (Math.random() - 0.5) * netW * 1.8;
        n.y = (Math.random() - 0.5) * netH * 1.7;
      }
      const f = 650 / (650 + n.z);
      return {
        x: cx + (n.x + Math.sin(netClock * 0.0003 + n.z * 0.001) * 14) * f,
        y: cy + (n.y + Math.cos(netClock * 0.00025 + n.z * 0.001) * 12) * f,
        z: n.z,
        f,
        r: n.r,
      };
    });
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        edges = [];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        if (Math.abs(a.z - b.z) > 200) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 120) edges.push({ b, d, j });
      }
      edges.sort((x, y) => x.d - y.d);
      for (const e of edges.slice(0, 2)) {
        const b = e.b,
          alpha = (1 - e.d / 120) * Math.min(a.f, b.f) * 0.72;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.strokeStyle = `rgba(255,34,71,${alpha})`;
        c.lineWidth = 0.8 + Math.min(a.f, b.f) * 1.1;
        c.stroke();
        const q = (netClock * 0.00042 + i * 0.18 + e.j * 0.07) % 1;
        if (q < 0.65) {
          const u = q / 0.65;
          c.beginPath();
          c.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 0.8, 0, Math.PI * 2);
          c.fillStyle = `rgba(255,88,116,${alpha * 2.8})`;
          c.shadowColor = "#ff1744";
          c.shadowBlur = 8;
          c.fill();
          c.shadowBlur = 0;
        }
      }
    }
    for (const p of pts) {
      c.beginPath();
      c.arc(p.x, p.y, Math.max(0.9, p.r * p.f * 1.35), 0, Math.PI * 2);
      c.fillStyle = `rgba(255,49,81,${Math.min(0.9, p.f * 0.95)})`;
      c.shadowColor = "#ff1744";
      c.shadowBlur = 6 * p.f;
      c.fill();
      c.shadowBlur = 0;
    }
    if (!reduced) requestAnimationFrame(netDraw);
  }
  if (!reduced) requestAnimationFrame(netDraw);
  else netDraw(0);
})();
