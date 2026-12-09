/**
 * Kurukshetra: Astra Clash 3D — Arena, Cards, Astras & Ancient Vyuh Formations
 */
export const ARENA = {
  WIDTH: 24,            // X: -12 .. +12
  LENGTH: 38,           // Z: -19 (Player base) .. +19 (Enemy base)
  RIVER_Z: 0,           // Center sacred river
  LEFT_BRIDGE_X: -6.2,
  RIGHT_BRIDGE_X: 6.2,
  BRIDGE_WIDTH: 3.4,
  PLAYER_MAX_DEPLOY_Z: -1.6 // Troops deploy on player side; Spells anywhere!
};

export const FORMATIONS = {
  SHIELD_WALL: { id: 'SHIELD_WALL', label: 'Kavach (Shield Wall)', icon: '🛡️', dmgMul: 1.0,  spdMul: 0.92, armMul: 0.75, desc: '-25% Incoming Damage' },
  GARUDA_WEDGE:{ id: 'GARUDA_WEDGE',label: 'Garuda Wedge',         icon: '🦅', dmgMul: 1.05, spdMul: 1.28, armMul: 1.0,  desc: '+28% March Speed' },
  AGNI_FURY:   { id: 'AGNI_FURY',   label: 'Agni Fury',            icon: '🔥', dmgMul: 1.24, spdMul: 1.0,  armMul: 1.08, desc: '+24% Attack Power' }
};

export const CARDS = {
  gada_yodha: {
    id: 'gada_yodha', name: 'Gada Yodha', role: 'Melee Tank', icon: '🏏',
    karma: 3, type: 'troop', lane: 'ground', count: 1,
    hp: 680, dmg: 85, speed: 2.3, range: 1.5, atkRate: 1.05,
    targetPref: 'any', color: 0xf59e0b, scale: 1.05,
    desc: 'Armored mace warrior. High durability frontliner.'
  },
  dhanurdhar: {
    id: 'dhanurdhar', name: 'Dhanurdhar', role: 'Twin Archers', icon: '🏹',
    karma: 3, type: 'troop', lane: 'ground', count: 2,
    hp: 210, dmg: 52, speed: 2.5, range: 7.2, atkRate: 0.9,
    targetPref: 'any', color: 0x38bdf8, scale: 0.9,
    desc: 'Twin Vedic archers firing glowing arrows at ground & sky.'
  },
  ratha_chariot: {
    id: 'ratha_chariot', name: 'Ratha Chariot', role: 'Charge Bruiser', icon: '🛞',
    karma: 5, type: 'troop', lane: 'ground', count: 1,
    hp: 760, dmg: 125, speed: 3.7, range: 1.9, atkRate: 1.15,
    targetPref: 'any', color: 0xea580c, scale: 1.25, chargeBonus: 1.75,
    desc: 'Blazing bronze war chariot. Deals 1.75x impact on first strike.'
  },
  gajaraja: {
    id: 'gajaraja', name: 'Gajaraja', role: 'Siege Elephant', icon: '🐘',
    karma: 6, type: 'troop', lane: 'ground', count: 1,
    hp: 1550, dmg: 145, speed: 1.45, range: 1.8, atkRate: 1.5,
    targetPref: 'buildings', color: 0x64748b, scale: 1.55,
    desc: 'Armored war elephant. Ignores troops and crushes Towers.'
  },
  garuda_striker: {
    id: 'garuda_striker', name: 'Garuda Rider', role: 'Sky Striker', icon: '🦅',
    karma: 4, type: 'troop', lane: 'air', count: 1,
    hp: 420, dmg: 105, speed: 3.1, range: 2.2, atkRate: 0.95,
    targetPref: 'any', color: 0xfacc15, scale: 1.0,
    desc: 'Soars over the river and bridges to strike backlines.'
  },
  agni_astra: {
    id: 'agni_astra', name: 'Agni Astra', role: 'Fire Meteor Spell', icon: '☄️',
    karma: 4, type: 'spell', radius: 4.2, dmg: 340, color: 0xef4444,
    desc: 'Cast anywhere! Calls down a celestial fire meteor (AoE).'
  },
  surya_chakra: {
    id: 'surya_chakra', name: 'Surya Chakra', role: 'Solar Disc Spell', icon: '☸️',
    karma: 3, type: 'spell', radius: 3.2, dmg: 210, color: 0xfbbf24,
    desc: 'Cast anywhere! Spinning solar disc slices enemy swarms.'
  },
  prana_totem: {
    id: 'prana_totem', name: 'Veda Totem', role: 'Healing Shrine', icon: '🪷',
    karma: 3, type: 'totem', radius: 4.6, hp: 380, healPerSec: 45, life: 14, color: 0x22c55e,
    desc: 'Sacred healing shrine that restores nearby allies over 14s.'
  }
};

export const DECK_ORDER = [
  'gada_yodha', 'dhanurdhar', 'ratha_chariot', 'gajaraja',
  'garuda_striker', 'agni_astra', 'surya_chakra', 'prana_totem'
];

export const DIFFICULTY_CFG = {
  casual:    { aiKarmaRate: 0.78, aiInterval: 3.8 },
  commander: { aiKarmaRate: 1.00, aiInterval: 2.7 },
  maharathi: { aiKarmaRate: 1.24, aiInterval: 1.9 }
};
