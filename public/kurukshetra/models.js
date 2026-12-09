/**
 * Kurukshetra: Astra Clash 3D — 3D Unit Meshes (Warriors, Archers, Ratha Chariot, Gajaraja Elephant, Garuda, Totem)
 */
export function buildUnitMesh(cardId, isPlayer) {
  const root = new THREE.Group();
  const teamHex = isPlayer ? 0x2563eb : 0xdc2626;
  const trimHex = isPlayer ? 0xfacc15 : 0xfb923c;
  const teamMat = new THREE.MeshStandardMaterial({ color: teamHex, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: trimHex, metalness: 0.6, roughness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  if (cardId === 'gajaraja') {
    // Armored War Elephant with golden tusks & top howdah!
    const hideMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.95), hideMat);
    body.position.y = 1.05; body.castShadow = true; root.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), hideMat);
    head.position.set(0, 1.35, 1.05); head.castShadow = true; root.add(head);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.95, 8), hideMat);
    trunk.position.set(0, 0.95, 1.52); trunk.rotation.x = 0.35; root.add(trunk);
    [-0.25, 0.25].forEach(tx => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
      tusk.rotation.x = Math.PI * 0.42; tusk.position.set(tx, 1.1, 1.45); root.add(tusk);
    });
    const howdah = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 1.05), teamMat);
    howdah.position.set(0, 1.92, -0.05); root.add(howdah);
    [[-0.48, -0.68], [0.48, -0.68], [-0.48, 0.68], [0.48, 0.68]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.72, 10), hideMat);
      leg.position.set(lx, 0.36, lz); root.add(leg);
    });
  } else if (cardId === 'ratha_chariot') {
    // Bronze-wheeled Vedic War Chariot + Horse + Driver!
    const horseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    const horse = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 1.15), horseMat);
    horse.position.set(0, 0.62, 0.95); horse.castShadow = true; root.add(horse);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.05), woodMat);
    deck.position.set(0, 0.58, -0.25); deck.castShadow = true; root.add(deck);
    [-0.64, 0.64].forEach(wx => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), goldMat);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, 0.42, -0.25); root.add(wheel);
    });
    const warrior = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 10), teamMat);
    warrior.position.set(0, 1.2, -0.25); root.add(warrior);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), goldMat);
    helm.position.set(0, 1.75, -0.25); root.add(helm);
  } else if (cardId === 'garuda_striker') {
    // Winged Celestial Sky Warrior hovering above river!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.75, 10), teamMat);
    torso.position.y = 2.65; torso.castShadow = true; root.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), goldMat);
    head.position.y = 3.15; root.add(head);
    [-1, 1].forEach(side => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.42), goldMat);
      wing.position.set(side * 0.55, 2.85, -0.08);
      wing.rotation.z = side * 0.22;
      root.add(wing);
    });
  } else if (cardId === 'prana_totem') {
    // Glowing Sacred Healing Lotus Totem
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.45, 12), woodMat);
    base.position.y = 0.22; root.add(base);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 1.3, 12), goldMat);
    pillar.position.y = 1.05; root.add(pillar);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.7 }));
    orb.position.y = 1.95; root.add(orb);
  } else {
    // Articulated Vedic Warrior / Archer (Gada Yodha or Dhanurdhar)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.72, 12), teamMat);
    torso.position.y = 0.92; torso.castShadow = true; root.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), skinMat);
    head.position.y = 1.45; head.castShadow = true; root.add(head);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.30, 10), goldMat);
    crown.position.y = 1.70; root.add(crown);
    [-0.12, 0.12].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 8), woodMat);
      leg.position.set(lx, 0.28, 0); root.add(leg);
    });
    if (cardId === 'gada_yodha') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), woodMat);
      handle.position.set(0.32, 0.95, 0.28); handle.rotation.x = 0.6; root.add(handle);
      const maceBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), goldMat);
      maceBall.position.set(0.32, 1.22, 0.55); root.add(maceBall);
    } else {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 14, Math.PI), goldMat);
      bow.rotation.y = Math.PI / 2; bow.position.set(0.22, 1.05, 0.28); root.add(bow);
    }
  }

  // Team ground ring + miniature HP bar sprite plane
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.58, 22),
    new THREE.MeshBasicMaterial({ color: teamHex, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.14), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
  hpBg.position.y = cardId === 'gajaraja' ? 2.55 : (cardId === 'garuda_striker' ? 3.55 : 2.1);
  root.add(hpBg);

  const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.10), new THREE.MeshBasicMaterial({ color: isPlayer ? 0x4ade80 : 0xef4444, side: THREE.DoubleSide }));
  hpFill.position.set(0, hpBg.position.y, 0.02);
  root.add(hpFill);

  return { root, hpFill };
}
