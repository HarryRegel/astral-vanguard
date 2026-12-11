(function (global) {
  'use strict';

  const {
    SoundEngine,
    WEAPONS,
    getLevelConfig,
    createPlayer,
    createAlly,
    createEnemy,
    createPowerUp,
    SpaceRenderer
  } = global.SpaceShooter;

  const STORAGE_KEY = 'astral_vanguard_highscore_v1';

  class SpaceGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new SpaceRenderer(this.canvas);
      this.audio = new SoundEngine();

      this.keys = new Set();
      this.mouseDown = false;
      this.autoFire = false;
      this.touchActive = false;
      this.touchPos = null;

      this.mode = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'
      this.highScore = this.loadHighScore();
      this.lastTimestamp = 0;

      this.state = this.createInitialState(1);
      this.cacheDOM();
      this.bindEvents();
      this.resizeCanvas();
      this.syncStartUI();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    cacheDOM() {
      this.dom = {
        hudTop: document.getElementById('hud-top'),
        hudBottom: document.getElementById('hud-bottom'),
        bossHud: document.getElementById('boss-hud'),
        bossName: document.getElementById('boss-name'),
        bossHpPct: document.getElementById('boss-hp-pct'),
        bossHpFill: document.getElementById('boss-hp-fill'),
        hpBarFill: document.getElementById('hp-bar-fill'),
        hpText: document.getElementById('hp-text'),
        dashBarFill: document.getElementById('dash-bar-fill'),
        novaPips: document.getElementById('nova-pips'),
        allyPips: document.getElementById('ally-pips'),
        levelDisplay: document.getElementById('level-display'),
        sectorName: document.getElementById('sector-name'),
        waveProgressFill: document.getElementById('wave-progress-fill'),
        scoreDisplay: document.getElementById('score-display'),
        highscoreDisplay: document.getElementById('highscore-display'),
        comboBadge: document.getElementById('combo-badge'),
        weaponTierVal: document.getElementById('weapon-tier-val'),
        overdrivePill: document.getElementById('overdrive-pill'),
        overdriveTimer: document.getElementById('overdrive-timer'),
        centerBanner: document.getElementById('center-banner'),
        bannerKicker: document.getElementById('banner-kicker'),
        bannerTitle: document.getElementById('banner-title'),
        bannerSub: document.getElementById('banner-sub'),
        btnAutofire: document.getElementById('btn-autofire'),
        btnMute: document.getElementById('btn-mute'),
        btnPause: document.getElementById('btn-pause'),
        weaponSlots: Array.from(document.querySelectorAll('.weapon-slot')),
        overlayStart: document.getElementById('overlay-start'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayGameover: document.getElementById('overlay-gameover'),
        startHighscore: document.getElementById('start-highscore'),
        chkAutofireStart: document.getElementById('chk-autofire-start'),
        chkMusicStart: document.getElementById('chk-music-start'),
        btnStart: document.getElementById('btn-start'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        btnRetry: document.getElementById('btn-retry'),
        goScore: document.getElementById('go-score'),
        goLevel: document.getElementById('go-level'),
        goKills: document.getElementById('go-kills'),
        goHighscore: document.getElementById('go-highscore'),
        newRecordTag: document.getElementById('new-record-tag')
      };
    }

    createInitialState(level) {
      const w = this.canvas.width || window.innerWidth;
      const h = this.canvas.height || window.innerHeight;
      const levelConfig = getLevelConfig(level);
      return {
        time: 0,
        score: 0,
        kills: 0,
        combo: 1,
        comboTimer: 0,
        streak: 0,
        shake: 0,
        warpFactor: 1,
        screenFlash: 0,
        screenFlashColor: '#fff6d6',
        damageFlash: 0,
        level,
        levelConfig,
        waveIndex: 0,
        spawnQueue: [],
        spawnTimer: 0.6,
        levelTransitionTimer: 0,
        bannerTimer: 0,
        player: createPlayer(w, h),
        allies: [],
        enemies: [],
        playerBullets: [],
        enemyBullets: [],
        powerups: [],
        particles: [],
        shockwaves: [],
        muzzleFlashes: [],
        floatingTexts: []
      };
    }

    loadHighScore() {
      try {
        return Number(localStorage.getItem(STORAGE_KEY)) || 0;
      } catch {
        return 0;
      }
    }

    saveHighScore(val) {
      try {
        localStorage.setItem(STORAGE_KEY, String(val));
      } catch {
        // Ignore storage errors
      }
    }

    resizeCanvas() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = w;
      this.canvas.height = h;
      this.renderer.resize(w, h);
      if (this.state && this.state.player) {
        this.state.player.x = Math.max(24, Math.min(w - 24, this.state.player.x));
        this.state.player.y = Math.max(24, Math.min(h - 76, this.state.player.y));
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resizeCanvas());

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }
        this.keys.add(code);

        if (this.mode === 'start' && (code === 'Enter' || code === 'Space')) {
          this.startNewMission();
          return;
        }
        if (this.mode === 'gameover' && (code === 'Enter' || code === 'KeyR')) {
          this.startNewMission();
          return;
        }

        if (code === 'KeyP' || code === 'Escape') {
          if (this.mode === 'playing') this.pauseGame();
          else if (this.mode === 'paused') this.resumeGame();
          return;
        }

        if (code === 'KeyM') {
          this.toggleMute();
          return;
        }

        if (this.mode !== 'playing') return;

        if (code === 'Digit1') this.selectWeapon(0);
        else if (code === 'Digit2') this.selectWeapon(1);
        else if (code === 'Digit3') this.selectWeapon(2);
        else if (code === 'Digit4') this.selectWeapon(3);
        else if (code === 'KeyQ') this.cycleWeapon(-1);
        else if (code === 'KeyE') this.cycleWeapon(1);
        else if (code === 'KeyF') this.toggleAutoFire();
        else if (code === 'ShiftLeft' || code === 'ShiftRight') this.triggerDash();
        else if (code === 'KeyX' || code === 'KeyB') this.triggerNovaBomb();
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.mouseDown = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
          this.audio.init();
          this.mouseDown = true;
        }
      });
      window.addEventListener('mouseup', () => {
        this.mouseDown = false;
      });

      this.canvas.addEventListener('wheel', (e) => {
        if (this.mode !== 'playing') return;
        e.preventDefault();
        this.cycleWeapon(e.deltaY > 0 ? 1 : -1);
      }, { passive: false });

      // Touch controls for easy play on mobile/tablet
      this.canvas.addEventListener('touchstart', (e) => {
        if (this.mode !== 'playing') return;
        this.audio.init();
        this.touchActive = true;
        const t = e.touches[0];
        this.touchPos = { x: t.clientX, y: t.clientY };
      }, { passive: true });

      this.canvas.addEventListener('touchmove', (e) => {
        if (!this.touchActive) return;
        const t = e.touches[0];
        this.touchPos = { x: t.clientX, y: t.clientY };
      }, { passive: true });

      this.canvas.addEventListener('touchend', () => {
        this.touchActive = false;
        this.touchPos = null;
      });

      // UI buttons
      this.dom.btnStart.addEventListener('click', () => this.startNewMission());
      this.dom.btnRetry.addEventListener('click', () => this.startNewMission());
      this.dom.btnResume.addEventListener('click', () => this.resumeGame());
      this.dom.btnRestartPause.addEventListener('click', () => this.startNewMission());
      this.dom.btnPause.addEventListener('click', () => {
        if (this.mode === 'playing') this.pauseGame();
        else if (this.mode === 'paused') this.resumeGame();
      });
      this.dom.btnAutofire.addEventListener('click', () => this.toggleAutoFire());
      this.dom.btnMute.addEventListener('click', () => this.toggleMute());

      this.dom.weaponSlots.forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.dataset.weapon);
          this.selectWeapon(id);
        });
      });
    }

    syncStartUI() {
      this.dom.startHighscore.textContent = this.highScore.toLocaleString();
      this.dom.highscoreDisplay.textContent = String(this.highScore).padStart(6, '0');
    }

    startNewMission() {
      this.audio.init();
      this.autoFire = Boolean(this.dom.chkAutofireStart.checked);
      this.audio.setMusicEnabled(Boolean(this.dom.chkMusicStart.checked));

      this.state = this.createInitialState(1);
      this.mode = 'playing';

      this.dom.overlayStart.classList.add('hidden');
      this.dom.overlayPause.classList.add('hidden');
      this.dom.overlayGameover.classList.add('hidden');
      this.dom.hudTop.classList.remove('hidden');
      this.dom.hudBottom.classList.remove('hidden');
      this.dom.bossHud.classList.add('hidden');

      this.audio.startMusic();
      this.syncAlliedFleet(this.state.levelConfig.allyCount, false);
      this.prepareWave(0);
      this.showBanner('MISSION LAUNCH', 'SECTOR 01 — ORION OUTER BELT', 'USE WASD / ARROWS TO FLY • 1-4 SWITCH WEAPONS', 2.6);
      this.updateHUD();
    }

    pauseGame() {
      this.mode = 'paused';
      this.dom.overlayPause.classList.remove('hidden');
    }

    resumeGame() {
      this.mode = 'playing';
      this.dom.overlayPause.classList.add('hidden');
      this.lastTimestamp = performance.now();
    }

    toggleAutoFire() {
      this.autoFire = !this.autoFire;
      this.updateHUD();
    }

    toggleMute() {
      this.audio.init();
      this.audio.setMuted(!this.audio.muted);
      this.updateHUD();
    }

    selectWeapon(id) {
      if (id < 0 || id >= WEAPONS.length) return;
      this.state.player.weaponId = id;
      this.updateHUD();
      this.spawnFloatingText(this.state.player.x, this.state.player.y - 34, WEAPONS[id].name, WEAPONS[id].color, 11);
    }

    cycleWeapon(dir) {
      const len = WEAPONS.length;
      const next = (this.state.player.weaponId + dir + len) % len;
      this.selectWeapon(next);
    }

    showBanner(kicker, title, sub, duration = 2.4) {
      this.dom.bannerKicker.textContent = kicker;
      this.dom.bannerTitle.textContent = title;
      this.dom.bannerSub.textContent = sub;
      this.dom.centerBanner.classList.remove('hidden');
      this.state.bannerTimer = duration;
    }

    prepareWave(waveIndex) {
      const cfg = this.state.levelConfig;
      if (waveIndex >= cfg.waves.length) return;
      this.state.waveIndex = waveIndex;
      const wave = cfg.waves[waveIndex];
      const w = this.canvas.width;
      const margin = 64;

      if (wave.isBossWave) {
        this.audio.playBossWarning();
        this.showBanner('DREADNOUGHT ALERT', wave.bossName, 'ALL WEAPONS FREE — TARGET THE CORE', 2.8);
        this.state.spawnQueue.push({
          type: wave.bossType,
          x: w / 2,
          y: -90,
          overrides: { bossName: wave.bossName }
        });
        for (let i = 0; i < wave.escorts; i++) {
          const ex = margin + ((w - margin * 2) * (i + 1)) / (wave.escorts + 1);
          this.state.spawnQueue.push({ type: 'striker', x: ex, y: -40 });
        }
        this.state.spawnTimer = 0.8;
        return;
      }

      const count = wave.count;
      const usableW = Math.max(200, w - margin * 2);

      for (let i = 0; i < count; i++) {
        const type = wave.pool[Math.floor(Math.random() * wave.pool.length)];
        let x = margin + Math.random() * usableW;
        let y = -35;

        if (wave.formation === 'line') {
          x = margin + ((i % 7) / 6) * usableW;
          y = -35 - Math.floor(i / 7) * 44;
        } else if (wave.formation === 'vee') {
          const mid = (count - 1) / 2;
          const offset = Math.abs(i - mid);
          x = w / 2 + (i - mid) * Math.min(54, usableW / Math.max(4, count));
          x = Math.max(margin, Math.min(w - margin, x));
          y = -35 - offset * 24;
        } else if (wave.formation === 'flank') {
          x = i % 2 === 0 ? margin + Math.random() * (usableW * 0.28) : w - margin - Math.random() * (usableW * 0.28);
        }

        this.state.spawnQueue.push({ type, x, y });
      }
      this.state.spawnTimer = 0.45;
    }

    triggerDash() {
      const p = this.state.player;
      if (p.dashCooldown > 0 || p.dashTimer > 0) return;

      const move = this.getMoveVector();
      p.dashDirX = move.x !== 0 || move.y !== 0 ? move.x : 0;
      p.dashDirY = move.x !== 0 || move.y !== 0 ? move.y : -1;
      p.dashTimer = 0.17;
      p.invulnTimer = Math.max(p.invulnTimer, 0.26);
      p.dashCooldown = p.dashCooldownMax;
      this.audio.playDash();
      this.spawnBurst(p.x, p.y, '#4de8ff', 14, 180);
    }

    triggerNovaBomb() {
      const p = this.state.player;
      if (p.novaBombs <= 0) return;
      p.novaBombs -= 1;
      this.audio.playNova();
      this.state.shake = 20;
      this.state.screenFlash = 0.48;
      this.state.screenFlashColor = '#ffdf9e';
      this.state.enemyBullets = [];
      this.state.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 20,
        maxRadius: Math.max(this.canvas.width, this.canvas.height) * 0.95,
        color: '#ffb84d',
        alpha: 0.95,
        lineWidth: 8
      });

      for (const e of this.state.enemies) {
        this.damageEnemy(e, e.isBoss ? 280 : 220);
      }
      this.spawnFloatingText(p.x, p.y - 36, 'NOVA SHOCKWAVE!', '#ffb84d', 15);
      this.updateHUD();
    }

    getMoveVector() {
      let mx = 0;
      let my = 0;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) mx -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) my -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my += 1;

      if (mx !== 0 && my !== 0) {
        const inv = 1 / Math.SQRT2;
        mx *= inv;
        my *= inv;
      }
      return { x: mx, y: my };
    }

    loop(timestamp) {
      if (!this.lastTimestamp) this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
      this.lastTimestamp = timestamp;

      this.renderer.updateBackground(dt, this.state.warpFactor || 1);

      if (this.mode === 'playing') {
        this.update(dt);
        this.updateHUD();
      }

      this.renderer.render(this.state);
      requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      const s = this.state;
      const w = this.canvas.width;
      const h = this.canvas.height;
      s.time += dt;
      s.shake = Math.max(0, s.shake - dt * 36);
      s.screenFlash = Math.max(0, s.screenFlash - dt * 1.9);
      s.damageFlash = Math.max(0, s.damageFlash - dt * 1.8);

      const targetWarp =
        s.levelTransitionTimer > 0
          ? 4.2
          : s.player.dashTimer > 0
          ? 2.9
          : s.player.overdriveTimer > 0
          ? 1.55
          : 1.0;
      s.warpFactor += (targetWarp - s.warpFactor) * Math.min(1, dt * 6);

      if (s.bannerTimer > 0) {
        s.bannerTimer -= dt;
        if (s.bannerTimer <= 0) {
          this.dom.centerBanner.classList.add('hidden');
        }
      }

      if (s.comboTimer > 0) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) s.combo = 1;
      }

      this.updatePlayer(dt, w, h);
      this.updateAllies(dt, w, h);
      this.updateSpawner(dt);
      this.updatePlayerBullets(dt, w, h);
      this.updateEnemies(dt, w, h);
      this.updateEnemyBullets(dt, w, h);
      this.updatePowerUps(dt, h);
      this.updateEffects(dt);
      this.checkLevelProgress(dt);
    }

    updatePlayer(dt, w, h) {
      const p = this.state.player;
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
      p.fireTimer = Math.max(0, p.fireTimer - dt);

      // Update afterimages
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }

      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpeed = p.speed * 3.2;
        p.x += p.dashDirX * dashSpeed * dt;
        p.y += p.dashDirY * dashSpeed * dt;
        p.afterimages.push({ x: p.x, y: p.y, alpha: 1 });
      } else if (this.touchActive && this.touchPos) {
        const dx = this.touchPos.x - p.x;
        const dy = this.touchPos.y - 44 - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, p.speed * 1.25 * dt);
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
          p.tilt = Math.max(-1, Math.min(1, dx / 45));
        }
      } else {
        const move = this.getMoveVector();
        p.x += move.x * p.speed * dt;
        p.y += move.y * p.speed * dt;
        const targetTilt = move.x;
        p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 14);
      }

      p.x = Math.max(24, Math.min(w - 24, p.x));
      p.y = Math.max(76, Math.min(h - 78, p.y));

      // Wingtip contrail ribbon
      p.trail = p.trail || [];
      p.trail.push({
        lx: p.x - 19,
        ly: p.y + 15,
        rx: p.x + 19,
        ry: p.y + 15
      });
      if (p.trail.length > 12) p.trail.shift();

      const wantsFire =
        this.autoFire ||
        this.keys.has('Space') ||
        this.mouseDown ||
        this.touchActive;

      if (wantsFire && p.fireTimer <= 0) {
        const weapon = WEAPONS[p.weaponId];
        const overdrive = p.overdriveTimer > 0;
        const rateMult = overdrive ? 0.62 : 1;
        p.fireTimer = weapon.cooldown * rateMult;

        weapon.fire(p, p.weaponTier, overdrive, (bullet) => {
          this.state.playerBullets.push(bullet);
        });
        this.state.muzzleFlashes.push({
          x: p.x,
          y: p.y - 22,
          radius: overdrive ? 11 : 8,
          color: weapon.color,
          alpha: 0.85
        });
        this.audio.playShoot(weapon.id);
      }
    }

    syncAlliedFleet(targetCount, healExisting = true) {
      const s = this.state;
      const p = s.player;
      const capped = Math.min(6, targetCount);

      if (healExisting) {
        for (const ally of s.allies) {
          ally.hp = ally.maxHp;
          ally.invulnTimer = Math.max(ally.invulnTimer, 0.8);
        }
      }

      const usedSlots = new Set(s.allies.map((a) => a.slotIndex));
      let added = 0;
      for (let slot = 0; slot < capped; slot++) {
        if (!usedSlots.has(slot)) {
          const ally = createAlly(slot, s.level, p);
          s.allies.push(ally);
          usedSlots.add(slot);
          added += 1;
          this.spawnBurst(ally.x, ally.y - 40, '#4effa3', 10, 110);
        }
      }

      if (added > 0 && s.level > 1) {
        this.spawnFloatingText(p.x, p.y - 46, `+${added} ALLIED ${added === 1 ? 'SHIP' : 'SHIPS'} JOINED!`, '#4effa3', 13);
      }
    }

    updateAllies(dt, w, h) {
      const s = this.state;
      const p = s.player;
      const allies = s.allies;
      const enemies = s.enemies;

      for (let i = allies.length - 1; i >= 0; i--) {
        const a = allies[i];
        a.age += dt;
        a.invulnTimer = Math.max(0, a.invulnTimer - dt);
        a.hitFlash = Math.max(0, a.hitFlash - dt);
        a.fireTimer = Math.max(0, a.fireTimer - dt);

        // Smooth escort formation movement around player
        const bobX = Math.sin(a.age * 2.2) * 5;
        const bobY = Math.cos(a.age * 2.8) * 4;
        const targetX = Math.max(20, Math.min(w - 20, p.x + a.ox + bobX));
        const targetY = Math.max(76, Math.min(h - 70, p.y + a.oy + bobY));

        const dx = targetX - a.x;
        const dy = targetY - a.y;
        const followRate = Math.min(1, dt * 7.5);
        a.vx = dx * followRate / Math.max(0.001, dt);
        a.x += dx * followRate;
        a.y += dy * followRate;
        a.tilt += (Math.max(-1, Math.min(1, dx / 40)) - a.tilt) * Math.min(1, dt * 10);

        // Auto-target nearest visible enemy
        if (a.fireTimer <= 0 && enemies.length > 0) {
          let target = null;
          let bestDist = Infinity;
          for (const e of enemies) {
            if (e.y < 0) continue;
            const dist = Math.hypot(e.x - a.x, e.y - a.y);
            if (dist < bestDist) {
              bestDist = dist;
              target = e;
            }
          }

          if (target) {
            const overdriveBoost = p.overdriveTimer > 0 ? 0.65 : 1;
            a.fireTimer = a.fireInterval * overdriveBoost;
            const angle = Math.atan2(target.y - a.y, target.x - a.x);
            const boltSpeed = 740;

            if (a.kind === 'gunship') {
              // Twin emerald bolts
              const perpX = -Math.sin(angle) * 6;
              const perpY = Math.cos(angle) * 6;
              for (const sign of [-1, 1]) {
                s.playerBullets.push({
                  x: a.x + perpX * sign,
                  y: a.y + perpY * sign,
                  vx: Math.cos(angle) * boltSpeed,
                  vy: Math.sin(angle) * boltSpeed,
                  damage: 11 + s.level * 1.4,
                  color: '#4effa3',
                  radius: 3.6,
                  kind: 'pulse',
                  fromAlly: true
                });
              }
              s.muzzleFlashes.push({ x: a.x, y: a.y - 12, radius: 6, color: '#4effa3', alpha: 0.75 });
            } else {
              // Fast cyan wingman bolt
              s.playerBullets.push({
                x: a.x,
                y: a.y - 10,
                vx: Math.cos(angle) * boltSpeed,
                vy: Math.sin(angle) * boltSpeed,
                damage: 10 + s.level * 1.2,
                color: '#7df9ff',
                radius: 3.4,
                kind: 'pulse',
                fromAlly: true
              });
              s.muzzleFlashes.push({ x: a.x, y: a.y - 10, radius: 5, color: '#7df9ff', alpha: 0.7 });
            }
          }
        }
      }
    }

    damageAlly(ally, amount) {
      if (ally.invulnTimer > 0 || ally.hp <= 0) return;
      ally.hp -= amount;
      ally.hitFlash = 0.08;
      ally.invulnTimer = 0.45;

      if (ally.hp <= 0) {
        const idx = this.state.allies.indexOf(ally);
        if (idx !== -1) this.state.allies.splice(idx, 1);
        this.audio.playExplosion(0.8);
        this.spawnBurst(ally.x, ally.y, '#4effa3', 18, 160);
        this.spawnFloatingText(ally.x, ally.y - 12, 'ALLY DOWN!', '#ff9a52', 11);
      }
    }

    updateSpawner(dt) {
      const s = this.state;
      if (s.spawnQueue.length === 0) return;

      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        const next = s.spawnQueue.shift();
        const enemy = createEnemy(next.type, next.x, next.y, s.levelConfig, next.overrides);
        s.enemies.push(enemy);
        const wave = s.levelConfig.waves[s.waveIndex];
        s.spawnTimer = wave ? wave.spawnInterval : 0.45;
      }
    }

    updatePlayerBullets(dt, w, h) {
      const bullets = this.state.playerBullets;
      const enemies = this.state.enemies;

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];

        // Homing missile tracking
        if (b.kind === 'homing' && enemies.length > 0) {
          let nearest = null;
          let bestDist = Infinity;
          for (const e of enemies) {
            const d = Math.hypot(e.x - b.x, e.y - b.y);
            if (d < bestDist) {
              bestDist = d;
              nearest = e;
            }
          }
          if (nearest) {
            b.targetId = nearest.id;
            const desiredAngle = Math.atan2(nearest.y - b.y, nearest.x - b.x);
            const curAngle = Math.atan2(b.vy, b.vx);
            let diff = desiredAngle - curAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = (b.turnRate || 5.5) * dt;
            const newAngle = curAngle + Math.max(-maxTurn, Math.min(maxTurn, diff));
            const spd = b.speed || Math.hypot(b.vx, b.vy);
            b.vx = Math.cos(newAngle) * spd;
            b.vy = Math.sin(newAngle) * spd;
          }
          if (Math.random() < 0.6) {
            this.state.particles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 30,
              vy: 40,
              size: 2.2,
              color: '#4effa3',
              alpha: 0.65,
              decay: 2.5,
              glow: false
            });
          }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x < -50 || b.x > w + 50 || b.y < -60 || b.y > h + 50) {
          bullets.splice(i, 1);
          continue;
        }

        // Collision vs Enemies
        let removed = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (b.hitIds && b.hitIds.has(e.id)) continue;

          const hitDist = e.radius + b.radius;
          if (Math.hypot(e.x - b.x, e.y - b.y) <= hitDist) {
            if (b.kind === 'homing' && b.splashRadius) {
              this.spawnBurst(b.x, b.y, b.color, 10, 140);
              for (const other of enemies) {
                const dist = Math.hypot(other.x - b.x, other.y - b.y);
                if (dist <= b.splashRadius + other.radius) {
                  const ratio = other.id === e.id ? 1 : 0.55;
                  this.damageEnemy(other, b.damage * ratio);
                }
              }
              bullets.splice(i, 1);
              removed = true;
              break;
            } else {
              this.damageEnemy(e, b.damage);
              this.spawnBurst(b.x, b.y, b.color, 4, 85);

              if (b.pierce && b.pierce > 1) {
                b.pierce -= 1;
                b.hitIds.add(e.id);
              } else {
                bullets.splice(i, 1);
                removed = true;
                break;
              }
            }
          }
        }
        if (removed) continue;
      }
    }

    updateEnemies(dt, w, h) {
      const s = this.state;
      const p = s.player;
      const enemies = s.enemies;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.age += dt;
        e.hitFlash = Math.max(0, e.hitFlash - dt);

        if (e.type === 'scout') {
          e.y += e.vy * dt;
          e.x += Math.sin(e.age * 3.4 + e.seed) * 115 * dt;
        } else if (e.type === 'drone') {
          e.y += e.vy * dt;
          e.x += Math.cos(e.age * 4.5 + e.seed) * 75 * dt;
        } else if (e.type === 'interceptor') {
          e.y += e.vy * dt;
          const dx = p.x - e.x;
          e.x += Math.max(-135, Math.min(135, dx * 1.4)) * dt;
        } else if (e.type === 'striker' || e.type === 'cruiser' || e.type === 'carrier') {
          if (e.y < e.targetY) {
            e.y += e.vy * dt;
          } else {
            e.x += Math.sin(e.age * 1.5 + e.seed) * 85 * dt;
            e.y += 14 * dt;
          }
        } else if (e.type === 'sniper') {
          if (e.y < e.targetY) {
            e.y += e.vy * dt;
          } else {
            // Gently track player X when not charging
            if (e.chargeTimer <= 0) {
              const dx = p.x - e.x;
              e.x += Math.max(-90, Math.min(90, dx * 1.2)) * dt;
            }
          }
        } else if (e.type === 'asteroid') {
          e.y += e.vy * dt;
          e.x += e.vx * dt;
          e.angle += e.spin * dt;
        } else if (e.isBoss) {
          if (e.y < e.targetY) {
            e.y += 95 * dt;
          } else {
            const speedBoost = e.hp < e.maxHp * 0.5 ? 1.35 : 1;
            e.x = w / 2 + Math.sin(e.age * 0.9 * speedBoost) * Math.max(80, w * 0.34);
          }
        }

        // Clamp horizontal bounds for active ships
        if (!e.isBoss && e.type !== 'asteroid') {
          e.x = Math.max(e.radius + 10, Math.min(w - e.radius - 10, e.x));
        }

        // Firing logic
        this.updateEnemyFiring(e, dt);

        // Remove if off-screen bottom
        if (!e.isBoss && e.y > h + 65) {
          enemies.splice(i, 1);
          continue;
        }

        // Collision with player or allies
        if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius - 4) {
          this.damagePlayer(e.isBoss ? 26 : 18);
          if (!e.isBoss) {
            this.damageEnemy(e, 999);
            continue;
          }
        }

        for (let k = s.allies.length - 1; k >= 0; k--) {
          const ally = s.allies[k];
          if (Math.hypot(e.x - ally.x, e.y - ally.y) <= e.radius + ally.radius - 2) {
            this.damageAlly(ally, e.isBoss ? 30 : 20);
            if (!e.isBoss) {
              this.damageEnemy(e, 45);
            }
            break;
          }
        }
      }

      // Sync Boss HUD
      const activeBoss = enemies.find((en) => en.isBoss);
      if (activeBoss) {
        this.dom.bossHud.classList.remove('hidden');
        this.dom.bossName.textContent = activeBoss.bossName;
        const pct = Math.max(0, Math.round((activeBoss.hp / activeBoss.maxHp) * 100));
        this.dom.bossHpPct.textContent = `${pct}%`;
        this.dom.bossHpFill.style.width = `${pct}%`;
      } else {
        this.dom.bossHud.classList.add('hidden');
      }
    }

    updateEnemyFiring(e, dt) {
      if (e.type === 'asteroid' || e.y < 15) return;
      const p = this.state.player;
      const s = this.state;

      if (e.type === 'sniper') {
        if (e.chargeTimer > 0) {
          e.chargeTimer += dt;
          if (e.chargeTimer >= 0.95) {
            e.chargeTimer = 0;
            e.fireTimer = e.fireInterval;
            s.enemyBullets.push({
              x: e.x,
              y: e.y + 18,
              vx: 0,
              vy: 620,
              radius: 6,
              damage: 20,
              color: '#ff3b6b'
            });
          }
          return;
        }
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && e.y >= e.targetY - 10) {
          e.chargeTimer = 0.01;
        }
        return;
      }

      e.fireTimer -= dt;
      if (e.fireTimer > 0) return;
      e.fireTimer = e.fireInterval;

      const angleToPlayer = Math.atan2(p.y - e.y, p.x - e.x);

      if (e.type === 'scout' || e.type === 'drone') {
        s.enemyBullets.push({
          x: e.x,
          y: e.y + 12,
          vx: Math.cos(angleToPlayer) * 230,
          vy: Math.sin(angleToPlayer) * 230,
          radius: 4.5,
          damage: 10,
          color: e.color
        });
      } else if (e.type === 'interceptor') {
        s.enemyBullets.push({
          x: e.x,
          y: e.y + 14,
          vx: 0,
          vy: 330,
          radius: 5,
          damage: 12,
          color: e.color
        });
      } else if (e.type === 'striker') {
        for (const offset of [-10, 10]) {
          s.enemyBullets.push({
            x: e.x + offset,
            y: e.y + 12,
            vx: Math.cos(angleToPlayer) * 265,
            vy: Math.sin(angleToPlayer) * 265,
            radius: 4.8,
            damage: 12,
            color: '#ffce47'
          });
        }
      } else if (e.type === 'cruiser') {
        for (const spread of [-0.26, 0, 0.26]) {
          const a = Math.PI / 2 + spread;
          s.enemyBullets.push({
            x: e.x,
            y: e.y + 18,
            vx: Math.cos(a) * 245,
            vy: Math.sin(a) * 245,
            radius: 5.5,
            damage: 14,
            color: '#c86cff'
          });
        }
      } else if (e.type === 'carrier') {
        if (s.enemies.length < 18) {
          s.enemies.push(createEnemy('drone', e.x - 18, e.y + 18, s.levelConfig, { hpMult: 0.75 }));
          s.enemies.push(createEnemy('drone', e.x + 18, e.y + 18, s.levelConfig, { hpMult: 0.75 }));
        }
      } else if (e.isBoss) {
        e.phase = (e.phase + 1) % 3;
        const enraged = e.hp < e.maxHp * 0.5;
        if (e.phase === 0) {
          // Radial ring
          const count = enraged ? 14 : 10;
          for (let k = 0; k < count; k++) {
            const a = (k / count) * Math.PI * 2 + e.age;
            s.enemyBullets.push({
              x: e.x,
              y: e.y + 12,
              vx: Math.cos(a) * 220,
              vy: Math.sin(a) * 220,
              radius: 5.8,
              damage: 14,
              color: '#ff4e78'
            });
          }
        } else if (e.phase === 1) {
          // Aimed fan burst
          const fan = enraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.24, 0, 0.24];
          for (const d of fan) {
            const a = angleToPlayer + d;
            s.enemyBullets.push({
              x: e.x,
              y: e.y + 24,
              vx: Math.cos(a) * 310,
              vy: Math.sin(a) * 310,
              radius: 6,
              damage: 15,
              color: '#ffb84d'
            });
          }
        } else {
          // Twin wing cannons + occasional drone reinforcement
          for (const wx of [-e.radius * 0.68, e.radius * 0.68]) {
            s.enemyBullets.push({
              x: e.x + wx,
              y: e.y + 16,
              vx: 0,
              vy: 340,
              radius: 6,
              damage: 15,
              color: '#ff7a4d'
            });
          }
          if (enraged && s.enemies.length < 6) {
            s.enemies.push(createEnemy('drone', e.x, e.y + 34, s.levelConfig));
          }
        }
      }
    }

    updateEnemyBullets(dt, w, h) {
      const bullets = this.state.enemyBullets;
      const p = this.state.player;

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x < -30 || b.x > w + 30 || b.y < -30 || b.y > h + 30) {
          bullets.splice(i, 1);
          continue;
        }

        if (Math.hypot(b.x - p.x, b.y - p.y) <= b.radius + p.radius - 4) {
          bullets.splice(i, 1);
          this.damagePlayer(b.damage);
          continue;
        }

        for (let k = this.state.allies.length - 1; k >= 0; k--) {
          const ally = this.state.allies[k];
          if (Math.hypot(b.x - ally.x, b.y - ally.y) <= b.radius + ally.radius - 2) {
            bullets.splice(i, 1);
            this.damageAlly(ally, b.damage);
            break;
          }
        }
      }
    }

    updatePowerUps(dt, h) {
      const list = this.state.powerups;
      const p = this.state.player;

      for (let i = list.length - 1; i >= 0; i--) {
        const item = list[i];
        item.age += dt;
        item.y += item.vy * dt;

        // Magnetic pull near player
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 1) {
          item.x += (dx / dist) * 280 * dt;
          item.y += (dy / dist) * 280 * dt;
        }

        if (dist <= item.radius + p.radius + 4) {
          this.applyPowerUp(item);
          list.splice(i, 1);
          continue;
        }

        if (item.y > h + 40) {
          list.splice(i, 1);
        }
      }
    }

    applyPowerUp(item) {
      const p = this.state.player;
      this.audio.playPowerup();

      if (item.kind === 'weapon') {
        if (p.weaponTier < 3) {
          p.weaponTier += 1;
          this.spawnFloatingText(p.x, p.y - 30, `WEAPON MK ${['I', 'II', 'III'][p.weaponTier - 1]}!`, '#4de8ff', 14);
        } else {
          this.addScore(400);
          this.spawnFloatingText(p.x, p.y - 30, 'MAX TIER +400', '#4de8ff', 13);
        }
      } else if (item.kind === 'shield') {
        p.hp = Math.min(p.maxHp, p.hp + 28);
        this.spawnFloatingText(p.x, p.y - 30, '+28 SHIELD', '#4effa3', 13);
      } else if (item.kind === 'ally') {
        const nextCount = Math.min(6, Math.max(this.state.levelConfig.allyCount, this.state.allies.length + 1));
        this.syncAlliedFleet(nextCount, true);
        this.spawnFloatingText(p.x, p.y - 30, 'FLEET REINFORCED!', '#7dffb3', 14);
      } else if (item.kind === 'overdrive') {
        p.overdriveTimer = 10;
        this.spawnFloatingText(p.x, p.y - 30, 'OVERDRIVE 10s!', '#ffb84d', 15);
      } else if (item.kind === 'nova') {
        if (p.novaBombs < p.maxNovaBombs) {
          p.novaBombs += 1;
          this.spawnFloatingText(p.x, p.y - 30, '+1 NOVA BOMB', '#ff66b2', 13);
        } else {
          this.addScore(350);
          this.spawnFloatingText(p.x, p.y - 30, 'NOVA FULL +350', '#ff66b2', 13);
        }
      }
      this.spawnBurst(p.x, p.y, item.color, 14, 150);
    }

    damageEnemy(enemy, amount) {
      if (enemy.hp <= 0) return;
      enemy.hp -= amount;
      enemy.hitFlash = 0.08;

      if (enemy.hp > 0) {
        this.audio.playHit();
        return;
      }

      // Enemy destroyed
      const idx = this.state.enemies.indexOf(enemy);
      if (idx !== -1) this.state.enemies.splice(idx, 1);

      this.state.kills += 1;
      this.state.streak += 1;
      this.state.combo = Math.min(8, +(this.state.combo + 0.25).toFixed(2));
      this.state.comboTimer = 3.2;
      const gained = this.addScore(enemy.score);

      const scale = enemy.isBoss ? 2.6 : enemy.type === 'cruiser' || enemy.type === 'carrier' ? 1.5 : 1;
      this.audio.playExplosion(scale);
      this.state.shake = Math.max(this.state.shake, enemy.isBoss ? 24 : 5.5);
      if (enemy.isBoss) {
        this.state.screenFlash = 0.55;
        this.state.screenFlashColor = '#ffe4ea';
      }

      this.spawnBurst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 72 : 22, enemy.isBoss ? 340 : 195, true);
      this.state.shockwaves.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: enemy.isBoss ? 240 : enemy.radius * 2.6,
        color: enemy.color,
        alpha: 0.95,
        lineWidth: enemy.isBoss ? 7 : 3
      });

      this.spawnFloatingText(enemy.x, enemy.y - 10, `+${gained}`, '#ffffff', enemy.isBoss ? 18 : 12);
      if (this.state.streak === 10 || this.state.streak === 25 || this.state.streak === 50) {
        this.spawnFloatingText(
          this.state.player.x,
          this.state.player.y - 54,
          `${this.state.streak} KILL STREAK!`,
          '#ffb84d',
          15
        );
      }

      // PowerUp drops
      if (enemy.isBoss) {
        this.state.powerups.push(createPowerUp(enemy.x - 24, enemy.y, 'weapon'));
        this.state.powerups.push(createPowerUp(enemy.x + 24, enemy.y, 'shield'));
        this.state.powerups.push(createPowerUp(enemy.x, enemy.y + 16, 'nova'));
      } else if (Math.random() < (enemy.type === 'asteroid' ? 0.28 : 0.16)) {
        this.state.powerups.push(createPowerUp(enemy.x, enemy.y));
      }
    }

    damagePlayer(amount) {
      const p = this.state.player;
      if (p.invulnTimer > 0 || this.mode !== 'playing') return;

      p.hp = Math.max(0, p.hp - amount);
      p.invulnTimer = 0.85;
      this.state.combo = 1;
      this.state.comboTimer = 0;
      this.state.streak = 0;
      this.state.shake = 13;
      this.state.damageFlash = 0.52;
      this.audio.playPlayerDamage();
      this.spawnBurst(p.x, p.y, '#ff4e78', 24, 220, true);

      if (p.hp <= 0) {
        this.triggerGameOver();
      }
    }

    addScore(base) {
      const gained = Math.round(base * this.state.combo);
      this.state.score += gained;
      if (this.state.score > this.highScore) {
        this.highScore = this.state.score;
      }
      return gained;
    }

    checkLevelProgress(dt) {
      const s = this.state;
      if (s.spawnQueue.length > 0 || s.enemies.length > 0) return;

      const nextWave = s.waveIndex + 1;
      if (nextWave < s.levelConfig.waves.length) {
        this.prepareWave(nextWave);
        return;
      }

      // Entire sector cleared!
      if (s.levelTransitionTimer <= 0) {
        s.levelTransitionTimer = 2.6;
        this.audio.playLevelClear();
        const nextLevel = s.level + 1;
        const nextCfg = getLevelConfig(nextLevel);
        this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + 20);
        this.showBanner(
          `SECTOR ${String(s.level).padStart(2, '0')} CLEARED • +20 SHIELD`,
          `ENTERING SECTOR ${String(nextLevel).padStart(2, '0')} — ${nextCfg.sectorName}`,
          nextCfg.subtitle,
          2.6
        );
        return;
      }

      s.levelTransitionTimer -= dt;
      if (s.levelTransitionTimer <= 0) {
        s.level += 1;
        s.levelConfig = getLevelConfig(s.level);
        s.waveIndex = 0;
        this.syncAlliedFleet(s.levelConfig.allyCount, true);
        this.prepareWave(0);
      }
    }

    triggerGameOver() {
      this.mode = 'gameover';
      this.audio.stopMusic();
      const isNewRecord = this.state.score >= this.highScore && this.state.score > 0;
      if (isNewRecord) {
        this.saveHighScore(this.highScore);
      }

      this.dom.bossHud.classList.add('hidden');
      this.dom.centerBanner.classList.add('hidden');
      this.dom.goScore.textContent = this.state.score.toLocaleString();
      this.dom.goLevel.textContent = this.state.level;
      this.dom.goKills.textContent = this.state.kills;
      this.dom.goHighscore.textContent = this.highScore.toLocaleString();
      this.dom.newRecordTag.classList.toggle('hidden', !isNewRecord);
      this.dom.overlayGameover.classList.remove('hidden');
    }

    spawnBurst(x, y, color, count, speed, withShards = false) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.75) * speed;
        const roll = Math.random();
        const shape = withShards && roll < 0.28 ? 'shard' : roll < 0.65 ? 'spark' : 'circle';
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: shape === 'shard' ? 3.2 + Math.random() * 3.4 : 1.8 + Math.random() * 2.6,
          color: i % 5 === 0 ? '#ffffff' : color,
          alpha: 1,
          decay: shape === 'shard' ? 1.1 + Math.random() * 0.8 : 1.5 + Math.random() * 1.2,
          glow: true,
          shape,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 10
        });
      }
    }

    spawnFloatingText(x, y, text, color = '#fff', size = 12) {
      this.state.floatingTexts.push({
        x,
        y,
        text,
        color,
        size,
        alpha: 1
      });
    }

    updateEffects(dt) {
      const s = this.state;
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.97;
        pt.vy *= 0.97;
        if (pt.spin) pt.angle = (pt.angle || 0) + pt.spin * dt;
        pt.alpha -= pt.decay * dt;
        if (pt.alpha <= 0) s.particles.splice(i, 1);
      }

      for (let i = s.muzzleFlashes.length - 1; i >= 0; i--) {
        const mf = s.muzzleFlashes[i];
        mf.alpha -= dt * 11;
        mf.radius += dt * 28;
        if (mf.alpha <= 0) s.muzzleFlashes.splice(i, 1);
      }

      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8) + 120 * dt;
        sw.alpha -= dt * 1.9;
        if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) s.shockwaves.splice(i, 1);
      }

      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
        const ft = s.floatingTexts[i];
        ft.y -= 36 * dt;
        ft.alpha -= dt * 1.15;
        if (ft.alpha <= 0) s.floatingTexts.splice(i, 1);
      }
    }

    updateHUD() {
      const s = this.state;
      const p = s.player;

      const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
      this.dom.hpBarFill.style.width = `${hpPct}%`;
      this.dom.hpBarFill.classList.toggle('low', hpPct <= 30);
      this.dom.hpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;

      const dashReady = 1 - p.dashCooldown / p.dashCooldownMax;
      this.dom.dashBarFill.style.width = `${Math.max(0, Math.min(100, dashReady * 100))}%`;

      // Nova pips
      let pipsHtml = '';
      for (let i = 0; i < p.maxNovaBombs; i++) {
        pipsHtml += `<span class="nova-pip ${i < p.novaBombs ? 'active' : ''}"></span>`;
      }
      this.dom.novaPips.innerHTML = pipsHtml;

      // Ally fleet pips
      const maxShownAllies = Math.max(s.levelConfig.allyCount, s.allies.length);
      let allyHtml = '';
      for (let i = 0; i < maxShownAllies; i++) {
        allyHtml += `<span class="ally-pip ${i < s.allies.length ? 'active' : ''}"></span>`;
      }
      this.dom.allyPips.innerHTML = allyHtml;

      this.dom.levelDisplay.textContent = String(s.level).padStart(2, '0');
      this.dom.sectorName.textContent = s.levelConfig.sectorName;
      const wavePct = ((s.waveIndex + (s.spawnQueue.length === 0 && s.enemies.length === 0 ? 1 : 0.3)) / s.levelConfig.waves.length) * 100;
      this.dom.waveProgressFill.style.width = `${Math.min(100, Math.round(wavePct))}%`;

      this.dom.scoreDisplay.textContent = String(s.score).padStart(6, '0');
      this.dom.highscoreDisplay.textContent = String(this.highScore).padStart(6, '0');

      if (s.combo > 1.05) {
        this.dom.comboBadge.textContent = `x${s.combo.toFixed(1)}`;
        this.dom.comboBadge.classList.remove('hidden');
      } else {
        this.dom.comboBadge.classList.add('hidden');
      }

      this.dom.weaponTierVal.textContent = `MK ${['I', 'II', 'III'][p.weaponTier - 1]}`;
      this.dom.weaponSlots.forEach((btn, idx) => {
        btn.classList.toggle('active', idx === p.weaponId);
      });

      if (p.overdriveTimer > 0) {
        this.dom.overdrivePill.classList.remove('hidden');
        this.dom.overdriveTimer.textContent = `${p.overdriveTimer.toFixed(1)}s`;
      } else {
        this.dom.overdrivePill.classList.add('hidden');
      }

      this.dom.btnAutofire.textContent = `AUTO: ${this.autoFire ? 'ON' : 'OFF'}`;
      this.dom.btnAutofire.classList.toggle('active', this.autoFire);
      this.dom.btnMute.textContent = `SFX: ${this.audio.muted ? 'OFF' : 'ON'}`;
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new SpaceGame();
  });
})(window);
