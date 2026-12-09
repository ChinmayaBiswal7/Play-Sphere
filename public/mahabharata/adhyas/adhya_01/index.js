/**
 * Adhya 01 — Adi Parva: Dawn of Hastinapura & The Lakshagriha Plot
 */
export const ADHYA_01 = {
  id: 'adhya_01',
  parvaNum: 1,
  title: 'Adhya 1: Dawn of Hastinapura',
  parvaName: 'Adi Parva',
  subtitle: 'Gurukul trials, Bhishma’s counsel, and Purochana’s Lac Palace trap at Varanavata.',
  spawn: { x: 0, z: 22 },
  npcs: [
    {
      id: 'bhishma_1', warriorName: 'Bhishma', x: -4, z: 8,
      greeting: 'Hail, Prince! Before Hastinapura’s crown is tested, prove your mastery of Dharma and arms.',
      choices: [
        { text: 'I vow to uphold truth and protect the innocent. (+10 Dharma)', dharma: 10, rewardQuest: 'q1_counsel' },
        { text: 'Show me the toughest trial in the arena! (+5 Dharma)', dharma: 5, rewardQuest: 'q1_counsel' }
      ]
    },
    {
      id: 'vidura_1', warriorName: 'Vidura', x: 5, z: 10,
      greeting: 'Speak softly, Prince. Duryodhana and Purochana have built a palace of inflammable lac at Varanavata!',
      choices: [
        { text: 'I will ride to Varanavata (-140, -110) and confront Purochana!', dharma: 10, rewardQuest: 'q1_vidura' }
      ]
    }
  ],
  enemies: [
    { id: 'duryodhana_trial', warriorName: 'Duryodhana', x: 0, z: -2, hp: 750, dmg: 55, rewardXp: 150 },
    { id: 'purochana_boss', warriorName: 'Purochana', x: -140, z: -102, hp: 900, dmg: 70, rewardXp: 250 }
  ],
  quests: [
    { id: 'q1_counsel', title: 'Seek Bhishma’s Counsel in Hastinapura (E to Talk)', xp: 80 },
    { id: 'q1_trial',   title: 'Defeat Duryodhana in the Royal Sparring Arena', targetEnemy: 'duryodhana_trial', xp: 150 },
    { id: 'q1_vidura',  title: 'Uncover the Lakshagriha Plot with Vidura', xp: 90 },
    { id: 'q1_escape',  title: 'Confront Purochana at Varanavata Forest (-140, -110)', targetEnemy: 'purochana_boss', xp: 250 }
  ],
  rewardAstra: 'varuna_wave',
  nextAdhya: 'adhya_02'
};
