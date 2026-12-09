/**
 * Gully Cricket 3D — Tunable Match, Pitch, Shot, Delivery & Rule Configuration
 */
export const FIELD = {
  PITCH_LENGTH: 16.0,         // Authentic short gully pitch (16m)
  BATSMAN_Z: -8.0,            // Striker popping crease Z
  STUMPS_BAT_Z: -8.9,         // Striker brick/wooden stumps Z
  BOWLER_Z: 8.0,              // Bowler popping crease Z
  BOWLER_RUNUP_Z: 14.5,       // Bowler start of run-up Z
  STUMPS_BOWL_Z: 8.7,         // Non-striker stumps Z
  LANE_HALF_X: 6.8,           // Distance from center pitch to left/right house walls
  WALL_HEIGHT: 2.35,          // Compound boundary wall height (above bounce = 4, fly over = 6/out)
  STRAIGHT_BOUNDARY_Z: 21.5,  // Straight end boundary behind bowler
  BEHIND_BOUNDARY_Z: -14.0    // Behind wicketkeeper wall
};

// Shot directions (angle in radians where 0 = straight down pitch toward +Z bowler)
export const DIRECTIONS = [
  { id: 'STRAIGHT',   label: 'Straight',   angle: 0.0,   short: 'STR' },
  { id: 'COVER',      label: 'Cover',      angle: 0.55,  short: 'COV' },
  { id: 'POINT',      label: 'Point',      angle: 1.18,  short: 'PNT' },
  { id: 'THIRD_MAN',  label: 'Third Man',  angle: 2.15,  short: '3RD' },
  { id: 'FINE_LEG',   label: 'Fine Leg',   angle: -2.15, short: 'FIN' },
  { id: 'SQUARE_LEG', label: 'Square Leg', angle: -1.25, short: 'SQL' },
  { id: 'MIDWICKET',  label: 'Midwicket',  angle: -0.62, short: 'MID' },
  { id: 'LONG_ON',    label: 'Long On',    angle: -0.22, short: 'LON' }
];

// Shot types with matchup weights against ball length (FULL/GOOD/SHORT) and height/power profile
export const SHOTS = {
  DEFENSIVE:  { id: 'DEFENSIVE',  label: 'Defend',     power: 0.34, loft: 0.08, idealLength: ['FULL', 'GOOD'], risk: 0.05, anim: 'SHOT_DEFEND' },
  DRIVE:      { id: 'DRIVE',      label: 'Drive',      power: 0.78, loft: 0.14, idealLength: ['FULL', 'GOOD'], risk: 0.15, anim: 'SHOT_DRIVE' },
  PULL:       { id: 'PULL',       label: 'Pull',       power: 0.88, loft: 0.34, idealLength: ['SHORT', 'GOOD'], risk: 0.22, anim: 'SHOT_PULL' },
  CUT:        { id: 'CUT',        label: 'Cut',        power: 0.80, loft: 0.20, idealLength: ['SHORT', 'GOOD'], risk: 0.18, anim: 'SHOT_CUT' },
  SWEEP:      { id: 'SWEEP',      label: 'Sweep',      power: 0.76, loft: 0.24, idealLength: ['FULL', 'GOOD'], risk: 0.20, anim: 'SHOT_SWEEP' },
  LOFT:       { id: 'LOFT',       label: 'Loft / Slog',power: 1.00, loft: 0.62, idealLength: ['FULL', 'GOOD'], risk: 0.32, anim: 'SHOT_LOFT' },
  FLICK:      { id: 'FLICK',      label: 'Flick',      power: 0.74, loft: 0.22, idealLength: ['FULL', 'GOOD'], risk: 0.14, anim: 'SHOT_FLICK' },
  HELICOPTER: { id: 'HELICOPTER', label: 'Helicopter', power: 1.04, loft: 0.56, idealLength: ['FULL'],         risk: 0.28, anim: 'SHOT_HELICOPTER' }
};

// All 6 bowler delivery profiles (Realistic tennis-ball gully scaling)
export const DELIVERIES = {
  FAST:     { id: 'FAST',     label: 'Fast',       speed: 22.0, bounceMul: 0.68, swing: 0.3,  spin: 0.0,  defaultLenZ: -4.2 },
  MEDIUM:   { id: 'MEDIUM',   label: 'Medium',     speed: 17.5, bounceMul: 0.62, swing: 1.8,  spin: 0.0,  defaultLenZ: -4.5 },
  OFF_SPIN: { id: 'OFF_SPIN', label: 'Off-Spin',   speed: 13.5, bounceMul: 0.58, swing: 0.2,  spin: -2.8, defaultLenZ: -5.2 },
  LEG_SPIN: { id: 'LEG_SPIN', label: 'Leg-Spin',   speed: 13.2, bounceMul: 0.60, swing: -0.2, spin: 3.1,  defaultLenZ: -5.0 },
  YORKER:   { id: 'YORKER',   label: 'Yorker',     speed: 21.0, bounceMul: 0.42, swing: 0.8,  spin: 0.0,  defaultLenZ: -7.5 },
  BOUNCER:  { id: 'BOUNCER',  label: 'Bouncer',    speed: 20.5, bounceMul: 0.84, swing: 0.0,  spin: 0.0,  defaultLenZ: -1.8 },
  SLOWER:   { id: 'SLOWER',   label: 'Slower Ball',speed: 12.2, bounceMul: 0.64, swing: 1.2,  spin: 0.8,  defaultLenZ: -4.0 }
};

export const DIFFICULTY = {
  casual: { timingWindow: 0.30, aiBowlAcc: 0.78, aiBatSkill: 0.55, fielderSpd: 4.9 },
  pro:    { timingWindow: 0.22, aiBowlAcc: 0.90, aiBatSkill: 0.74, fielderSpd: 6.0 },
  legend: { timingWindow: 0.16, aiBowlAcc: 0.96, aiBatSkill: 0.88, fielderSpd: 7.0 }
};
