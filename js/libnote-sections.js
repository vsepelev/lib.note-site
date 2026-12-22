(() => {
  "use strict";

  const root = document.querySelector(".libnote-additions");
  if (!root) return;

  // 1. Переключение экранов мокапа
  const tabs = Array.from(root.querySelectorAll(".ln-screen-tab"));
  const panels = Array.from(root.querySelectorAll(".ln-phone-screen[data-panel]"));
  const copy = {
    search: {
      kicker: "ПОИСК И ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ",
      title: "Ищите по автору или выбирайте из подборки по оценкам",
      description: "Переключайтесь между режимами «Все книги» и «Поиск по автору», получайте персональные рекомендации на основе ваших оценок и работайте в режимах «Онлайн» или «Офлайн».",
      benefit: "Точные научные и учебные издания за пару секунд."
    },
    book: {
      kicker: "КАРТОЧКА КНИГИ, РЕЙТИНГИ И МАГАЗИНЫ",
      title: "Оценки с LiveLib, озвучка аннотации и наличие в сетях",
      description: "Сравнивайте рейтинги Google Books, Open Library и LiveLib, слушайте голосовую озвучку аннотации, проверяйте наличие в Читай-городе, МДК и Буквоеде или читайте отзывы на Отзовике.",
      benefit: "Вся информация о книге и её покупке на одном экране."
    },
    shelf: {
      kicker: "МОЯ ПОЛКА И ЛИЧНЫЕ ЗАМЕТКИ (ОФЛАЙН)",
      title: "Фильтруйте по статусам и ведите конспекты без интернета",
      description: "Сортируйте книги по вкладкам «Все», «Буду читать», «Читаю» и «Прочитано», ищите по сохранённым заметкам и ставьте личные оценки даже без сети.",
      benefit: "Вся ваша библиография к курсовой всегда в кармане."
    },
    reader: {
      kicker: "ВСТРОЕННАЯ ЧИТАЛКА И ЭКРАНИЗАЦИИ",
      title: "Читайте первоисточники с закладками и настройкой шрифта",
      description: "Открывайте произведения из Викитеки и Project Gutenberg прямо в приложении, меняйте размер шрифта (А− / А+), ставьте закладки и находите экранизации во вкладке «Фильмы».",
      benefit: "Удобное чтение без сторонних программ и рекламы."
    }
  };

  const descriptionNodes = {
    kicker: root.querySelector("#screen-kicker"),
    title: root.querySelector("#screen-heading"),
    description: root.querySelector("#screen-description"),
    benefit: root.querySelector("#screen-benefit")
  };

  function activateScreen(name, moveFocus = false) {
    const content = copy[name];
    if (!content) return;

    tabs.forEach((tab) => {
      const active = tab.dataset.screen === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && moveFocus) tab.focus();
    });

    const phoneNav = root.querySelector("#ln-phone-nav");
    if (phoneNav) {
      if (name === "reader") {
        phoneNav.style.setProperty("display", "none", "important");
      } else {
        phoneNav.style.setProperty("display", "flex", "important");
        const activeTab = name === "shelf" ? "shelf" : "search";
        phoneNav.querySelectorAll(".ln-nav-tab").forEach((tab) => {
          tab.classList.toggle("is-current", tab.dataset.nav === activeTab);
        });
      }
    }

    panels.forEach((panel) => {
      const active = panel.dataset.panel === name;
      panel.hidden = !active;
      panel.classList.toggle("is-visible", active);
    });

    if (descriptionNodes.kicker) descriptionNodes.kicker.textContent = content.kicker;
    if (descriptionNodes.title) descriptionNodes.title.textContent = content.title;
    if (descriptionNodes.description) descriptionNodes.description.textContent = content.description;
    if (descriptionNodes.benefit) descriptionNodes.benefit.textContent = content.benefit;
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateScreen(tab.dataset.screen));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      activateScreen(tabs[nextIndex].dataset.screen, true);
    });
  });

  // 2. Слайдер секции 02 / Что внутри
  const archTrack = root.querySelector("#ln-arch-track");
  if (archTrack) {
    const slides = Array.from(archTrack.querySelectorAll(".ln-tech-card"));
    const dots = Array.from(root.querySelectorAll(".ln-dot"));
    const prevBtn = root.querySelector("#ln-slide-prev");
    const nextBtn = root.querySelector("#ln-slide-next");
    const counterEl = root.querySelector("#ln-slide-current");
    let currentSlide = 0;
    let slideTimer = null;

    const goToSlide = (index) => {
      currentSlide = (index + slides.length) % slides.length;
      archTrack.style.transform = `translateX(-${currentSlide * 100}%)`;

      slides.forEach((slide, i) => slide.classList.toggle("is-active", i === currentSlide));
      dots.forEach((dot, i) => dot.classList.toggle("is-active", i === currentSlide));
      if (counterEl) counterEl.textContent = String(currentSlide + 1).padStart(2, "0");
    };

    const resetAutoSlide = () => {
      if (slideTimer) clearInterval(slideTimer);
      slideTimer = setInterval(() => goToSlide(currentSlide + 1), 6000);
    };

    if (prevBtn) prevBtn.addEventListener("click", () => { goToSlide(currentSlide - 1); resetAutoSlide(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { goToSlide(currentSlide + 1); resetAutoSlide(); });
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        goToSlide(Number(dot.dataset.slide));
        resetAutoSlide();
      });
    });

    let touchStartX = 0;
    archTrack.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    archTrack.addEventListener("touchend", (e) => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 45) {
        goToSlide(diff > 0 ? currentSlide + 1 : currentSlide - 1);
        resetAutoSlide();
      }
    });

    archTrack.addEventListener("mouseenter", () => { if (slideTimer) clearInterval(slideTimer); });
    archTrack.addEventListener("mouseleave", resetAutoSlide);

    resetAutoSlide();
  }

  // 3. FAQ: один открытый ответ за раз
  const faqItems = Array.from(root.querySelectorAll(".ln-faq-item"));
  faqItems.forEach((item) => {
    const button = item.querySelector(".ln-faq-question");
    const answer = item.querySelector(".ln-faq-answer");
    if (!button || !answer) return;

    button.addEventListener("click", () => {
      const shouldOpen = button.getAttribute("aria-expanded") !== "true";

      faqItems.forEach((otherItem) => {
        const otherButton = otherItem.querySelector(".ln-faq-question");
        const otherAnswer = otherItem.querySelector(".ln-faq-answer");
        const isCurrent = otherItem === item;

        otherItem.classList.toggle("is-open", isCurrent && shouldOpen);
        otherButton.setAttribute("aria-expanded", String(isCurrent && shouldOpen));
        otherAnswer.hidden = !(isCurrent && shouldOpen);
      });
    });
  });

  // 4. Появление секций при прокрутке
  const revealItems = root.querySelectorAll(".ln-reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in-view");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-in-view"));
  }
})();