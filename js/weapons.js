(function (global) {
  'use strict';

  const WEAPONS = [
    {
      id: 0,
      key: '1',
      name: 'PULSE LASER',
      color: '#4de8ff',
      glow: '#9bf5ff',
      cooldown: 0.145,
      baseDamage: 16,
      speed: 880,
      fire(player, tier, overdrive, spawnBullet) {
        const dmgScale = overdrive ? 1.65 : 1;
        const x = player.x;
        const y = player.y - 20;

        if (tier === 1) {
          spawnBullet({ x: x - 11, y, vx: 0, vy: -this.speed, damage: this.baseDamage * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
          spawnBullet({ x: x + 11, y, vx: 0, vy: -this.speed, damage: this.baseDamage * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
        } else if (tier === 2) {
          spawnBullet({ x, y: y - 4, vx: 0, vy: -this.speed * 1.05, damage: this.baseDamage * 1.15 * dmgScale, color: '#ffffff', radius: 5, kind: 'pulse' });
          spawnBullet({ x: x - 14, y: y + 4, vx: -45, vy: -this.speed, damage: this.baseDamage * 0.9 * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
          spawnBullet({ x: x + 14, y: y + 4, vx: 45, vy: -this.speed, damage: this.baseDamage * 0.9 * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
        } else {
          spawnBullet({ x: x - 7, y: y - 4, vx: 0, vy: -this.speed * 1.08, damage: this.baseDamage * 1.05 * dmgScale, color: '#ffffff', radius: 4.5, kind: 'pulse' });
          spawnBullet({ x: x + 7, y: y - 4, vx: 0, vy: -this.speed * 1.08, damage: this.baseDamage * 1.05 * dmgScale, color: '#ffffff', radius: 4.5, kind: 'pulse' });
          spawnBullet({ x: x - 17, y: y + 5, vx: -95, vy: -this.speed * 0.98, damage: this.baseDamage * 0.85 * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
          spawnBullet({ x: x + 17, y: y + 5, vx: 95, vy: -this.speed * 0.98, damage: this.baseDamage * 0.85 * dmgScale, color: this.color, radius: 4, kind: 'pulse' });
        }
      }
    },
    {
      id: 1,
      key: '2',
      name: 'SPREAD VULCAN',
      color: '#ffb84d',
      glow: '#ffe29c',
      cooldown: 0.21,
      baseDamage: 14,
      speed: 740,
      fire(player, tier, overdrive, spawnBullet) {
        const dmgScale = overdrive ? 1.65 : 1;
        const count = tier === 1 ? 3 : tier === 2 ? 5 : 7;
        const arc = tier === 1 ? 0.36 : tier === 2 ? 0.58 : 0.78;
        const x = player.x;
        const y = player.y - 16;

        for (let i = 0; i < count; i++) {
          const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
          const angle = -Math.PI / 2 + frac * arc;
          spawnBullet({
            x: x + Math.cos(angle) * 8,
            y: y + Math.sin(angle) * 8,
            vx: Math.cos(angle) * this.speed,
            vy: Math.sin(angle) * this.speed,
            damage: this.baseDamage * dmgScale,
            color: i === Math.floor(count / 2) ? '#fff1b8' : this.color,
            radius: 4.5,
            kind: 'vulcan'
          });
        }
      }
    },
    {
      id: 2,
      key: '3',
      name: 'SEEKER PODS',
      color: '#4effa3',
      glow: '#b4ffd8',
      cooldown: 0.34,
      baseDamage: 26,
      speed: 520,
      fire(player, tier, overdrive, spawnBullet) {
        const dmgScale = overdrive ? 1.65 : 1;
        const count = tier === 1 ? 2 : tier === 2 ? 3 : 4;
        const splash = tier === 3 ? 62 : 42;
        const turnRate = tier >= 2 ? 7.2 : 5.4;

        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 18;
          const vx = offset * 5.2;
          spawnBullet({
            x: player.x + offset,
            y: player.y - 12,
            vx,
            vy: -this.speed * 0.72,
            speed: this.speed + tier * 35,
            damage: this.baseDamage * dmgScale,
            color: this.color,
            radius: 5.5,
            kind: 'homing',
            turnRate,
            splashRadius: splash
          });
        }
      }
    },
    {
      id: 3,
      key: '4',
      name: 'PLASMA LANCE',
      color: '#c87dff',
      glow: '#edd1ff',
      cooldown: 0.38,
      baseDamage: 38,
      speed: 1180,
      fire(player, tier, overdrive, spawnBullet) {
        const dmgScale = overdrive ? 1.65 : 1;
        const x = player.x;
        const y = player.y - 24;

        if (tier === 1) {
          spawnBullet({
            x,
            y,
            vx: 0,
            vy: -this.speed,
            damage: this.baseDamage * dmgScale,
            color: this.color,
            radius: 6,
            kind: 'lance',
            pierce: 4,
            hitIds: new Set()
          });
        } else if (tier === 2) {
          spawnBullet({ x: x - 11, y, vx: 0, vy: -this.speed, damage: this.baseDamage * 0.85 * dmgScale, color: this.color, radius: 5.5, kind: 'lance', pierce: 5, hitIds: new Set() });
          spawnBullet({ x: x + 11, y, vx: 0, vy: -this.speed, damage: this.baseDamage * 0.85 * dmgScale, color: this.color, radius: 5.5, kind: 'lance', pierce: 5, hitIds: new Set() });
        } else {
          spawnBullet({ x, y: y - 6, vx: 0, vy: -this.speed * 1.06, damage: this.baseDamage * 1.1 * dmgScale, color: '#ffffff', radius: 6.5, kind: 'lance', pierce: 7, hitIds: new Set() });
          spawnBullet({ x: x - 16, y: y + 4, vx: -35, vy: -this.speed, damage: this.baseDamage * 0.8 * dmgScale, color: this.color, radius: 5, kind: 'lance', pierce: 5, hitIds: new Set() });
          spawnBullet({ x: x + 16, y: y + 4, vx: 35, vy: -this.speed, damage: this.baseDamage * 0.8 * dmgScale, color: this.color, radius: 5, kind: 'lance', pierce: 5, hitIds: new Set() });
        }
      }
    }
  ];

  global.SpaceShooter = global.SpaceShooter || {};
  global.SpaceShooter.WEAPONS = WEAPONS;
})(window);
