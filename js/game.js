/**
 * Lógica principal del juego: Físicas 2.5D, Combate Tessaiga orientado al cursor,
 * IA de Kagome/Shippo/Jefes, Sistema de Romance, Aliados [1][2][3], Clima Reactivo y Campaña 1-10.
 */
(function (global) {
  'use strict';

  const { Audio, Data, Renderer } = global.Game;
  const { GEAR_EVOLUTIONS, LEVELS, ROMANTIC_LINES } = Data;

  const WORLD_WIDTH = 2250;
  const GRAVITY = 1580;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  class GameController {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ecgCanvas = document.getElementById('ecg-canvas');
      this.renderer = new Renderer(this.canvas, this.ecgCanvas);

      this.ui = {
        hud: document.getElementById('hud'),
        titleScreen: document.getElementById('title-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        gameoverScreen: document.getElementById('gameover-screen'),
        victoryScreen: document.getElementById('victory-screen'),
        ecgCard: document.getElementById('ecg-card'),
        healthStatus: document.getElementById('health-status-text'),
        healthHp: document.getElementById('health-hp-text'),
        bondFill: document.getElementById('bond-fill'),
        bondPct: document.getElementById('bond-pct'),
        shikonCount: document.getElementById('shikon-count'),
        shikonGems: document.getElementById('shikon-gems'),
        gearLevel: document.getElementById('gear-level'),
        gearDesc: document.getElementById('gear-desc'),
        biomeTag: document.getElementById('biome-level-tag'),
        biomeName: document.getElementById('biome-name'),
        weatherTag: document.getElementById('weather-tag'),
        bossHud: document.getElementById('boss-hud'),
        bossName: document.getElementById('boss-name'),
        bossPhase: document.getElementById('boss-phase'),
        bossHpFill: document.getElementById('boss-hp-fill'),
        btnPause: document.getElementById('btn-pause'),
        btnAudio: document.getElementById('btn-audio'),
        audioIcon: document.getElementById('audio-icon'),
        audioLabel: document.getElementById('audio-label'),
        dialogueBox: document.getElementById('dialogue-box'),
        dialogueSpeaker: document.getElementById('dialogue-speaker'),
        dialogueText: document.getElementById('dialogue-text'),
        levelBanner: document.getElementById('level-banner'),
        bannerKicker: document.getElementById('banner-kicker'),
        bannerTitle: document.getElementById('banner-title'),
        bannerSub: document.getElementById('banner-sub'),
        slotUlt: document.getElementById('slot-ultimate'),
        ultCd: document.getElementById('ult-cd'),
        ultOverlay: document.getElementById('ult-overlay'),
        slot1: document.getElementById('slot-miroku'),
        cd1: document.getElementById('cd-1'),
        ov1: document.getElementById('ov-1'),
        slot2: document.getElementById('slot-sango'),
        cd2: document.getElementById('cd-2'),
        ov2: document.getElementById('ov-2'),
        slot3: document.getElementById('slot-sesshomaru'),
        cd3: document.getElementById('cd-3'),
        ov3: document.getElementById('ov-3'),
        victoryStats: document.getElementById('victory-stats')
      };

      this.keys = {};
      this.mouse = { x: 640, y: 360, down: false };

      this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'gameover' | 'victory'
      this.lastTime = 0;
      this.time = 0;

      // Progresión de Campaña
      this.levelIndex = 0;
      this.shardsCollected = 0;
      this.gearLevel = 1;
      this.bond = 12;
      this.shownRomanticThreshold = 0;
      this.kills = 0;
      this.totalPlayTime = 0;

      this.cooldowns = {
        ultimate: 0,
        ultimateMax: 12,
        miroku: 0,
        mirokuMax: 14,
        sango: 0,
        sangoMax: 11,
        sesshomaru: 0,
        sesshomaruMax: 18
      };

      this.buildShikonGemsUI();
      this.bindEvents();
      this.renderer.resize();
      this.initPreviewScene();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    buildShikonGemsUI() {
      this.ui.shikonGems.innerHTML = '';
      for (let i = 0; i < 10; i++) {
        const gem = document.createElement('div');
        gem.className = 'shikon-gem';
        this.ui.shikonGems.appendChild(gem);
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        this.keys[code] = true;

        if (code === 'Space' && this.mode === 'playing') {
          e.preventDefault();
        }

        if ((code === 'KeyW' || code === 'ArrowUp' || code === 'Space') && this.mode === 'playing' && !e.repeat) {
          this.tryJump();
        }
        if (code === 'KeyP' && (this.mode === 'playing' || this.mode === 'paused') && !e.repeat) {
          this.togglePause();
        }
        if (code === 'KeyX' && this.mode === 'playing' && !e.repeat) {
          this.triggerUltimate();
        }
        if (code === 'Digit1' && this.mode === 'playing' && !e.repeat) {
          this.summonAlly('miroku');
        }
        if (code === 'Digit2' && this.mode === 'playing' && !e.repeat) {
          this.summonAlly('sango');
        }
        if (code === 'Digit3' && this.mode === 'playing' && !e.repeat) {
          this.summonAlly('sesshomaru');
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
        this.mouse.down = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        Audio.init();
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
        this.mouse.down = true;
        if (this.mode === 'playing') {
          this.performCursorSlash();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.down = false;
      });

      this.ui.btnPause.addEventListener('click', () => {
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.togglePause();
        }
      });

      this.ui.btnAudio.addEventListener('click', () => {
        const on = Audio.toggle();
        this.updateAudioButton(on);
      });

      document.getElementById('btn-start').addEventListener('click', () => {
        Audio.init();
        this.startNewCampaign();
      });

      document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-restart-pause').addEventListener('click', () => this.startNewCampaign());
      document.getElementById('btn-retry-level').addEventListener('click', () => this.retryCurrentLevel());
      document.getElementById('btn-restart-all').addEventListener('click', () => this.startNewCampaign());
      document.getElementById('btn-play-again').addEventListener('click', () => this.startNewCampaign());
    }

    updateAudioButton(on) {
      this.ui.audioIcon.textContent = on ? '🔊' : '🔇';
      this.ui.audioLabel.textContent = on ? 'Audio ON' : 'Audio OFF';
      this.ui.btnAudio.classList.toggle('active', on);
      this.ui.btnAudio.classList.toggle('muted', !on);
    }

    initPreviewScene() {
      this.setupLevel(0, true);
    }

    startNewCampaign() {
      this.levelIndex = 0;
      this.shardsCollected = 0;
      this.gearLevel = 1;
      this.bond = 15;
      this.shownRomanticThreshold = 0;
      this.kills = 0;
      this.totalPlayTime = 0;
      this.cooldowns.ultimate = 0;
      this.cooldowns.miroku = 0;
      this.cooldowns.sango = 0;
      this.cooldowns.sesshomaru = 0;

      this.ui.titleScreen.classList.add('hidden');
      this.ui.pauseScreen.classList.add('hidden');
      this.ui.gameoverScreen.classList.add('hidden');
      this.ui.victoryScreen.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');

      this.mode = 'playing';
      this.setupLevel(0, false);
    }

    retryCurrentLevel() {
      this.ui.gameoverScreen.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');
      this.mode = 'playing';
      this.setupLevel(this.levelIndex, false);
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.ui.pauseScreen.classList.remove('hidden');
        this.ui.btnPause.querySelector('.btn-text').innerHTML = 'Reanudar <kbd>P</kbd>';
        this.ui.btnPause.querySelector('.btn-icon').textContent = '▶';
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this.ui.pauseScreen.classList.add('hidden');
        this.ui.btnPause.querySelector('.btn-text').innerHTML = 'Pausar <kbd>P</kbd>';
        this.ui.btnPause.querySelector('.btn-icon').textContent = '❚❚';
      }
    }

    setupLevel(idx, isPreview) {
      this.levelIndex = idx;
      const level = LEVELS[idx];
      const gear = GEAR_EVOLUTIONS[this.gearLevel - 1];

      const maxHp = 120 + (this.gearLevel - 1) * 14;
      this.state = {
        level,
        gear,
        time: 0,
        cameraX: 0,
        shake: 0,
        hitstop: 0,
        lightningAlpha: 0,
        lightningTimer: 2.5,
        ultimateFlash: 0,
        purifyBlend: 0,
        purifyTarget: 0,
        transitionTimer: 0,
        shikonDrop: null,
        platforms: level.platforms.map((p) => ({ ...p })),
        player: {
          x: 210,
          y: 0,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: true,
          jumpsLeft: 2,
          hp: maxHp,
          maxHp,
          invuln: 0,
          lastHitTime: -10,
          attackCd: 0,
          slashTimer: 0,
          slashVisualAngle: -0.4
        },
        kagome: {
          x: 145,
          y: 0,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: true,
          shootCd: 0.9,
          healTimer: 0,
          healingActive: false
        },
        shippo: {
          x: 175,
          y: -78
        },
        enemies: [],
        boss: null,
        bossSpawned: false,
        slashes: [],
        projectiles: [],
        allyEffects: [],
        combatParticles: [],
        floatingTexts: [],
        rainDrops: [],
        rainRipples: [],
        petals: [],
        ambientParticles: []
      };

      // Poblar lluvia inicial
      for (let i = 0; i < 110; i++) {
        this.state.rainDrops.push({
          x: Math.random() * this.renderer.width,
          y: Math.random() * this.renderer.height,
          len: 14 + Math.random() * 14,
          speed: 740 + Math.random() * 240
        });
      }

      // Poblar partículas del bioma
      this.spawnAmbientPool(level);

      // Generar enemigos iniciales del bioma
      this.spawnLevelMinions(level);

      if (!isPreview) {
        Audio.setWeatherState('storm', 0.85);
        this.showLevelBanner(`ACTO ${level.roman} / X`, level.name, `Guardián: ${level.boss.name}`);
        this.showDialogue('Shippo', `¡Cuidado! El fragmento de Shikon está custodiado por ${level.boss.name}.`, 4.2);
      }

      this.ui.bossHud.classList.add('hidden');
      this.syncHUD();
    }

    spawnAmbientPool(level) {
      const colors = {
        fireflies: '#d9ff70',
        embers: '#ff7a38',
        rain_sparks: '#88d0ff',
        spores: '#8cffaa',
        crystals: '#d28aff',
        petals: '#ff9ec7',
        snow: '#e6f7ff',
        mist: '#b5a8c9',
        miasma: '#c86bff'
      };
      const c = colors[level.particle] || '#ffffff';
      for (let i = 0; i < 42; i++) {
        this.state.ambientParticles.push({
          x: Math.random() * WORLD_WIDTH,
          y: Math.random() * this.renderer.height * 0.78,
          vx: (Math.random() - 0.5) * 28,
          vy: level.particle === 'embers' ? -25 - Math.random() * 35 : 12 + Math.random() * 24,
          size: 1.8 + Math.random() * 2.6,
          alpha: 0.35 + Math.random() * 0.5,
          color: c
        });
      }
    }

    spawnLevelMinions(level) {
      const count = level.minionCount;
      for (let i = 0; i < count; i++) {
        const kind = level.minionTypes[i % level.minionTypes.length];
        const x = 580 + i * ((WORLD_WIDTH - 820) / count) + Math.random() * 80;
        const isFlying = kind === 'flyer' || kind === 'wisp';
        const baseHp = 48 + this.levelIndex * 18;
        this.state.enemies.push({
          kind,
          x,
          y: isFlying ? -130 - Math.random() * 80 : 0,
          vx: 0,
          vy: 0,
          hp: baseHp,
          maxHp: baseHp,
          speed: (kind === 'crawler' ? 115 : 95) + this.levelIndex * 5,
          damage: 9 + this.levelIndex * 2,
          attackCd: 0.8 + Math.random() * 0.8,
          flash: 0
        });
      }
    }

    spawnBoss() {
      const bCfg = this.state.level.boss;
      const bossX = Math.min(WORLD_WIDTH - 190, Math.max(this.state.player.x + 360, 1450));
      this.state.boss = {
        ...bCfg,
        x: bossX,
        y: 0,
        vx: 0,
        vy: 0,
        facing: -1,
        maxHp: bCfg.hp,
        hp: bCfg.hp,
        attackCd: 1.6,
        specialCd: 4.5,
        stunTimer: 0,
        flash: 0
      };
      this.state.bossSpawned = true;
      this.ui.bossHud.classList.remove('hidden');
      this.ui.bossName.textContent = bCfg.name;
      this.ui.bossPhase.textContent = bCfg.title;
      this.ui.bossHpFill.style.width = '100%';
      this.showDialogue(bCfg.name, bCfg.introLine, 4.4);
      Audio.playThunder();
      this.state.lightningAlpha = 0.85;
    }

    // --- CONTROLES DE ACCIÓN ---
    tryJump() {
      const p = this.state.player;
      if (p.jumpsLeft > 0) {
        const isDouble = !p.onGround;
        p.vy = isDouble ? -600 : -650;
        p.onGround = false;
        p.jumpsLeft -= 1;
        Audio.playJump(isDouble);

        if (isDouble) {
          this.spawnParticles(p.x, p.y - 10, '#a6e9ff', 10, 130, 0.35);
        }
      }
    }

    performCursorSlash() {
      const s = this.state;
      const p = s.player;
      if (p.attackCd > 0) return;

      const groundScreenY = this.renderer.height * 0.77;
      const worldMouseX = this.mouse.x + s.cameraX;
      const worldMouseY = this.mouse.y - groundScreenY;

      const dx = worldMouseX - p.x;
      const dy = worldMouseY - (p.y - 36);
      p.facing = dx >= 0 ? 1 : -1;

      const rawAngle = Math.atan2(dy, dx);
      // Ángulo relativo al lado al que mira Inuyasha para la animación del brazo
      p.slashVisualAngle = p.facing === 1 ? rawAngle : Math.PI - rawAngle;
      if (p.slashVisualAngle > Math.PI) p.slashVisualAngle -= Math.PI * 2;
      p.slashTimer = 0.22;
      p.attackCd = 0.25;

      const gear = s.gear;
      const reach = 96 * gear.slashScale;
      const baseDmg = Math.round(32 * gear.damageMult);

      s.slashes.push({
        x: p.x,
        y: p.y - 34,
        angle: rawAngle,
        radius: reach,
        color: gear.bladeGlow,
        glow: gear.bladeGlow,
        life: 0.18,
        maxLife: 0.18,
        isUlt: false
      });

      Audio.playSlash(gear.level);

      // Onda de energía del Viento Cortante desde Nv. 3+
      if (gear.level >= 3) {
        s.projectiles.push({
          fromPlayer: true,
          kind: 'wind_scar',
          x: p.x + Math.cos(rawAngle) * 34,
          y: p.y - 34 + Math.sin(rawAngle) * 34,
          vx: Math.cos(rawAngle) * 680,
          vy: Math.sin(rawAngle) * 680,
          damage: Math.round(baseDmg * 0.55),
          color: gear.bladeGlow,
          radius: 26,
          life: 0.45
        });
      }

      // Detectar impactos cuerpo a cuerpo en el arco del cursor
      const hitCenterX = p.x + Math.cos(rawAngle) * (reach * 0.55);
      const hitCenterY = p.y - 34 + Math.sin(rawAngle) * (reach * 0.55);
      const hitRadius = reach * 0.72;

      let landed = false;
      for (const e of s.enemies) {
        const dist = Math.hypot(e.x - hitCenterX, (e.y - 20) - hitCenterY);
        if (dist <= hitRadius + 24) {
          this.damageEnemy(e, baseDmg, Math.cos(rawAngle) * 190);
          landed = true;
        }
      }
      if (s.boss && s.boss.hp > 0) {
        const distB = Math.hypot(s.boss.x - hitCenterX, (s.boss.y - 48) - hitCenterY);
        if (distB <= hitRadius + 52) {
          this.damageBoss(baseDmg, Math.cos(rawAngle) * 90);
          landed = true;
        }
      }

      if (landed) {
        s.hitstop = 0.025;
        s.shake = Math.max(s.shake, 4.5);
      }
    }

    triggerUltimate() {
      if (this.cooldowns.ultimate > 0) return;
      const s = this.state;
      const p = s.player;
      this.cooldowns.ultimate = this.cooldowns.ultimateMax;

      const bondFactor = 1 + (this.bond / 100) * 1.6;
      const dmg = Math.round(95 * s.gear.damageMult * bondFactor);

      s.ultimateFlash = 1.0;
      s.shake = 14;
      Audio.playAllyOrUltimate('ultimate');
      this.showDialogue('Inuyasha & Kagome', '«¡Luna Carmesí / Viento Cortante!»', 2.4);

      // Dos arcos masivos carmesí + ráfaga sagrada
      [-1, 1].forEach((dir) => {
        s.slashes.push({
          x: p.x,
          y: p.y - 38,
          angle: dir > 0 ? 0 : Math.PI,
          radius: 175,
          color: '#ff3d77',
          glow: '#ff85b3',
          life: 0.42,
          maxLife: 0.42,
          isUlt: true
        });
        s.projectiles.push({
          fromPlayer: true,
          kind: 'wind_scar',
          x: p.x,
          y: p.y - 38,
          vx: dir * 780,
          vy: 0,
          damage: Math.round(dmg * 0.75),
          color: '#ff4888',
          radius: 46,
          life: 1.0
        });
      });

      // Daño directo en amplio radio alrededor de ambos
      for (const e of s.enemies) {
        if (Math.abs(e.x - p.x) < 420) {
          this.damageEnemy(e, dmg, (e.x >= p.x ? 1 : -1) * 320);
        }
      }
      if (s.boss && s.boss.hp > 0 && Math.abs(s.boss.x - p.x) < 470) {
        this.damageBoss(dmg, (s.boss.x >= p.x ? 1 : -1) * 160);
      }

      this.spawnParticles(p.x, p.y - 36, '#ff6ba3', 32, 300, 0.75);
    }

    summonAlly(kind) {
      const s = this.state;
      const p = s.player;
      if (this.cooldowns[kind] > 0) return;

      if (kind === 'miroku') {
        this.cooldowns.miroku = this.cooldowns.mirokuMax;
        Audio.playAllyOrUltimate('miroku');
        this.showDialogue('Miroku', '«¡Agujero Negro (Kazaana)! ¡Desaparezcan, almas impuras!»', 2.6);
        s.allyEffects.push({
          kind: 'miroku',
          x: p.x + p.facing * 60,
          y: p.y,
          facing: p.facing,
          life: 2.3,
          maxLife: 2.3,
          tick: 0
        });
      } else if (kind === 'sango') {
        this.cooldowns.sango = this.cooldowns.sangoMax;
        Audio.playAllyOrUltimate('sango');
        this.showDialogue('Sango', '«¡Toma esto! ¡Hiraikotsu!»', 2.4);
        s.allyEffects.push({
          kind: 'sango',
          x: p.x + p.facing * 30,
          y: p.y - 42,
          originX: p.x,
          facing: p.facing,
          life: 1.7,
          maxLife: 1.7,
          hitIds: new Set()
        });
      } else if (kind === 'sesshomaru') {
        this.cooldowns.sesshomaru = this.cooldowns.sesshomaruMax;
        Audio.playAllyOrUltimate('sesshomaru');
        s.shake = 11;
        this.showDialogue('Sesshomaru', '«Estorban mi camino. Desaparezcan de mi vista.»', 2.5);
        const sx = s.boss && s.boss.hp > 0 ? s.boss.x - 95 : p.x + p.facing * 90;
        const sf = s.boss && s.boss.hp > 0 ? 1 : p.facing;
        s.allyEffects.push({
          kind: 'sesshomaru',
          x: sx,
          y: 0,
          facing: sf,
          life: 0.95,
          maxLife: 0.95,
          dealt: false
        });
      }
    }

    // --- DAÑO, ROMANCE Y PROGRESIÓN ---
    damageEnemy(e, amount, knockX = 0) {
      e.hp -= amount;
      e.flash = 0.12;
      e.vx += knockX;
      Audio.playHit(false);
      this.addFloatingText(e.x, e.y - 45, `-${amount}`, '#ffe08a', 15);
      this.spawnParticles(e.x, e.y - 22, '#ff5d7d', 7, 140, 0.35);

      if (e.hp <= 0) {
        this.kills += 1;
        const nearKagome = Math.abs(e.x - this.state.kagome.x) < 220;
        this.gainBond(nearKagome ? 7 : 4);
      }
    }

    damageBoss(amount, knockX = 0) {
      const b = this.state.boss;
      if (!b || b.hp <= 0) return;
      b.hp = Math.max(0, b.hp - amount);
      b.flash = 0.12;
      b.x = clamp(b.x + knockX * 0.12, 160, WORLD_WIDTH - 120);
      Audio.playHit(true);
      this.addFloatingText(b.x, b.y - 82, `-${amount}`, '#ff8ea6', 18);
      this.spawnParticles(b.x, b.y - 48, b.glow, 10, 190, 0.45);
      this.gainBond(2.2);

      if (b.hp <= 0) {
        this.onBossDefeated(b);
      }
    }

    onBossDefeated(boss) {
      const s = this.state;
      s.shake = 18;
      s.projectiles = s.projectiles.filter((pr) => pr.fromPlayer);
      this.ui.bossHud.classList.add('hidden');
      this.spawnParticles(boss.x, boss.y - 48, '#f59eff', 46, 320, 1.1);

      // Soltar Fragmento de la Perla de Shikon
      s.shikonDrop = {
        x: clamp(boss.x, 180, WORLD_WIDTH - 180),
        y: -38
      };

      // Purificación climática inmediata: cesa la tormenta, sale el amanecer y caen pétalos
      s.purifyTarget = 1;
      Audio.setWeatherState('purified', 0);
      Audio.playPurifyChime();
      this.showLevelBanner('¡NIVEL PURIFICADO!', `${boss.name} derrotado`, 'Recoge el Fragmento de la Perla de Shikon');
      this.showDialogue('Kagome', '«¡Lo logramos, Inuyasha! El fragmento de Shikon brilla frente a nosotros.»', 4.5);
    }

    collectShikonShard() {
      this.shardsCollected += 1;
      this.state.shikonDrop = null;
      this.gainBond(12);

      if (this.levelIndex >= LEVELS.length - 1) {
        // Victoria Final después de Naraku
        this.gearLevel = 10;
        this.syncHUD();
        this.showVictory();
        return;
      }

      // Evolución de atuendo y arma (Nv. 1 -> Nv. 10)
      this.gearLevel = Math.min(10, this.shardsCollected + 1);
      const nextIdx = this.levelIndex + 1;
      this.setupLevel(nextIdx, false);
    }

    gainBond(amount) {
      this.bond = clamp(this.bond + amount, 0, 100);
      for (const line of ROMANTIC_LINES) {
        if (this.bond >= line.threshold && this.shownRomanticThreshold < line.threshold) {
          this.shownRomanticThreshold = line.threshold;
          this.showDialogue(line.speaker, line.text, 4.5);
          break;
        }
      }
    }

    hurtPlayer(dmg) {
      const p = this.state.player;
      if (p.invuln > 0 || this.state.purifyTarget > 0.5) return;
      p.hp = Math.max(0, p.hp - dmg);
      p.invuln = 0.85;
      p.lastHitTime = this.state.time;
      this.state.shake = 10;
      Audio.playHit(true);
      this.addFloatingText(p.x, p.y - 68, `-${dmg}`, '#ff3850', 17);

      if (p.hp <= 0) {
        this.mode = 'gameover';
        this.ui.gameoverScreen.classList.remove('hidden');
      }
    }

    showVictory() {
      this.mode = 'victory';
      this.ui.victoryScreen.classList.remove('hidden');
      const mins = Math.floor(this.totalPlayTime / 60);
      const secs = Math.floor(this.totalPlayTime % 60).toString().padStart(2, '0');
      this.ui.victoryStats.innerHTML = `
        <div class="v-stat"><strong>10 / 10</strong><span>Fragmentos Purificados</span></div>
        <div class="v-stat"><strong>${Math.round(this.bond)}% ♥</strong><span>Vínculo Romántico</span></div>
        <div class="v-stat"><strong>${mins}:${secs}</strong><span>Tiempo (${this.kills} Yokai)</span></div>
      `;
    }

    // --- BUCLE PRINCIPAL ---
    loop(ts) {
      const dt = Math.min(0.033, this.lastTime ? (ts - this.lastTime) / 1000 : 0.016);
      this.lastTime = ts;
      this.time += dt;

      if (this.mode === 'playing') {
        this.update(dt);
      } else if (this.mode === 'title') {
        // Animación suave de fondo en pantalla de título
        this.state.time += dt;
        this.updateWeather(dt);
      }

      this.renderer.render(this.state);
      const hpRatio = this.state ? this.state.player.hp / this.state.player.maxHp : 1;
      this.renderer.renderECG(dt, hpRatio);

      requestAnimationFrame((next) => this.loop(next));
    }

    update(dt) {
      const s = this.state;
      this.totalPlayTime += dt;

      if (s.hitstop > 0) {
        s.hitstop -= dt;
        return;
      }

      s.time += dt;
      s.shake = Math.max(0, s.shake - dt * 28);
      s.ultimateFlash = Math.max(0, s.ultimateFlash - dt * 1.9);
      s.purifyBlend += (s.purifyTarget - s.purifyBlend) * Math.min(1, dt * 1.8);

      // Cooldowns
      for (const k of ['ultimate', 'miroku', 'sango', 'sesshomaru']) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }

      this.updatePlayer(dt);
      this.updateKagome(dt);
      this.updateShippo(dt);
      this.updateEnemiesAndBoss(dt);
      this.updateAllyEffects(dt);
      this.updateCombatObjects(dt);
      this.updateWeather(dt);
      this.updateHeartbeatSFX(dt);

      // Cámara con anticipación
      const viewW = this.renderer.width;
      const targetCam = clamp(s.player.x - viewW * 0.38, 0, Math.max(0, WORLD_WIDTH - viewW));
      s.cameraX += (targetCam - s.cameraX) * Math.min(1, dt * 7);

      // Recolección automática del Fragmento de Shikon
      if (s.shikonDrop) {
        const d = Math.hypot(s.player.x - s.shikonDrop.x, (s.player.y - 34) - s.shikonDrop.y);
        if (d < 56) {
          this.collectShikonShard();
          return;
        }
      }

      // Invocar Jefe cuando ya quedan pocos enemigos o el jugador avanza al santuario
      if (!s.bossSpawned && (s.enemies.length <= 1 || s.player.x > 1180)) {
        this.spawnBoss();
      }

      this.syncHUD();
    }

    updatePlayer(dt) {
      const s = this.state;
      const p = s.player;
      p.invuln = Math.max(0, p.invuln - dt);
      p.attackCd = Math.max(0, p.attackCd - dt);
      p.slashTimer = Math.max(0, p.slashTimer - dt);

      const moveLeft = this.keys['KeyA'] || this.keys['ArrowLeft'];
      const moveRight = this.keys['KeyD'] || this.keys['ArrowRight'];
      const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

      const maxSpeed = 340 + (this.gearLevel - 1) * 7;
      p.vx = moveDir * maxSpeed;
      if (moveDir !== 0 && p.slashTimer <= 0) {
        p.facing = moveDir;
      }

      const prevY = p.y;
      p.vy += GRAVITY * dt;
      p.x = clamp(p.x + p.vx * dt, 40, WORLD_WIDTH - 40);
      p.y += p.vy * dt;

      p.onGround = false;
      // Colisión con plataformas 2.5D desde arriba
      if (p.vy >= 0) {
        for (const plat of s.platforms) {
          if (p.x >= plat.x - 10 && p.x <= plat.x + plat.w + 10) {
            if (prevY <= plat.y + 4 && p.y >= plat.y) {
              p.y = plat.y;
              p.vy = 0;
              p.onGround = true;
              p.jumpsLeft = 2;
              break;
            }
          }
        }
      }

      if (p.y >= 0) {
        p.y = 0;
        p.vy = 0;
        p.onGround = true;
        p.jumpsLeft = 2;
      }

      // Disparo continuo si mantiene presionado clic izquierdo
      if (this.mouse.down && p.attackCd <= 0) {
        this.performCursorSlash();
      }
    }

    updateKagome(dt) {
      const s = this.state;
      const k = s.kagome;
      const p = s.player;

      const followTargetX = p.x - p.facing * 72;
      const dx = followTargetX - k.x;
      if (Math.abs(dx) > 14) {
        k.vx = clamp(dx * 4.2, -300, 300);
        k.facing = k.vx >= 0 ? 1 : -1;
      } else {
        k.vx = 0;
        k.facing = p.facing;
      }

      // Saltar si Inuyasha está en una plataforma alta
      if (k.onGround && p.y < k.y - 60 && Math.abs(p.x - k.x) < 180) {
        k.vy = -610;
        k.onGround = false;
      }

      const prevY = k.y;
      k.vy += GRAVITY * dt;
      k.x = clamp(k.x + k.vx * dt, 35, WORLD_WIDTH - 35);
      k.y += k.vy * dt;

      k.onGround = false;
      if (k.vy >= 0) {
        for (const plat of s.platforms) {
          if (k.x >= plat.x - 8 && k.x <= plat.x + plat.w + 8) {
            if (prevY <= plat.y + 4 && k.y >= plat.y) {
              k.y = plat.y;
              k.vy = 0;
              k.onGround = true;
              break;
            }
          }
        }
      }
      if (k.y >= 0) {
        k.y = 0;
        k.vy = 0;
        k.onGround = true;
      }

      // Disparar Flechas Purificadoras automáticamente a enemigos cercanos
      k.shootCd -= dt;
      if (k.shootCd <= 0) {
        let target = null;
        let bestDist = 470;
        for (const e of s.enemies) {
          const d = Math.hypot(e.x - k.x, (e.y - 22) - (k.y - 36));
          if (d < bestDist) {
            bestDist = d;
            target = { x: e.x, y: e.y - 22 };
          }
        }
        if (!target && s.boss && s.boss.hp > 0) {
          const db = Math.hypot(s.boss.x - k.x, (s.boss.y - 46) - (k.y - 36));
          if (db < 560) {
            target = { x: s.boss.x, y: s.boss.y - 46 };
          }
        }
        if (target) {
          const ang = Math.atan2(target.y - (k.y - 36), target.x - k.x);
          k.facing = Math.cos(ang) >= 0 ? 1 : -1;
          s.projectiles.push({
            fromPlayer: true,
            kind: 'arrow',
            x: k.x + k.facing * 12,
            y: k.y - 38,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            damage: Math.round(14 + this.gearLevel * 4),
            color: '#ff9ee6',
            radius: 10,
            life: 1.0
          });
          Audio.playArrow();
          k.shootCd = Math.max(0.55, 1.25 - this.gearLevel * 0.06);
        }
      }

      // Regenerar salud juntos fuera de peligro
      const distPlayer = Math.hypot(p.x - k.x, p.y - k.y);
      const outOfCombat = s.time - p.lastHitTime > 2.3;
      const noImmediateThreat = !s.enemies.some((e) => Math.abs(e.x - p.x) < 95);
      if (distPlayer < 135 && outOfCombat && noImmediateThreat && p.hp < p.maxHp) {
        k.healingActive = true;
        k.healTimer += dt;
        if (k.healTimer >= 0.75) {
          k.healTimer = 0;
          const healAmt = 4 + Math.floor(this.gearLevel * 0.6);
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          this.addFloatingText(p.x, p.y - 68, `+${healAmt} ♥`, '#68ffab', 14);
          this.spawnParticles(p.x, p.y - 34, '#68ffab', 6, 80, 0.4);
        }
      } else {
        k.healingActive = false;
        k.healTimer = 0;
      }
    }

    updateShippo(dt) {
      const s = this.state;
      const targetX = s.player.x - s.player.facing * 36;
      const targetY = s.player.y - 78 + Math.sin(s.time * 3.8) * 9;
      s.shippo.x += (targetX - s.shippo.x) * Math.min(1, dt * 5.2);
      s.shippo.y += (targetY - s.shippo.y) * Math.min(1, dt * 5.2);
    }

    updateEnemiesAndBoss(dt) {
      const s = this.state;
      const p = s.player;

      // Enemigos menores
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        if (e.hp <= 0) {
          this.spawnParticles(e.x, e.y - 20, '#b57cff', 14, 180, 0.5);
          s.enemies.splice(i, 1);
          continue;
        }
        e.flash = Math.max(0, e.flash - dt);
        e.attackCd = Math.max(0, e.attackCd - dt);

        const dx = p.x - e.x;
        const dist = Math.abs(dx);
        if (dist < 620) {
          const dir = dx >= 0 ? 1 : -1;
          e.vx += (dir * e.speed - e.vx) * Math.min(1, dt * 5);
        } else {
          e.vx *= 0.9;
        }

        e.x = clamp(e.x + e.vx * dt, 40, WORLD_WIDTH - 40);
        if (e.kind === 'flyer' || e.kind === 'wisp') {
          const targetY = Math.min(-28, p.y - 24);
          e.y += (targetY - e.y) * Math.min(1, dt * 1.8);
        }

        // Contacto / ataque
        if (Math.hypot(p.x - e.x, (p.y - 25) - (e.y - 18)) < 36 && e.attackCd <= 0) {
          this.hurtPlayer(e.damage);
          e.attackCd = 1.1;
        }
      }

      // Jefe Yokai
      const b = s.boss;
      if (b && b.hp > 0) {
        b.flash = Math.max(0, b.flash - dt);
        b.attackCd = Math.max(0, b.attackCd - dt);
        b.specialCd = Math.max(0, b.specialCd - dt);
        if (b.stunTimer > 0) {
          b.stunTimer -= dt;
        } else {
          const dx = p.x - b.x;
          b.facing = dx >= 0 ? 1 : -1;
          const desiredDist = (b.type === 'kanna' || b.type === 'yura' || b.type === 'kagura') ? 210 : 72;
          if (Math.abs(dx) > desiredDist) {
            b.x = clamp(b.x + b.facing * b.speed * dt, 100, WORLD_WIDTH - 100);
          }

          // Ataque cuerpo a cuerpo
          if (Math.hypot(p.x - b.x, p.y - b.y) < 74 && b.attackCd <= 0) {
            this.hurtPlayer(b.damage);
            b.attackCd = 1.25;
          }

          // Ataque especial a distancia propio del Jefe
          if (b.specialCd <= 0) {
            b.specialCd = Math.max(2.1, 4.2 - this.levelIndex * 0.16);
            const ang = Math.atan2((p.y - 32) - (b.y - 54), p.x - b.x);
            const count = this.levelIndex >= 5 ? 3 : 1;
            for (let k = 0; k < count; k++) {
              const spread = (k - (count - 1) / 2) * 0.22;
              s.projectiles.push({
                fromPlayer: false,
                kind: 'boss_orb',
                x: b.x + b.facing * 24,
                y: b.y - 54,
                vx: Math.cos(ang + spread) * (310 + this.levelIndex * 18),
                vy: Math.sin(ang + spread) * (310 + this.levelIndex * 18),
                damage: Math.round(b.damage * 0.85),
                color: b.glow,
                radius: 10,
                life: 2.2
              });
            }
          }
        }
        this.ui.bossHpFill.style.width = `${(b.hp / b.maxHp) * 100}%`;
      }
    }

    updateAllyEffects(dt) {
      const s = this.state;
      for (let i = s.allyEffects.length - 1; i >= 0; i--) {
        const a = s.allyEffects[i];
        a.life -= dt;

        if (a.kind === 'miroku') {
          // Vórtice Kazaana succiona y elimina enemigos menores
          const vx = a.x + a.facing * 45;
          a.tick += dt;
          for (const e of s.enemies) {
            const dx = vx - e.x;
            if (Math.abs(dx) < 520) {
              e.x += Math.sign(dx) * 320 * dt;
              if (Math.abs(dx) < 55 && a.tick >= 0.25) {
                this.damageEnemy(e, 65, 0);
              }
            }
          }
          if (a.tick >= 0.25) a.tick = 0;
        } else if (a.kind === 'sango') {
          // Hiraikotsu avanza y regresa atravesando hordas y aturdiendo al jefe
          const prog = 1 - a.life / a.maxLife;
          const offset = Math.sin(prog * Math.PI) * 440 * a.facing;
          a.x = a.originX + offset;
          for (const e of s.enemies) {
            if (!a.hitIds.has(e) && Math.hypot(e.x - a.x, (e.y - 22) - a.y) < 62) {
              a.hitIds.add(e);
              this.damageEnemy(e, Math.round(75 * s.gear.damageMult), a.facing * 240);
            }
          }
          if (s.boss && s.boss.hp > 0 && !a.hitIds.has(s.boss) && Math.hypot(s.boss.x - a.x, (s.boss.y - 48) - a.y) < 76) {
            a.hitIds.add(s.boss);
            s.boss.stunTimer = 1.6;
            this.damageBoss(Math.round(85 * s.gear.damageMult), a.facing * 120);
            this.addFloatingText(s.boss.x, s.boss.y - 108, '¡DEFENSA ROTA!', '#ffd57e', 14);
          }
        } else if (a.kind === 'sesshomaru') {
          if (!a.dealt && a.life < a.maxLife * 0.72) {
            a.dealt = true;
            const dmg = Math.round(165 * s.gear.damageMult);
            for (const e of s.enemies) {
              if (Math.abs(e.x - a.x) < 300) {
                this.damageEnemy(e, dmg, a.facing * 260);
              }
            }
            if (s.boss && s.boss.hp > 0 && Math.abs(s.boss.x - a.x) < 340) {
              this.damageBoss(dmg, a.facing * 180);
            }
          }
        }

        if (a.life <= 0) {
          s.allyEffects.splice(i, 1);
        }
      }
    }

    updateCombatObjects(dt) {
      const s = this.state;

      for (let i = s.slashes.length - 1; i >= 0; i--) {
        s.slashes[i].life -= dt;
        if (s.slashes[i].life <= 0) s.slashes.splice(i, 1);
      }

      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const pr = s.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;

        let remove = pr.life <= 0;
        if (pr.fromPlayer) {
          for (const e of s.enemies) {
            if (Math.hypot(e.x - pr.x, (e.y - 20) - pr.y) < pr.radius + 22) {
              this.damageEnemy(e, pr.damage, Math.sign(pr.vx) * 90);
              if (pr.kind !== 'wind_scar') {
                remove = true;
                break;
              }
            }
          }
          if (!remove && s.boss && s.boss.hp > 0) {
            if (Math.hypot(s.boss.x - pr.x, (s.boss.y - 48) - pr.y) < pr.radius + 45) {
              this.damageBoss(pr.damage, Math.sign(pr.vx) * 50);
              remove = true;
            }
          }
        } else {
          if (Math.hypot(s.player.x - pr.x, (s.player.y - 34) - pr.y) < pr.radius + 18) {
            this.hurtPlayer(pr.damage);
            remove = true;
          }
        }

        if (remove) s.projectiles.splice(i, 1);
      }

      for (let i = s.combatParticles.length - 1; i >= 0; i--) {
        const pt = s.combatParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.combatParticles.splice(i, 1);
      }

      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
        const ft = s.floatingTexts[i];
        ft.y -= 36 * dt;
        ft.life -= dt;
        if (ft.life <= 0) s.floatingTexts.splice(i, 1);
      }
    }

    updateWeather(dt) {
      const s = this.state;
      const W = this.renderer.width;
      const H = this.renderer.height;
      const groundY = H * 0.77;

      // Relámpagos en modo tormenta
      s.lightningAlpha = Math.max(0, s.lightningAlpha - dt * 2.8);
      if (s.purifyTarget < 0.5) {
        s.lightningTimer -= dt;
        if (s.lightningTimer <= 0) {
          s.lightningTimer = 4.2 + Math.random() * 5.5;
          s.lightningAlpha = 0.78;
          if (this.mode === 'playing') Audio.playThunder();
        }
      }

      // Lluvia y ondas sobre el río
      for (const r of s.rainDrops) {
        r.x -= 170 * dt;
        r.y += r.speed * dt;
        if (r.y > groundY + 48) {
          if (s.purifyBlend < 0.7 && Math.random() < 0.14) {
            s.rainRipples.push({
              x: r.x + s.cameraX,
              yOffset: 8 + Math.random() * 68,
              age: 0,
              maxAge: 0.55
            });
          }
          r.y = -20;
          r.x = Math.random() * (W + 140);
        }
      }

      for (let i = s.rainRipples.length - 1; i >= 0; i--) {
        s.rainRipples[i].age += dt;
        if (s.rainRipples[i].age >= s.rainRipples[i].maxAge) {
          s.rainRipples.splice(i, 1);
        }
      }

      // Pétalos de cerezo al purificar
      if (s.purifyBlend > 0.35 && s.petals.length < 55 && Math.random() < 0.45) {
        s.petals.push({
          x: Math.random() * (W + 100),
          y: -15,
          vx: -35 - Math.random() * 35,
          vy: 45 + Math.random() * 40,
          size: 5 + Math.random() * 4,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 4,
          alpha: 0.65 + Math.random() * 0.3
        });
      }
      for (let i = s.petals.length - 1; i >= 0; i--) {
        const pt = s.petals[i];
        pt.x += (pt.vx + Math.sin(s.time * 2 + i) * 18) * dt;
        pt.y += pt.vy * dt;
        if (pt.y > H + 20 || pt.x < -30) s.petals.splice(i, 1);
      }

      // Partículas de bioma
      for (const a of s.ambientParticles) {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.y < -10) a.y = groundY;
        if (a.y > groundY) a.y = 10;
      }
    }

    updateHeartbeatSFX(dt) {
      const p = this.state.player;
      const ratio = p.hp / p.maxHp;
      if (ratio < 0.3) {
        Audio.heartbeatTimer -= dt;
        if (Audio.heartbeatTimer <= 0) {
          Audio.playHeartbeat();
          Audio.heartbeatTimer = 0.85;
        }
      }
    }

    // --- UTILIDADES VISUALES Y HUD ---
    spawnParticles(x, y, color, count, speed, life) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.65);
        this.state.combatParticles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 60,
          size: 2 + Math.random() * 3,
          color,
          glow: 8,
          life: life * (0.6 + Math.random() * 0.4),
          maxLife: life
        });
      }
    }

    addFloatingText(x, y, text, color, size = 15) {
      this.state.floatingTexts.push({
        x,
        y,
        text,
        color,
        size,
        life: 0.85,
        maxLife: 0.85
      });
    }

    showDialogue(speaker, text, seconds = 3.5) {
      this.ui.dialogueSpeaker.textContent = speaker;
      this.ui.dialogueText.textContent = text;
      this.ui.dialogueBox.classList.remove('hidden');
      clearTimeout(this.dialogueTimer);
      this.dialogueTimer = setTimeout(() => {
        this.ui.dialogueBox.classList.add('hidden');
      }, seconds * 1000);
    }

    showLevelBanner(kicker, title, sub) {
      this.ui.bannerKicker.textContent = kicker;
      this.ui.bannerTitle.textContent = title;
      this.ui.bannerSub.textContent = sub;
      this.ui.levelBanner.classList.remove('hidden');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        this.ui.levelBanner.classList.add('hidden');
      }, 3400);
    }

    syncHUD() {
      const s = this.state;
      const p = s.player;
      const ratio = p.hp / p.maxHp;

      let stateKey = 'fine';
      let label = 'ÓPTIMO';
      if (ratio <= 0.3) {
        stateKey = 'danger';
        label = 'PELIGRO';
      } else if (ratio <= 0.6) {
        stateKey = 'caution';
        label = 'PRECAUCIÓN';
      }

      this.ui.ecgCard.setAttribute('data-state', stateKey);
      this.ui.healthStatus.className = `status-badge ${stateKey}`;
      this.ui.healthStatus.textContent = label;
      this.ui.healthHp.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;

      this.ui.bondFill.style.width = `${this.bond}%`;
      this.ui.bondPct.textContent = `${Math.round(this.bond)}%`;

      this.ui.shikonCount.textContent = `${this.shardsCollected} / 10`;
      const gems = this.ui.shikonGems.children;
      for (let i = 0; i < gems.length; i++) {
        gems[i].classList.toggle('collected', i < this.shardsCollected);
      }

      this.ui.gearLevel.textContent = `Nv. ${this.gearLevel}`;
      this.ui.gearDesc.textContent = `${s.gear.inuyashaWeapon} · ${s.gear.kagomeOutfit}`;

      this.ui.biomeTag.textContent = `ACTO ${s.level.roman} / X`;
      this.ui.biomeName.textContent = s.level.name;
      if (s.purifyTarget > 0.5) {
        this.ui.weatherTag.className = 'weather-tag purified';
        this.ui.weatherTag.textContent = '☀ Amanecer Purificado';
      } else {
        this.ui.weatherTag.className = 'weather-tag storm';
        this.ui.weatherTag.textContent = '⚡ Tormenta Yokai';
      }

      // Slots de habilidades y aliados
      const ultMult = (1 + (this.bond / 100) * 1.6).toFixed(2);
      this.syncAbilitySlot(this.ui.slotUlt, this.ui.ultCd, this.ui.ultOverlay, this.cooldowns.ultimate, this.cooldowns.ultimateMax, `Listo (×${ultMult})`);
      this.syncAbilitySlot(this.ui.slot1, this.ui.cd1, this.ui.ov1, this.cooldowns.miroku, this.cooldowns.mirokuMax, 'Kazaana Listo');
      this.syncAbilitySlot(this.ui.slot2, this.ui.cd2, this.ui.ov2, this.cooldowns.sango, this.cooldowns.sangoMax, 'Hiraikotsu Listo');
      this.syncAbilitySlot(this.ui.slot3, this.ui.cd3, this.ui.ov3, this.cooldowns.sesshomaru, this.cooldowns.sesshomaruMax, 'Listo');
    }

    syncAbilitySlot(slotEl, statusEl, overlayEl, cd, maxCd, readyText) {
      if (cd <= 0.05) {
        slotEl.classList.add('ready');
        statusEl.textContent = readyText;
        overlayEl.style.height = '0%';
      } else {
        slotEl.classList.remove('ready');
        statusEl.textContent = `${cd.toFixed(1)}s`;
        overlayEl.style.height = `${clamp((cd / maxCd) * 100, 0, 100)}%`;
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.Game.Instance = new GameController();
  });
})(window);
