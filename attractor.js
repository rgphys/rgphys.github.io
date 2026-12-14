const $ = (selector) => document.querySelector(selector);
const nav = $("#nav"),
  menu = $("#menu"),
  theme = $("#theme");
function toggleMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
  if (!e.target.closest(".model details")) $(".model details").open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (nav.classList.contains("open")) {
      toggleMenu(false);
      menu.focus();
    }
    $(".model details").open = false;
  }
});
const root = document.documentElement;
function syncTheme() {
  const dark = root.dataset.theme === "dark";
  theme.setAttribute("aria-pressed", dark);
  theme
    .querySelector("path")
    .setAttribute(
      "d",
      dark
        ? "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"
        : "M21 13A9 9 0 0 1 11 3 9 9 0 1 0 21 13Z",
    );
}
if (!root.dataset.theme)
  root.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
syncTheme();
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.theme = root.dataset.theme;
  } catch {}
  syncTheme();
  draw();
};

// Integrate the Lorenz system with fourth-order Runge-Kutta.
const dt = 0.005;
const field = ([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - (8 * z) / 3];
function step(p) {
  const offset = (k, h) => p.map((v, i) => v + h * k[i]);
  const a = field(p),
    b = field(offset(a, dt / 2)),
    c = field(offset(b, dt / 2)),
    d = field(offset(c, dt));
  return p.map((v, i) => v + (dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) / 6);
}
let state = [0.5, 1, 1];
const points = [];
for (let i = 0; i < 26000; i++) {
  state = step(state);
  if (i >= 3000) points.push([state[0], state[2]]);
}
const canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  pause = $("#pause");
const backdrop = document.createElement("canvas");
let cursor = 4000,
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  visible = false,
  frame,
  last;
// Cache the full orbit. Only the highlighted segment changes each frame.
function draw() {
  const scale = Math.min(3, devicePixelRatio * 1.5);
  const w = (canvas.width = backdrop.width = Math.round(canvas.clientWidth * scale));
  const h = (canvas.height = backdrop.height = Math.round(canvas.clientHeight * scale));
  const pen = backdrop.getContext("2d");
  pen.strokeStyle = getComputedStyle(root).getPropertyValue("--accent");
  pen.lineWidth = 0.68 * scale;
  pen.globalAlpha = 0.48;
  points.forEach(([x, z], i) => {
    const u = w * (0.5 + x / 42),
      v = h * (1.05 - z / 47);
    points[i] = [x, z, u, v];
    if (i % 40 === 0) {
      pen.stroke();
      pen.beginPath();
      if (i) pen.moveTo(...points[i - 1].slice(2));
    }
    pen.lineTo(u, v);
  });
  pen.stroke();
  paint();
}
function paint() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(backdrop, 0, 0);
  const i = Math.floor(cursor),
    [, , x, y] = points[i],
    s = canvas.width / canvas.clientWidth;
  ctx.beginPath();
  for (let j = i - 95; j <= i; j++) ctx.lineTo(points[j][2], points[j][3]);
  ctx.strokeStyle = backdrop.getContext("2d").strokeStyle;
  ctx.lineWidth = 1.8 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 4.5 * s, 0, 2 * Math.PI);
  ctx.fillStyle = "#f47937";
  ctx.fill();
  ctx.strokeStyle = "white";
  ctx.stroke();
}
function tick(t) {
  cursor += Math.min(50, t - (last ?? t)) * 0.064;
  if (cursor >= points.length) cursor = 100;
  last = t;
  paint();
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  last = null;
  pause.setAttribute("aria-label", playing ? "Pause trajectory" : "Play trajectory");
  pause.querySelector("path").setAttribute("d", playing ? "M7 5v10M13 5v10" : "M7 5v10l8-5Z");
  if (visible && playing && !document.hidden) frame = requestAnimationFrame(tick);
}
pause.onclick = () => {
  playing = !playing;
  sync();
};
document.addEventListener("visibilitychange", sync);
new ResizeObserver(draw).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(canvas);
draw();
sync();
