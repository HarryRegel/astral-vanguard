(function (global) {
  'use strict';

  class SpaceRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.stars = [];
      this.nebulae = [];
      this.dust = [];
      this.pulsar = { x: 0.22, y: 0.18, phase: 0 };
      this.planet = { x: 0.78, y: 0.25, radius: 110, moonAngle: 0 };
      this.width = canvas.width;
      this.height = canvas.height;
      this.initBackground();
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
      this.initBackground();
    }

    initBackground() {
      this.stars = [];
      const layers = [
        { count: 80, speed: 24, size: 1.0, alpha: 0.45 },
        { count: 55, speed: 62, size: 1.65, alpha: 0.75 },
        { count: 28, speed: 132, size: 2.3, alpha: 0.95 }
      ];

      layers.forEach((layer) => {
        for (let i = 0; i < layer.count; i++) {
          this.stars.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            speed: layer.speed * (0.85 + Math.random() * 0.3),
            size: layer.size,
            alpha: layer.alpha,
            twinkle: Math.random() * Math.PI * 2,
            tint: Math.random() < 0.28 ? '#9be8ff' : Math.random() < 0.18 ? '#ffd6a5' : Math.random() < 0.12 ? '#e2b6ff' : '#ffffff'
          });
        }
      });

      this.nebulae = [];
      for (let i = 0; i < 5; i++) {
        this.nebulae.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          radius: 230 + Math.random() * 220,
          speed: 12 + i * 4.5
        });
      }

      this.dust = [];
      for (let i = 0; i < 24; i++) {
        this.dust.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 18,
          vy: 42 + Math.random() * 65,
          size: 1 + Math.random() * 1.8,
          alpha: 0.16 + Math.random() * 0.22
        });
      }
    }

    updateBackground(dt, warpFactor = 1) {
      const wf = Math.max(1, warpFactor);
      for (const s of this.stars) {
        s.y += s.speed * wf * dt;
        s.twinkle += dt * 2.8;
        if (s.y > this.height + 24) {
          s.y = -12;
          s.x = Math.random() * this.width;
        }
      }
      for (const n of this.nebulae) {
        n.y += n.speed * (1 + (wf - 1) * 0.45) * dt;
        if (n.y - n.radius > this.height) {
          n.y = -n.radius;
          n.x = Math.random() * this.width;
        }
      }
      for (const d of this.dust) {
        d.x += d.vx * dt;
        d.y += d.vy * wf * dt;
        if (d.y > this.height + 10) {
          d.y = -10;
          d.x = Math.random() * this.width;
        }
        if (d.x < -10) d.x = this.width + 10;
        if (d.x > this.width + 10) d.x = -10;
      }
      this.pulsar.phase += dt * 2.2;
      this.planet.moonAngle += dt * 0.35;
      this.planet.y += (4.5 * wf * dt) / Math.max(400, this.height);
      if (this.planet.y > 1.25) {
        this.planet.y = -0.25;
        this.planet.x = 0.18 + Math.random() * 0.65;
      }
    }

    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const theme = state.levelConfig.theme;
      const warp = state.warpFactor || 1;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // Camera shake offset
      if (state.shake > 0.2) {
        const sx = (Math.random() - 0.5) * state.shake;
        const sy = (Math.random() - 0.5) * state.shake;
        ctx.translate(sx, sy);
      }

      // Deep space backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#020512');
      bgGrad.addColorStop(0.5, '#070f28');
      bgGrad.addColorStop(1, '#030611');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Procedural nebula clouds
      this.nebulae.forEach((n, idx) => {
        const grad = ctx.createRadialGradient(n.x, n.y, 12, n.x, n.y, n.radius);
        grad.addColorStop(0, idx % 2 === 0 ? theme.nebulaA : theme.nebulaB);
        grad.addColorStop(0.6, idx % 2 === 0 ? 'rgba(18, 30, 72, 0.08)' : 'rgba(40, 18, 72, 0.06)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant pulsing pulsar star
      this.drawPulsar(ctx, w, h);

      // Distant ringed planet + moon
      this.drawPlanet(ctx, w, h, theme);

      // Parallax twinkling starfield (stretches into warp streaks on high warpFactor)
      for (const s of this.stars) {
        const a = s.alpha * (0.7 + 0.3 * Math.sin(s.twinkle));
        ctx.globalAlpha = a;
        if (warp > 1.25) {
          const streak = Math.min(34, s.speed * (warp - 1) * 0.14);
          ctx.strokeStyle = s.tint;
          ctx.lineWidth = s.size * 0.9;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x, s.y - streak);
          ctx.stroke();
        } else {
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Drifting space dust motes
      for (const d of this.dust) {
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = '#9fd8ff';
        ctx.fillRect(d.x, d.y, d.size, d.size);
      }
      ctx.globalAlpha = 1;

      // Shockwaves (Nova / Boss explosions)
      for (const sw of state.shockwaves) {
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // PowerUps (with tractor tether if close to player)
      const player = state.player;
      for (const p of state.powerups) {
        this.drawPowerUp(ctx, p, player);
      }

      // Enemy bullets
      for (const b of state.enemyBullets) {
        ctx.save();
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Player & Ally bullets
      for (const b of state.playerBullets) {
        this.drawPlayerBullet(ctx, b);
      }

      // Enemies
      for (const e of state.enemies) {
        this.drawEnemy(ctx, e);
      }

      // Homing missile lock-on reticles
      this.drawMissileLocks(ctx, state);

      // Player wingtip ribbon contrails
      if (state.mode !== 'gameover' && player.trail && player.trail.length > 1) {
        this.drawPlayerTrails(ctx, player);
      }

      // Player dash afterimages
      for (const ghost of player.afterimages) {
        ctx.save();
        ctx.globalAlpha = ghost.alpha * 0.45;
        ctx.translate(ghost.x, ghost.y);
        ctx.fillStyle = '#4de8ff';
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(18, 16);
        ctx.lineTo(0, 10);
        ctx.lineTo(-18, 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Allied wingmen & gunships
      if (state.mode !== 'gameover' && state.allies) {
        for (const ally of state.allies) {
          this.drawAlly(ctx, ally, state.time);
        }
      }

      // Player ship
      if (state.mode !== 'gameover') {
        this.drawPlayer(ctx, player, state.time);
      }

      // Muzzle flashes
      if (state.muzzleFlashes) {
        for (const mf of state.muzzleFlashes) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, mf.alpha);
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = mf.color;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(mf.x, mf.y, mf.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Particles (circles, velocity sparks, tumbling hull shards)
      for (const pt of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = pt.color;
        if (pt.glow) {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 9;
        }
        if (pt.shape === 'shard') {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle || 0);
          ctx.beginPath();
          ctx.moveTo(-pt.size, -pt.size * 0.6);
          ctx.lineTo(pt.size * 1.2, 0);
          ctx.lineTo(-pt.size * 0.5, pt.size);
          ctx.closePath();
          ctx.fill();
        } else if (pt.shape === 'spark') {
          ctx.lineWidth = Math.max(1.2, pt.size * 0.7);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 0.032, pt.y - pt.vy * 0.032);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating combat text
      for (const ft of state.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = `700 ${ft.size || 14}px Orbitron, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 5;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Low-HP / Damage red edge vignette
      const lowHpPulse = state.mode === 'playing' && player.hp <= 30 ? 0.16 + 0.12 * Math.sin(state.time * 8) : 0;
      const dmgAlpha = Math.max(lowHpPulse, state.damageFlash || 0);
      if (dmgAlpha > 0.01) {
        const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.75);
        vig.addColorStop(0, 'rgba(255, 40, 80, 0)');
        vig.addColorStop(1, `rgba(255, 35, 75, ${Math.min(0.55, dmgAlpha)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      // Nova / Boss kill additive screen flash
      if (state.screenFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.5, state.screenFlash);
        ctx.fillStyle = state.screenFlashColor || '#fff6d6';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      ctx.restore();
    }

    drawPulsar(ctx, w, h) {
      const px = w * this.pulsar.x;
      const py = h * this.pulsar.y;
      const pulse = 1 + 0.25 * Math.sin(this.pulsar.phase);

      ctx.save();
      ctx.globalAlpha = 0.34;
      const grad = ctx.createRadialGradient(px, py, 1, px, py, 28 * pulse);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, '#89e4ff');
      grad.addColorStop(1, 'rgba(137, 228, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, 28 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(180, 240, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px - 22 * pulse, py);
      ctx.lineTo(px + 22 * pulse, py);
      ctx.moveTo(px, py - 22 * pulse);
      ctx.lineTo(px, py + 22 * pulse);
      ctx.stroke();
      ctx.restore();
    }

    drawPlanet(ctx, w, h, theme) {
      const px = w * this.planet.x;
      const py = h * this.planet.y;
      const r = Math.min(w, h) * 0.13;

      ctx.save();
      ctx.globalAlpha = 0.34;
      const grad = ctx.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.12, px, py, r);
      grad.addColorStop(0, theme.planetColor);
      grad.addColorStop(0.7, '#0b142b');
      grad.addColorStop(1, '#02040c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      // Atmospheric crescent rim glow
      ctx.strokeStyle = theme.planetRing;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, r, Math.PI * 0.85, Math.PI * 1.65);
      ctx.stroke();

      // Double planetary rings
      ctx.strokeStyle = theme.planetRing;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.8, r * 0.42, -0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 2.05, r * 0.5, -0.28, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting moon
      const mx = px + Math.cos(this.planet.moonAngle) * r * 1.55;
      const my = py + Math.sin(this.planet.moonAngle) * r * 0.65;
      ctx.fillStyle = '#b6c9e8';
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(4, r * 0.12), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawPlayerTrails(ctx, player) {
      const trail = player.trail;
      const color = player.overdriveTimer > 0 ? '#ffb84d' : '#4de8ff';
      ctx.save();
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const cur = trail[i];
        const alpha = (i / trail.length) * 0.35;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / trail.length) * 2.6;
        ctx.beginPath();
        ctx.moveTo(prev.lx, prev.ly);
        ctx.lineTo(cur.lx, cur.ly);
        ctx.moveTo(prev.rx, prev.ry);
        ctx.lineTo(cur.rx, cur.ry);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMissileLocks(ctx, state) {
      const lockedIds = new Set();
      for (const b of state.playerBullets) {
        if (b.kind === 'homing' && b.targetId) {
          lockedIds.add(b.targetId);
        }
      }
      if (lockedIds.size === 0) return;

      ctx.save();
      ctx.strokeStyle = '#4effa3';
      ctx.lineWidth = 1.6;
      for (const e of state.enemies) {
        if (!lockedIds.has(e.id)) continue;
        const r = e.radius + 7;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(state.time * 3.2);
        const c = 6;
        // 4 corner lock brackets
        ctx.beginPath();
        ctx.moveTo(-r, -r + c); ctx.lineTo(-r, -r); ctx.lineTo(-r + c, -r);
        ctx.moveTo(r - c, -r); ctx.lineTo(r, -r); ctx.lineTo(r, -r + c);
        ctx.moveTo(r, r - c); ctx.lineTo(r, r); ctx.lineTo(r - c, r);
        ctx.moveTo(-r + c, r); ctx.lineTo(-r, r); ctx.lineTo(-r, r - c);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    drawPlayer(ctx, player, time) {
      if (player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0 && player.dashTimer <= 0) {
        return;
      }

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.scale(1 - Math.abs(player.tilt) * 0.14, 1);
      ctx.rotate(player.tilt * 0.2);

      // Energy shield shimmer during invuln / dash / overdrive
      if (player.overdriveTimer > 0 || player.invulnTimer > 0 || player.dashTimer > 0) {
        ctx.save();
        const shieldColor = player.overdriveTimer > 0 ? '#ffb84d' : '#4de8ff';
        ctx.strokeStyle = shieldColor;
        ctx.shadowColor = shieldColor;
        ctx.shadowBlur = 18;
        ctx.lineWidth = player.overdriveTimer > 0 ? 2.2 : 1.6;
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 16);
        ctx.setLineDash([8, 5]);
        ctx.rotate(time * 2.4);
        ctx.beginPath();
        ctx.arc(0, 0, 29, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Twin engine plasma flames
      const flameLen = 15 + Math.sin(time * 48) * 5 + (player.dashTimer > 0 ? 22 : 0);
      const drawFlame = (fx) => {
        const fGrad = ctx.createLinearGradient(fx, 14, fx, 14 + flameLen);
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.35, player.overdriveTimer > 0 ? '#ffb84d' : '#4de8ff');
        fGrad.addColorStop(1, 'rgba(77, 232, 255, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(fx - 4.8, 13);
        ctx.lineTo(fx + 4.8, 13);
        ctx.lineTo(fx, 13 + flameLen);
        ctx.closePath();
        ctx.fill();
      };
      drawFlame(-8);
      drawFlame(8);

      // Outer wings
      ctx.shadowColor = '#4de8ff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#1b3564';
      ctx.strokeStyle = '#7bf0ff';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(8, -6);
      ctx.lineTo(24, 11);
      ctx.lineTo(18, 17);
      ctx.lineTo(7, 11);
      ctx.lineTo(4, 16);
      ctx.lineTo(-4, 16);
      ctx.lineTo(-7, 11);
      ctx.lineTo(-18, 17);
      ctx.lineTo(-24, 11);
      ctx.lineTo(-8, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner fuselage highlight
      const hullGrad = ctx.createLinearGradient(0, -23, 0, 15);
      hullGrad.addColorStop(0, '#ffffff');
      hullGrad.addColorStop(0.45, '#4bb4e6');
      hullGrad.addColorStop(1, '#183766');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(6.5, -2);
      ctx.lineTo(4.5, 14);
      ctx.lineTo(-4.5, 14);
      ctx.lineTo(-6.5, -2);
      ctx.closePath();
      ctx.fill();

      // Glowing cockpit canopy
      ctx.fillStyle = '#aef9ff';
      ctx.beginPath();
      ctx.ellipse(0, -5, 3.2, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wingtip weapon emitters
      ctx.fillStyle = player.overdriveTimer > 0 ? '#ffb84d' : '#4de8ff';
      ctx.fillRect(-20, 6, 3, 7);
      ctx.fillRect(17, 6, 3, 7);

      ctx.restore();
    }

    drawAlly(ctx, ally, time) {
      if (ally.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
        return;
      }

      const isGunship = ally.kind === 'gunship';
      const accent = ally.hitFlash > 0 ? '#ffffff' : isGunship ? '#4effa3' : '#7df9ff';

      ctx.save();
      ctx.translate(ally.x, ally.y);
      ctx.rotate(ally.tilt * 0.18);

      // Engine thruster plume
      const flameLen = (isGunship ? 11 : 9) + Math.sin(time * 42 + ally.age) * 3;
      const fGrad = ctx.createLinearGradient(0, 8, 0, 8 + flameLen);
      fGrad.addColorStop(0, '#ffffff');
      fGrad.addColorStop(0.4, accent);
      fGrad.addColorStop(1, 'rgba(78, 255, 163, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-3.5, 8);
      ctx.lineTo(3.5, 8);
      ctx.lineTo(0, 8 + flameLen);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;

      if (isGunship) {
        ctx.fillStyle = '#143832';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(7, -4);
        ctx.lineTo(16, 4);
        ctx.lineTo(13, 12);
        ctx.lineTo(5, 8);
        ctx.lineTo(-5, 8);
        ctx.lineTo(-13, 12);
        ctx.lineTo(-16, 4);
        ctx.lineTo(-7, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#152d4f';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(12, 8);
        ctx.lineTo(4, 5);
        ctx.lineTo(0, 9);
        ctx.lineTo(-4, 5);
        ctx.lineTo(-12, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c8fff4';
        ctx.beginPath();
        ctx.ellipse(0, -3, 2, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (ally.hp < ally.maxHp) {
        const bw = ally.radius * 1.8;
        const bx = ally.x - bw / 2;
        const by = ally.y + ally.radius + 5;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(bx, by, bw, 3);
        ctx.fillStyle = '#4effa3';
        ctx.fillRect(bx, by, bw * Math.max(0, ally.hp / ally.maxHp), 3);
      }
    }

    drawPlayerBullet(ctx, b) {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 13;

      if (b.kind === 'lance') {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.radius * 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = b.radius * 0.6;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
        ctx.stroke();
      } else if (b.kind === 'homing') {
        const angle = Math.atan2(b.vy, b.vx);
        ctx.translate(b.x, b.y);
        ctx.rotate(angle);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -4.5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        const angle = Math.atan2(b.vy, b.vx);
        ctx.translate(b.x, b.y);
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(-b.radius * 0.55, -b.radius * 2.3, b.radius * 1.1, b.radius * 4.6, 3);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(-b.radius * 0.25, -b.radius * 1.7, b.radius * 0.5, b.radius * 3.2, 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawEnemy(ctx, e) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Sniper laser lock telegraph + charge orb
      if (e.type === 'sniper' && e.chargeTimer > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 59, 107, ${0.28 + e.chargeTimer * 0.7})`;
        ctx.lineWidth = 1.5 + e.chargeTimer * 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(0, this.height + 100);
        ctx.stroke();

        ctx.fillStyle = '#ff9bb5';
        ctx.shadowColor = '#ff3b6b';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 14, 3 + e.chargeTimer * 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const fill = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = e.isBoss ? 24 : 12;

      if (e.type === 'asteroid') {
        ctx.rotate(e.angle);
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#4a5568';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        e.vertices.forEach((v, idx) => {
          if (idx === 0) ctx.moveTo(v.x, v.y);
          else ctx.lineTo(v.x, v.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Mineral veins
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-e.radius * 0.4, -e.radius * 0.2);
        ctx.lineTo(0, 2);
        ctx.lineTo(e.radius * 0.35, -e.radius * 0.3);
        ctx.stroke();
      } else if (e.isBoss) {
        this.drawBoss(ctx, e, fill);
      } else if (e.type === 'cruiser' || e.type === 'carrier') {
        // Rear engine glow
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(-10, -e.radius * 0.9, 4, 0, Math.PI * 2);
        ctx.arc(10, -e.radius * 0.9, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#1b1d36';
        ctx.strokeStyle = fill;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, e.radius);
        ctx.lineTo(e.radius * 0.95, 4);
        ctx.lineTo(e.radius * 0.72, -e.radius * 0.85);
        ctx.lineTo(-e.radius * 0.72, -e.radius * 0.85);
        ctx.lineTo(-e.radius * 0.95, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();

        // Subtle forward energy shield arc
        ctx.strokeStyle = fill;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 4, e.radius * 1.12, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        // Rear thruster glow
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(0, -e.radius * 0.95, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#19142b';
        ctx.strokeStyle = fill;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, e.radius);
        ctx.lineTo(e.radius * 0.92, -e.radius * 0.55);
        ctx.lineTo(e.radius * 0.25, -e.radius * 0.3);
        ctx.lineTo(0, -e.radius * 0.95);
        ctx.lineTo(-e.radius * 0.25, -e.radius * 0.3);
        ctx.lineTo(-e.radius * 0.92, -e.radius * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, 2, e.radius * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = e.radius * 1.6;
        const bh = 4;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - 10;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = e.color;
        ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
      }
    }

    drawBoss(ctx, e, fill) {
      const r = e.radius;
      const enraged = e.hp < e.maxHp * 0.5;

      // Enraged phase-2 aura
      if (enraged) {
        ctx.save();
        ctx.strokeStyle = '#ff2e63';
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(e.age * 10);
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.rotate(-e.age * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Main Dreadnought hull
      ctx.fillStyle = '#1f0d22';
      ctx.strokeStyle = fill;
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(0, r * 0.95);
      ctx.lineTo(r * 0.45, r * 0.48);
      ctx.lineTo(r * 1.15, r * 0.22);
      ctx.lineTo(r * 0.92, -r * 0.65);
      ctx.lineTo(r * 0.35, -r * 0.85);
      ctx.lineTo(-r * 0.35, -r * 0.85);
      ctx.lineTo(-r * 0.92, -r * 0.65);
      ctx.lineTo(-r * 1.15, r * 0.22);
      ctx.lineTo(-r * 0.45, r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Armor conduit lines
      ctx.strokeStyle = 'rgba(255, 130, 165, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.3);
      ctx.lineTo(0, r * 0.4);
      ctx.lineTo(r * 0.65, -r * 0.3);
      ctx.stroke();

      // Dual counter-rotating reactor rings
      ctx.save();
      ctx.rotate(e.age * 1.8);
      ctx.strokeStyle = '#ff98b4';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();

      ctx.save();
      ctx.rotate(-e.age * 2.4);
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.restore();

      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ff2e63';
      ctx.beginPath();
      ctx.arc(0, 0, 14 + Math.sin(e.age * 8) * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Wing cannon pods
      ctx.fillStyle = '#ff8a4d';
      ctx.beginPath();
      ctx.arc(-r * 0.68, 12, 7.5, 0, Math.PI * 2);
      ctx.arc(r * 0.68, 12, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPowerUp(ctx, p, player) {
      // Magnetic tractor beam line when pulled toward player
      if (player) {
        const dist = Math.hypot(player.x - p.x, player.y - p.y);
        if (dist < 140) {
          ctx.save();
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(player.x, player.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;

      // Rotating outer dashed ring
      ctx.save();
      ctx.rotate(p.age * 2.8);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const pulse = 1 + 0.1 * Math.sin(p.age * 7);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = 'rgba(8, 16, 36, 0.9)';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.font = '700 8px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, 0, 1);

      ctx.restore();
    }
  }

  global.SpaceShooter = global.SpaceShooter || {};
  global.SpaceShooter.SpaceRenderer = SpaceRenderer;
})(window);
