/**
 * Mahabharata 3D — AAA Local Save System (Multi-Slot localStorage + Auto-Save + JSON Export/Import)
 */
const SAVE_PREFIX = 'mahabharata_aaa_slot_';

export class SaveManager {
  constructor() {
    this.activeSlot = 1;
    this.data = this._defaultSave(1);
  }

  _defaultSave(slot) {
    return {
      slot,
      version: 1,
      updatedAt: new Date().toISOString(),
      heroId: 'arjuna',
      heroName: 'Arjuna',
      level: 1,
      xp: 0,
      dharma: 50,
      hp: 1400,
      maxHp: 1400,
      prana: 100,
      maxPrana: 100,
      activeAdhya: 'adhya_01',
      completedAdhyas: [],
      completedQuests: [],
      unlockedAstras: ['agni_astra', 'prana_heal'],
      gitaCollected: 0,
      pos: { x: 0, y: 0, z: 22, yaw: Math.PI }
    };
  }

  listSlots() {
    return [1, 2, 3].map(slot => {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + slot);
        if (!raw) return { slot, empty: true };
        const parsed = JSON.parse(raw);
        return { slot, empty: false, ...parsed };
      } catch (e) {
        return { slot, empty: true };
      }
    });
  }

  loadSlot(slot = 1) {
    this.activeSlot = slot;
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slot);
      if (raw) {
        this.data = { ...this._defaultSave(slot), ...JSON.parse(raw) };
        return this.data;
      }
    } catch (e) {}
    this.data = this._defaultSave(slot);
    this.saveNow();
    return this.data;
  }

  saveNow(patch = null) {
    if (patch) Object.assign(this.data, patch);
    this.data.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(SAVE_PREFIX + this.activeSlot, JSON.stringify(this.data));
    } catch (e) {
      console.warn('[SaveManager] localStorage write failed:', e);
    }
    return this.data;
  }

  deleteSlot(slot) {
    try { localStorage.removeItem(SAVE_PREFIX + slot); } catch (e) {}
  }

  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }
}
