/**
 * Adhya 02 — Sabha Parva: Maya Sabha of Indraprastha & The Dice Conspiracy
 */
export const ADHYA_02 = {
  id: 'adhya_02',
  parvaNum: 2,
  title: 'Adhya 2: Maya Sabha & Destiny',
  parvaName: 'Sabha Parva',
  subtitle: 'Explore gleaming Indraprastha, counsel Draupadi & Yudhishthira, and thwart Shakuni’s Sabha.',
  spawn: { x: 150, z: -84 },
  npcs: [
    {
      id: 'yudhishthira_2', warriorName: 'Yudhishthira', x: 146, z: -96,
      greeting: 'Maya Danava has crafted this wondrous Indraprastha Sabha. Yet word arrives of a fateful invitation from Hastinapura.',
      choices: [
        { text: 'Stand firm in Dharma, eldest brother. We are ready. (+12 Dharma)', dharma: 12, rewardQuest: 'q2_sabha' }
      ]
    },
    {
      id: 'draupadi_2', warriorName: 'Draupadi', x: 154, z: -96,
      greeting: 'Do not trust Shakuni’s dice! Prepare your Astras and defend our honor at Hastinapura.',
      choices: [
        { text: 'I swear no dishonor shall touch Indraprastha! (+10 Dharma)', dharma: 10, rewardQuest: 'q2_draupadi' }
      ]
    }
  ],
  enemies: [
    { id: 'shakuni_guard1', warriorName: 'Dushasana', x: 4, z: 6, hp: 950, dmg: 75, rewardXp: 200 },
    { id: 'shakuni_boss',   warriorName: 'Shakuni',   x: -4, z: 6, hp: 1100, dmg: 85, rewardXp: 300 }
  ],
  quests: [
    { id: 'q2_sabha',    title: 'Speak with Yudhishthira at Indraprastha (150, -105)', xp: 100 },
    { id: 'q2_draupadi', title: 'Heed Draupadi’s Warning at Maya Sabha', xp: 100 },
    { id: 'q2_defeat',   title: 'Defeat Dushasana & Shakuni back in Hastinapura (0, 0)', targetEnemy: 'shakuni_boss', xp: 300 }
  ],
  rewardAstra: 'brahmastra',
  nextAdhya: 'adhya_03'
};
