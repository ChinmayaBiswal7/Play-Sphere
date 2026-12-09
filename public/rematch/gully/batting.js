import { DIRECTIONS, SHOTS, FIELD, DIFFICULTY } from './config.js';

/**
 * Gully Cricket 3D — Cricket 24 Style Analog Aiming & Instant Shot Timing Controller
 * Step 1: Continuously aim on the 360° Field Minimap Wheel (WASD/Arrows or Wheel Drag)
 * Step 2: Press the Shot Key/Button directly as the ball arrives:
 *         - Space / J / Left-Click  -> Ground Stroke (auto-picks Drive/Cut/Flick/Sweep for line & angle)
 *         - K / Right-Click         -> Lofted Slog / Six
 *         - L                       -> Defensive Block
 *         - H                       -> Helicopter / Pull Special
 */
export class BattingController {
  constructor(audio) {
    this.audio = audio;
    this.aimAngle = 0.0; // continuous radians: 0 = Straight, + = Off side, - = Leg side
    this.selectedDirId = 'STRAIGHT';
    this.selectedShotId = 'DRIVE';
    this.hasSwungThisBall = false;
  }

  resetForBall() {
    this.hasSwungThisBall = false;
  }

  setAimAngle(rad) {
    // Normalize [-PI, +PI]
    let a = rad;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    this.aimAngle = a;

    // Match closest named cricket sector label for HUD clarity
    let best = DIRECTIONS[0];
    let bestDiff = Infinity;
    for (const d of DIRECTIONS) {
      let diff = Math.abs(a - d.angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < bestDiff) {
        bestDiff = diff;
        best = d;
      }
    }
    this.selectedDirId = best.id;
  }

  getDirection() {
    return DIRECTIONS.find(d => d.id === this.selectedDirId) || DIRECTIONS[0];
  }

  getShot(overrideId = null) {
    const id = overrideId || this.selectedShotId;
    return SHOTS[id] || SHOTS.DRIVE;
  }

  /** Chooses most authentic Cricket ground stroke for aimed direction & ball length */
  resolveGroundStrokeId(ball) {
    const absA = Math.abs(this.aimAngle);
    if (ball.lengthType === 'SHORT' && absA > 0.65 && absA < 2.2) {
      return this.aimAngle > 0 ? 'CUT' : 'PULL';
    }
    if (this.aimAngle < -0.55 && this.aimAngle > -1.75 && ball.lengthType !== 'SHORT') {
      return Math.random() < 0.45 ? 'SWEEP' : 'FLICK';
    }
    return 'DRIVE';
  }

  /** Chooses special aggressive gully stroke (Pull vs short ball, Helicopter vs full/yorker) */
  resolveSpecialStrokeId(ball) {
    if (ball.lengthType === 'SHORT') return 'PULL';
    return 'HELICOPTER';
  }

  /** Maps ball position cleanly so live striker crease (ball.batsmanZ) sits at 84% (center of green 76%..92%) */
  getTimingProgress(ball) {
    if (ball.phase !== 'DELIVERED') return 0.04;
    const hitZ = ball.batsmanZ !== undefined ? ball.batsmanZ : FIELD.BATSMAN_Z;
    const totalToCrease = Math.max(4.0, FIELD.BOWLER_Z - hitZ);
    const covered = FIELD.BOWLER_Z - ball.z;
    return THREE.MathUtils.clamp((covered / totalToCrease) * 0.84, 0.02, 0.99);
  }

  /** Execute swing directly with chosen shot type (`GROUND` | `LOFT` | `DEFENSIVE` | `SPECIAL` or explicit SHOTS key) */
  executeSwing(ball, batsmanChar, difficultyKey = 'pro', strokeCommand = null) {
    if (this.hasSwungThisBall || ball.phase !== 'DELIVERED') return null;
    this.hasSwungThisBall = true;

    let resolvedId = strokeCommand || this.selectedShotId;
    if (resolvedId === 'GROUND') resolvedId = this.resolveGroundStrokeId(ball);
    else if (resolvedId === 'SPECIAL') resolvedId = this.resolveSpecialStrokeId(ball);

    const shot = this.getShot(resolvedId);
    this.selectedShotId = shot.id;
    const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.pro;

    batsmanChar.setPose(shot.anim);

    const hitZ = ball.batsmanZ !== undefined ? ball.batsmanZ : FIELD.BATSMAN_Z;
    const distFromCrease = ball.z - hitZ;
    const absErr = Math.abs(distFromCrease);
    const latErr = Math.abs(ball.x - ball.batsmanX);

    let timingLabel = 'MISS!';
    let qualityMul = 0;
    if (absErr <= diff.timingWindow * 4.5) {
      timingLabel = 'PERFECT TIMING!';
      qualityMul = 1.06;
    } else if (absErr <= diff.timingWindow * 9.5) {
      timingLabel = distFromCrease > 0 ? 'GOOD (EARLY)' : 'GOOD (LATE)';
      qualityMul = 0.82;
    } else if (absErr <= diff.timingWindow * 14.5) {
      timingLabel = distFromCrease > 0 ? 'EARLY EDGE!' : 'LATE EDGE!';
      qualityMul = 0.45;
    } else {
      return { hit: false, label: distFromCrease > 0 ? 'WAY TOO EARLY!' : 'TOO LATE!' };
    }

    if (latErr > 0.78 && shot.id !== 'CUT' && shot.id !== 'SWEEP') {
      return { hit: false, label: 'SWUNG & MISSED!' };
    }

    const lengthOk = shot.idealLength.includes(ball.lengthType);
    const matchupMul = lengthOk ? 1.08 : 0.66;

    if (qualityMul < 0.5 || (!lengthOk && Math.random() < shot.risk * 0.78)) {
      this.audio.batHit('EDGE');
      const edgeAngle = (Math.random() > 0.5 ? 1 : -1) * (1.85 + Math.random() * 0.65);
      const edgeSpeed = 7.5 + Math.random() * 4.2;
      ball.phase = 'HIT_IN_PLAY';
      ball.bounces = 0;
      ball.wallTouched = false;
      ball.vx = Math.sin(edgeAngle) * edgeSpeed;
      ball.vz = Math.cos(edgeAngle) * edgeSpeed;
      ball.vy = 2.6 + Math.random() * 2.4;
      return { hit: true, edge: true, shotLabel: shot.label, label: lengthOk ? timingLabel : 'MISTIMED EDGE!' };
    }

    this.audio.batHit(timingLabel.startsWith('PERFECT') ? 'PERFECT' : 'GOOD');

    const basePower = 18.8 * shot.power * qualityMul * matchupMul;
    const spread = (Math.random() - 0.5) * (qualityMul > 0.9 ? 0.08 : 0.22);
    const finalAngle = this.aimAngle + spread;

    ball.phase = 'HIT_IN_PLAY';
    ball.bounces = 0;
    ball.wallTouched = false;
    ball.vx = Math.sin(finalAngle) * basePower;
    ball.vz = Math.cos(finalAngle) * basePower;
    ball.vy = Math.max(1.05, shot.loft * basePower * 0.62);

    const feedback = !lengthOk ? `${timingLabel} (${shot.label})` : `${timingLabel} • ${shot.label.toUpperCase()}`;
    return { hit: true, edge: false, shotLabel: shot.label, label: feedback };
  }
}
