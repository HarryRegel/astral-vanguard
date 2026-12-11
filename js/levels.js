(function (global) {
  'use strict';

  const SECTOR_THEMES = [
    {
      name: 'ORION OUTER BELT',
      nebulaA: 'rgba(26, 98, 210, 0.24)',
      nebulaB: 'rgba(65, 210, 255, 0.14)',
      planetColor: '#2b58a8',
      planetRing: 'rgba(130, 215, 255, 0.35)'
    },
    {
      name: 'CRIMSON DRIFT',
      nebulaA: 'rgba(195, 36, 92, 0.24)',
      nebulaB: 'rgba(255, 118, 70, 0.14)',
      planetColor: '#8d2948',
      planetRing: 'rgba(255, 145, 115, 0.32)'
    },
    {
      name: 'EMERALD ABYSS',
      nebulaA: 'rgba(18, 165, 128, 0.22)',
      nebulaB: 'rgba(72, 238, 175, 0.13)',
      planetColor: '#1e7363',
      planetRing: 'rgba(110, 255, 200, 0.3)'
    },
    {
      name: 'VIOLET RIFT',
      nebulaA: 'rgba(128, 46, 212, 0.26)',
      nebulaB: 'rgba(220, 95, 255, 0.15)',
      planetColor: '#5c2b99',
      planetRing: 'rgba(205, 145, 255, 0.36)'
    },
    {
      name: 'DREADNOUGHT CORE',
      nebulaA: 'rgba(220, 92, 28, 0.25)',
      nebulaB: 'rgba(255, 42, 92, 0.18)',
      planetColor: '#99341d',
      planetRing: 'rgba(255, 195, 110, 0.38)'
    }
  ];

  function getLevelConfig(level) {
    const theme = SECTOR_THEMES[(level - 1) % SECTOR_THEMES.length];
    const isBossLevel = level === 5 || (level > 5 && (level - 5) % 3 === 0);

    // Progressive scaling formulas
    const hpScale = 1 + (level - 1) * 0.22;
    const speedScale = 1 + Math.min(0.85, (level - 1) * 0.065);
    const fireRateScale = 1 + Math.min(1.1, (level - 1) * 0.09);
    const allyCount = Math.min(6, level);

    const pool = ['scout', 'drone'];
    if (level >= 2) pool.push('interceptor', 'striker');
    if (level >= 3) pool.push('asteroid', 'cruiser');
    if (level >= 4) pool.push('sniper', 'carrier');

    // Wave count and enemies per wave rise per level
    const totalWaves = isBossLevel ? 3 : Math.min(6, 3 + Math.floor((level - 1) / 2));
    const baseEnemiesPerWave = 5 + Math.floor(level * 1.9);

    const waves = [];
    for (let w = 0; w < totalWaves; w++) {
      if (isBossLevel && w === totalWaves - 1) {
        waves.push({
          isBossWave: true,
          bossType: 'dreadnought',
          bossName: level === 5 ? 'VANGUARD DREADNOUGHT' : `OVERLORD MK-${Math.ceil((level - 4) / 3) + 1}`,
          escorts: Math.min(4, 1 + Math.floor(level / 4)),
          spawnInterval: 0.7
        });
      } else {
        const count = baseEnemiesPerWave + w * 2;
        const formationRoll = (level + w) % 4;
        const formation =
          formationRoll === 0
            ? 'line'
            : formationRoll === 1
            ? 'vee'
            : formationRoll === 2
            ? 'swarm'
            : 'flank';

        waves.push({
          isBossWave: false,
          count,
          formation,
          pool: pool.slice(),
          spawnInterval: Math.max(0.24, 0.72 - level * 0.045)
        });
      }
    }

    const subtitle = isBossLevel
      ? `WARNING: CAPITAL DREADNOUGHT • ALLIED FLEET: ${allyCount} SHIPS`
      : `HOSTILE +${Math.round((hpScale - 1) * 100)}% • ALLIED FLEET: ${allyCount} ${allyCount === 1 ? 'SHIP' : 'SHIPS'}`;

    return {
      level,
      sectorName: level > 5 ? `${theme.name} II-${level - 4}` : theme.name,
      theme,
      isBossLevel,
      hpScale,
      speedScale,
      fireRateScale,
      allyCount,
      waves,
      subtitle
    };
  }

  global.SpaceShooter = global.SpaceShooter || {};
  global.SpaceShooter.getLevelConfig = getLevelConfig;
})(window);
