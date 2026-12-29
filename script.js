const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)"), $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const keep = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

// Links from links.js
all("[data-link]").forEach(a => {
  const url = typeof LINKS === "undefined" ? "" : LINKS[a.dataset.link];
  if (url) { a.href = url; if (!a.matches(".now")) a.hidden = false; } // .now waits for release day
});

// The loading screen: only on the first visit. It waits for the fonts and the first pictures, but never long.
if (root.classList.contains("first")) {
  const loader = $(".loader"), wait = ms => new Promise(r => setTimeout(r, ms));
  requestAnimationFrame(() => requestAnimationFrame(() => loader.classList.add("up")));
  const pictures = all("img:not([loading])").map(i => i.decode().catch(() => {})), fonts = document.fonts ? document.fonts.ready : null;
  Promise.all([wait(1300), Promise.race([Promise.all([...pictures, fonts]), wait(3200)])]).then(async () => {
    loader.classList.add("full");
    await wait(430);
    root.classList.replace("first", "arrive");
  });
}
$(".curtain").addEventListener("animationend", e => { if (e.animationName === "drain") root.classList.remove("arrive"); });

// The menu on phones
const burger = $(".burger"), menu = $("#menu"), rest = [$("main"), $("footer"), $(".home"), $(".skip")], small = matchMedia("(max-width: 52rem)");
[...menu.children].forEach((a, i) => a.style.setProperty("--i", i));
function open(on) {
  root.classList.toggle("open", on);
  burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "Close the menu" : "Open the menu");
  rest.forEach(e => e.inert = on);
}
burger.addEventListener("click", () => open(!root.classList.contains("open")));
addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) { open(false); burger.focus(); } });
small.addEventListener("change", () => open(false));

// Going to another page: blood pours over this one, and runs off the next one.
const inside = a => a && a.href && !a.target && a.protocol === location.protocol && a.host === location.host && a.pathname !== location.pathname;
document.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  if (a && menu.contains(a) && !a.target && !inside(a)) { e.preventDefault(); open(false); scrollTo(0, 0); return; } // the page you're already on
  if (!inside(a) || calm.matches) return;
  e.preventDefault();
  if (root.classList.contains("leave")) return;
  keep("go", "1");
  root.classList.remove("arrive"); root.classList.add("leave");
  setTimeout(() => location.href = a.href, 440);
  setTimeout(() => root.classList.remove("leave"), 6000); // if the next page never comes
});
addEventListener("pageshow", e => { if (e.persisted) { root.classList.remove("leave", "arrive", "first"); keep("go", ""); open(false); } });
// Get a page ready as soon as you point at its link, so the blood never has to wait.
const ready = new Set();
["pointerover", "touchstart", "focusin"].forEach(t => document.addEventListener(t, e => {
  const a = e.target.closest && e.target.closest("a");
  if (!inside(a) || !a.protocol.startsWith("http") || ready.has(a.pathname)) return;
  ready.add(a.pathname);
  const l = document.createElement("link"); l.rel = "prefetch"; l.href = a.pathname; document.head.append(l);
}, { passive: true }));
// Links to the old one page site
if ($("#trailer") && ["#monsters", "#modes", "#maps"].includes(location.hash)) location.replace(location.hash.slice(1) + ".html");

// Release day
const [y, m, d] = RELEASE.split("-").map(Number), day = new Date(y, m - 1, d), count = $("#count");
const said = "Out " + day.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }).replace(/ (\d+,)/, "\u00a0$1"); // never "January" on one line and "7" on the next
function tick() {
  const left = Math.ceil((day - Date.now()) / 1000), out = left <= 0;
  all(".release").forEach(e => { const t = out ? "Out now" : said; if (e.textContent !== t) e.textContent = t; });
  all(".soon").forEach(e => { e.hidden = out; });
  all(".now").forEach(e => { e.hidden = !out || (e.matches("a") && !e.href); });
  const trailer = $(".act a[href='#trailer']"), get = $(".act .now"); if (trailer && get) trailer.classList.toggle("plain", !get.hidden); // one red button at a time
  if (count) {
    count.hidden = out;
    const two = n => String(n).padStart(2, "0"), days = Math.floor(left / 86400);
    const parts = [[days, days === 1 ? "day" : "days"], [two(Math.floor(left / 3600) % 24), "hours"], [two(Math.floor(left / 60) % 60), "min"], [two(left % 60), "sec"]];
    count.replaceChildren(...parts.map(([n, word]) => { const s = document.createElement("span"), b = document.createElement("b"); b.textContent = n; s.append(b, " " + word); return s; }));
  }
  if (!out) setTimeout(tick, 1000 - Date.now() % 1000);
}
tick();

// The trailer: nothing loads from YouTube until someone presses play.
const video = $("#video");
all('a[href*="youtu.be/"]').forEach(a => a.href = "https://youtu.be/" + TRAILER);
if (video) video.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || location.protocol === "file:") return; // YouTube only plays inside a real website
  e.preventDefault();
  const box = document.createElement("div"), f = document.createElement("iframe");
  box.className = "video"; f.title = "Wasted Gorillas trailer"; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  f.referrerPolicy = "strict-origin-when-cross-origin"; f.src = `https://www.youtube-nocookie.com/embed/${TRAILER}?autoplay=1&rel=0`;
  box.append(f); video.replaceWith(box); f.focus();
});

// The TV: changing channel shows a burst of static, then the next monster.
if ($(".tv")) {
  const shots = all(".screen img"), keys = all(".channels button"), words = all(".about p"), strip = $(".channels"), tv = $(".tv");
  const canvas = $(".screen canvas"), ink = canvas.getContext("2d"), film = $(".screen video");
  const saver = navigator.connection && navigator.connection.saveData; // no clips for people saving data
  // The other monsters' pictures wait until the page is done, or until someone picks one
  const fetchShot = i => { const e = shots[i]; if (e.dataset.src) { e.srcset = e.dataset.srcset; e.src = e.dataset.src; delete e.dataset.src; } };
  if (!saver) addEventListener("load", () => setTimeout(() => shots.forEach((_, i) => fetchShot(i)), 800));
  let now = 0, until = 0, running = false, seen = false;
  const snow = () => {
    const left = until - performance.now();
    if (left <= 0) { canvas.style.opacity = 0; running = false; return; }
    const p = ink.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < p.data.length; i += 4) { const v = Math.random() * 255; p.data[i] = v * .55; p.data[i + 1] = p.data[i + 2] = v * .92; p.data[i + 3] = 255; }
    ink.putImageData(p, 0, 0);
    canvas.style.opacity = Math.min(1, left / 160);
    requestAnimationFrame(snow);
  };
  const burst = () => { if (calm.matches) return; until = performance.now() + 380; if (!running) { running = true; snow(); } };
  // Each monster is a short clip. The still picture stays underneath until the clip is ready.
  const roll = () => {
    if (!seen || calm.matches || saver) { film.pause(); return; }
    const src = "img/" + keys[now].dataset.id + ".mp4";
    if (film.getAttribute("src") !== src) { film.classList.remove("on"); film.src = src; }
    film.play().catch(() => {});
  };
  const channel = i => {
    i = (i + keys.length) % keys.length;
    if (i === now) return;
    now = i; fetchShot(i);
    burst(); roll();
    [shots, words].forEach(set => set.forEach((e, k) => e.classList.toggle("on", k === i)));
    keys.forEach((k, n) => k.setAttribute("aria-pressed", n === i));
    const k = keys[i]; // on phones the strip slides along
    strip.scrollTo({ left: k.offsetLeft - strip.offsetLeft - (strip.clientWidth - k.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
  };
  film.muted = true;
  film.addEventListener("playing", () => film.classList.add("on"));
  film.addEventListener("ended", () => { burst(); film.currentTime = 0; roll(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; roll(); }, { threshold: .25 }).observe(film);
  calm.addEventListener("change", () => { film.classList.remove("on"); film.removeAttribute("src"); film.load(); roll(); });
  keys.forEach((k, i) => k.addEventListener("click", () => channel(i)));
  $(".knobs").addEventListener("click", () => channel(now + 1));
  // Swipe the screen to change channel
  let from = null;
  tv.addEventListener("pointerdown", e => from = e.pointerType === "mouse" ? null : [e.clientX, e.clientY]);
  tv.addEventListener("pointerup", e => {
    if (!from) return;
    const x = e.clientX - from[0], y = e.clientY - from[1]; from = null;
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) channel(now + (x < 0 ? 1 : -1));
  });
  tv.addEventListener("pointercancel", () => from = null);
  const asked = () => { const i = keys.findIndex(k => "#" + k.dataset.id === location.hash); if (i >= 0) channel(i); };
  addEventListener("hashchange", asked); asked();
}

// The maps: the lights are out. Your mouse is the flashlight; on a phone it sweeps as you scroll.
const rooms = all(".room"), lights = $("#lights");
const shine = (r, x, y) => { r.style.setProperty("--x", x + "%"); r.style.setProperty("--y", y + "%"); };
if (lights) {
  const maps = $("#maps"), dark = on => { maps.classList.toggle("dark", on); lights.textContent = on ? "Turn the lights on" : "Turn the lights off"; };
  lights.hidden = false; dark(!calm.matches);
  lights.addEventListener("click", () => dark(!maps.classList.contains("dark")));
  rooms.forEach(r => r.addEventListener("pointermove", e => {
    const b = r.getBoundingClientRect(); shine(r, (e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100);
  }));
}

// A link straight to one question opens it
const question = () => { const q = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (q && q.tagName === "DETAILS") q.open = true; };
addEventListener("hashchange", question); question();

// You start out clean. The further down you go, the more it bleeds.
const blood = $(".blood"), hands = matchMedia("(hover: none)");
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, drips = [];
for (let x = 14; x < 4000;) { const w = 5 + rnd() * 9; drips.push([x, w, .10 + rnd() ** 2.6 * .9]); x += w + 14 + rnd() * 34; }
const shape = document.createElementNS("http://www.w3.org/2000/svg", "path"); blood.append(shape);
let waiting = false, long = 1, H = 60; // measured only when the page changes size, so scrolling stays smooth
const measure = () => { long = Math.max(1, root.scrollHeight - innerHeight); H = blood.clientHeight; bleed(); };
function bleed() {
  waiting = false;
  const k = Math.min(1, Math.max(0, scrollY / long));
  root.classList.toggle("wet", scrollY > 24);
  const W = innerWidth, base = 5 * Math.min(1, k * 6), f = 7 * Math.min(1, k * 5);
  blood.setAttribute("viewBox", `0 0 ${W} ${H}`);
  shape.setAttribute("d", scrollY <= 24 ? "" : `M0 0H${W}V${base}` + drips.filter(([x]) => x < W - 20).reverse().map(([x, w, l]) => {
    const y = base + f + (H - base - f - w) * l * k, r = w / 2;
    return `H${x + w + f}Q${x + w} ${base} ${x + w} ${base + f}V${y}A${r + .8} ${r + .8} 0 0 1 ${x} ${y}V${base + f}Q${x} ${base} ${x - f} ${base}`;
  }).join("") + "H0Z");
  if (hands.matches) rooms.forEach(r => { const b = r.getBoundingClientRect(), p = 1 - (b.top + b.height) / (innerHeight + b.height); if (p > -.1 && p < 1.1) shine(r, 50 + 38 * Math.sin((p - .5) * 7), 50 + 14 * Math.cos(p * 9)); });
}
addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(bleed); } }, { passive: true });
addEventListener("resize", measure); new ResizeObserver(measure).observe(document.body);
