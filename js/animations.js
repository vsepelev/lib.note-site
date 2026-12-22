document.addEventListener('DOMContentLoaded', () => {
  const mascotCanvas = document.getElementById('mascot-canvas');
  const FPS = 14;
  let activeSpriteSheet = null;
  let frameBoxes = [];
  let currentFrame = 0;
  let lastFrameTime = 0;

  const extractFrameBoxes = (ctx, w, h) => {
    const data = ctx.getImageData(0, 0, w, h).data;
    const rowHasPixels = new Uint8Array(h);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) { rowHasPixels[y] = 1; break; }
      }
    }

    const rowSegments = [];
    let startY = -1;
    for (let y = 0; y < h; y++) {
      if (rowHasPixels[y] && startY === -1) startY = y;
      if ((!rowHasPixels[y] || y === h - 1) && startY !== -1) {
        const endY = rowHasPixels[y] ? y : y - 1;
        if (endY - startY > 25) rowSegments.push({ y1: startY, y2: endY });
        startY = -1;
      }
    }

    const boxes = [];
    for (const row of rowSegments) {
      const colHasPixels = new Uint8Array(w);
      for (let x = 0; x < w; x++) {
        for (let y = row.y1; y <= row.y2; y++) {
          if (data[(y * w + x) * 4 + 3] > 20) { colHasPixels[x] = 1; break; }
        }
      }

      let startX = -1;
      for (let x = 0; x < w; x++) {
        if (colHasPixels[x] && startX === -1) startX = x;
        if ((!colHasPixels[x] || x === w - 1) && startX !== -1) {
          const endX = colHasPixels[x] ? x : x - 1;
          if (endX - startX > 25) boxes.push({ x: startX, y: row.y1, w: endX - startX + 1, h: row.y2 - row.y1 + 1 });
          startX = -1;
        }
      }
    }
    return boxes;
  };

  const loadAndPrepareSprite = (src, grid = { cols: 5, rows: 5 }) => {
    const img = new Image();
    img.src = src;

    img.onload = () => {
      const { width: w, height: h } = img;
      const offscreen = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const offCtx = offscreen.getContext('2d');
      offCtx.drawImage(img, 0, 0);

      try {
        const imgData = offCtx.getImageData(0, 0, w, h);
        const data = imgData.data;

        if (data[3] > 240 && data[0] > 235 && data[1] > 235 && data[2] > 235) {
          const visited = new Uint8Array(w * h);
          const queue = new Int32Array(w * h);
          let head = 0, tail = 0;

          const push = (x, y) => {
            const idx = y * w + x;
            if (visited[idx]) return;
            const p = idx * 4;
            if (data[p] > 230 && data[p + 1] > 230 && data[p + 2] > 230) {
              visited[idx] = 1;
              queue[tail++] = idx;
            }
          };

          for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
          for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }

          while (head < tail) {
            const idx = queue[head++];
            data[idx * 4 + 3] = 0;
            const x = idx % w, y = (idx - x) / w;
            if (x > 0) push(x - 1, y);
            if (x < w - 1) push(x + 1, y);
            if (y > 0) push(x, y - 1);
            if (y < h - 1) push(x, y + 1);
          }
          offCtx.putImageData(imgData, 0, 0);
        }

        const boxes = extractFrameBoxes(offCtx, w, h);
        if (boxes.length > 0) frameBoxes = boxes;
      } catch {
        const cols = grid.cols || 5, rows = grid.rows || 5;
        const cellW = Math.floor(w / cols), cellH = Math.floor(h / rows);
        frameBoxes = Array.from({ length: cols * rows }, (_, i) => ({
          x: (i % cols) * cellW,
          y: Math.floor(i / cols) * cellH,
          w: cellW,
          h: cellH
        }));
      }

      if (frameBoxes.length > 0 && mascotCanvas) {
        mascotCanvas.width = Math.max(...frameBoxes.map(b => b.w)) + 16;
        mascotCanvas.height = Math.max(...frameBoxes.map(b => b.h)) + 16;
      }
      activeSpriteSheet = offscreen;
      currentFrame = 0;
    };
  };

  if (mascotCanvas) {
    const ctx = mascotCanvas.getContext('2d');
    const frameInterval = 1000 / FPS;

    const renderLoop = (timestamp) => {
      if (activeSpriteSheet && frameBoxes.length > 0 && timestamp - lastFrameTime >= frameInterval) {
        lastFrameTime = timestamp;
        const box = frameBoxes[currentFrame];
        ctx.clearRect(0, 0, mascotCanvas.width, mascotCanvas.height);
        ctx.drawImage(
          activeSpriteSheet,
          box.x, box.y, box.w, box.h,
          Math.floor((mascotCanvas.width - box.w) / 2),
          mascotCanvas.height - box.h - 8,
          box.w, box.h
        );
        currentFrame = (currentFrame + 1) % frameBoxes.length;
      }
      requestAnimationFrame(renderLoop);
    };

    loadAndPrepareSprite(mascotCanvas.dataset.src || 'mascot_curious.webp', { cols: 5, rows: 5 });
    requestAnimationFrame(renderLoop);
  }

  const rolesData = {
    researcher: {
      title: 'РЕЖИМ ИССЛЕДОВАТЕЛЯ',
      subtitle: 'ПОИСК УЧЕБНОЙ И НАУЧНОЙ ЛИТЕРАТУРЫ ПО ДИСЦИПЛИНАМ',
      desc: 'Находите проверенные учебники, монографии и статьи по названию, автору или ISBN. Фильтруйте выдачу по году издания, количеству страниц и проверяйте наличие печатных книг в розничных сетях.',
      mascot: 'mascot_curious.webp',
      grid: { cols: 5, rows: 5 }
    },
    reader: {
      title: 'ВСТРОЕННАЯ ЧИТАЛКА',
      subtitle: 'ЧТЕНИЕ КНИГ ИЗ ОБЩЕСТВЕННОГО ДОСТОЯНИЯ И ОЗВУЧКА ТЕКСТА',
      desc: 'Открывайте полные тексты произведений из Викитеки и Project Gutenberg прямо в приложении, настраивайте размер шрифта или включайте голосовую озвучку аннотаций в дороге.',
      mascot: 'mascot_book.webp',
      grid: { cols: 5, rows: 5 }
    },
    notetaker: {
      title: 'МОЯ ПОЛКА И КОНСПЕКТЫ',
      subtitle: 'ЦИТАТЫ, ЗАКЛАДКИ И ЛИЧНЫЕ ЗАМЕТКИ К КАЖДОЙ КНИГЕ',
      desc: 'Сохраняйте нужные издания на «Мою полку», выделяйте важные абзацы для рефератов и прикрепляйте собственные комментарии — все записи хранятся локально в базе Room.',
      mascot: 'mascot_happy.webp',
      grid: { cols: 5, rows: 5 }
    },
    exam: {
      title: 'ПОДГОТОВКА К СЕССИИ 100% ОФЛАЙН',
      subtitle: 'ДОСТУП К МАТЕРИАЛАМ БЕЗ ИНТЕРНЕТА В АУДИТОРИИ И МЕТРО',
      desc: 'Вся ваша библиография, статусы чтения, закладки и конспекты доступны автономно. Повторяйте ключевые тезисы перед зачётом или экзаменом даже при полном отсутствии сети.',
      mascot: 'mascot_celebrate.webp',
      grid: { cols: 5, rows: 4 }
    }
  };

  const roleButtons = document.querySelectorAll('.role-item[data-role]');
  const titleEl = document.getElementById('role-title');
  const subtitleEl = document.getElementById('role-subtitle');
  const descEl = document.getElementById('role-desc');

  const activateRole = (roleKey) => {
    const data = rolesData[roleKey];
    if (!data) return;

    roleButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.role === roleKey));
    titleEl.textContent = data.title;
    subtitleEl.textContent = data.subtitle;
    descEl.textContent = data.desc;
    if (data.mascot) loadAndPrepareSprite(data.mascot, data.grid);
  };

  roleButtons.forEach((btn) => btn.addEventListener('click', () => activateRole(btn.dataset.role)));
  document.querySelectorAll('[data-trigger-role]').forEach((link) => {
    link.addEventListener('click', () => activateRole(link.dataset.triggerRole));
  });
});
