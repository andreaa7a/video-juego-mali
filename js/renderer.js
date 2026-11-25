/**
 * Motor de Renderizado Procedural 2.5D en Canvas HD/4K (devicePixelRatio)
 * Renderiza paralaje feudal, agua con reflejos y ondas, iluminación Survival Horror,
 * personajes con física de cabello y evolución Nv. 1-10, 10 jefes únicos, aliados y partículas.
 */
(function (global) {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function mixColor(c1, c2, t) {
    const a = hexToRgb(c1);
    const b = hexToRgb(c2);
    const r = Math.round(lerp(a.r, b.r, t));
    const g = Math.round(lerp(a.g, b.g, t));
    const bl = Math.round(lerp(a.b, b.b, t));
    return `rgb(${r},${g},${bl})`;
  }

  class Renderer {
    constructor(canvas, ecgCanvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.ecgCanvas = ecgCanvas;
      this.ecgCtx = ecgCanvas.getContext('2d');
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;

      this.lightCanvas = document.createElement('canvas');
      this.lightCtx = this.lightCanvas.getContext('2d');
      this.ecgPhase = 0;
      this.ecgHistory = [];
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;

      // Offscreen lighting buffer at half res for silky 60fps performance
      this.lightCanvas.width = Math.max(320, Math.floor(this.width * 0.5));
      this.lightCanvas.height = Math.max(180, Math.floor(this.height * 0.5));

      const ecgW = 124;
      const ecgH = 42;
      this.ecgCanvas.width = Math.floor(ecgW * this.dpr);
      this.ecgCanvas.height = Math.floor(ecgH * this.dpr);
    }

    // --- Monitor ECG clásico estilo Resident Evil ---
    renderECG(dt, hpRatio) {
      const ctx = this.ecgCtx;
      const w = 124;
      const h = 42;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Fondo rejilla hospital/radar
      ctx.fillStyle = '#07110d';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 15) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const speed = hpRatio > 0.6 ? 1.05 : hpRatio > 0.3 ? 1.55 : 2.35;
      this.ecgPhase = (this.ecgPhase + dt * speed) % 1;

      const sampleBeat = (p) => {
        if (p < 0.12) return -Math.sin((p / 0.12) * Math.PI) * 0.18;
        if (p < 0.22) return 0;
        if (p < 0.26) return 0.22;
        if (p < 0.31) return -0.95;
        if (p < 0.36) return 0.38;
        if (p < 0.48) return 0;
        if (p < 0.62) return -Math.sin(((p - 0.48) / 0.14) * Math.PI) * 0.28;
        return 0;
      };

      const color = hpRatio > 0.6 ? '#42e88a' : hpRatio > 0.3 ? '#f5b942' : '#ff3548';
      const scanX = this.ecgPhase * w;

      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;
      ctx.lineWidth = 1.9;
      ctx.beginPath();

      for (let x = 0; x < w; x += 2) {
        const localP = ((x / w) + 0.15) % 0.5;
        const beatVal = sampleBeat(localP * 2);
        const dist = (scanX - x + w) % w;
        const fade = dist < 12 ? 1 : clamp(1 - dist / w, 0.15, 1);
        const y = h * 0.55 + beatVal * (h * 0.36) * fade;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Punto luminoso del escáner
      const headP = ((scanX / w) + 0.15) % 0.5;
      const headY = h * 0.55 + sampleBeat(headP * 2) * (h * 0.36);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(scanX, headY, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // --- Render principal del Mundo 2.5D ---
    render(state) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const level = state.level;
      const purify = state.purifyBlend; // 0 = tormenta, 1 = amanecer purificado

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Shake de cámara
      const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      ctx.translate(sx, sy);

      const pal = {
        skyTop: mixColor(level.storm.skyTop, level.purified.skyTop, purify),
        skyBot: mixColor(level.storm.skyBot, level.purified.skyBot, purify),
        moon: mixColor(level.storm.moon, level.purified.moon, purify),
        mtn1: mixColor(level.storm.mtn1, level.purified.mtn1, purify),
        mtn2: mixColor(level.storm.mtn2, level.purified.mtn2, purify),
        mtn3: mixColor(level.storm.mtn3, level.purified.mtn3, purify),
        ground: mixColor(level.storm.ground, level.purified.ground, purify),
        groundEdge: mixColor(level.storm.groundEdge, level.purified.groundEdge, purify),
        water: mixColor(level.storm.water, level.purified.water, purify),
        accent: mixColor(level.storm.accent, level.purified.accent, purify)
      };

      const groundScreenY = H * 0.77;
      const camX = state.cameraX;
      const t = state.time;

      // 1. Cielo & Luna / Amanecer
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundScreenY);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Destello de relámpago en el cielo
      if (state.lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(210, 230, 255, ${state.lightningAlpha * 0.42})`;
        ctx.fillRect(0, 0, W, groundScreenY);
      }

      // Luna carmesí / Sol dorado del amanecer
      const moonX = W * 0.74 - camX * 0.03;
      const moonY = lerp(H * 0.22, H * 0.28, purify);
      const moonR = lerp(52, 64, purify);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 3.1);
      moonGlow.addColorStop(0, pal.moon);
      moonGlow.addColorStop(0.35, purify > 0.5 ? 'rgba(255, 224, 150, 0.38)' : 'rgba(230, 60, 90, 0.28)');
      moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.moon;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      // Nubes de tormenta (se disipan al purificar)
      if (purify < 0.96) {
        this.drawStormClouds(ctx, W, groundScreenY, camX, t, 1 - purify);
      }

      // 2. Capas de Montañas con Paralaje
      this.drawMountainLayer(ctx, W, groundScreenY, camX * 0.12, 165, 0.0032, pal.mtn1, 1.0);
      this.drawMountainLayer(ctx, W, groundScreenY, camX * 0.25, 118, 0.005, pal.mtn2, 2.3);
      this.drawMountainLayer(ctx, W, groundScreenY, camX * 0.42, 74, 0.0085, pal.mtn3, 4.1);

      // 3. Arquitectura Feudal en Paralaje
      this.drawFeudalArchitecture(ctx, level.arch, W, groundScreenY, camX * 0.55, pal, t);

      // 4. Suelo 2.5D y Río Reflectante con Ondas
      this.drawGroundAndRiver(ctx, W, H, groundScreenY, camX, pal, moonX, t, state.rainRipples, purify);

      // 5. Niebla atmosférica sobre el horizonte
      const fogGrad = ctx.createLinearGradient(0, groundScreenY - 120, 0, groundScreenY + 25);
      fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
      fogGrad.addColorStop(0.65, purify > 0.5 ? 'rgba(255, 236, 200, 0.16)' : level.storm.fog);
      fogGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, groundScreenY - 120, W, 145);

      // --- MUNDO EN COORDENADAS DE CÁMARA ---
      ctx.save();
      ctx.translate(-camX, groundScreenY);

      // Plataformas 2.5D feudales
      for (const plat of state.platforms) {
        this.drawPlatform(ctx, plat, pal);
      }

      // Fragmento de Perla de Shikon si cayó
      if (state.shikonDrop) {
        this.drawShikonDrop(ctx, state.shikonDrop, t);
      }

      // Enemigos menores
      for (const enemy of state.enemies) {
        this.drawMinion(ctx, enemy, t);
      }

      // Jefe Yokai
      if (state.boss && state.boss.hp > 0) {
        this.drawBoss(ctx, state.boss, t);
      }

      // Kagome (Compañera)
      this.drawKagome(ctx, state.kagome, state.gear, t);

      // Shippo (Mascota Kitsune)
      this.drawShippo(ctx, state.shippo, state.shikonDrop, state.boss, t);

      // Inuyasha (Protagonista)
      this.drawInuyasha(ctx, state.player, state.gear, t);

      // Aliados Invocados (Miroku, Sango, Sesshomaru)
      for (const ally of state.allyEffects) {
        this.drawAllyEffect(ctx, ally, t);
      }

      // Proyectiles y Cortes de Tessaiga / Flechas / Ataques de Jefes
      for (const slash of state.slashes) {
        this.drawSlash(ctx, slash);
      }
      for (const proj of state.projectiles) {
        this.drawProjectile(ctx, proj, t);
      }

      // Partículas de combate
      for (const p of state.combatParticles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow || 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Textos flotantes de daño / curación
      for (const ft of state.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        ctx.font = `bold ${ft.size || 15}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#08060c';
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();

      // 6. Clima: Lluvia intensa & Relámpagos vs Pétalos de cerezo purificados
      this.drawWeatherAndAmbient(ctx, W, H, groundScreenY, state, t, purify);

      // 7. Iluminación Survival Horror (oscuridad dinámica + aura azul de Shippo + luz de Kagome)
      this.drawHorrorLighting(ctx, W, H, groundScreenY, camX, state, purify);

      // 8. Destello romántico de Luna Carmesí (X)
      if (state.ultimateFlash > 0.01) {
        ctx.fillStyle = `rgba(255, 70, 125, ${state.ultimateFlash * 0.38})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    drawStormClouds(ctx, W, horizonY, camX, t, stormAlpha) {
      ctx.save();
      ctx.globalAlpha = stormAlpha * 0.65;
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 290 - camX * 0.08 - t * (16 + (i % 3) * 6)) % (W + 460)) - 230;
        const cy = 50 + (i % 3) * 42;
        const rw = 190 + (i % 4) * 45;
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, rw);
        grad.addColorStop(0, 'rgba(18, 15, 28, 0.92)');
        grad.addColorStop(1, 'rgba(18, 15, 28, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw, 58, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawMountainLayer(ctx, W, baseY, offset, amp, freq, color, seed) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= W + 24; x += 24) {
        const wx = x + offset;
        const h =
          Math.sin(wx * freq + seed) * amp * 0.55 +
          Math.sin(wx * freq * 2.17 + seed * 2) * amp * 0.3 +
          Math.cos(wx * freq * 0.51) * amp * 0.25;
        ctx.lineTo(x, baseY - Math.max(24, amp * 0.6 + h));
      }
      ctx.lineTo(W, baseY);
      ctx.closePath();
      ctx.fill();
    }

    drawFeudalArchitecture(ctx, arch, W, groundY, scrollX, pal, t) {
      ctx.save();
      const spacing = 420;
      const startIdx = Math.floor(scrollX / spacing) - 1;
      const endIdx = startIdx + Math.ceil(W / spacing) + 3;

      for (let i = startIdx; i <= endIdx; i++) {
        const sx = i * spacing - scrollX;
        ctx.fillStyle = pal.mtn3;
        ctx.strokeStyle = pal.groundEdge;

        if (arch === 'cedar_torii' || arch === 'sakura_valley') {
          // Árboles altos y Torii japonés
          if (i % 2 === 0) {
            // Torii
            ctx.fillStyle = arch === 'sakura_valley' ? '#5e2136' : '#3d1520';
            ctx.fillRect(sx - 44, groundY - 125, 11, 125);
            ctx.fillRect(sx + 33, groundY - 125, 11, 125);
            ctx.fillRect(sx - 58, groundY - 128, 116, 11);
            ctx.fillRect(sx - 48, groundY - 102, 96, 8);
          } else {
            // Cedro o Cerezo
            ctx.fillStyle = '#1c1218';
            ctx.fillRect(sx - 8, groundY - 150, 16, 150);
            ctx.fillStyle = arch === 'sakura_valley' ? 'rgba(210, 95, 145, 0.55)' : 'rgba(18, 32, 26, 0.85)';
            ctx.beginPath();
            ctx.arc(sx, groundY - 165, 58, 0, Math.PI * 2);
            ctx.arc(sx - 34, groundY - 142, 40, 0, Math.PI * 2);
            ctx.arc(sx + 34, groundY - 142, 40, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (arch === 'burnt_temple' || arch === 'hakurei_castle') {
          // Pagoda / Castillo feudal
          const tiers = arch === 'hakurei_castle' ? 4 : 3;
          for (let k = 0; k < tiers; k++) {
            const w = 110 - k * 22;
            const y = groundY - k * 42;
            ctx.fillStyle = '#1a111c';
            ctx.fillRect(sx - w * 0.36, y - 42, w * 0.72, 42);
            ctx.beginPath();
            ctx.moveTo(sx - w * 0.58, y - 38);
            ctx.lineTo(sx + w * 0.58, y - 38);
            ctx.lineTo(sx + w * 0.42, y - 52);
            ctx.lineTo(sx - w * 0.42, y - 52);
            ctx.closePath();
            ctx.fill();
          }
        } else if (arch === 'crystal_cave') {
          ctx.fillStyle = 'rgba(150, 82, 235, 0.38)';
          ctx.beginPath();
          ctx.moveTo(sx - 24, groundY);
          ctx.lineTo(sx - 6, groundY - 135);
          ctx.lineTo(sx + 20, groundY);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(sx + 12, groundY);
          ctx.lineTo(sx + 32, groundY - 92);
          ctx.lineTo(sx + 48, groundY);
          ctx.closePath();
          ctx.fill();
        } else if (arch === 'ice_mirrors') {
          ctx.fillStyle = 'rgba(145, 225, 255, 0.25)';
          ctx.strokeStyle = 'rgba(210, 248, 255, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(sx, groundY - 82, 28, 62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (arch === 'volcanic_spires') {
          ctx.fillStyle = '#240c0a';
          ctx.beginPath();
          ctx.moveTo(sx - 45, groundY);
          ctx.lineTo(sx - 5, groundY - 170);
          ctx.lineTo(sx + 40, groundY);
          ctx.closePath();
          ctx.fill();
        } else if (arch === 'thunder_falls') {
          // Cascada brillante en el fondo
          ctx.fillStyle = 'rgba(120, 185, 255, 0.22)';
          ctx.fillRect(sx - 26, groundY - 240, 52, 240);
          ctx.fillStyle = 'rgba(220, 245, 255, 0.35)';
          const drop = (t * 140) % 60;
          for (let r = 0; r < 4; r++) {
            ctx.fillRect(sx - 18 + r * 11, groundY - 220 + ((drop + r * 17) % 200), 3, 24);
          }
        } else if (arch === 'spider_swamp') {
          // Árbol retorcido y telarañas
          ctx.fillStyle = '#141e17';
          ctx.fillRect(sx - 9, groundY - 140, 18, 140);
          ctx.strokeStyle = 'rgba(210, 235, 215, 0.2)';
          ctx.lineWidth = 1;
          for (let a = 0; a < 5; a++) {
            ctx.beginPath();
            ctx.moveTo(sx, groundY - 110);
            ctx.lineTo(sx + 75, groundY - 60 - a * 18);
            ctx.stroke();
          }
        } else if (arch === 'imperial_bridge') {
          ctx.fillStyle = '#3b1822';
          ctx.fillRect(sx - 12, groundY - 90, 24, 90);
          ctx.fillStyle = '#c8344d';
          ctx.fillRect(sx - 18, groundY - 96, 36, 12);
          // Farolillo
          ctx.fillStyle = '#ffaa55';
          ctx.beginPath();
          ctx.arc(sx, groundY - 108, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawGroundAndRiver(ctx, W, H, groundY, camX, pal, moonX, t, ripples, purify) {
      // Plano superior 2.5D de camino feudal
      const roadH = 44;
      const roadGrad = ctx.createLinearGradient(0, groundY, 0, groundY + roadH);
      roadGrad.addColorStop(0, pal.groundEdge);
      roadGrad.addColorStop(0.22, pal.ground);
      roadGrad.addColorStop(1, '#08060b');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, groundY, W, roadH);

      // Losas o tablones en perspectiva 2.5D
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.5;
      const step = 68;
      const offset = ((camX % step) + step) % step;
      for (let x = -offset; x < W + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x - 24, groundY + roadH);
        ctx.stroke();
      }

      // Río reflectante debajo del sendero 2.5D
      const riverY = groundY + roadH;
      const riverH = H - riverY + 20;
      const waterGrad = ctx.createLinearGradient(0, riverY, 0, H);
      waterGrad.addColorStop(0, pal.water);
      waterGrad.addColorStop(1, '#040408');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, riverY, W, riverH);

      // Reflejo ondulante de la luna / amanecer en el río
      ctx.save();
      ctx.globalAlpha = purify > 0.5 ? 0.36 : 0.28;
      for (let i = 0; i < 11; i++) {
        const ry = riverY + 8 + i * 10;
        const rw = (58 - i * 3) + Math.sin(t * 3.5 + i) * 14;
        const rx = moonX + Math.sin(t * 2.4 + i * 0.9) * 12;
        ctx.fillStyle = pal.moon;
        ctx.fillRect(rx - rw * 0.5, ry, rw, 3);
      }
      ctx.restore();

      // Ondas de gotas de lluvia / energía sobre el agua
      for (const rp of ripples) {
        const sx = rp.x - camX;
        if (sx < -40 || sx > W + 40) continue;
        const alpha = clamp(1 - rp.age / rp.maxAge, 0, 1) * 0.45;
        ctx.strokeStyle = `rgba(215, 235, 255, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(sx, riverY + rp.yOffset, rp.age * 36, rp.age * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawPlatform(ctx, plat, pal) {
      const x = plat.x;
      const y = plat.y;
      const w = plat.w;
      // Sombra inferior 2.5D
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x + 4, y + 6, w, 16);

      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, pal.groundEdge);
      g.addColorStop(1, pal.ground);
      ctx.fillStyle = g;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 15, 5);
      ctx.fill();
      ctx.stroke();
    }

    // --- INUYASHA (Proporciones humanas estilizadas + Evolución Nv 1-10 + Cabello con física) ---
    drawInuyasha(ctx, p, gear, t) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Sombra en el suelo
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Parpadeo de invulnerabilidad
      if (p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0) {
        ctx.globalAlpha = 0.48;
      }

      const dir = p.facing;
      const runCycle = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(t * 14) : 0;
      const bob = p.onGround ? Math.abs(runCycle) * -2.5 : -3;

      ctx.scale(dir, 1);

      // Aura divina si Nv. 9-10
      if (gear.armorTier >= 8) {
        const aura = ctx.createRadialGradient(0, -34, 8, 0, -34, 48);
        aura.addColorStop(0, 'rgba(255, 215, 130, 0.28)');
        aura.addColorStop(1, 'rgba(255, 90, 120, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -34, 48, 0, Math.PI * 2);
        ctx.fill();
      }

      // Manto celestial tras la espalda (Nv. 6+)
      if (gear.armorTier >= 5) {
        ctx.fillStyle = gear.armorTier >= 8 ? '#3b1530' : '#1d2238';
        ctx.beginPath();
        ctx.moveTo(-6, -48 + bob);
        ctx.quadraticCurveTo(-30 - Math.abs(p.vx) * 0.04, -30, -24 - Math.sin(t * 6) * 5, -6);
        ctx.lineTo(-4, -14);
        ctx.closePath();
        ctx.fill();
      }

      // Cabello largo plateado con física de viento (detrás de la cabeza)
      ctx.fillStyle = '#e8edf7';
      ctx.strokeStyle = '#9aa6bf';
      ctx.lineWidth = 1;
      const windDrag = clamp(-p.vx * dir * 0.08, -18, 28) + Math.sin(t * 5.2) * 4;
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.moveTo(-3, -58 + bob + s * 2);
        ctx.quadraticCurveTo(-18 - windDrag * 0.6, -46 + s * 4, -22 - windDrag - s * 4, -20 + s * 3 + Math.sin(t * 7 + s) * 3);
        ctx.lineTo(-8 - windDrag * 0.35, -24 + s * 2);
        ctx.closePath();
        ctx.fill();
      }

      // Piernas (hakama rojo de la Rata de Fuego)
      ctx.fillStyle = '#b91f36';
      ctx.save();
      ctx.translate(-5, -20 + bob);
      ctx.rotate(runCycle * 0.55);
      ctx.fillRect(-5, 0, 9, 18);
      ctx.fillStyle = '#e5c6a8';
      ctx.fillRect(-4, 16, 8, 4); // Pies descalzos
      ctx.restore();

      ctx.save();
      ctx.translate(5, -20 + bob);
      ctx.rotate(-runCycle * 0.55);
      ctx.fillStyle = '#9e192d';
      ctx.fillRect(-4, 0, 9, 18);
      ctx.fillStyle = '#e5c6a8';
      ctx.fillRect(-3, 16, 8, 4);
      ctx.restore();

      // Torso (Haori de la Rata de Fuego + Evoluciones de armadura)
      ctx.fillStyle = '#c8233c';
      ctx.beginPath();
      ctx.roundRect(-12, -48 + bob, 24, 30, 5);
      ctx.fill();

      // Collar / Refuerzos carmesí y plata según nivel
      ctx.fillStyle = '#f2e8dc';
      ctx.fillRect(-7, -48 + bob, 14, 7);

      if (gear.armorTier >= 3) {
        // Placa pectoral carmesí/dorada
        ctx.fillStyle = gear.armorTier >= 7 ? '#d9a441' : '#781426';
        ctx.beginPath();
        ctx.moveTo(-10, -45 + bob);
        ctx.lineTo(10, -45 + bob);
        ctx.lineTo(6, -28 + bob);
        ctx.lineTo(-6, -28 + bob);
        ctx.closePath();
        ctx.fill();
      }

      // Rosario de Subyugación (Kotonodama)
      ctx.fillStyle = '#2e2236';
      ctx.beginPath();
      ctx.arc(0, -45 + bob, 2.6, 0, Math.PI * 2);
      ctx.arc(-5, -46 + bob, 2, 0, Math.PI * 2);
      ctx.arc(5, -46 + bob, 2, 0, Math.PI * 2);
      ctx.fill();

      // Hombreras de plata (Nv. 2+)
      if (gear.armorTier >= 1) {
        ctx.fillStyle = gear.armorTier >= 6 ? '#f0d284' : '#c9d4e6';
        ctx.strokeStyle = '#5c667a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(-11, -45 + bob, 7, 5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (gear.armorTier >= 2) {
          ctx.beginPath();
          ctx.ellipse(11, -45 + bob, 7, 5, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Cabeza & Orejas de lobo plateadas
      ctx.fillStyle = '#f2d3ba';
      ctx.beginPath();
      ctx.arc(0, -58 + bob, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Ojos dorados
      ctx.fillStyle = '#e5a922';
      ctx.fillRect(3, -60 + bob, 4, 2.5);

      // Orejas de perro-lobo plateadas arriba de la cabeza
      ctx.fillStyle = '#eef2fa';
      ctx.beginPath();
      ctx.moveTo(-8, -65 + bob);
      ctx.lineTo(-12, -77 + bob);
      ctx.lineTo(-2, -68 + bob);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(2, -66 + bob);
      ctx.lineTo(8, -77 + bob);
      ctx.lineTo(9, -65 + bob);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e6b8ba';
      ctx.beginPath();
      ctx.moveTo(-7, -66 + bob);
      ctx.lineTo(-10, -73 + bob);
      ctx.lineTo(-4, -67 + bob);
      ctx.closePath();
      ctx.fill();

      // Flequillo
      ctx.fillStyle = '#eef3fc';
      ctx.beginPath();
      ctx.moveTo(-9, -65 + bob);
      ctx.lineTo(10, -64 + bob);
      ctx.lineTo(5, -56 + bob);
      ctx.lineTo(-5, -59 + bob);
      ctx.closePath();
      ctx.fill();

      // Brazo + Espada TESSAIGA (orientada por swingAngle o postura de combate)
      ctx.save();
      ctx.translate(4, -40 + bob);
      const swordAngle = p.slashTimer > 0 ? p.slashVisualAngle : -0.45 + Math.sin(t * 3) * 0.06;
      ctx.rotate(swordAngle);

      // Brazalete protector (Nv. 4+)
      ctx.fillStyle = gear.armorTier >= 3 ? '#d4455d' : '#c8233c';
      ctx.fillRect(-3, -3, 14, 6);

      // Empuñadura y guarda peluda de Tessaiga
      ctx.fillStyle = '#33221d';
      ctx.fillRect(8, -2, 12, 4);
      ctx.fillStyle = '#f5ede4';
      ctx.beginPath();
      ctx.arc(20, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Hoja evolutiva de Tessaiga (Lv 1 oxidada -> Colmillo -> Roja -> Escamas -> Meidou)
      ctx.shadowColor = gear.bladeGlow;
      ctx.shadowBlur = gear.bladeStyle === 'rusty' ? 2 : 12;
      ctx.fillStyle = gear.bladeColor;

      const bladeLen = gear.bladeStyle === 'rusty' ? 32 : 44 + gear.level * 1.4;
      const bladeW = gear.bladeStyle === 'rusty' ? 4 : 8 + gear.level * 0.35;
      ctx.beginPath();
      ctx.moveTo(21, -bladeW * 0.45);
      ctx.quadraticCurveTo(21 + bladeLen * 0.65, -bladeW * 0.85, 21 + bladeLen, -1);
      ctx.quadraticCurveTo(21 + bladeLen * 0.6, bladeW * 0.5, 21, bladeW * 0.45);
      ctx.closePath();
      ctx.fill();

      // Detalle de filo / escamas / Meidou
      if (gear.bladeStyle === 'dragon') {
        ctx.strokeStyle = '#e0fbff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (gear.bladeStyle === 'meidou') {
        ctx.strokeStyle = '#f2a6ff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();
    }

    // --- KAGOME (Evoluciona de Seifuku escolar a Miko Sagrada) ---
    drawKagome(ctx, k, gear, t) {
      ctx.save();
      ctx.translate(k.x, k.y);

      // Sombra
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Aura de curación cuando está cerca regenerando salud
      if (k.healingActive) {
        const pulse = 0.22 + Math.sin(t * 6) * 0.08;
        ctx.strokeStyle = `rgba(110, 255, 175, ${pulse + 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -32, 34 + Math.sin(t * 5) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Aura dorada de Sacerdotisa Miko (Nv. 7+)
      if (gear.mikoTier >= 3) {
        const g = ctx.createRadialGradient(0, -36, 4, 0, -36, 42);
        g.addColorStop(0, 'rgba(255, 225, 130, 0.34)');
        g.addColorStop(1, 'rgba(255, 215, 100, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -36, 42, 0, Math.PI * 2);
        ctx.fill();
      }

      const dir = k.facing;
      const walk = Math.abs(k.vx) > 12 ? Math.sin(t * 12) : 0;
      const bob = Math.abs(walk) * -2;
      ctx.scale(dir, 1);

      // Cabello largo negro-azulado con física
      const drag = clamp(-k.vx * dir * 0.06, -12, 20) + Math.sin(t * 4.5) * 3;
      ctx.fillStyle = '#151526';
      ctx.beginPath();
      ctx.moveTo(-4, -56 + bob);
      ctx.quadraticCurveTo(-15 - drag * 0.6, -42, -16 - drag, -18 + Math.sin(t * 6) * 2);
      ctx.lineTo(-4, -22);
      ctx.closePath();
      ctx.fill();

      // Piernas
      ctx.fillStyle = '#f2d3be';
      ctx.fillRect(-5, -16 + bob, 4, 15);
      ctx.fillRect(1, -16 + bob, 4, 15);
      ctx.fillStyle = gear.mikoTier >= 2 ? '#fff4ea' : '#2a2230';
      ctx.fillRect(-6, -4, 6, 4);
      ctx.fillRect(0, -4, 6, 4);

      if (gear.mikoTier < 2) {
        // UNIFORME ESCOLAR (SEIFUKU)
        // Falda verde plisada
        ctx.fillStyle = '#1e6e4e';
        ctx.beginPath();
        ctx.moveTo(-9, -28 + bob);
        ctx.lineTo(9, -28 + bob);
        ctx.lineTo(13, -13 + bob);
        ctx.lineTo(-13, -13 + bob);
        ctx.closePath();
        ctx.fill();

        // Blusa blanca
        ctx.fillStyle = '#f5f6fa';
        ctx.fillRect(-8, -45 + bob, 16, 17);

        // Cuello marinero verde + lazo rojo/dorado
        ctx.fillStyle = '#1b6647';
        ctx.beginPath();
        ctx.moveTo(-9, -45 + bob);
        ctx.lineTo(9, -45 + bob);
        ctx.lineTo(4, -37 + bob);
        ctx.lineTo(-4, -37 + bob);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = gear.mikoTier >= 1 ? '#f0c050' : '#d62d48';
        ctx.fillRect(-2.5, -39 + bob, 5, 6);
      } else {
        // VESTIMENTA DE SACERDOTISA SAGRADA (MIKO)
        // Hakama bermellón
        ctx.fillStyle = '#c4243b';
        ctx.beginPath();
        ctx.moveTo(-9, -30 + bob);
        ctx.lineTo(9, -30 + bob);
        ctx.lineTo(13, -4 + bob);
        ctx.lineTo(-13, -4 + bob);
        ctx.closePath();
        ctx.fill();

        // Kosode blanco sagrado
        ctx.fillStyle = '#fff9f2';
        ctx.fillRect(-9, -46 + bob, 18, 17);
        ctx.strokeStyle = '#e7c06f';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-9, -46 + bob, 18, 17);
      }

      // Cabeza
      ctx.fillStyle = '#f6dbc7';
      ctx.beginPath();
      ctx.arc(0, -54 + bob, 9.5, 0, Math.PI * 2);
      ctx.fill();

      // Ojos dulces
      ctx.fillStyle = '#332421';
      ctx.fillRect(3, -56 + bob, 3, 3);

      // Flequillo
      ctx.fillStyle = '#151526';
      ctx.beginPath();
      ctx.arc(0, -57 + bob, 9.8, Math.PI, Math.PI * 2);
      ctx.fill();

      // Halo dorado si Miko Celestial (Nv. 9-10)
      if (gear.mikoTier >= 4) {
        ctx.strokeStyle = 'rgba(255, 224, 128, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-2, -55 + bob, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Arco largo japonés (Yumi)
      ctx.strokeStyle = gear.mikoTier >= 2 ? '#f5cf78' : '#7a5233';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(7, -38 + bob, 16, -1.05, 1.05);
      ctx.stroke();

      ctx.restore();
    }

    // --- SHIPPO (Zorrito Kitsune con aura azul detectora) ---
    drawShippo(ctx, s, shikonDrop, boss, t) {
      ctx.save();
      ctx.translate(s.x, s.y);

      // Aura azul mística constante
      const aura = ctx.createRadialGradient(0, -10, 3, 0, -10, 34);
      aura.addColorStop(0, 'rgba(90, 200, 255, 0.55)');
      aura.addColorStop(1, 'rgba(40, 110, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -10, 34, 0, Math.PI * 2);
      ctx.fill();

      // Cola esponjosa de zorro
      ctx.fillStyle = '#d88248';
      ctx.beginPath();
      ctx.ellipse(-11, -7 + Math.sin(t * 7) * 2, 9, 5.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0db';
      ctx.beginPath();
      ctx.arc(-17, -9 + Math.sin(t * 7) * 2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Cuerpecito verde
      ctx.fillStyle = '#4e9158';
      ctx.beginPath();
      ctx.roundRect(-6, -14, 12, 12, 4);
      ctx.fill();

      // Cabecita kitsune
      ctx.fillStyle = '#f5d2b3';
      ctx.beginPath();
      ctx.arc(0, -20, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Orejas de zorro
      ctx.fillStyle = '#d88248';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(-8, -32);
      ctx.lineTo(-1, -26);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(1, -26);
      ctx.lineTo(7, -32);
      ctx.lineTo(6, -24);
      ctx.closePath();
      ctx.fill();

      // Brújula azul hacia fragmento Shikon o Jefe
      const target = shikonDrop || boss;
      if (target) {
        const ang = Math.atan2((target.y - 30) - s.y, target.x - s.x);
        ctx.fillStyle = shikonDrop ? '#f38eff' : '#6ed6ff';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 22, -14 + Math.sin(ang) * 22, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // --- ENEMIGOS MENORES ---
    drawMinion(ctx, e, t) {
      ctx.save();
      ctx.translate(e.x, e.y);
      const dir = e.vx >= 0 ? 1 : -1;
      ctx.scale(dir, 1);

      if (e.flash > 0) {
        ctx.filter = 'brightness(2.2)';
      }

      if (e.kind === 'crawler') {
        ctx.fillStyle = '#45243b';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(-i * 10, -10 + Math.sin(t * 10 + i) * 3, 9 - i * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ff4b72';
        ctx.fillRect(3, -13, 4, 3);
      } else if (e.kind === 'flyer') {
        const flap = Math.sin(t * 16) * 10;
        ctx.fillStyle = '#2d1c3d';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(-20, -24 + flap);
        ctx.lineTo(-8, -8);
        ctx.lineTo(20, -24 + flap);
        ctx.lineTo(8, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ff6e8a';
        ctx.beginPath();
        ctx.arc(3, -15, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'wisp') {
        ctx.shadowColor = '#b064ff';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#c48aff';
        ctx.beginPath();
        ctx.arc(0, -18 + Math.sin(t * 6) * 4, 11, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Skeleton samurai
        ctx.fillStyle = '#382f3b';
        ctx.fillRect(-9, -36, 18, 22);
        ctx.fillStyle = '#dfd8cc';
        ctx.beginPath();
        ctx.arc(0, -43, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3b5c';
        ctx.fillRect(2, -45, 3, 2.5);
        // Katana oxidada
        ctx.fillStyle = '#9aa3b0';
        ctx.fillRect(8, -32, 22, 3);
      }

      // Mini barra de vida si está herido
      if (e.hp < e.maxHp) {
        ctx.scale(dir, 1); // deshacer flip para barra
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(-16, -56, 32, 4);
        ctx.fillStyle = '#ff4566';
        ctx.fillRect(-16, -56, 32 * clamp(e.hp / e.maxHp, 0, 1), 4);
      }
      ctx.restore();
    }

    // --- 10 JEFES YOKAI ÚNICOS ---
    drawBoss(ctx, b, t) {
      ctx.save();
      ctx.translate(b.x, b.y);
      if (b.flash > 0) {
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 24;
      } else {
        ctx.shadowColor = b.glow;
        ctx.shadowBlur = 16;
      }

      const dir = b.facing;
      ctx.scale(dir, 1);

      switch (b.type) {
        case 'centipede': {
          // Cuerpo largo segmentado de ciempiés + torso demoníaco
          for (let i = 6; i >= 0; i--) {
            const sx = -i * 18;
            const sy = -18 + Math.sin(t * 6 + i * 0.7) * 7;
            ctx.fillStyle = i % 2 === 0 ? '#6e2747' : '#4a1830';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 16, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            // Patas
            ctx.strokeStyle = '#d16b92';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy + 8);
            ctx.lineTo(sx - 6, sy + 20);
            ctx.stroke();
          }
          ctx.fillStyle = '#d9b5c4';
          ctx.beginPath();
          ctx.arc(8, -52, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff3660';
          ctx.fillRect(10, -56, 6, 4);
          break;
        }
        case 'yura': {
          // Flota con kimono oscuro y largos cabellos cortantes
          const hover = Math.sin(t * 4) * 8;
          ctx.strokeStyle = '#151226';
          ctx.lineWidth = 3;
          for (let h = -3; h <= 3; h++) {
            ctx.beginPath();
            ctx.moveTo(0, -68 + hover);
            ctx.quadraticCurveTo(-24 + h * 14, -40, -30 + h * 18 + Math.sin(t * 5 + h) * 8, -4);
            ctx.stroke();
          }
          ctx.fillStyle = '#331d47';
          ctx.beginPath();
          ctx.moveTo(-18, -55 + hover);
          ctx.lineTo(18, -55 + hover);
          ctx.lineTo(24, -12 + hover);
          ctx.lineTo(-24, -12 + hover);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f0d8e0';
          ctx.beginPath();
          ctx.arc(0, -68 + hover, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff3d68';
          ctx.fillRect(3, -70 + hover, 5, 3);
          break;
        }
        case 'thunder': {
          // Hiten & Manten flotando sobre rayos
          const hover = Math.sin(t * 5) * 10;
          ctx.strokeStyle = '#ffe552';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -48 + hover, 38, 0, Math.PI * 2);
          ctx.stroke();
          // Guerrero azul
          ctx.fillStyle = '#25427d';
          ctx.fillRect(-16, -68 + hover, 28, 38);
          ctx.fillStyle = '#d4e2ff';
          ctx.beginPath();
          ctx.arc(-2, -80 + hover, 13, 0, Math.PI * 2);
          ctx.fill();
          // Hermano menor
          ctx.fillStyle = '#385c4b';
          ctx.beginPath();
          ctx.arc(-26, -34 + hover, 14, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'joro': {
          // Araña gigante con torso arriba
          for (let l = -2; l <= 2; l++) {
            ctx.strokeStyle = '#1f1024';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, -28);
            ctx.lineTo(l * 24, -44 + Math.sin(t * 8 + l) * 6);
            ctx.lineTo(l * 34, 0);
            ctx.stroke();
          }
          ctx.fillStyle = '#381e45';
          ctx.beginPath();
          ctx.ellipse(-12, -30, 26, 20, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e5c9db';
          ctx.beginPath();
          ctx.arc(10, -56, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#75ff95';
          ctx.fillRect(12, -59, 5, 3);
          break;
        }
        case 'tesso': {
          // Coloso con hombreras de cristal violeta
          ctx.fillStyle = '#3a2d4f';
          ctx.beginPath();
          ctx.roundRect(-28, -82, 56, 74, 12);
          ctx.fill();
          ctx.fillStyle = '#c86dff';
          ctx.beginPath();
          ctx.moveTo(-28, -72);
          ctx.lineTo(-42, -102);
          ctx.lineTo(-10, -82);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(28, -72);
          ctx.lineTo(42, -102);
          ctx.lineTo(10, -82);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ff4d88';
          ctx.fillRect(6, -72, 10, 4);
          break;
        }
        case 'ryukotsusei': {
          // Dragón imponente acorazado
          ctx.fillStyle = '#5c1818';
          ctx.beginPath();
          ctx.ellipse(-10, -45, 42, 30, -0.2, 0, Math.PI * 2);
          ctx.fill();
          // Cuello y cabeza dracónica
          ctx.beginPath();
          ctx.moveTo(15, -55);
          ctx.lineTo(48, -94);
          ctx.lineTo(24, -102);
          ctx.lineTo(-4, -68);
          ctx.closePath();
          ctx.fill();
          // Cuernos dorados
          ctx.fillStyle = '#ffb84d';
          ctx.beginPath();
          ctx.moveTo(24, -100);
          ctx.lineTo(8, -124);
          ctx.lineTo(32, -102);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffea70';
          ctx.fillRect(30, -94, 7, 4);
          break;
        }
        case 'kagura': {
          const hover = Math.sin(t * 4.5) * 9;
          ctx.fillStyle = '#63265a';
          ctx.beginPath();
          ctx.moveTo(-22, -14 + hover);
          ctx.lineTo(22, -14 + hover);
          ctx.lineTo(14, -60 + hover);
          ctx.lineTo(-14, -60 + hover);
          ctx.closePath();
          ctx.fill();
          // Abanico
          ctx.fillStyle = '#ff9ed4';
          ctx.beginPath();
          ctx.moveTo(12, -45 + hover);
          ctx.arc(12, -45 + hover, 22, -0.7, 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f7dce8';
          ctx.beginPath();
          ctx.arc(0, -72 + hover, 13, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'kanna': {
          const hover = Math.sin(t * 3.5) * 7;
          ctx.fillStyle = '#dce9f2';
          ctx.beginPath();
          ctx.roundRect(-14, -60 + hover, 28, 48, 8);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, -72 + hover, 12, 0, Math.PI * 2);
          ctx.fill();
          // Espejo flotante
          ctx.strokeStyle = '#9ceeff';
          ctx.lineWidth = 3;
          ctx.fillStyle = 'rgba(180, 245, 255, 0.38)';
          ctx.beginPath();
          ctx.arc(26, -46 + hover, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'bankotsu': {
          ctx.fillStyle = '#471b2d';
          ctx.fillRect(-16, -68, 32, 48);
          ctx.fillStyle = '#ecccb8';
          ctx.beginPath();
          ctx.arc(0, -78, 13, 0, Math.PI * 2);
          ctx.fill();
          // Alabarda gigante Banryu
          ctx.fillStyle = '#c9d2e0';
          ctx.fillRect(14, -95, 7, 92);
          ctx.fillStyle = '#ff3859';
          ctx.beginPath();
          ctx.moveTo(18, -95);
          ctx.lineTo(46, -110);
          ctx.lineTo(24, -64);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'naraku':
        default: {
          // Naraku forma final con caparazón espinoso y tentáculos de miasma
          const hover = Math.sin(t * 3.5) * 8;
          ctx.strokeStyle = '#a83dff';
          ctx.lineWidth = 5;
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(0, -50 + hover);
            ctx.quadraticCurveTo(k * 26, -30, k * 34 + Math.sin(t * 5 + k) * 12, -2);
            ctx.stroke();
          }
          // Caparazón demoníaco
          ctx.fillStyle = '#240b38';
          ctx.beginPath();
          ctx.moveTo(-30, -86 + hover);
          ctx.lineTo(30, -86 + hover);
          ctx.lineTo(20, -24 + hover);
          ctx.lineTo(-20, -24 + hover);
          ctx.closePath();
          ctx.fill();
          // Cabeza y ojos carmesí
          ctx.fillStyle = '#ded1e8';
          ctx.beginPath();
          ctx.arc(0, -96 + hover, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff2e63';
          ctx.fillRect(3, -98 + hover, 6, 3.5);
          // Perla corrupta en el pecho
          ctx.fillStyle = '#ef5cff';
          ctx.beginPath();
          ctx.arc(0, -56 + hover, 7, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
      ctx.restore();
    }

    // --- ALIADOS INVOCABLES ---
    drawAllyEffect(ctx, ally, t) {
      ctx.save();
      const prog = 1 - ally.life / ally.maxLife;
      if (ally.kind === 'miroku') {
        // Miroku + Vórtice Kazaana
        ctx.translate(ally.x, ally.y);
        ctx.fillStyle = '#472d6e';
        ctx.fillRect(-11, -48, 22, 42);
        ctx.fillStyle = '#f2d3be';
        ctx.beginPath();
        ctx.arc(0, -56, 9, 0, Math.PI * 2);
        ctx.fill();
        // Vórtice negro-violeta
        const vx = ally.facing * 45;
        const vy = -38;
        ctx.translate(vx, vy);
        for (let r = 0; r < 5; r++) {
          ctx.strokeStyle = r % 2 === 0 ? '#a855ff' : '#12051f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 14 + r * 14, t * 9 + r, t * 9 + r + Math.PI * 1.4);
          ctx.stroke();
        }
        ctx.fillStyle = '#07020d';
        ctx.beginPath();
        ctx.arc(0, 0, 14 + Math.sin(t * 14) * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ally.kind === 'sango') {
        // Hiraikotsu gigante girando
        ctx.translate(ally.x, ally.y);
        ctx.rotate(t * 16);
        ctx.shadowColor = '#ffd591';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#f2e8d5';
        ctx.beginPath();
        ctx.ellipse(0, 0, 48, 12, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b8253e';
        ctx.fillRect(-8, -6, 16, 12);
      } else if (ally.kind === 'sesshomaru') {
        // Sesshomaru en destello plateado + corte esmeralda letal
        ctx.translate(ally.x, ally.y);
        ctx.globalAlpha = clamp(1 - prog * 0.65, 0, 1);
        ctx.shadowColor = '#66ffaa';
        ctx.shadowBlur = 24;
        // Mokomoko y armadura blanca
        ctx.fillStyle = '#f5f8ff';
        ctx.fillRect(-13, -54, 26, 48);
        ctx.fillStyle = '#f4d9c4';
        ctx.beginPath();
        ctx.arc(0, -64, 10, 0, Math.PI * 2);
        ctx.fill();
        // Media luna en la frente
        ctx.fillStyle = '#735cff';
        ctx.beginPath();
        ctx.arc(0, -68, 3, 0, Math.PI);
        ctx.fill();
        // Onda letal verde esmeralda
        ctx.strokeStyle = '#5eff9c';
        ctx.lineWidth = 10 * (1 - prog * 0.5);
        ctx.beginPath();
        ctx.arc(ally.facing * 20, -34, 45 + prog * 190, -0.85, 0.85, ally.facing < 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawSlash(ctx, s) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = s.glow;
      ctx.shadowBlur = s.isUlt ? 26 : 16;

      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.isUlt ? 18 : 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, -0.78, 0.78);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s.isUlt ? 6 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, -0.6, 0.6);
      ctx.stroke();
      ctx.restore();
    }

    drawProjectile(ctx, proj, t) {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(Math.atan2(proj.vy, proj.vx));
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 12;

      if (proj.kind === 'arrow') {
        ctx.strokeStyle = '#ff9ee6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(7, -4);
        ctx.lineTo(7, 4);
        ctx.closePath();
        ctx.fill();
      } else if (proj.kind === 'wind_scar') {
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(-8, 0, 34, -0.75, 0.75);
        ctx.stroke();
      } else {
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius || 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawShikonDrop(ctx, drop, t) {
      ctx.save();
      ctx.translate(drop.x, drop.y + Math.sin(t * 4) * 7);
      ctx.shadowColor = '#f078ff';
      ctx.shadowBlur = 26;

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
      aura.addColorStop(0, 'rgba(255, 210, 255, 0.85)');
      aura.addColorStop(0.5, 'rgba(218, 90, 255, 0.45)');
      aura.addColorStop(1, 'rgba(218, 90, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();

      // Cristal poligonal de Shikon
      ctx.fillStyle = '#f5a8ff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(11, -3);
      ctx.lineTo(7, 13);
      ctx.lineTo(-7, 13);
      ctx.lineTo(-11, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawWeatherAndAmbient(ctx, W, H, groundY, state, t, purify) {
      // Lluvia intensa en tormenta (se desvanece al purificar)
      if (purify < 0.92) {
        ctx.save();
        ctx.strokeStyle = `rgba(185, 215, 255, ${(1 - purify) * 0.36})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (const r of state.rainDrops) {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - 5, r.y + r.len);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Pétalos de cerezo al purificar el nivel
      for (const p of state.petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + t * p.spin);
        ctx.fillStyle = `rgba(255, 185, 212, ${p.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Partículas propias del bioma (luciérnagas, cenizas, esporas, nieve, cristales, miasma)
      for (const a of state.ambientParticles) {
        const sx = ((a.x - state.cameraX * 0.75) % (W + 80) + (W + 80)) % (W + 80) - 40;
        ctx.save();
        ctx.fillStyle = a.color;
        ctx.globalAlpha = a.alpha;
        ctx.beginPath();
        ctx.arc(sx, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawHorrorLighting(ctx, W, H, groundY, camX, state, purify) {
      const darkness = lerp(0.54, 0.06, purify);
      if (darkness <= 0.07) return;

      const lw = this.lightCanvas.width;
      const lh = this.lightCanvas.height;
      const lctx = this.lightCtx;
      const scaleX = lw / W;
      const scaleY = lh / H;

      lctx.save();
      lctx.clearRect(0, 0, lw, lh);
      lctx.fillStyle = `rgba(4, 3, 10, ${darkness})`;
      lctx.fillRect(0, 0, lw, lh);

      lctx.globalCompositeOperation = 'destination-out';

      const punchLight = (wx, wy, radius, strength = 1) => {
        const sx = (wx - camX) * scaleX;
        const sy = (wy + groundY) * scaleY;
        const r = radius * scaleX;
        const g = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
        g.addColorStop(0, `rgba(0,0,0,${strength})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(sx, sy, r, 0, Math.PI * 2);
        lctx.fill();
      };

      // Aura azul de Shippo ilumina la oscuridad
      punchLight(state.shippo.x, state.shippo.y - 12, 235, 0.95);
      // Luz espiritual de Inuyasha & Kagome
      punchLight(state.player.x, state.player.y - 36, 175, 0.78);
      punchLight(state.kagome.x, state.kagome.y - 36, 155, 0.72);
      if (state.shikonDrop) {
        punchLight(state.shikonDrop.x, state.shikonDrop.y, 170, 0.9);
      }

      lctx.restore();

      ctx.save();
      ctx.drawImage(this.lightCanvas, 0, 0, W, H);

      // Tinte sutil del aura azul de Shippo
      const shX = state.shippo.x - camX;
      const shY = state.shippo.y + groundY - 12;
      const blueGlow = ctx.createRadialGradient(shX, shY, 8, shX, shY, 165);
      blueGlow.addColorStop(0, 'rgba(75, 175, 255, 0.16)');
      blueGlow.addColorStop(1, 'rgba(75, 175, 255, 0)');
      ctx.fillStyle = blueGlow;
      ctx.beginPath();
      ctx.arc(shX, shY, 165, 0, Math.PI * 2);
      ctx.fill();

      // Viñeta Survival Horror en peligro
      const hpRatio = state.player.hp / state.player.maxHp;
      if (hpRatio < 0.35) {
        const pulse = 0.22 + Math.sin(state.time * 7) * 0.1;
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.25, W * 0.5, H * 0.5, W * 0.7);
        vig.addColorStop(0, 'rgba(180, 0, 20, 0)');
        vig.addColorStop(1, `rgba(180, 0, 25, ${pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
  }

  global.Game = global.Game || {};
  global.Game.Renderer = Renderer;
})(window);
