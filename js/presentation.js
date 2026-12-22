(() => {
  "use strict";

  const track = document.getElementById("deck-track");
  const slides = Array.from(document.querySelectorAll(".deck-slide"));
  const dots = Array.from(document.querySelectorAll(".deck-dot"));
  const prevBtn = document.getElementById("deck-prev");
  const nextBtn = document.getElementById("deck-next");
  const counterEl = document.getElementById("deck-current");

  if (!track || slides.length === 0) return;

  let currentIndex = 0;
  let isAnimating = false;
  let hintTimer = null;
  const LOCK_DURATION = 900;

  // Анимация счётчиков на 2-м слайде
  const runSlideCounters = (slideEl) => {
    const counters = slideEl.querySelectorAll(".stat-number");
    counters.forEach((el, idx) => {
      if (el.dataset.counted === "true") return;
      el.dataset.counted = "true";

      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || "";
      const duration = 1400;
      const startTime = performance.now() + idx * 120;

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
    });
  };

  // Активация анимаций внутри текущего слайда
  const revealSlideContent = (slideEl) => {
    slideEl.querySelectorAll(".reveal-block, .reveal-stat").forEach((el) => {
      el.classList.add("is-visible");
    });
    slideEl.querySelectorAll(".ln-reveal").forEach((el) => {
      el.classList.add("is-in-view");
    });
    runSlideCounters(slideEl);
  };

  // Переход к нужному слайду
  const goToSlide = (index) => {
    const targetIndex = Math.max(0, Math.min(slides.length - 1, index));
    if (targetIndex === currentIndex && slides[targetIndex].dataset.initialized) return;

    currentIndex = targetIndex;
    slides[currentIndex].dataset.initialized = "true";
    slides[currentIndex].scrollTop = 0;

    track.style.transform = `translateY(-${currentIndex * 100}%)`;

    if (hintTimer) clearTimeout(hintTimer);

    dots.forEach((dot, i) => {
      const isCurrent = i === currentIndex;
      dot.classList.toggle("is-active", isCurrent);
      dot.classList.toggle("show-hint", isCurrent);
      dot.setAttribute("aria-selected", String(isCurrent));
    });

    hintTimer = setTimeout(() => {
      dots.forEach((dot) => dot.classList.remove("show-hint"));
    }, 2000);

    if (counterEl) {
      counterEl.textContent = String(currentIndex + 1).padStart(2, "0");
    }

    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === slides.length - 1;

    revealSlideContent(slides[currentIndex]);
  };

  const stepSlide = (delta) => {
    if (isAnimating) return;
    const next = currentIndex + delta;
    if (next < 0 || next >= slides.length) return;

    isAnimating = true;
    goToSlide(next);
    setTimeout(() => {
      isAnimating = false;
    }, LOCK_DURATION);
  };

  // Колёсико мыши (с учётом внутренней прокрутки слайда)
  window.addEventListener("wheel", (e) => {
    if (isAnimating) return;
    const activeSlide = slides[currentIndex];
    const atTop = activeSlide.scrollTop <= 2;
    const atBottom = activeSlide.scrollTop + activeSlide.clientHeight >= activeSlide.scrollHeight - 2;

    if (e.deltaY > 25 && atBottom) {
      stepSlide(1);
    } else if (e.deltaY < -25 && atTop) {
      stepSlide(-1);
    }
  }, { passive: true });

  // Клавиатура (стрелки, PageUp/PageDown)
  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      stepSlide(1);
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      stepSlide(-1);
    }
  });

  // Свайп на сенсорных экранах
  let touchStartY = 0;
  window.addEventListener("touchstart", (e) => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener("touchend", (e) => {
    if (isAnimating) return;
    const diff = touchStartY - e.changedTouches[0].clientY;
    const activeSlide = slides[currentIndex];
    const atTop = activeSlide.scrollTop <= 2;
    const atBottom = activeSlide.scrollTop + activeSlide.clientHeight >= activeSlide.scrollHeight - 2;

    if (diff > 55 && atBottom) stepSlide(1);
    else if (diff < -55 && atTop) stepSlide(-1);
  }, { passive: true });

  // Клик по точкам навигации справа
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.dataset.slideIndex);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  // Клик по стрелкам в углу
  if (prevBtn) prevBtn.addEventListener("click", () => stepSlide(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => stepSlide(1));

  // Клик по якорным ссылкам в шапке и кнопках (data-goto-slide)
  document.querySelectorAll("[data-goto-slide]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const idx = Number(link.dataset.gotoSlide);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  // Запуск 1-го слайда
  goToSlide(0);
})();
