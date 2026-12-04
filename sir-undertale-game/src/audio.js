(() => {
  const bgMusic = document.getElementById("bg-music");
  const muteBtn = document.getElementById("mute-btn");

  let audioCtx = null;
  let muted = false;
  let musicStarted = false;

  function ensureCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function startMusic() {
    if (muted) return;
    ensureCtx();
    if (!musicStarted && bgMusic) {
      bgMusic.volume = 0.42;
      const p = bgMusic.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          musicStarted = true;
        }).catch(() => {
          // Will retry on next user gesture
        });
      }
    } else if (bgMusic && bgMusic.paused && !muted) {
      bgMusic.play().catch(() => {});
    }
  }

  function setMuted(next) {
    muted = next;
    if (bgMusic) {
      bgMusic.muted = muted;
      if (!muted) startMusic();
    }
    if (muteBtn) {
      muteBtn.textContent = muted ? "🔇 БЕЗ ЗВУКА" : "🔊 ЗВУК";
    }
  }

  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      setMuted(!muted);
    });
  }

  function playTone(freq, duration = 0.06, type = "square", volume = 0.08, slideTo = null) {
    if (muted) return;
    ensureCtx();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  window.GameAudio = {
    unlock: startMusic,
    blip() {
      playTone(340 + Math.random() * 60, 0.035, "square", 0.045);
    },
    click() {
      playTone(580, 0.05, "square", 0.07, 740);
    },
    redAlert() {
      playTone(220, 0.14, "sawtooth", 0.1, 140);
      setTimeout(() => playTone(165, 0.22, "sawtooth", 0.11, 110), 120);
    },
    gameOver() {
      playTone(220, 0.22, "sawtooth", 0.12, 160);
      setTimeout(() => playTone(160, 0.35, "sawtooth", 0.12, 90), 200);
    },
    notify() {
      playTone(740, 0.07, "square", 0.07);
      setTimeout(() => playTone(980, 0.1, "square", 0.07), 80);
    },
    xpTick() {
      playTone(660, 0.06, "triangle", 0.09, 880);
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        setTimeout(() => playTone(n, 0.13, "square", 0.08), i * 95);
      });
    },
    snap() {
      playTone(500, 0.06, "triangle", 0.08, 720);
    },
  };

  window.addEventListener("keydown", startMusic, { passive: true });
  window.addEventListener("pointerdown", startMusic, { passive: true });
})();
