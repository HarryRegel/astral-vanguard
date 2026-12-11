(function (global) {
  'use strict';

  let nextEntityId = 1;

  const ENEMY_SPECS = {
    scout: {
      radius: 17,
      hp: 26,
      speed: 135,
      score: 100,
      fireCooldown: 2.2,
      color: '#ff6e7f'
    },
    drone: {
      radius: 14,
      hp: 18,
      speed: 170,
      score: 80,
      fireCooldown: 2.6,
      color: '#ff9a52'
    },
    interceptor: {
      radius: 18,
      hp: 34,
      speed: 225,
      score: 140,
      fireCooldown: 1.8,
      color: '#ff427b'
    },
    striker: {
      radius: 21,
      hp: 58,
      speed: 110,
      score: 210,
      fireCooldown: 1.9,
      color: '#ffce47'
    },
    asteroid: {
      radius: 26,
      hp: 92,
      speed: 92,
      score: 180,
      fireCooldown: 99,
      color: '#9aaec7'
    },
    cruiser: {
      radius: 28,
      hp: 135,
      speed: 78,
      score: 340,
      fireCooldown: 2.1,
      color: '#c86cff'
    },
    sniper: {
      radius: 20,
      hp: 68,
      speed: 95,
      score: 280,
      fireCooldown: 3.1,
      color: '#ff3b6b'
    },
    carrier: {
      radius: 33,
      hp: 195,
      speed: 58,
      score: 480,
      fireCooldown: 3.6,
      color: '#4de8ff'
    },
    dreadnought: {
      radius: 64,
      hp: 1500,
      speed: 88,
      score: 3000,
      fireCooldown: 1.35,
      color: '#ff3366'
    }
  };

  function createPlayer(width, height) {
    return {
      x: width / 2,
      y: height - 96,
      vx: 0,
      vy: 0,
      radius: 16,
      speed: 410,
      hp: 100,
      maxHp: 100,
      weaponId: 0,
      weaponTier: 1,
      fireTimer: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashCooldownMax: 2.2,
      dashDirX: 0,
      dashDirY: -1,
      novaBombs: 2,
      maxNovaBombs: 4,
      overdriveTimer: 0,
      tilt: 0,
      afterimages: []
    };
  }

  function createEnemy(type, x, y, levelCfg, overrides = {}) {
    const spec = ENEMY_SPECS[type];
    const isBoss = type === 'dreadnought';
    const hp = Math.round(spec.hp * levelCfg.hpScale * (overrides.hpMult || 1));

    const enemy = {
      id: nextEntityId++,
      type,
      isBoss,
      bossName: overrides.bossName || 'DREADNOUGHT CORE',
      x,
      y,
      vx: overrides.vx || 0,
      vy: overrides.vy !== undefined ? overrides.vy : spec.speed * levelCfg.speedScale,
      radius: spec.radius,
      hp,
      maxHp: hp,
      score: Math.round(spec.score * (1 + (levelCfg.level - 1) * 0.12)),
      color: spec.color,
      age: 0,
      seed: Math.random() * Math.PI * 2,
      hitFlash: 0,
      fireTimer: (0.6 + Math.random() * 0.8) * (spec.fireCooldown / levelCfg.fireRateScale),
      fireInterval: spec.fireCooldown / levelCfg.fireRateScale,
      chargeTimer: 0,
      targetY: overrides.targetY || (isBoss ? 128 : 90 + Math.random() * 140),
      phase: 0,
      spin: (Math.random() - 0.5) * 2.4,
      angle: 0,
      vertices: null
    };

    if (type === 'asteroid') {
      const pts = [];
      const count = 9;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const r = spec.radius * (0.76 + Math.random() * 0.36);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      enemy.vertices = pts;
    }

    return enemy;
  }

  const ALLY_SLOTS = [
    { ox: -54, oy: 18 },
    { ox: 54, oy: 18 },
    { ox: -96, oy: 36 },
    { ox: 96, oy: 36 },
    { ox: -34, oy: 52 },
    { ox: 34, oy: 52 }
  ];

  function createAlly(slotIndex, level, player) {
    const slot = ALLY_SLOTS[slotIndex % ALLY_SLOTS.length];
    const isGunship = slotIndex === 2 || slotIndex === 5;
    const maxHp = Math.round((isGunship ? 85 : 55) + (level - 1) * 10);
    return {
      id: nextEntityId++,
      slotIndex,
      kind: isGunship ? 'gunship' : 'wingman',
      ox: slot.ox,
      oy: slot.oy,
      x: player.x + slot.ox,
      y: player.y + slot.oy + 90,
      vx: 0,
      vy: 0,
      radius: isGunship ? 14 : 11,
      hp: maxHp,
      maxHp,
      fireTimer: 0.35 + Math.random() * 0.4,
      fireInterval: Math.max(0.28, (isGunship ? 0.56 : 0.64) - (level - 1) * 0.03),
      invulnTimer: 0.9,
      hitFlash: 0,
      tilt: 0,
      age: Math.random() * Math.PI * 2
    };
  }

  function createPowerUp(x, y, forcedKind = null) {
    const roll = Math.random();
    let kind = forcedKind;
    if (!kind) {
      if (roll < 0.3) kind = 'weapon';
      else if (roll < 0.56) kind = 'shield';
      else if (roll < 0.76) kind = 'ally';
      else if (roll < 0.9) kind = 'overdrive';
      else kind = 'nova';
    }

    const meta = {
      weapon: { label: 'WPN+', color: '#4de8ff' },
      shield: { label: 'SHLD', color: '#4effa3' },
      ally: { label: 'ALLY+', color: '#7dffb3' },
      overdrive: { label: 'OVER', color: '#ffb84d' },
      nova: { label: 'NOVA', color: '#ff66b2' }
    }[kind];

    return {
      x,
      y,
      vy: 95,
      radius: 14,
      kind,
      label: meta.label,
      color: meta.color,
      age: 0
    };
  }

  global.SpaceShooter = global.SpaceShooter || {};
  global.SpaceShooter.ENEMY_SPECS = ENEMY_SPECS;
  global.SpaceShooter.ALLY_SLOTS = ALLY_SLOTS;
  global.SpaceShooter.createPlayer = createPlayer;
  global.SpaceShooter.createAlly = createAlly;
  global.SpaceShooter.createEnemy = createEnemy;
  global.SpaceShooter.createPowerUp = createPowerUp;
})(window);
