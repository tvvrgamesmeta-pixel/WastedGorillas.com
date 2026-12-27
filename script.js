// Links from links.js
document.querySelectorAll("[data-link]").forEach(a => {
  const url = LINKS[a.dataset.link];
  if (url) { a.href = url; a.hidden = false; }
});

// The trailer: nothing loads from YouTube until someone presses play.
const video = document.getElementById("video");
document.querySelectorAll('a[href*="youtu.be/"]').forEach(a => a.href = "https://youtu.be/" + TRAILER);
video.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || location.protocol === "file:") return; // YouTube only plays inside a real website
  e.preventDefault();
  const box = document.createElement("div"), f = document.createElement("iframe");
  box.className = "video"; f.title = "Wasted Gorillas trailer"; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  f.referrerPolicy = "strict-origin-when-cross-origin"; f.src = `https://www.youtube-nocookie.com/embed/${TRAILER}?autoplay=1&rel=0`;
  box.append(f); video.replaceWith(box); f.focus();
});

// Countdown
const count = document.getElementById("count"), [y, m, d] = RELEASE.split("-").map(Number), day = new Date(y, m - 1, d);
const said = "Out " + day.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
function tick() {
  const left = Math.ceil((day - Date.now()) / 1000), out = left <= 0;
  document.getElementById("when").textContent = document.getElementById("getit").textContent = out ? "Out now" : said;
  count.hidden = out;
  if (out) return;
  const two = n => String(n).padStart(2, "0"), days = Math.floor(left / 86400);
  const parts = [[days, days === 1 ? "day" : "days"], [two(Math.floor(left / 3600) % 24), "hours"], [two(Math.floor(left / 60) % 60), "min"], [two(left % 60), "sec"]];
  count.replaceChildren(...parts.map(([n, word]) => { const s = document.createElement("span"), b = document.createElement("b"); b.textContent = n; s.append(b, " " + word); return s; }));
  setTimeout(tick, 1000 - Date.now() % 1000);
}
tick();

// The TV: changing channel shows a burst of static, then the next monster.
const shots = [...document.querySelectorAll(".screen img")], keys = [...document.querySelectorAll(".channels button")], words = [...document.querySelectorAll(".about p")];
const canvas = document.querySelector(".screen canvas"), ink = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
let now = 0, until = 0, running = false, seen = false;
function snow() {
  const left = until - performance.now();
  if (left <= 0) { canvas.style.opacity = 0; running = false; return; }
  const p = ink.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < p.data.length; i += 4) { const v = Math.random() * 255; p.data[i] = v * .55; p.data[i + 1] = p.data[i + 2] = v * .92; p.data[i + 3] = 255; }
  ink.putImageData(p, 0, 0);
  canvas.style.opacity = Math.min(1, left / 160);
  requestAnimationFrame(snow);
}
function burst() { if (calm.matches) return; until = performance.now() + 380; if (!running) { running = true; snow(); } }
// Each monster is a short clip. The still picture stays underneath until the clip is ready.
const clips = ["butcher", "skitter", "wailer", "stitch", "hollow"], film = document.querySelector(".screen video");
function roll() {
  if (!seen || calm.matches) { film.pause(); return; }
  const src = "img/" + clips[now] + ".mp4";
  if (film.getAttribute("src") !== src) { film.classList.remove("on"); film.src = src; }
  film.play().catch(() => {});
}
film.muted = true;
film.addEventListener("playing", () => film.classList.add("on"));
film.addEventListener("ended", () => { burst(); film.currentTime = 0; roll(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; roll(); }, { threshold: .25 }).observe(film);
calm.addEventListener("change", () => { film.classList.remove("on"); film.removeAttribute("src"); film.load(); roll(); });
function channel(i) {
  if (i === now) return;
  now = i;
  burst(); roll();
  [shots, words].forEach(set => set.forEach((e, k) => e.classList.toggle("on", k === i)));
  keys.forEach((k, n) => k.setAttribute("aria-pressed", n === i));
}
keys.forEach((k, i) => k.addEventListener("click", () => channel(i)));
document.querySelector(".knobs").addEventListener("click", () => channel((now + 1) % shots.length));

// The maps: the lights are out. Your mouse is the flashlight; on a phone it sweeps as you scroll.
const maps = document.getElementById("maps"), rooms = [...document.querySelectorAll(".room")], lights = document.getElementById("lights");
const shine = (r, x, y) => { r.style.setProperty("--x", x + "%"); r.style.setProperty("--y", y + "%"); };
function dark(on) { maps.classList.toggle("dark", on); lights.textContent = on ? "Turn the lights on" : "Turn the lights off"; }
lights.hidden = false; dark(!calm.matches);
lights.addEventListener("click", () => dark(!maps.classList.contains("dark")));
rooms.forEach(r => r.addEventListener("pointermove", e => {
  if (e.pointerType === "touch") return;
  const b = r.getBoundingClientRect(); shine(r, (e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100);
}));

// You start out clean. The further down you go, the more it bleeds.
const blood = document.querySelector(".blood"), hands = matchMedia("(hover: none)");
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, drips = [];
for (let x = 14; x < 4000;) { const w = 5 + rnd() * 9; drips.push([x, w, .10 + rnd() ** 2.6 * .9]); x += w + 14 + rnd() * 34; }
const shape = document.createElementNS("http://www.w3.org/2000/svg", "path"); blood.append(shape);
let waiting = false;
function bleed() {
  waiting = false;
  const k = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)), top = 9 * Math.min(1, k * 6);
  const W = innerWidth, H = blood.clientHeight, base = top * H / 100, f = 7 * Math.min(1, k * 5);
  blood.setAttribute("viewBox", `0 0 ${W} ${H}`);
  shape.setAttribute("d", `M0 0H${W}V${base}` + drips.filter(([x]) => x < W - 20).reverse().map(([x, w, l]) => {
    const y = base + f + (H - base - f - w) * l * k, r = w / 2;
    return `H${x + w + f}Q${x + w} ${base} ${x + w} ${base + f}V${y}A${r + .8} ${r + .8} 0 0 1 ${x} ${y}V${base + f}Q${x} ${base} ${x - f} ${base}`;
  }).join("") + "H0Z");
  if (hands.matches) rooms.forEach(r => { const b = r.getBoundingClientRect(), p = 1 - (b.top + b.height) / (innerHeight + b.height); if (p > -.1 && p < 1.1) shine(r, 50 + 38 * Math.sin((p - .5) * 7), 50 + 14 * Math.cos(p * 9)); });
}
addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(bleed); } }, { passive: true });
addEventListener("resize", bleed); bleed();
