(() => {
  "use strict";

  // 1. Плавный запуск счётчиков при появлении блока статистики на экране
  const runCounter = (el, delay = 0) => {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";

    const target = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || "";
    const duration = 1400;
    const startTime = performance.now() + delay;

    const tick = (now) => {
      if (now < startTime) {
        requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = Math.floor(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(tick);
  };

  const statsGrid = document.querySelector(".stats-grid");
  if (statsGrid && "IntersectionObserver" in window) {
    const statsObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        statsGrid.querySelectorAll(".stat-number").forEach((el, idx) => runCounter(el, idx * 120));
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    statsObserver.observe(statsGrid);
  }

  // 2. Плавное появление элементов при прокрутке
  const revealEls = document.querySelectorAll(".reveal-block, .reveal-stat, .ln-reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible", "is-in-view");
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible", "is-in-view"));
  }

  // 3. Плавная прокрутка по навигационным ссылкам
  document.querySelectorAll("[data-goto-slide]").forEach((link) => {
    link.addEventListener("click", (e) => {
      const targetId = link.getAttribute("href");
      const targetEl = targetId && document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
})();

