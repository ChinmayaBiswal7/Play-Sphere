/**
 * Adhya 03 — Bhishma Parva: Kurukshetra Battlefield & The Bhagavad Gita
 * Dynamically weaves authentic verses from Kaggle `bhagavad_gita_verses.json`!
 */
export const ADHYA_03 = {
  id: 'adhya_03',
  parvaNum: 6,
  title: 'Adhya 3: Kurukshetra & Bhagavad Gita',
  parvaName: 'Bhishma Parva',
  subtitle: 'Receive Shri Krishna’s Bhagavad Gita wisdom on the sacred battlefield and face Bhishma Pitamaha.',
  spawn: { x: 0, z: 132 },
  npcs: [
    {
      id: 'krishna_gita', warriorName: 'Krishna', x: -3, z: 144,
      useGitaDataset: true,
      greeting: 'Arise, Partha! Lift your Gandiva — listen to the eternal song of Dharma (Bhagavad Gita).',
      choices: [
        { text: 'O Keshava, my delusion is gone! I shall fight for Dharma! (+25 Dharma)', dharma: 25, rewardQuest: 'q3_gita' }
      ]
    }
  ],
  enemies: [
    { id: 'kaurava_1', warriorName: 'Duryodhana', x: 6, z: 172, hp: 1150, dmg: 90, rewardXp: 250 },
    { id: 'bhishma_boss', warriorName: 'Bhishma', x: 0, z: 180, hp: 1650, dmg: 115, rewardXp: 500 }
  ],
  quests: [
    { id: 'q3_gita',   title: 'Receive the Bhagavad Gita from Shri Krishna (0, 144)', xp: 200 },
    { id: 'q3_duel',   title: 'Break Duryodhana’s Vanguard at Kurukshetra', targetEnemy: 'kaurava_1', xp: 250 },
    { id: 'q3_bhishma',title: 'Challenge Grandsire Bhishma in the Chakravyuh', targetEnemy: 'bhishma_boss', xp: 500 }
  ],
  rewardAstra: 'brahmastra',
  nextAdhya: null
};
