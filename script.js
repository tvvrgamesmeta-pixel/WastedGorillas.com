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
  count.textContent = `${days} ${days === 1 ? "day" : "days"} ${two(Math.floor(left / 3600) % 24)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)} left`;
  setTimeout(tick, 1000 - Date.now() % 1000);
}
tick();

// The TV: changing channel shows a burst of static, then the next monster.
const shots = [...document.querySelectorAll(".screen img")], keys = [...document.querySelectorAll(".channels button")], words = [...document.querySelectorAll(".about p")];
const canvas = document.querySelector(".screen canvas"), ink = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
let now = 0, until = 0, running = false;
function snow() {
  const left = until - performance.now();
  if (left <= 0) { canvas.style.opacity = 0; running = false; return; }
  const p = ink.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < p.data.length; i += 4) { const v = Math.random() * 255; p.data[i] = v * .55; p.data[i + 1] = p.data[i + 2] = v * .92; p.data[i + 3] = 255; }
  ink.putImageData(p, 0, 0);
  canvas.style.opacity = Math.min(1, left / 160);
  requestAnimationFrame(snow);
}
function channel(i) {
  if (i === now) return;
  now = i;
  if (!calm.matches) { until = performance.now() + 380; if (!running) { running = true; snow(); } }
  [shots, words].forEach(set => set.forEach((e, k) => e.classList.toggle("on", k === i)));
  keys.forEach((k, n) => k.setAttribute("aria-pressed", n === i));
}
keys.forEach((k, i) => k.addEventListener("click", () => channel(i)));
document.querySelector(".knobs").addEventListener("click", () => channel((now + 1) % shots.length));
