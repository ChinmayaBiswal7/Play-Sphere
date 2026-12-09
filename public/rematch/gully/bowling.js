import { FIELD, DELIVERIES, DIFFICULTY } from './config.js';

/**
 * Gully Cricket 3D — Deterministic Bowler State Machine & Delivery Physics Builder
 * Guarantees EVERY AI and User delivery runs smoothly (READY -> RUNUP -> RELEASE -> DONE),
 * randomizes realistic lines/lengths, and builds gravity-aware parabolic trajectories.
 */
export class BowlingController {
  constructor() {
    this.state = 'IDLE'; // 'IDLE' | 'RUNUP' | 'RELEASE_FOLLOW'
    this.runupZ = FIELD.BOWLER_RUNUP_Z;
    this.selectedDeliveryId = 'FAST';
    this.pitchTargetX = 0.08;
    this.pitchTargetZ = -4.2;
    this.releaseTimer = 0;
    this.pendingAcc = 1.0;
    this.isNoBall = false;
  }

  startRunup(deliveryId, targetX, targetZ, accuracy = 1.0, isNoBall = false) {
    this.selectedDeliveryId = deliveryId || 'FAST';
    this.pitchTargetX = targetX;
    this.pitchTargetZ = targetZ;
    this.pendingAcc = accuracy;
    this.isNoBall = isNoBall;
    this.runupZ = FIELD.BOWLER_RUNUP_Z;
    this.state = 'RUNUP';
  }

  /** Picks realistic AI line, length, and delivery type for AI bowling innings */
  startAIRunup(difficultyKey = 'pro') {
    const keys = Object.keys(DELIVERIES);
    const pickKey = keys[Math.floor(Math.random() * keys.length)];
    const del = DELIVERIES[pickKey];

    // Randomize line: off stump (-0.28..0), middle (0), leg (+0.15..+0.35), occasional wide (4% chance)
    let tx = (Math.random() - 0.45) * 0.65;
    if (Math.random() < 0.045) tx = (Math.random() > 0.5 ? 1 : -1) * 1.15; // Wide line!

    const tz = THREE.MathUtils.clamp(del.defaultLenZ + (Math.random() - 0.5) * 1.6, -7.8, -1.2);
    const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.pro;
    this.startRunup(pickKey, tx, tz, diff.aiBowlAcc, Math.random() < 0.02);
    return del;
  }

  step(dt, bowlerChar, ball, onReleaseCallback) {
    if (this.state === 'RUNUP') {
      this.runupZ -= dt * 5.8;
      bowlerChar.root.position.set(0.32, 0, this.runupZ);
      bowlerChar.root.rotation.y = Math.PI;
      bowlerChar.setPose('BOWL_RUNUP');

      // Ball stays in bowler's right hand during run-up!
      ball.x = 0.14;
      ball.y = 1.15;
      ball.z = this.runupZ - 0.25;

      if (this.runupZ <= FIELD.BOWLER_Z + (this.isNoBall ? -0.4 : 0.1)) {
        this.state = 'RELEASE_FOLLOW';
        this.releaseTimer = 0.42;
        bowlerChar.setPose('BOWL_RELEASE');
        this._launchBall(ball);
        if (onReleaseCallback) onReleaseCallback();
      }
    } else if (this.state === 'RELEASE_FOLLOW') {
      this.releaseTimer -= dt;
      this.runupZ -= dt * 2.2;
      bowlerChar.root.position.set(0.32, 0, Math.max(FIELD.BOWLER_Z - 1.2, this.runupZ));
      if (this.releaseTimer <= 0) {
        this.state = 'IDLE';
      }
    }
  }

  _launchBall(ball) {
    const del = DELIVERIES[this.selectedDeliveryId] || DELIVERIES.FAST;
    const gravity = -17.5;

    // Slight inaccuracy spread based on bowler meter accuracy
    const spreadX = (1 - this.pendingAcc) * (Math.random() - 0.5) * 1.1;
    const tx = THREE.MathUtils.clamp(this.pitchTargetX + spreadX, -1.45, 1.45);
    const tz = THREE.MathUtils.clamp(this.pitchTargetZ, -7.9, -1.0);

    const startX = 0.24;
    const startY = 1.92; // Overhead release height
    const startZ = FIELD.BOWLER_Z;

    // Solve exact parabolic flight time & initial velocity to bounce cleanly at (tx, 0.09, tz)
    const distZ = startZ - tz;
    const flightTime = Math.max(0.28, distZ / del.speed);

    // Account for horizontal pre-bounce swing when targeting (tx)
    ball.phase = 'DELIVERED';
    ball.bounces = 0;
    ball.wallTouched = false;
    ball.lbwTriggered = false;
    ball.checkLBW = (Math.abs(tx) < 0.25);
    ball.swing = del.swing;
    ball.spin  = del.spin;
    ball.bounceMul = del.bounceMul;
    ball.isWide = Math.abs(tx) > 0.92;
    ball.isNoBall = this.isNoBall;
    ball.lengthType = tz <= -6.2 ? 'FULL' : (tz <= -3.3 ? 'GOOD' : 'SHORT');

    ball.x = startX;
    ball.y = startY;
    ball.z = startZ;
    ball.vx = (tx - startX) / flightTime - 0.5 * ball.swing * flightTime;
    ball.vz = -del.speed;
    ball.vy = (0.09 - startY - 0.5 * gravity * flightTime * flightTime) / flightTime;
  }
}
