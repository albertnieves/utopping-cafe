// Coordinates are fractions of the original square food photos.
function garnishLayout(base, kind) {
  let seed = 9767 + kind * 113 + base * 73;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pieces = [];
  const [count, size] = [
    [62, 0.088],
    [65, 0.077],
    [87, 0.074],
    [19, 0.094],
    [31, 0.101],
    [33, 0.086],
    [15, 0.115],
    [30, 0.103],
    [23, 0.091],
    [139, 0.035],
    [63, 0.063],
  ][kind];
  // Left to right, the back and front edges of the croissant's folded top.
  const contour = [
    [0.57, 0.685],
    [0.43, 0.625],
    [0.31, 0.57],
    [0.218, 0.524],
    [0.159, 0.481],
    [0.128, 0.437],
    [0.12, 0.39],
    [0.12, 0.34],
    [0.132, 0.29],
    [0.15, 0.231],
  ];
  function point() {
    let u = rand(),
      v = rand();
    if (base === 0) {
      const f = u * 9,
        i = Math.floor(f),
        lerp = (k) =>
          contour[i][k] + (contour[i + 1][k] - contour[i][k]) * (f - i);
      return [0.102 + 0.786 * u, lerp(0) + (lerp(1) - lerp(0)) * v];
    }
    if (base === 1) {
      let a = u * 2 * Math.PI,
        r = 0.51 + 0.46 * v;
      return [0.505 + Math.cos(a) * r * 0.398, 0.433 + Math.sin(a) * r * 0.325];
    }
    if (base === 2) {
      let a = u * 2 * Math.PI,
        r = Math.sqrt(v);
      return [0.5 + Math.cos(a) * r * 0.315, 0.229 + Math.sin(a) * r * 0.154];
    }
    // Uniform barycentric sampling of the cheesecake triangle.
    u = Math.sqrt(u);
    return [0.137 + u * (0.275 + v * 0.424), 0.635 - u * (0.522 - v * 0.184)];
  }
  const total = Math.round(count * [1, 1.14, 0.72, 0.69][base]);
  const width = size * [1, 1, 0.96, 0.91][base];
  for (let n = 0; n < total; n++) {
    const scale = width * (0.58 + rand() * 0.63);
    let best,
      distance = -1;
    // Pick the least crowded candidate, leaving natural gaps between clusters.
    for (let i = 0; i < 10; i++) {
      const [x, y] = point();
      let near = Infinity;
      for (const q of pieces)
        near = Math.min(
          near,
          ((x - q.x) ** 2 + 1.5 * (y - q.y) ** 2) / (scale + q.scale) ** 2,
        );
      if (near > distance) {
        best = { x, y };
        distance = near;
      }
    }
    const { x, y } = best;
    const delay =
      rand() * 90 +
      (base === 1
        ? (Math.atan2(y - 0.43, x - 0.5) + Math.PI) / (2 * Math.PI)
        : x) *
        145;
    const piece = {
      x,
      y,
      scale,
      delay,
      rotation: (rand() - 0.5) * 3,
      spin: rand() * 1.8 - 0.9,
      drift: (rand() - 0.5) * 0.084,
      variant: Math.floor(rand() * 6),
    };
    pieces.push(piece);
  }
  if ([0, 1, 2, 5, 10].includes(kind)) {
    for (const q of pieces.slice(0, Math.floor(total * 0.92))) {
      pieces.push({
        ...q,
        x: q.x + (rand() - 0.5) * 0.093,
        y: q.y + (rand() - 0.5) * 0.055,
        scale: q.scale * (0.16 + rand() * 0.31),
        rotation: rand() * 6,
        delay: q.delay + rand() * 55,
      });
    }
  }
  return pieces.sort((a, b) => a.y - b.y);
}
function createGarnish(canvas) {
  const ctx = canvas.getContext("2d");
  const image = document.querySelector("#ingredients");
  const sprites = new Map();
  // Cache small ingredient cutouts once, including tint and soft contact shading.
  function sprite(kind, v) {
    const candy = kind === 4 || kind === 7;
    const key = kind * 10 + (candy || kind === 9 ? v : 0);
    if (sprites.has(key)) return sprites.get(key);
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 104;
    const g = sheet.getContext("2d");
    const tile = image.naturalWidth / 4;
    if (candy)
      g.filter = "hue-rotate(" + [0, 46, 99, 185, 267, 322][v] + "deg)";
    g.imageSmoothingQuality = "high";
    g.shadowColor = "rgba(55,18,3,.52)";
    g.shadowBlur = 5;
    g.shadowOffsetX = 1;
    g.shadowOffsetY = 5;
    if (kind === 9) {
      g.fillStyle = [
        "#e8204b",
        "#009acf",
        "#ee9a00",
        "#44a124",
        "#8547bf",
        "#fa538e",
      ][v];
      g.beginPath();
      g.roundRect(8, 34, 88, 36, 17);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = "#ffffff68";
      g.fillRect(20, 40, 59, 6);
    } else
      g.drawImage(
        image,
        (kind % 4) * tile,
        Math.floor(kind / 4) * tile,
        tile,
        tile,
        4,
        4,
        96,
        96,
      );
    sprites.set(key, sheet);
    return sheet;
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let last = "",
    frame = 0,
    paint;
  const ready = image.decode().catch(() => {});
  function update(base, kind) {
    const key = base + "-" + kind;
    if (last === key) return;
    const animate = last !== "" && !reduce.matches;
    last = key;
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ready.then(() => {
      if (last !== key || !image.naturalWidth) return;
      const pieces = garnishLayout(base, kind);
      for (const p of pieces) p.img = sprite(kind, p.variant);
      const start = performance.now();
      paint = (now) => {
        const elapsed = animate && !reduce.matches ? now - start : 1000;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = false;
        for (const p of pieces) {
          const t = (elapsed - p.delay) / (174 + 105 * p.y);
          if (t < 1.32) active = true;
          if (t < 0) continue;
          const drop = Math.max(0, 1 - t * t);
          const bounce =
            t > 1 && t < 1.32
              ? Math.sin(((t - 1) * Math.PI) / 0.32) * p.scale * 0.12
              : 0;
          const angle = p.rotation + p.spin * drop;
          const x = p.x + p.drift * drop,
            y = p.y - (0.2 + p.y * 0.23) * drop - bounce;
          const c = Math.cos(angle),
            s = Math.sin(angle);
          const w = p.scale * canvas.width;
          ctx.setTransform(
            c,
            s * 0.83,
            -s,
            c * 0.83,
            x * canvas.width,
            y * canvas.height,
          );
          ctx.globalAlpha = Math.min(1, t * 3.4);
          ctx.drawImage(p.img, -w / 2, -w / 2, w, w);
        }
        ctx.globalAlpha = 1;
        if (active) frame = requestAnimationFrame(paint);
      };
      paint(start);
    });
  }
  reduce.addEventListener("change", () => {
    if (reduce.matches && paint) {
      cancelAnimationFrame(frame);
      paint(performance.now());
    }
  });
  return update;
}
if (typeof module !== "undefined") module.exports = garnishLayout;
