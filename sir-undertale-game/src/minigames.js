(() => {
  /**
   * Mini-game 1 (Лев): Connect the 4 server wires.
   * Supports click-pair (left -> right) or drag/hover preview.
   */
  function startWiresGame(container, onWin) {
    container.innerHTML = `
      <div class="mg-instruction">Соедини каждый канал слева с таким же цветом справа!</div>
      <div class="wires-board" id="wires-board">
        <svg class="wires-svg" id="wires-svg"></svg>
        <div class="wires-col" id="wires-left"></div>
        <div class="wires-col" id="wires-right"></div>
      </div>
      <div class="mg-status-bar" id="wires-status">Соединено: 0 / 4</div>
    `;

    const pairs = [
      { id: "red", label: "ПИТАНИЕ", color: "#ff3b52" },
      { id: "blue", label: "СЕТЬ СИР", color: "#3b9eff" },
      { id: "yellow", label: "ДАННЫЕ", color: "#ffd84d" },
      { id: "green", label: "СЕРВЕР", color: "#45e67b" },
    ];
    const rightOrder = [pairs[2], pairs[0], pairs[3], pairs[1]];

    const board = document.getElementById("wires-board");
    const svg = document.getElementById("wires-svg");
    const leftCol = document.getElementById("wires-left");
    const rightCol = document.getElementById("wires-right");
    const statusEl = document.getElementById("wires-status");

    const connected = new Set();
    let selectedLeft = null;
    let pointerPos = null;
    let won = false;

    const leftEls = {};
    const rightEls = {};

    pairs.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "wire-node left";
      btn.innerHTML = `<span>${p.label}</span><span class="wire-pin" style="background:${p.color}"></span>`;
      btn.addEventListener("click", () => {
        if (won || connected.has(p.id)) return;
        window.GameAudio.click();
        selectedLeft = p.id;
        Object.values(leftEls).forEach((el) => el.classList.remove("selected"));
        btn.classList.add("selected");
        redrawLines();
      });
      leftEls[p.id] = btn;
      leftCol.appendChild(btn);
    });

    rightOrder.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "wire-node right";
      btn.innerHTML = `<span>${p.label}</span><span class="wire-pin" style="background:${p.color}"></span>`;
      btn.addEventListener("click", () => {
        if (won || !selectedLeft || connected.has(p.id)) return;
        if (selectedLeft === p.id) {
          connected.add(p.id);
          leftEls[p.id].classList.remove("selected");
          leftEls[p.id].classList.add("connected");
          btn.classList.add("connected");
          selectedLeft = null;
          window.GameAudio.snap();
          statusEl.textContent = `Соединено: ${connected.size} / 4`;
          redrawLines();
          if (connected.size === 4) {
            won = true;
            setTimeout(onWin, 350);
          }
        } else {
          window.GameAudio.redAlert();
          btn.style.borderColor = "#ff3b52";
          setTimeout(() => {
            btn.style.borderColor = "#fff";
          }, 220);
        }
      });
      rightEls[p.id] = btn;
      rightCol.appendChild(btn);
    });

    board.addEventListener("pointermove", (e) => {
      if (!selectedLeft) return;
      const r = board.getBoundingClientRect();
      pointerPos = { x: e.clientX - r.left, y: e.clientY - r.top };
      redrawLines();
    });

    function centerOfPin(el, isLeft) {
      const bRect = board.getBoundingClientRect();
      const pin = el.querySelector(".wire-pin").getBoundingClientRect();
      return {
        x: pin.left - bRect.left + pin.width / 2 + (isLeft ? 4 : -4),
        y: pin.top - bRect.top + pin.height / 2,
      };
    }

    function redrawLines() {
      svg.innerHTML = "";
      connected.forEach((id) => {
        const pair = pairs.find((x) => x.id === id);
        const a = centerOfPin(leftEls[id], true);
        const b = centerOfPin(rightEls[id], false);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.setAttribute("stroke", pair.color);
        line.setAttribute("stroke-width", "7");
        line.setAttribute("stroke-linecap", "square");
        svg.appendChild(line);
      });

      if (selectedLeft && pointerPos) {
        const pair = pairs.find((x) => x.id === selectedLeft);
        const a = centerOfPin(leftEls[selectedLeft], true);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", pointerPos.x);
        line.setAttribute("y2", pointerPos.y);
        line.setAttribute("stroke", pair.color);
        line.setAttribute("stroke-width", "5");
        line.setAttribute("stroke-dasharray", "8 6");
        svg.appendChild(line);
      }
    }
  }

  /**
   * Mini-game 2 (Андрей): Startup Roadmap Puzzle.
   * Drag & drop OR click-to-place 4 shuffled project stages onto slots 1..4.
   */
  function startPuzzleGame(container, onWin) {
    container.innerHTML = `
      <div class="mg-instruction">Перетащи (или кликни) этапы бизнес-проекта в нужные ячейки!</div>
      <div class="puzzle-area">
        <div class="puzzle-board" id="puzzle-board"></div>
        <div class="puzzle-tray" id="puzzle-tray"></div>
      </div>
      <div class="mg-status-bar" id="puzzle-status">Собрано этапов: 0 / 4</div>
    `;

    const stages = [
      { id: 1, icon: "💡", title: "ИДЕЯ", hint: "Шаг 1" },
      { id: 2, icon: "🛠️", title: "ПРОТОТИП", hint: "Шаг 2" },
      { id: 3, icon: "🧪", title: "ТЕСТЫ", hint: "Шаг 3" },
      { id: 4, icon: "🚀", title: "ЗАПУСК", hint: "Шаг 4" },
    ];
    const shuffled = [stages[2], stages[0], stages[3], stages[1]];

    const board = document.getElementById("puzzle-board");
    const tray = document.getElementById("puzzle-tray");
    const statusEl = document.getElementById("puzzle-status");

    let selectedId = null;
    let placedCount = 0;
    const pieceMap = {};

    function tryPlace(pieceId, slotId, slotEl) {
      if (slotEl.classList.contains("filled")) return;
      if (Number(pieceId) === Number(slotId)) {
        const st = stages.find((s) => s.id === Number(pieceId));
        slotEl.classList.add("filled");
        slotEl.innerHTML = `
          <div class="piece-icon">${st.icon}</div>
          <div class="piece-step">${st.hint}</div>
          <div class="piece-title">${st.title}</div>
        `;
        if (pieceMap[pieceId]) {
          pieceMap[pieceId].classList.add("placed");
          pieceMap[pieceId].classList.remove("selected");
        }
        selectedId = null;
        placedCount++;
        window.GameAudio.snap();
        statusEl.textContent = `Собрано этапов: ${placedCount} / 4`;
        if (placedCount === 4) {
          setTimeout(onWin, 350);
        }
      } else {
        window.GameAudio.redAlert();
        slotEl.style.borderColor = "#ff3b52";
        setTimeout(() => {
          slotEl.style.borderColor = "#6b88c4";
        }, 220);
      }
    }

    stages.forEach((st) => {
      const slot = document.createElement("div");
      slot.className = "puzzle-slot";
      slot.dataset.slotId = st.id;
      slot.innerHTML = `<span>${st.hint}</span><small style="font-size:15px;opacity:0.75">${st.title}</small>`;
      slot.addEventListener("dragover", (e) => e.preventDefault());
      slot.addEventListener("drop", (e) => {
        e.preventDefault();
        const pid = e.dataTransfer.getData("text/plain");
        tryPlace(pid, st.id, slot);
      });
      slot.addEventListener("click", () => {
        if (selectedId !== null) {
          tryPlace(selectedId, st.id, slot);
        }
      });
      board.appendChild(slot);
    });

    shuffled.forEach((st) => {
      const piece = document.createElement("div");
      piece.className = "puzzle-piece";
      piece.draggable = true;
      piece.innerHTML = `
        <div class="piece-icon">${st.icon}</div>
        <div class="piece-step">${st.hint}</div>
        <div class="piece-title">${st.title}</div>
      `;
      piece.addEventListener("dragstart", (e) => {
        selectedId = st.id;
        e.dataTransfer.setData("text/plain", String(st.id));
        window.GameAudio.click();
      });
      piece.addEventListener("click", () => {
        if (piece.classList.contains("placed")) return;
        window.GameAudio.click();
        selectedId = st.id;
        Object.values(pieceMap).forEach((p) => p.classList.remove("selected"));
        piece.classList.add("selected");
      });
      pieceMap[st.id] = piece;
      tray.appendChild(piece);
    });
  }

  /**
   * Mini-game 3 (Ваня): Catch & fix 6 moving pixel bugs inside code arena.
   */
  function startBugsGame(container, onWin) {
    container.innerHTML = `
      <div class="mg-instruction">Кликай по бегающим багам, чтобы исправить код Вани!</div>
      <div class="bugs-arena" id="bugs-arena">
        <div class="code-backdrop">def solve_sir_task(team):
    ideas = collect_innovations(team)
    for item in ideas:
        if item.has_bug:
            fix(item)
    return build_future("SIR")</div>
      </div>
      <div class="mg-status-bar" id="bugs-status">Осталось багов: 6</div>
    `;

    const arena = document.getElementById("bugs-arena");
    const statusEl = document.getElementById("bugs-status");

    const total = 6;
    let remaining = total;
    const bugs = [];
    let rafId = null;

    const arenaW = 690;
    const arenaH = 260;

    for (let i = 0; i < total; i++) {
      const el = document.createElement("button");
      el.className = "bug-entity";
      el.textContent = "👾";
      const bug = {
        el,
        x: 40 + (i * 95) % (arenaW - 90),
        y: 30 + (i * 53) % (arenaH - 70),
        vx: (i % 2 === 0 ? 1 : -1) * (85 + i * 14),
        vy: (i % 3 === 0 ? 1 : -1) * (75 + i * 11),
        alive: true,
      };
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!bug.alive) return;
        bug.alive = false;
        el.remove();
        window.GameAudio.snap();

        const pop = document.createElement("div");
        pop.className = "bug-pop";
        pop.textContent = "FIXED!";
        pop.style.left = `${bug.x}px`;
        pop.style.top = `${bug.y}px`;
        arena.appendChild(pop);
        setTimeout(() => pop.remove(), 600);

        remaining--;
        statusEl.textContent = `Осталось багов: ${remaining}`;
        if (remaining === 0) {
          cancelAnimationFrame(rafId);
          setTimeout(onWin, 350);
        }
      });
      arena.appendChild(el);
      bugs.push(bug);
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const rect = arena.getBoundingClientRect();
      const maxX = Math.max(120, rect.width - 52);
      const maxY = Math.max(100, rect.height - 52);

      for (const b of bugs) {
        if (!b.alive) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < 8) {
          b.x = 8;
          b.vx = Math.abs(b.vx);
        } else if (b.x > maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y < 8) {
          b.y = 8;
          b.vy = Math.abs(b.vy);
        } else if (b.y > maxY) {
          b.y = maxY;
          b.vy = -Math.abs(b.vy);
        }
        b.el.style.left = `${Math.round(b.x)}px`;
        b.el.style.top = `${Math.round(b.y)}px`;
      }

      if (remaining > 0) {
        rafId = requestAnimationFrame(tick);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  window.MiniGames = {
    lev: startWiresGame,
    andrey: startPuzzleGame,
    vanya: startBugsGame,
  };
})();
