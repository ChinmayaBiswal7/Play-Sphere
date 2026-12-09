import { ARENA, CARDS, DIFFICULTY_CFG } from './config.js';

/**
 * Kurukshetra: Astra Clash 3D — Kaurava Warlord AI
 * Evaluates Karma, defends pushed bridges, builds Elephant+Archer pushes, & casts Agni Astra!
 */
export class WarlordAI {
  constructor() {
    this.karma = 5.0;
    this.thinkTimer = 1.6;
  }

  reset() {
    this.karma = 5.0;
    this.thinkTimer = 1.5;
  }

  step(dt, difficultyKey, karmaMult, units, spawnCallback, castSpellCallback) {
    const cfg = DIFFICULTY_CFG[difficultyKey] || DIFFICULTY_CFG.commander;
    this.karma = Math.min(10, this.karma + dt * 0.42 * karmaMult * cfg.aiKarmaRate);
    this.thinkTimer -= dt;
    if (this.thinkTimer > 0) return;
    this.thinkTimer = cfg.aiInterval * (0.8 + Math.random() * 0.4);

    // 1. Check if player troops are clumped on enemy side -> cast Agni Astra!
    const playerTroops = units.filter(u => u.isPlayer && u.hp > 0);
    if (this.karma >= 4.2 && playerTroops.length >= 3) {
      const target = playerTroops[0];
      if (target.z > -2) {
        this.karma -= CARDS.agni_astra.karma;
        castSpellCallback('agni_astra', target.x, target.z, false);
        return;
      }
    }

    // 2. Defend threatened lane bridge if player troops are pushing
    const leftThreats  = playerTroops.filter(u => u.x < 0 && u.z > -4).length;
    const rightThreats = playerTroops.filter(u => u.x >= 0 && u.z > -4).length;
    const laneX = leftThreats > rightThreats
      ? ARENA.LEFT_BRIDGE_X
      : rightThreats > leftThreats
        ? ARENA.RIGHT_BRIDGE_X
        : (Math.random() < 0.5 ? ARENA.LEFT_BRIDGE_X : ARENA.RIGHT_BRIDGE_X);

    const choices = ['gada_yodha', 'dhanurdhar', 'ratha_chariot', 'gajaraja', 'garuda_striker'];
    const affordable = choices.filter(id => CARDS[id].karma <= this.karma);
    if (affordable.length === 0) return;

    // Prefer Gajaraja or Chariot when high karma
    let pickId = affordable[Math.floor(Math.random() * affordable.length)];
    if (this.karma >= 6.5 && Math.random() < 0.45) pickId = 'gajaraja';
    else if (leftThreats + rightThreats > 0 && this.karma >= 3) pickId = Math.random() < 0.5 ? 'dhanurdhar' : 'gada_yodha';

    const card = CARDS[pickId];
    this.karma -= card.karma;
    const spawnZ = 5.5 + Math.random() * 6.5;
    spawnCallback(pickId, laneX + (Math.random() - 0.5) * 1.4, spawnZ, false);
  }
}
