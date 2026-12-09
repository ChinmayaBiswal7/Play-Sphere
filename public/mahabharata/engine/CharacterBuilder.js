/**
 * Mahabharata 3D — Anatomical Mythic Hero & Warrior 3D Model Builder
 * Builds distinct armored characters from Kaggle warriors.json attributes
 */
export function buildMythicCharacter(warrior = {}, opts = {}) {
  const root = new THREE.Group();
  const alleg = (warrior.allegiance || '').toLowerCase();
  const nameL = (warrior.name || '').toLowerCase();

  let armorHex = 0x2563eb; // Pandava Blue
  let capeHex  = 0xf59e0b; // Saffron Gold
  let skinHex  = 0xc68642;

  if (nameL.includes('krishna')) {
    armorHex = 0xfacc15; capeHex = 0x0284c7; skinHex = 0x3b82f6; // Divine Shyama/Peacock
  } else if (alleg.includes('kaurava') || nameL.includes('shakuni') || nameL.includes('duryodhana') || nameL.includes('purochana')) {
    armorHex = 0x991b1b; capeHex = 0x1e293b;
  } else if (nameL.includes('bhishma') || nameL.includes('drona') || nameL.includes('vidura')) {
    armorHex = 0xf8fafc; capeHex = 0xd97706;
  } else if (nameL.includes('draupadi') || nameL.includes('kunti')) {
    armorHex = 0xdb2777; capeHex = 0xfde047;
  }

  if (opts.overrideArmor) armorHex = opts.overrideArmor;
  const scale = opts.scale || (nameL.includes('bhima') || nameL.includes('duryodhana') ? 1.14 : 1.0);

  const skinMat  = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const armorMat = new THREE.MeshStandardMaterial({ color: armorHex, metalness: 0.35, roughness: 0.45 });
  const goldMat  = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 });
  const capeMat  = new THREE.MeshStandardMaterial({ color: capeHex, roughness: 0.78, side: THREE.DoubleSide });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const hips = new THREE.Group();
  hips.position.y = 0.92 * scale;
  root.add(hips);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.22 * scale, 0.30 * scale, 14), armorMat);
  waist.castShadow = true;
  hips.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.18 * scale, 0.48 * scale, 14), armorMat);
  chest.position.y = 0.34 * scale;
  chest.scale.set(1.1, 1, 0.78);
  chest.castShadow = true;
  hips.add(chest);

  // Golden Chest Kavach & Angavastra Cape
  const kavach = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * scale, 0.20 * scale, 0.24 * scale, 12), goldMat);
  kavach.position.y = 0.42 * scale;
  kavach.scale.set(1.12, 1, 0.80);
  hips.add(kavach);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.54 * scale, 0.98 * scale), capeMat);
  cape.position.set(0, 0.12 * scale, -0.22 * scale);
  cape.rotation.x = 0.14;
  hips.add(cape);

  // Head & Ornate Crown (Mukuta)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15 * scale, 16, 14), skinMat);
  head.position.y = 0.76 * scale;
  head.scale.set(0.9, 1.08, 0.95);
  head.castShadow = true;
  hips.add(head);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.28 * scale, 10), goldMat);
  crown.position.y = 0.98 * scale;
  hips.add(crown);

  // Limbs
  const buildArm = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.28 * scale, 0.50 * scale, 0);
    hips.add(p);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * scale, 0.05 * scale, 0.56 * scale, 10), skinMat);
    arm.position.y = -0.26 * scale;
    arm.castShadow = true;
    p.add(arm);
    return p;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const buildLeg = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.11 * scale, -0.10 * scale, 0);
    hips.add(p);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.06 * scale, 0.76 * scale, 10), darkMat);
    leg.position.y = -0.38 * scale;
    leg.castShadow = true;
    p.add(leg);
    return p;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Equip Weapon based on Kaggle dataset `weaponType`!
  const wType = warrior.weaponType || 'bow';
  if (wType === 'bow') {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.45 * scale, 0.032 * scale, 8, 16, Math.PI), goldMat);
    bow.rotation.y = Math.PI / 2;
    bow.position.set(0, -0.45 * scale, 0.22 * scale);
    leftArm.add(bow);
  } else if (wType === 'mace') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * scale, 0.035 * scale, 0.85 * scale, 8), darkMat);
    shaft.position.set(0, -0.45 * scale, 0.25 * scale);
    shaft.rotation.x = Math.PI / 3;
    rightArm.add(shaft);
    const maceHead = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scale, 12, 10), goldMat);
    maceHead.position.set(0, -0.68 * scale, 0.62 * scale);
    rightArm.add(maceHead);
  } else {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.78 * scale, 0.10 * scale), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
    blade.position.set(0, -0.58 * scale, 0.28 * scale);
    blade.rotation.x = Math.PI / 3;
    rightArm.add(blade);
  }

  return { root, hips, leftArm, rightArm, leftLeg, rightLeg };
}
