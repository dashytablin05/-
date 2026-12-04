(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const fadeLayer = document.getElementById("fade-layer");
  const hintEl = document.getElementById("controls-hint");

  const dialogueOverlay = document.getElementById("dialogue-overlay");
  const dialogueBg = document.getElementById("dialogue-bg");
  const dialogueTextEl = document.getElementById("dialogue-text");
  const dialogueNextEl = document.getElementById("dialogue-next");

  const desktopOverlay = document.getElementById("desktop-overlay");
  const desktopModal = document.getElementById("desktop-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  const iconTrash = document.getElementById("icon-trash");
  const iconFiles = document.getElementById("icon-files");
  const iconMessages = document.getElementById("icon-messages");
  const msgBadge = document.getElementById("msg-badge");

  const chatWindow = document.getElementById("chat-window");
  const chatContactsEl = document.getElementById("chat-contacts");
  const chatPeerAvatar = document.getElementById("chat-peer-avatar");
  const chatPeerName = document.getElementById("chat-peer-name");
  const chatPeerRole = document.getElementById("chat-peer-role");
  const chatMessagesEl = document.getElementById("chat-messages");
  const chatActionsEl = document.getElementById("chat-actions");
  const chatHeaderStatus = document.getElementById("chat-header-status");

  const minigameWindow = document.getElementById("minigame-window");
  const minigameTitle = document.getElementById("minigame-title");
  const minigameSub = document.getElementById("minigame-sub");
  const minigameBody = document.getElementById("minigame-body");

  const victoryOverlay = document.getElementById("victory-overlay");
  const xpBarTrack = document.getElementById("xp-bar-track");
  const xpBarFill = document.getElementById("xp-bar-fill");
  const xpFraction = document.getElementById("xp-fraction");
  const xpStars = document.getElementById("xp-stars");
  const xpParticles = document.getElementById("xp-particles");
  const victoryNextBtn = document.getElementById("victory-next-btn");

  const certOverlay = document.getElementById("certificate-overlay");
  const certNextBtn = document.getElementById("cert-next-btn");

  const gameoverOverlay = document.getElementById("gameover-overlay");
  const retryBtn = document.getElementById("retry-btn");

  const endOverlay = document.getElementById("end-overlay");
  const endConfettiCanvas = document.getElementById("end-confetti-canvas");
  const replayBtn = document.getElementById("replay-btn");

  const W = 960;
  const H = 540;

  // Load location background
  const locationImg = new Image();
  locationImg.src = "assets/location.jpg";

  // Bounds so no character ever leaves the screen
  const BOUNDS = { minX: 28, maxX: W - 28, minY: 66, maxY: H - 16 };
  const TABLE = { cx: 480, cy: 235, w: 184, h: 84 };
  const RED_BTN = { x: 432, y: 231 };
  const BLUE_BTN = { x: 528, y: 231 };
  const PC_POS = { x: 126, y: 200 };
  const HERO_SEAT = { x: 182, y: 250 };
  const DOOR_POS = { x: 478, y: 98 };

  let state = "BLACK_ROOM";
  let globalTime = 0;
  let lastTime = performance.now();

  const keys = {};
  let clickTarget = null;
  let pendingButtonChoice = null;

  const hero = {
    x: 480,
    y: 380,
    dir: "up",
    walkPhase: 0,
    moving: false,
    speed: 195,
  };

  const teacher = {
    x: 920,
    y: 250,
    dir: "left",
    walkPhase: 0,
    moving: false,
    speed: 145,
    chaseTime: 0,
    pointerPhase: 0,
    visible: false,
    hasPointer: false,
    partyHat: false,
    waypoints: [],
    onArrive: null,
  };

  let doorOpenAmount = 0; // 0 = closed, 1 = open
  let doorTarget = 0;

  // Dialogue typewriter state
  let dialogueQueue = [];
  let dialogueCurrentFull = "";
  let dialogueShownChars = 0;
  let dialogueTimer = 0;
  let dialogueOnDone = null;
  let dialogueBlipCounter = 0;

  // Quests state
  const QUEST_ORDER = ["lev", "andrey", "vanya"];
  const QUEST_DATA = {
    lev: {
      name: "Лев",
      role: "Участник СИР • Инфраструктура",
      avatar: "assets/avatar_lev.png",
      prompt: "Срочно! У меня горит дедлайн. Помоги мне!",
      mgTitle: "Квест Льва: Настройка сервера",
      mgSub: "Соедини провода",
    },
    andrey: {
      name: "Андрей",
      role: "Участник СИР • Бизнес-проекты",
      avatar: "assets/avatar_andrey.png",
      prompt: "Добрый день, нужна помощь с бизнес-проектом. Готов?",
      mgTitle: "Квест Андрея: Дорожная карта",
      mgSub: "Собери бизнес-пазл",
    },
    vanya: {
      name: "Ваня",
      role: "Участник СИР • Разработка",
      avatar: "assets/avatar_vanya.png",
      prompt: "Привет! Поможешь решить задачу? Пожалуйста!",
      mgTitle: "Квест Вани: Отладка кода",
      mgSub: "Поймай баги",
    },
  };

  let questProgress = {
    unlockedIndex: 0, // 0: lev unlocked, 1: andrey, 2: vanya
    completed: new Set(),
    unread: new Set(["lev"]),
    activeContact: "lev",
    xp: 0, // 0..3
  };

  let finaleTimer = 0;
  let endConfetti = [];
  let endConfettiRunning = false;

  // ===== Helpers =====
  function clampHero(entity) {
    entity.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, entity.x));
    entity.y = Math.max(BOUNDS.minY, Math.min(BOUNDS.maxY, entity.y));
  }

  function resolveTableCollision(entity) {
    const padX = 18;
    const padY = 14;
    const left = TABLE.cx - TABLE.w / 2 - padX;
    const right = TABLE.cx + TABLE.w / 2 + padX;
    const top = TABLE.cy - TABLE.h / 2 - padY;
    const bottom = TABLE.cy + TABLE.h / 2 + padY + 12;

    if (entity.x > left && entity.x < right && entity.y > top && entity.y < bottom) {
      const dLeft = Math.abs(entity.x - left);
      const dRight = Math.abs(right - entity.x);
      const dTop = Math.abs(entity.y - top);
      const dBottom = Math.abs(bottom - entity.y);
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dLeft) entity.x = left;
      else if (minD === dRight) entity.x = right;
      else if (minD === dTop) entity.y = top;
      else entity.y = bottom;
    }
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function fadeInstantToBlack() {
    fadeLayer.style.transition = "none";
    fadeLayer.style.opacity = "1";
  }

  function fadeTo(opacity, durationMs) {
    return new Promise((resolve) => {
      fadeLayer.style.transition = `opacity ${durationMs}ms ease`;
      // force reflow
      void fadeLayer.offsetWidth;
      fadeLayer.style.opacity = String(opacity);
      setTimeout(resolve, durationMs + 30);
    });
  }

  function resetAll() {
    state = "BLACK_ROOM";
    clickTarget = null;
    pendingButtonChoice = null;
    hero.x = 480;
    hero.y = 385;
    hero.dir = "up";
    hero.moving = false;

    teacher.visible = false;
    teacher.hasPointer = false;
    teacher.partyHat = false;
    teacher.waypoints = [];
    teacher.onArrive = null;
    teacher.chaseTime = 0;
    teacher.speed = 145;
    doorOpenAmount = 0;
    doorTarget = 0;

    questProgress = {
      unlockedIndex: 0,
      completed: new Set(),
      unread: new Set(["lev"]),
      activeContact: "lev",
      xp: 0,
    };

    dialogueOverlay.classList.add("hidden");
    desktopOverlay.classList.add("hidden");
    desktopModal.classList.add("hidden");
    chatWindow.classList.add("hidden");
    minigameWindow.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    certOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    endConfettiRunning = false;

    fadeLayer.style.transition = "none";
    fadeLayer.style.opacity = "0";
    hintEl.textContent = "WASD / Стрелки — идти • E / Пробел / Клик по кнопке — выбор";
  }

  // ===== Dialogue System =====
  function startDialogue(lines, onDone) {
    dialogueQueue = [...lines];
    dialogueOnDone = onDone;
    dialogueBg.src = "assets/dialog_teacher.png";
    dialogueOverlay.classList.remove("hidden");
    nextDialogueLine();
  }

  function nextDialogueLine() {
    if (dialogueQueue.length === 0) {
      dialogueOverlay.classList.add("hidden");
      if (dialogueOnDone) {
        const cb = dialogueOnDone;
        dialogueOnDone = null;
        cb();
      }
      return;
    }
    dialogueCurrentFull = dialogueQueue.shift();
    dialogueShownChars = 0;
    dialogueTimer = 0;
    dialogueTextEl.textContent = "";
    dialogueNextEl.classList.add("hidden");
  }

  function advanceDialogue() {
    if (dialogueOverlay.classList.contains("hidden")) return;
    if (dialogueShownChars < dialogueCurrentFull.length) {
      dialogueShownChars = dialogueCurrentFull.length;
      dialogueTextEl.textContent = dialogueCurrentFull;
      dialogueNextEl.classList.remove("hidden");
    } else {
      window.GameAudio.click();
      nextDialogueLine();
    }
  }

  dialogueOverlay.addEventListener("click", advanceDialogue);

  // ===== Scene Transitions =====
  function triggerRedButton() {
    if (state !== "BLACK_ROOM") return;
    state = "RED_CHASE";
    clickTarget = null;
    pendingButtonChoice = null;
    window.GameAudio.redAlert();
    hintEl.textContent = "БЕГИ! Кирилл Юрьевич преследует тебя!";

    teacher.visible = true;
    teacher.hasPointer = true;
    teacher.partyHat = false;
    teacher.x = 924;
    teacher.y = 240;
    teacher.dir = "left";
    teacher.speed = 145;
    teacher.chaseTime = 0;
    teacher.pointerPhase = 0;
  }

  async function triggerBlueButton() {
    if (state !== "BLACK_ROOM") return;
    state = "TRANSITION";
    clickTarget = null;
    pendingButtonChoice = null;
    window.GameAudio.click();

    // Instant black cut ("экран резко потухает") then gradual fade in ("постепенно осветляется")
    fadeInstantToBlack();
    await new Promise((r) => setTimeout(r, 400));

    state = "LAB_INTRO";
    hintEl.textContent = "Добро пожаловать в лабораторию СИР!";
    teacher.visible = true;
    teacher.hasPointer = false;
    teacher.partyHat = false;
    teacher.x = DOOR_POS.x;
    teacher.y = DOOR_POS.y;
    teacher.dir = "down";
    teacher.speed = 125;
    doorTarget = 1;

    await fadeTo(0, 1100);

    // Teacher walks from glass door to Hero seated at computer
    teacher.waypoints = [
      { x: DOOR_POS.x, y: 132 },
      { x: 252, y: 132 },
      { x: 242, y: 250 },
    ];
    teacher.onArrive = () => {
      teacher.dir = "left";
      teacher.moving = false;
      startDialogue(
        [
          'Поздравляю! Ты сделал правильный выбор! Теперь ты новый участник "СИР!".',
          "Выполняй квесты, зарабатывай баллы и прокачивай уровень своего скилла. В конце ты станешь работником лаборатории!",
          "Удачи!",
        ],
        () => {
          // Teacher turns around and quickly walks out!
          teacher.speed = 250;
          teacher.waypoints = [
            { x: 252, y: 132 },
            { x: DOOR_POS.x, y: 132 },
            { x: DOOR_POS.x, y: DOOR_POS.y },
          ];
          teacher.onArrive = () => {
            teacher.visible = false;
            doorTarget = 0;
            state = "WAIT_PC_CLICK";
            hintEl.textContent = 'Нажми на восклицательный знак "!" над компьютером';
          };
        }
      );
    };
  }

  async function openDesktopFromLab() {
    if (state !== "WAIT_PC_CLICK") return;
    state = "TRANSITION";
    window.GameAudio.click();
    await fadeTo(1, 750);

    state = "DESKTOP";
    hintEl.textContent = "Рабочий стол: открой «Сообщения» с красным уведомлением!";
    desktopOverlay.classList.remove("hidden");
    msgBadge.classList.remove("hidden");
    msgBadge.textContent = "1";
    window.GameAudio.notify();

    await fadeTo(0, 750);
  }

  // ===== Desktop & Chat Logic =====
  modalClose.addEventListener("click", () => {
    window.GameAudio.click();
    desktopModal.classList.add("hidden");
  });

  iconTrash.addEventListener("click", () => {
    window.GameAudio.click();
    modalTitle.textContent = "🗑️ Корзина";
    modalBody.innerHTML = `<p>Корзина пуста.</p><p style="color:#4b5d82">Все старые отговорки удалены. Время развиваться в СИР!</p>`;
    desktopModal.classList.remove("hidden");
  });

  iconFiles.addEventListener("click", () => {
    window.GameAudio.click();
    modalTitle.textContent = "📁 Файлы — Памятка СИР";
    modalBody.innerHTML = `
      <p><b>Сообщество инновационных решений (СИР)</b></p>
      <p>• Помогай команде и обменивайся знаниями.</p>
      <p>• Выполняй квесты и прокачивай скиллы!</p>
    `;
    desktopModal.classList.remove("hidden");
  });

  iconMessages.addEventListener("click", () => {
    window.GameAudio.click();
    desktopModal.classList.add("hidden");
    msgBadge.classList.add("hidden");
    openChatWindow();
  });

  function openChatWindow() {
    state = "CHAT";
    chatWindow.classList.remove("hidden");
    hintEl.textContent = "СИР-Мессенджер: прочитай сообщение и нажми «ОК»";
    renderChat();
  }

  function renderChat() {
    chatContactsEl.innerHTML = "";
    for (let i = 0; i <= questProgress.unlockedIndex; i++) {
      const id = QUEST_ORDER[i];
      const q = QUEST_DATA[id];
      const isDone = questProgress.completed.has(id);
      const isUnread = questProgress.unread.has(id);
      const item = document.createElement("button");
      item.className = "chat-contact" + (questProgress.activeContact === id ? " active" : "");
      item.innerHTML = `
        <img src="${q.avatar}" alt="${q.name}" />
        <div class="contact-meta">
          <div class="contact-name">${q.name}</div>
          <div class="contact-preview">${isDone ? "Выполнено ✓" : q.prompt}</div>
        </div>
        ${isUnread ? `<span class="contact-unread">1</span>` : isDone ? `<span class="contact-done">✓</span>` : ""}
      `;
      item.addEventListener("click", () => {
        window.GameAudio.click();
        questProgress.activeContact = id;
        questProgress.unread.delete(id);
        renderChat();
      });
      chatContactsEl.appendChild(item);
    }

    const activeId = questProgress.activeContact;
    questProgress.unread.delete(activeId);
    const active = QUEST_DATA[activeId];
    chatPeerAvatar.src = active.avatar;
    chatPeerName.textContent = active.name;
    chatPeerRole.textContent = active.role;

    const isDone = questProgress.completed.has(activeId);
    chatMessagesEl.innerHTML = `
      <div class="chat-bubble incoming">${active.prompt}</div>
      ${isDone ? `<div class="chat-bubble outgoing">ОК! Всё готово, задача выполнена!</div>` : ""}
    `;

    chatActionsEl.innerHTML = "";
    if (!isDone) {
      const okBtn = document.createElement("button");
      okBtn.className = "chat-ok-btn";
      okBtn.textContent = "ОК";
      okBtn.addEventListener("click", () => {
        window.GameAudio.click();
        launchMiniGame(activeId);
      });
      chatActionsEl.appendChild(okBtn);
    } else {
      const note = document.createElement("div");
      note.className = "chat-wait-note";
      note.textContent =
        questProgress.completed.size < 3
          ? "Ожидаем новое сообщение..."
          : "Все 3 задачи успешно выполнены!";
      chatActionsEl.appendChild(note);
    }
  }

  function launchMiniGame(questId) {
    state = "MINIGAME";
    chatWindow.classList.add("hidden");
    const q = QUEST_DATA[questId];
    minigameTitle.textContent = q.mgTitle;
    minigameSub.textContent = q.mgSub;
    minigameWindow.classList.remove("hidden");
    hintEl.textContent = `Мини-игра: ${q.mgSub}`;

    window.MiniGames[questId](minigameBody, () => {
      onMiniGameWin(questId);
    });
  }

  function onMiniGameWin(questId) {
    minigameWindow.classList.add("hidden");
    questProgress.completed.add(questId);
    const prevXp = questProgress.xp;
    questProgress.xp = Math.min(3, prevXp + 1);
    showVictoryScreen(prevXp, questProgress.xp);
  }

  function showVictoryScreen(fromXp, toXp) {
    state = "VICTORY";
    window.GameAudio.victory();
    victoryOverlay.classList.remove("hidden");
    victoryNextBtn.classList.add("hidden");
    xpStars.classList.add("hidden");
    xpStars.innerHTML = "";
    xpParticles.innerHTML = "";

    xpBarFill.style.width = `${(fromXp / 3) * 100}%`;
    xpFraction.textContent = `${fromXp}/3`;

    // Spawn 3 flying "1 XP" labels moving into the XP bar
    const trackRect = xpBarTrack.getBoundingClientRect();
    const overlayRect = victoryOverlay.getBoundingClientRect();
    const targetX = trackRect.left - overlayRect.left + trackRect.width * (toXp / 3) - 24;
    const targetY = trackRect.top - overlayRect.top + 4;

    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const fly = document.createElement("div");
        fly.className = "xp-fly-badge";
        fly.textContent = "1 XP";
        const startX = overlayRect.width / 2 + (i - 1) * 75 - 20;
        const startY = overlayRect.height * 0.56;
        fly.style.left = `${startX}px`;
        fly.style.top = `${startY}px`;
        xpParticles.appendChild(fly);

        requestAnimationFrame(() => {
          fly.style.transform = `translate(${targetX - startX}px, ${targetY - startY}px) scale(0.85)`;
          fly.style.opacity = "0.2";
        });

        setTimeout(() => {
          fly.remove();
          window.GameAudio.xpTick();
          const stepFraction = fromXp + (i + 1) / 3;
          xpBarFill.style.width = `${(stepFraction / 3) * 100}%`;
          if (i === 2) {
            xpFraction.textContent = `${toXp}/3`;
            if (toXp === 3) {
              spawnXpStars();
            }
            victoryNextBtn.classList.remove("hidden");
          }
        }, 620);
      }, i * 190);
    }
  }

  function spawnXpStars() {
    xpStars.classList.remove("hidden");
    const coords = [
      { left: "6%", top: "0px" },
      { left: "24%", top: "-10px" },
      { left: "48%", top: "36px" },
      { left: "72%", top: "-8px" },
      { left: "92%", top: "6px" },
      { left: "86%", top: "36px" },
    ];
    coords.forEach((c, idx) => {
      const s = document.createElement("span");
      s.className = "star-sparkle";
      s.textContent = "✦";
      s.style.left = c.left;
      s.style.top = c.top;
      s.style.animationDelay = `${idx * 0.12}s`;
      xpStars.appendChild(s);
    });
  }

  victoryNextBtn.addEventListener("click", () => {
    window.GameAudio.click();
    victoryOverlay.classList.add("hidden");
    openChatWindow();

    if (questProgress.completed.size === 1 && questProgress.unlockedIndex < 1) {
      chatHeaderStatus.textContent = "Печатает...";
      setTimeout(() => {
        if (state !== "CHAT") return;
        questProgress.unlockedIndex = 1;
        questProgress.unread.add("andrey");
        chatHeaderStatus.textContent = "Новое сообщение!";
        window.GameAudio.notify();
        renderChat();
      }, 1000);
    } else if (questProgress.completed.size === 2 && questProgress.unlockedIndex < 2) {
      chatHeaderStatus.textContent = "Печатает...";
      setTimeout(() => {
        if (state !== "CHAT") return;
        questProgress.unlockedIndex = 2;
        questProgress.unread.add("vanya");
        chatHeaderStatus.textContent = "Новое сообщение!";
        window.GameAudio.notify();
        renderChat();
      }, 1000);
    } else if (questProgress.completed.size === 3) {
      // Returned to chat briefly after 3rd quest -> fade into festive lab finale
      setTimeout(startFinaleLab, 900);
    }
  });

  async function startFinaleLab() {
    state = "TRANSITION";
    hintEl.textContent = "Стажировка пройдена!";
    await fadeTo(1, 900);

    chatWindow.classList.add("hidden");
    desktopOverlay.classList.add("hidden");

    state = "FINALE_LAB";
    teacher.visible = true;
    teacher.hasPointer = false;
    teacher.partyHat = true;
    teacher.x = DOOR_POS.x;
    teacher.y = DOOR_POS.y;
    teacher.dir = "down";
    teacher.speed = 135;
    doorTarget = 1;

    await fadeTo(0, 900);

    teacher.waypoints = [
      { x: DOOR_POS.x, y: 132 },
      { x: 252, y: 132 },
      { x: 242, y: 250 },
    ];
    teacher.onArrive = () => {
      teacher.dir = "left";
      teacher.moving = false;
      startDialogue(
        [
          'Поздравляем! Ты выполнил все рабочие задачи и прошел стажировку! Теперь ты официально сотрудник нашей лаборатории "СИР"!',
        ],
        () => {
          state = "CERTIFICATE";
          window.GameAudio.victory();
          certOverlay.classList.remove("hidden");
          hintEl.textContent = "Получен сертификат СИР!";
        }
      );
    };
  }

  certNextBtn.addEventListener("click", async () => {
    if (state !== "CERTIFICATE") return;
    window.GameAudio.click();
    state = "TRANSITION";
    await fadeTo(1, 800);

    certOverlay.classList.add("hidden");
    state = "FINALE_JUMP";
    finaleTimer = -0.8; // wait full 3 seconds after fade-in completes
    hintEl.textContent = "Ура! Команда СИР празднует успех!";
    await fadeTo(0, 800);
  });

  function showEndScreen() {
    state = "END";
    endOverlay.classList.remove("hidden");
    fadeLayer.style.transition = "opacity 350ms ease";
    fadeLayer.style.opacity = "0";
    hintEl.textContent = "Финал прототипа «СИР: Путь новатора»";
    startEndConfetti();
  }

  function startEndConfetti() {
    const ectx = endConfettiCanvas.getContext("2d");
    const colors = ["#ff4769", "#43a5ff", "#ffe047", "#54e879", "#c66bff", "#ffffff"];
    endConfetti = Array.from({ length: 75 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * -H,
      w: 5 + (i % 4) * 2,
      h: 5 + ((i + 1) % 3) * 2,
      vy: 65 + Math.random() * 95,
      vx: (Math.random() - 0.5) * 40,
      color: colors[i % colors.length],
    }));
    endConfettiRunning = true;

    let prev = performance.now();
    function loop(now) {
      if (!endConfettiRunning) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      ectx.clearRect(0, 0, W, H);
      for (const c of endConfetti) {
        c.y += c.vy * dt;
        c.x += c.vx * dt;
        if (c.y > H + 12) {
          c.y = -12;
          c.x = Math.random() * W;
        }
        ectx.fillStyle = c.color;
        ectx.fillRect(Math.round(c.x), Math.round(c.y), c.w, c.h);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  retryBtn.addEventListener("click", () => {
    window.GameAudio.click();
    resetAll();
  });

  replayBtn.addEventListener("click", () => {
    window.GameAudio.click();
    resetAll();
  });

  // ===== Input Handling =====
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
      if (!dialogueOverlay.classList.contains("hidden")) {
        advanceDialogue();
        return;
      }
      if (state === "BLACK_ROOM") {
        const dRed = dist(hero.x, hero.y, RED_BTN.x, RED_BTN.y + 34);
        const dBlue = dist(hero.x, hero.y, BLUE_BTN.x, BLUE_BTN.y + 34);
        if (dRed <= 65 && dRed <= dBlue) triggerRedButton();
        else if (dBlue <= 65) triggerBlueButton();
      } else if (state === "WAIT_PC_CLICK") {
        openDesktopFromLab();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;

    if (state === "BLACK_ROOM") {
      // Check if user clicked Red or Blue button
      if (dist(cx, cy, RED_BTN.x, RED_BTN.y) <= 32) {
        if (dist(hero.x, hero.y, RED_BTN.x, RED_BTN.y + 42) <= 58) {
          triggerRedButton();
        } else {
          clickTarget = { x: RED_BTN.x, y: TABLE.cy + TABLE.h / 2 + 22 };
          pendingButtonChoice = "red";
        }
        return;
      }
      if (dist(cx, cy, BLUE_BTN.x, BLUE_BTN.y) <= 32) {
        if (dist(hero.x, hero.y, BLUE_BTN.x, BLUE_BTN.y + 42) <= 58) {
          triggerBlueButton();
        } else {
          clickTarget = { x: BLUE_BTN.x, y: TABLE.cy + TABLE.h / 2 + 22 };
          pendingButtonChoice = "blue";
        }
        return;
      }
      pendingButtonChoice = null;
      clickTarget = {
        x: Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, cx)),
        y: Math.max(BOUNDS.minY, Math.min(BOUNDS.maxY, cy)),
      };
    } else if (state === "WAIT_PC_CLICK") {
      if (dist(cx, cy, PC_POS.x, PC_POS.y) <= 68 || dist(cx, cy, HERO_SEAT.x, HERO_SEAT.y) <= 55) {
        openDesktopFromLab();
      }
    }
  });

  // ===== Update Loop =====
  function updateTeacherWaypoints(dt) {
    if (!teacher.visible || teacher.waypoints.length === 0) {
      teacher.moving = false;
      return;
    }
    const target = teacher.waypoints[0];
    const dx = target.x - teacher.x;
    const dy = target.y - teacher.y;
    const d = Math.hypot(dx, dy);

    if (d < 4) {
      teacher.x = target.x;
      teacher.y = target.y;
      teacher.waypoints.shift();
      if (teacher.waypoints.length === 0 && teacher.onArrive) {
        const cb = teacher.onArrive;
        teacher.onArrive = null;
        cb();
      }
      return;
    }

    const step = Math.min(d, teacher.speed * dt);
    teacher.x += (dx / d) * step;
    teacher.y += (dy / d) * step;
    teacher.moving = true;
    teacher.walkPhase += dt * 10;

    if (Math.abs(dx) > Math.abs(dy)) {
      teacher.dir = dx < 0 ? "left" : "right";
    } else {
      teacher.dir = dy < 0 ? "up" : "down";
    }
    clampHero(teacher);
  }

  function update(dt) {
    globalTime += dt;

    // Smooth door animation
    doorOpenAmount += (doorTarget - doorOpenAmount) * Math.min(1, dt * 6);

    // Dialogue typewriter
    if (!dialogueOverlay.classList.contains("hidden") && dialogueShownChars < dialogueCurrentFull.length) {
      dialogueTimer += dt;
      const charsPerSec = 36;
      const targetChars = Math.min(dialogueCurrentFull.length, Math.floor(dialogueTimer * charsPerSec));
      if (targetChars > dialogueShownChars) {
        dialogueShownChars = targetChars;
        dialogueTextEl.textContent = dialogueCurrentFull.slice(0, dialogueShownChars);
        dialogueBlipCounter++;
        if (dialogueBlipCounter % 2 === 0) {
          window.GameAudio.blip();
        }
        if (dialogueShownChars >= dialogueCurrentFull.length) {
          dialogueNextEl.classList.remove("hidden");
        }
      }
    }

    if (state === "BLACK_ROOM" || state === "RED_CHASE") {
      let mx = 0;
      let my = 0;
      if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

      if (mx !== 0 || my !== 0) {
        clickTarget = null;
        pendingButtonChoice = null;
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        hero.x += mx * hero.speed * dt;
        hero.y += my * hero.speed * dt;
        hero.moving = true;
        hero.walkPhase += dt * 11;
        if (Math.abs(mx) > Math.abs(my)) hero.dir = mx < 0 ? "left" : "right";
        else hero.dir = my < 0 ? "up" : "down";
      } else if (clickTarget) {
        const dx = clickTarget.x - hero.x;
        const dy = clickTarget.y - hero.y;
        const d = Math.hypot(dx, dy);
        if (d < 5) {
          clickTarget = null;
          hero.moving = false;
          if (pendingButtonChoice === "red") triggerRedButton();
          else if (pendingButtonChoice === "blue") triggerBlueButton();
        } else {
          const step = Math.min(d, hero.speed * dt);
          hero.x += (dx / d) * step;
          hero.y += (dy / d) * step;
          hero.moving = true;
          hero.walkPhase += dt * 11;
          if (Math.abs(dx) > Math.abs(dy)) hero.dir = dx < 0 ? "left" : "right";
          else hero.dir = dy < 0 ? "up" : "down";
        }
      } else {
        hero.moving = false;
      }

      resolveTableCollision(hero);
      clampHero(hero);
    }

    if (state === "RED_CHASE") {
      teacher.chaseTime += dt;
      teacher.pointerPhase += dt;
      // Accelerates steadily and surges faster if chase lasts long
      const accel = teacher.chaseTime > 3.2 ? 95 : 40;
      teacher.speed = Math.min(460, teacher.speed + accel * dt);

      const dx = hero.x - teacher.x;
      const dy = hero.y - teacher.y;
      const d = Math.hypot(dx, dy);

      if (d > 1) {
        teacher.x += (dx / d) * teacher.speed * dt;
        teacher.y += (dy / d) * teacher.speed * dt;
        teacher.moving = true;
        teacher.walkPhase += dt * 12;
        if (Math.abs(dx) > Math.abs(dy)) teacher.dir = dx < 0 ? "left" : "right";
        else teacher.dir = dy < 0 ? "up" : "down";
      }
      clampHero(teacher);

      if (dist(hero.x, hero.y, teacher.x, teacher.y) < 28) {
        state = "GAMEOVER";
        fadeLayer.style.transition = "none";
        fadeLayer.style.opacity = "0";
        window.GameAudio.gameOver();
        gameoverOverlay.classList.remove("hidden");
        hintEl.textContent = "GAME OVER — попробуйте снова!";
      }
    }

    if (state === "LAB_INTRO" || state === "FINALE_LAB") {
      updateTeacherWaypoints(dt);
    }

    if (state === "FINALE_JUMP") {
      finaleTimer += dt;
      if (finaleTimer >= 3.0) {
        state = "TRANSITION";
        fadeTo(1, 700).then(showEndScreen);
      }
    }
  }

  // ===== Render Loop =====
  function drawGlassDoor(ctx) {
    // Matches top center glass door in Локация.jpg (444..511, y 22..96)
    const dx = 444;
    const dy = 22;
    const dw = 67;
    const dh = 74;

    if (doorOpenAmount > 0.04) {
      // Dark interior doorway revealed behind opening door
      ctx.fillStyle = "#080b14";
      ctx.fillRect(dx + 4, dy + 4, dw - 8, dh - 6);

      // Swinging door leaf
      const openW = Math.max(8, Math.round((dw - 8) * (1 - doorOpenAmount * 0.85)));
      ctx.fillStyle = "rgba(110, 195, 255, 0.72)";
      ctx.fillRect(dx + 4, dy + 4, openW, dh - 6);
      ctx.strokeStyle = "#e8d9be";
      ctx.lineWidth = 3;
      ctx.strokeRect(dx + 4, dy + 4, openW, dh - 6);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    if (state === "BLACK_ROOM" || state === "RED_CHASE" || state === "GAMEOVER") {
      // Pitch black room with crisp pixel border & subtle floor grid
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);

      // Faint room boundary frame so bounds are visually clear
      ctx.strokeStyle = "#2b2f45";
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, W - 28, H - 28);

      const dRed = dist(hero.x, hero.y, RED_BTN.x, RED_BTN.y + 34);
      const dBlue = dist(hero.x, hero.y, BLUE_BTN.x, BLUE_BTN.y + 34);
      let hl = null;
      if (state === "BLACK_ROOM") {
        if (dRed <= 65 && dRed <= dBlue) hl = "red";
        else if (dBlue <= 65) hl = "blue";
      }

      window.Sprites.drawTableWithButtons(ctx, TABLE.cx, TABLE.cy, hl);

      // Prompt over hovered/nearby button
      if (hl && state === "BLACK_ROOM") {
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = hl === "red" ? "#ff6673" : "#66b3ff";
        const label = hl === "red" ? "[E / Клик] Красная кнопка" : "[E / Клик] Синяя кнопка";
        ctx.fillText(label, TABLE.cx, TABLE.cy - 62);
      } else if (state === "BLACK_ROOM") {
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "#9aa4c2";
        ctx.fillText("Подойди к столу и выбери кнопку", TABLE.cx, 62);
      }

      // Depth-sort hero & teacher by Y
      const actors = [
        {
          id: "hero",
          x: hero.x,
          y: hero.y,
          dir: hero.dir,
          walkPhase: hero.walkPhase,
          moving: hero.moving,
        },
      ];
      if (teacher.visible) {
        actors.push({
          id: "teacher",
          x: teacher.x,
          y: teacher.y,
          dir: teacher.dir,
          walkPhase: teacher.walkPhase,
          moving: teacher.moving,
          hasPointer: teacher.hasPointer,
          pointerPhase: teacher.pointerPhase,
        });
      }
      actors.sort((a, b) => a.y - b.y);
      actors.forEach((a) => window.Sprites.drawCharacter(ctx, a.id, a));
      return;
    }

    // Lab Location scenes (LAB_INTRO, WAIT_PC_CLICK, TRANSITION, DESKTOP, FINALE_LAB, CERTIFICATE, FINALE_JUMP, END)
    if (locationImg.complete) {
      ctx.drawImage(locationImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1a1f30";
      ctx.fillRect(0, 0, W, H);
    }

    drawGlassDoor(ctx);

    const isFinale = ["FINALE_LAB", "CERTIFICATE", "FINALE_JUMP", "END"].includes(state);
    const isJumping = state === "FINALE_JUMP";

    if (isFinale) {
      window.Sprites.drawLabDecorations(ctx, globalTime);
    }

    const actors = [];

    // Hero sitting at computer #2 (stands slightly beside chair when jumping in finale)
    const heroJump = isJumping ? -Math.abs(Math.sin(globalTime * 8.5)) * 16 : 0;
    actors.push({
      id: "hero",
      x: isJumping ? HERO_SEAT.x + 16 : HERO_SEAT.x,
      y: HERO_SEAT.y,
      dir: isJumping ? "down" : "left",
      seated: !isJumping,
      partyHat: isFinale,
      smiling: isJumping,
      jumpY: heroJump,
    });

    if (isFinale) {
      const peers = [
        { id: "lev", x: 245, y: 318, dir: isJumping ? "down" : "up", phase: 0.9 },
        { id: "andrey", x: 292, y: 274, dir: isJumping ? "down" : "left", phase: 1.7 },
        { id: "vanya", x: 268, y: 196, dir: isJumping ? "down" : "down", phase: 2.5 },
      ];
      peers.forEach((p) => {
        actors.push({
          id: p.id,
          x: p.x,
          y: p.y,
          dir: p.dir,
          partyHat: true,
          smiling: isJumping,
          jumpY: isJumping ? -Math.abs(Math.sin(globalTime * 8.5 + p.phase)) * 16 : 0,
        });
      });
    }

    if (teacher.visible) {
      actors.push({
        id: "teacher",
        x: teacher.x,
        y: teacher.y,
        dir: isJumping ? "down" : teacher.dir,
        walkPhase: teacher.walkPhase,
        moving: teacher.moving,
        hasPointer: false,
        partyHat: teacher.partyHat,
        smiling: isJumping,
        jumpY: isJumping ? -Math.abs(Math.sin(globalTime * 8.5 + 0.4)) * 16 : 0,
      });
    }

    actors.sort((a, b) => a.y - b.y);
    actors.forEach((a) => window.Sprites.drawCharacter(ctx, a.id, a));

    if (state === "WAIT_PC_CLICK") {
      window.Sprites.drawExclamation(ctx, PC_POS.x, PC_POS.y, globalTime);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  resetAll();
  requestAnimationFrame(loop);
})();
