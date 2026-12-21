(function () {
  const canvas = document.getElementById("ambient-canvas");
  const ctx = canvas?.getContext("2d");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let particles = [];
  let raf = 0;
  let running = false;

  function isDark() {
    return document.documentElement.dataset.theme === "dark";
  }

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createParticle(randomY) {
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -16,
      r: 1.4 + Math.random() * 2.8,
      vy: 0.35 + Math.random() * 0.72,
      vx: (Math.random() - 0.5) * 0.45,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      opacity: 0.18 + Math.random() * 0.32,
    };
  }

  function resetParticles() {
    if (!canvas || !ctx) return;
    resizeCanvas();
    const count = Math.min(48, Math.max(22, Math.floor(window.innerWidth / 28)));
    particles = Array.from({ length: count }, function () {
      return createParticle(true);
    });
  }

  function drawFrame() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!isDark() || prefersReducedMotion?.matches) {
      running = false;
      return;
    }
    for (const p of particles) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.angle) * 0.25;
      p.angle += p.spin;
      if (p.y > canvas.height + 20) {
        p.y = -16;
        p.x = Math.random() * canvas.width;
      }
      if (p.x > canvas.width + 20) p.x = -20;
      if (p.x < -20) p.x = canvas.width + 20;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    raf = requestAnimationFrame(drawFrame);
  }

  function startSnow() {
    if (!canvas || !ctx) return;
    if (!isDark() || prefersReducedMotion?.matches) {
      running = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (running) return;
    running = true;
    resetParticles();
    drawFrame();
  }

  window.addEventListener("resize", function () {
    resizeCanvas();
    if (isDark() && !prefersReducedMotion?.matches) resetParticles();
  });
  window.addEventListener("hlr-themechange", startSnow);
  prefersReducedMotion?.addEventListener?.("change", startSnow);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSnow);
  } else {
    startSnow();
  }
})();
