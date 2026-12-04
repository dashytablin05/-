(() => {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPartyHat(ctx, cx, topY, colorA, colorB) {
    // Colorful cone hat with pom-pom
    px(ctx, cx - 8, topY - 2, 16, 4, colorB);
    px(ctx, cx - 6, topY - 6, 12, 4, colorA);
    px(ctx, cx - 4, topY - 10, 8, 4, colorB);
    px(ctx, cx - 2, topY - 14, 4, 4, colorA);
    // Pom-pom
    px(ctx, cx - 3, topY - 18, 6, 4, "#ffe84d");
    // Pixel outline accents
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, topY + 2);
    ctx.lineTo(cx, topY - 15);
    ctx.lineTo(cx + 8, topY + 2);
    ctx.closePath();
    ctx.stroke();
  }

  function drawShadow(ctx, cx, cy, rx = 14) {
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy), rx, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws a top-down Undertale-style pixel character.
   * Anchor (x, y) is the feet center.
   */
  function drawCharacter(ctx, id, opts = {}) {
    const {
      x = 0,
      y = 0,
      dir = "down",
      walkPhase = 0,
      moving = false,
      seated = false,
      hasPointer = false,
      pointerPhase = 0,
      partyHat = false,
      smiling = false,
      jumpY = 0,
      scale = 1,
    } = opts;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);

    // Shadow stays on ground
    drawShadow(ctx, 0, 0, 13);

    ctx.translate(0, Math.round(jumpY));

    const bob = moving ? Math.sin(walkPhase * 2) * 2 : 0;
    const stepL = moving ? Math.sin(walkPhase) * 3 : 0;
    const stepR = moving ? -Math.sin(walkPhase) * 3 : 0;

    // Palette per character matching user's pixel art photos
    const palettes = {
      hero: {
        skin: "#f2be96",
        hair: "#1d1d26",
        hairHi: "#35364a",
        shirt: "#1f54eb",
        jacket: "#2e3140",
        pants: "#191a22",
        shoes: "#2b63f0",
        shoeWhite: "#f2f5ff",
        clip: "#2a7bff",
        heightMod: 0,
      },
      teacher: {
        skin: "#f0b992",
        hair: "#4f3221",
        hairHi: "#704932",
        beard: "#3a2418",
        suit: "#1e274a",
        suitLapel: "#141b35",
        shirt: "#eef3ff",
        pants: "#19203d",
        shoes: "#18181f",
        heightMod: -2,
      },
      lev: {
        skin: "#f5c5a3",
        hair: "#d65d1e",
        hairHi: "#f07c38",
        suit: "#262835",
        shirt: "#f0a6bb",
        tie: "#4c8c53",
        pants: "#222430",
        shoes: "#171820",
        heightMod: -1,
      },
      andrey: {
        skin: "#f2bd96",
        hair: "#4c3123",
        hairHi: "#6d4835",
        shirt: "#1e52e0",
        shirtWave: "#eef4ff",
        pants: "#2d2e38",
        shoes: "#2c5de0",
        heightMod: -3,
      },
      vanya: {
        skin: "#f5c6a3",
        hair: "#593824",
        hairHi: "#7a5036",
        hoodie: "#20222b",
        headphones: "#4a4f61",
        pants: "#272830",
        shoes: "#23252e",
        heightMod: 3, // slightly shorter like in group photo
      },
    };

    const p = palettes[id] || palettes.hero;
    const hm = p.heightMod || 0;

    // --- LEGS & SHOES ---
    if (!seated) {
      // Outline + legs
      px(ctx, -9, -15 + stepL, 7, 11, "#0d0e14");
      px(ctx, 2, -15 + stepR, 7, 11, "#0d0e14");
      px(ctx, -8, -14 + stepL, 5, 8, p.pants);
      px(ctx, 3, -14 + stepR, 5, 8, p.pants);
      // Shoes
      px(ctx, -8, -6 + stepL, 6, 5, p.shoes);
      px(ctx, 2, -6 + stepR, 6, 5, p.shoes);
      if (id === "hero" || id === "andrey") {
        px(ctx, -8, -3 + stepL, 6, 2, "#eef3ff");
        px(ctx, 2, -3 + stepR, 6, 2, "#eef3ff");
      }
    } else {
      // Seated legs tucked forward (facing left toward monitor)
      px(ctx, -12, -11, 10, 6, "#0d0e14");
      px(ctx, -11, -10, 8, 4, p.pants);
      px(ctx, -14, -7, 5, 5, p.shoes);
    }

    // --- TORSO ---
    const ty = -30 + hm + bob;
    const torsoColor = p.jacket || p.suit || p.hoodie || p.shirt;
    // Black pixel outline
    px(ctx, -12, ty - 1, 24, 18, "#0b0c12");
    px(ctx, -10, ty + 1, 20, 14, torsoColor);

    if (id === "hero") {
      // Blue shirt in front
      if (dir !== "up") {
        px(ctx, -4, ty + 1, 8, 13, p.shirt);
      }
    } else if (id === "teacher") {
      if (dir !== "up") {
        px(ctx, -4, ty + 1, 8, 6, p.shirt);
        px(ctx, -6, ty + 1, 3, 10, p.suitLapel);
        px(ctx, 3, ty + 1, 3, 10, p.suitLapel);
        // Double-breasted buttons
        px(ctx, -4, ty + 8, 2, 2, "#b5c2e6");
        px(ctx, 2, ty + 8, 2, 2, "#b5c2e6");
        px(ctx, -4, ty + 11, 2, 2, "#b5c2e6");
        px(ctx, 2, ty + 11, 2, 2, "#b5c2e6");
      }
    } else if (id === "lev") {
      if (dir !== "up") {
        px(ctx, -4, ty + 1, 8, 8, p.shirt);
        px(ctx, -2, ty + 2, 4, 11, p.tie);
      }
    } else if (id === "andrey") {
      if (dir !== "up") {
        // White wave logo on blue tee
        px(ctx, -4, ty + 5, 8, 2, p.shirtWave);
        px(ctx, -2, ty + 3, 5, 2, p.shirtWave);
      }
    } else if (id === "vanya") {
      // Headphones around neck
      px(ctx, -7, ty, 4, 6, p.headphones);
      px(ctx, 3, ty, 4, 6, p.headphones);
      px(ctx, -5, ty + 4, 10, 2, "#2f3342");
    }

    // --- ARMS ---
    if (id === "teacher" && hasPointer) {
      // Red-button chase mode: Kirill Yuryevich taps pointer against right palm!
      const strike = Math.sin(pointerPhase * 12); // -1..1 rapid tap
      const armOffset = strike > 0 ? -3 : 1;

      // Left arm (player's left / character's right palm held out)
      px(ctx, -15, ty + 2, 5, 11, "#0b0c12");
      px(ctx, -14, ty + 3, 3, 8, p.suit);
      px(ctx, -14, ty + 10, 4, 4, p.skin); // right palm

      // Right arm holding pointer swinging onto palm
      px(ctx, 10, ty + 2, 5, 10, "#0b0c12");
      px(ctx, 11, ty + 3, 3, 7, p.suit);
      px(ctx, 10, ty + 9, 4, 4, p.skin);

      // Wooden pointer ("указка") slapping across toward his right palm
      ctx.save();
      ctx.strokeStyle = "#d99b43";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(11, ty + 10);
      ctx.lineTo(-12, ty + 11 + armOffset * 2.5);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, ty + 11 + armOffset * 2.5);
      ctx.lineTo(-13, ty + 11 + armOffset * 2.5);
      ctx.stroke();
      ctx.restore();
    } else {
      // Calm arms (NO hand gestures for teacher without pointer!)
      const armSwing = moving && !(id === "teacher") ? Math.sin(walkPhase) * 2 : 0;
      const armColor = torsoColor;
      if (dir === "left") {
        px(ctx, -13, ty + 2, 4, 10, "#0b0c12");
        px(ctx, -12, ty + 3, 3, 7, armColor);
        px(ctx, -12, ty + 9, 3, 3, p.skin);
      } else if (dir === "right") {
        px(ctx, 9, ty + 2, 4, 10, "#0b0c12");
        px(ctx, 9, ty + 3, 3, 7, armColor);
        px(ctx, 9, ty + 9, 3, 3, p.skin);
      } else {
        px(ctx, -14, ty + 2 + armSwing, 4, 10, "#0b0c12");
        px(ctx, -13, ty + 3 + armSwing, 3, 7, armColor);
        px(ctx, -13, ty + 9 + armSwing, 3, 3, p.skin);

        px(ctx, 10, ty + 2 - armSwing, 4, 10, "#0b0c12");
        px(ctx, 10, ty + 3 - armSwing, 3, 7, armColor);
        px(ctx, 10, ty + 9 - armSwing, 3, 3, p.skin);
      }
    }

    // --- HEAD ---
    const hy = ty - 19;
    // Head outline
    px(ctx, -11, hy - 1, 22, 20, "#0b0c12");
    // Face base
    px(ctx, -9, hy + 2, 18, 15, p.skin);

    // Hair back / sides
    px(ctx, -10, hy - 2, 20, 7, p.hair);
    px(ctx, -8, hy - 3, 16, 3, p.hair);
    px(ctx, -6, hy - 1, 10, 2, p.hairHi);

    if (id === "hero") {
      // Wavy dark hair down sides + blue hair clip
      px(ctx, -11, hy + 2, 4, 13, p.hair);
      px(ctx, 7, hy + 2, 4, 13, p.hair);
      if (dir === "up") {
        px(ctx, -10, hy + 1, 20, 16, p.hair);
      }
      // Blue hair clip on side
      px(ctx, 5, hy + 2, 5, 3, p.clip);
    } else if (id === "andrey") {
      // Long wavy hair past shoulders
      px(ctx, -11, hy + 2, 4, 16, p.hair);
      px(ctx, 7, hy + 2, 4, 16, p.hair);
      if (dir === "up") {
        px(ctx, -10, hy + 1, 20, 18, p.hair);
      }
    } else if (id === "lev") {
      // Parted ginger hair
      px(ctx, -10, hy - 3, 20, 6, p.hair);
      px(ctx, -5, hy - 4, 10, 2, p.hairHi);
      if (dir === "up") {
        px(ctx, -10, hy + 1, 20, 13, p.hair);
      }
    } else if (dir === "up") {
      px(ctx, -10, hy + 1, 20, 13, p.hair);
    }

    // Facial features (unless facing up)
    if (dir !== "up") {
      const eyeShift = dir === "left" ? -2 : dir === "right" ? 2 : 0;

      if (smiling) {
        // Happy curved pixel eyes ^_^
        px(ctx, -6 + eyeShift, hy + 7, 4, 2, "#14141c");
        px(ctx, 2 + eyeShift, hy + 7, 4, 2, "#14141c");
        // Happy rosy cheeks & big smile
        px(ctx, -7 + eyeShift, hy + 10, 3, 2, "#f07c7c");
        px(ctx, 4 + eyeShift, hy + 10, 3, 2, "#f07c7c");
        px(ctx, -3 + eyeShift, hy + 12, 6, 2, "#732929");
      } else {
        // Standard Undertale-like pixel eyes
        px(ctx, -5 + eyeShift, hy + 7, 3, 4, "#14141c");
        px(ctx, 2 + eyeShift, hy + 7, 3, 4, "#14141c");
      }

      // Teacher: beard + round glasses (as specified in prompt!)
      if (id === "teacher") {
        // Round glasses frames
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7 + eyeShift, hy + 6, 6, 5);
        ctx.strokeRect(1 + eyeShift, hy + 6, 6, 5);
        px(ctx, -1 + eyeShift, hy + 8, 2, 1, "#111");

        // Beard & mustache
        px(ctx, -8 + eyeShift, hy + 12, 16, 5, p.beard);
        px(ctx, -5 + eyeShift, hy + 16, 10, 2, p.beard);
        if (smiling) {
          px(ctx, -3 + eyeShift, hy + 13, 6, 2, "#ffe6dc");
        }
      }

      // Vanya: rectangular glasses
      if (id === "vanya") {
        ctx.strokeStyle = "#181a24";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7 + eyeShift, hy + 6, 6, 5);
        ctx.strokeRect(1 + eyeShift, hy + 6, 6, 5);
        px(ctx, -1 + eyeShift, hy + 8, 2, 1, "#181a24");
      }
    }

    // Party hat for finale
    if (partyHat) {
      const hatColors = {
        hero: ["#2f8cff", "#ffe84d"],
        teacher: ["#ff4b6e", "#ffd84d"],
        lev: ["#4de07e", "#ffffff"],
        andrey: ["#9c5cff", "#ffd84d"],
        vanya: ["#ff9633", "#4de0ff"],
      };
      const [c1, c2] = hatColors[id] || ["#ff4b6e", "#ffd84d"];
      drawPartyHat(ctx, 0, hy - 3, c1, c2);
    }

    ctx.restore();
  }

  function drawTableWithButtons(ctx, cx, cy, highlightBtn) {
    // Top-down pixel wooden/metal table in the black room
    const w = 184;
    const h = 84;
    const x = cx - w / 2;
    const y = cy - h / 2;

    // Table legs
    px(ctx, x + 8, y + h - 4, 14, 16, "#3a2518");
    px(ctx, x + w - 22, y + h - 4, 14, 16, "#3a2518");

    // Table surface outline
    px(ctx, x - 4, y - 4, w + 8, h + 8, "#ffffff");
    px(ctx, x, y, w, h, "#2d2f40");
    px(ctx, x + 4, y + 4, w - 8, h - 12, "#464b66");
    px(ctx, x + 6, y + 6, w - 12, 4, "#60688c");

    // Red Button (left)
    const rx = cx - 48;
    const by = cy - 4;
    if (highlightBtn === "red") {
      ctx.fillStyle = "rgba(255, 50, 68, 0.35)";
      ctx.beginPath();
      ctx.arc(rx, by, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    px(ctx, rx - 18, by - 14, 36, 28, "#111");
    px(ctx, rx - 14, by - 10, 28, 20, "#8f111e");
    px(ctx, rx - 12, by - 12, 24, 18, "#ff2a3c");
    px(ctx, rx - 8, by - 10, 10, 5, "#ff8f99");

    // Blue Button (right)
    const bx = cx + 48;
    if (highlightBtn === "blue") {
      ctx.fillStyle = "rgba(47, 140, 255, 0.38)";
      ctx.beginPath();
      ctx.arc(bx, by, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    px(ctx, bx - 18, by - 14, 36, 28, "#111");
    px(ctx, bx - 14, by - 10, 28, 20, "#10408f");
    px(ctx, bx - 12, by - 12, 24, 18, "#2986ff");
    px(ctx, bx - 8, by - 10, 10, 5, "#99cfff");
  }

  function drawExclamation(ctx, x, y, t) {
    const bob = Math.sin(t * 6) * 4;
    const py = Math.round(y + bob);
    ctx.save();
    // Speech bubble / pixel badge
    px(ctx, x - 14, py - 24, 28, 30, "#000");
    px(ctx, x - 12, py - 22, 24, 26, "#ffe84d");
    // Exclamation mark
    px(ctx, x - 2, py - 18, 4, 12, "#111");
    px(ctx, x - 2, py - 3, 4, 4, "#111");
    ctx.restore();
  }

  function drawLabDecorations(ctx, t) {
    // Balloons around lab corners & table
    const balloons = [
      { x: 140, y: 80, c: "#ff4769" },
      { x: 168, y: 66, c: "#43a5ff" },
      { x: 356, y: 150, c: "#ffe047" },
      { x: 590, y: 155, c: "#54e879" },
      { x: 750, y: 112, c: "#c66bff" },
      { x: 785, y: 130, c: "#ff7e47" },
      { x: 330, y: 425, c: "#43a5ff" },
      { x: 615, y: 420, c: "#ff4769" },
    ];
    balloons.forEach((b, idx) => {
      const sway = Math.sin(t * 2.4 + idx) * 3;
      const by = b.y + Math.cos(t * 2 + idx) * 3;
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x + sway, by + 12);
      ctx.lineTo(b.x, by + 34);
      ctx.stroke();

      px(ctx, b.x + sway - 10, by - 12, 20, 22, "#111");
      px(ctx, b.x + sway - 8, by - 10, 16, 18, b.c);
      px(ctx, b.x + sway - 5, by - 7, 4, 5, "#fff");
    });

    // Gift boxes on floor / table
    const gifts = [
      { x: 390, y: 245, box: "#ff4769", rib: "#ffe84d" },
      { x: 425, y: 275, box: "#3794ff", rib: "#ffffff" },
      { x: 605, y: 205, box: "#52d976", rib: "#ff4769" },
      { x: 280, y: 130, box: "#b668ff", rib: "#ffe84d" },
    ];
    gifts.forEach((g) => {
      px(ctx, g.x - 13, g.y - 11, 26, 22, "#111");
      px(ctx, g.x - 11, g.y - 9, 22, 18, g.box);
      px(ctx, g.x - 2, g.y - 9, 4, 18, g.rib);
      px(ctx, g.x - 11, g.y - 2, 22, 4, g.rib);
    });

    // Floor confetti specks
    const colors = ["#ff4769", "#43a5ff", "#ffe047", "#54e879", "#c66bff"];
    for (let i = 0; i < 36; i++) {
      const cx = 190 + ((i * 73) % 620);
      const cy = 95 + ((i * 137) % 390);
      px(ctx, cx, cy, 4, 4, colors[i % colors.length]);
    }
  }

  window.Sprites = {
    drawCharacter,
    drawTableWithButtons,
    drawExclamation,
    drawLabDecorations,
  };
})();
