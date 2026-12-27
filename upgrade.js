/* Optional small improvements. Load AFTER script.js. */
(() => {
  // Make section jumps feel intentional for keyboard and screen-reader users.
  document.querySelectorAll('nav a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      if (target) setTimeout(() => target.focus({ preventScroll:true }), 50);
    });
  });
  // Give the clickable trailer a descriptive label while keeping its lazy embed.
  const trailer = document.getElementById('video');
  if (trailer) trailer.setAttribute('aria-label', 'Play Wasted Gorillas trailer (contains flashing lights and a loud scream)');
  // Expose the current monster name to assistive tech when the TV knob is used.
  const knob = document.querySelector('.knobs');
  const channels = [...document.querySelectorAll('.channels button')];
  if (knob && channels.length) {
    const update = () => {
      const current = channels.find(b => b.getAttribute('aria-pressed') === 'true');
      knob.setAttribute('aria-label', 'Next channel. Current monster: ' + (current?.textContent.trim() || 'unknown'));
    };
    channels.forEach(b => b.addEventListener('click', update));
    knob.addEventListener('click', update);
    update();
  }
})();
