import * as THREE from 'three';

export function createAvatar() {
  const character = new THREE.Group();

  // Character materials
  const skin = new THREE.MeshStandardMaterial({
    color: 0xdba477,
  });

  const jacket = new THREE.MeshStandardMaterial({
    color: 0xffb800,
    roughness: 0.7,
  });

  const trousers = new THREE.MeshStandardMaterial({
    color: 0x253858,
  });

  const shoes = new THREE.MeshStandardMaterial({
    color: 0x172033,
  });

  const hair = new THREE.MeshStandardMaterial({
    color: 0x291b16,
  });

  const black = new THREE.MeshStandardMaterial({
    color: 0x111111,
  });

  const bagMaterial = new THREE.MeshStandardMaterial({
    color: 0x334155,
  });

  // Reusable body part creator
  function createPart(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number
  ) {
    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  // Upper body
  const upperBody = new THREE.Group();

  character.add(upperBody);

  // Winter jacket
  const body = createPart(
    new THREE.CapsuleGeometry(0.27, 0.38, 8, 16),
    jacket,
    0,
    1.15,
    0
  );

  body.scale.z = 0.78;

  upperBody.add(body);

  // Jacket zipper
  const zipper = createPart(
    new THREE.BoxGeometry(0.025, 0.55, 0.025),
    shoes,
    0,
    1.15,
    0.21
  );

  upperBody.add(zipper);

  // Head
  const head = createPart(
    new THREE.SphereGeometry(0.205, 32, 32),
    skin,
    0,
    1.72,
    0
  );

  head.scale.y = 1.08;

  upperBody.add(head);

  // Hair
  const hairMesh = createPart(
    new THREE.SphereGeometry(0.215, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    hair,
    0,
    1.77,
    0
  );

  upperBody.add(hairMesh);

  // Eyes
  for (const side of [-1, 1]) {
    const eye = createPart(
      new THREE.SphereGeometry(0.019, 12, 12),
      black,
      side * 0.072,
      1.73,
      0.19
    );

    upperBody.add(eye);
  }

  // Nose
  const nose = createPart(
    new THREE.SphereGeometry(0.027, 12, 12),
    skin,
    0,
    1.68,
    0.202
  );

  upperBody.add(nose);

  // Winter cap
  const cap = createPart(
    new THREE.SphereGeometry(0.225, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    trousers,
    0,
    1.81,
    0
  );

  upperBody.add(cap);

  // Cap border
  const capBorder = createPart(
    new THREE.CylinderGeometry(0.23, 0.23, 0.065, 24),
    trousers,
    0,
    1.82,
    0
  );

  upperBody.add(capBorder);

  // Backpack
  const backpack = createPart(
    new THREE.BoxGeometry(0.38, 0.48, 0.17),
    bagMaterial,
    0,
    1.19,
    -0.24
  );

  upperBody.add(backpack);

  // Create arms
  function createArm(side: number) {
    const arm = new THREE.Group();

    arm.position.set(side * 0.3, 1.405, 0);

    const sleeve = createPart(
      new THREE.CapsuleGeometry(0.088, 0.34, 8, 16),
      jacket,
      0,
      -0.2,
      0
    );

    const hand = createPart(
      new THREE.SphereGeometry(0.082, 16, 16),
      skin,
      0,
      -0.49,
      0
    );

    arm.add(sleeve);
    arm.add(hand);

    upperBody.add(arm);

    return arm;
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // Create legs
  function createLeg(side: number) {
    const leg = new THREE.Group();

    leg.position.set(side * 0.125, 0.85, 0);

    const thigh = createPart(
      new THREE.CapsuleGeometry(0.107, 0.22, 8, 16),
      trousers,
      0,
      -0.18,
      0
    );

    leg.add(thigh);

    const knee = new THREE.Group();

    knee.position.set(0, -0.38, 0);

    const lowerLeg = createPart(
      new THREE.CapsuleGeometry(0.092, 0.21, 8, 16),
      trousers,
      0,
      -0.16,
      0
    );

    const shoe = createPart(
      new THREE.BoxGeometry(0.2, 0.14, 0.32),
      shoes,
      0,
      -0.4,
      0.055
    );

    knee.add(lowerLeg);
    knee.add(shoe);

    leg.add(knee);
    character.add(leg);

    return { leg, knee };
  }

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  // Animation variables
  let animationTime = 0;
  let movement = 0;
  let breathingTime = 0;

  function animate(delta: number, speed: number) {
    const walking = speed > 0.25;
    const running = speed > 2.5;

    const targetMovement = walking ? 1 : 0;

    movement += (targetMovement - movement) * (1 - Math.exp(-10 * delta));

    breathingTime += delta;

    animationTime += delta * (running ? 12 : 7);

    const swing = Math.sin(animationTime) * movement;

    const legAngle = running ? 0.85 : 0.48;
    const armAngle = running ? 0.9 : 0.55;

    // Walking and running
    leftLeg.leg.rotation.x = swing * legAngle;

    rightLeg.leg.rotation.x = -swing * legAngle;

    // Knee bending
    leftLeg.knee.rotation.x = Math.max(0, -swing) * (running ? 1.1 : 0.5);

    rightLeg.knee.rotation.x = Math.max(0, swing) * (running ? 1.1 : 0.5);

    // Natural arm movement
    leftArm.rotation.x = -swing * armAngle;

    rightArm.rotation.x = swing * armAngle;

    // Breathing animation
    const breathing = Math.sin(breathingTime * 2) * 0.012;

    // Body movement
    upperBody.position.y =
      breathing + Math.abs(swing) * (running ? 0.065 : 0.03);

    upperBody.rotation.x = movement * (running ? 0.18 : 0.04);

    // Slight arm separation
    leftArm.rotation.z = -0.1;
    rightArm.rotation.z = 0.1;
  }

  function dispose() {
    const materials = new Set<THREE.Material>();

    character.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();

        const list = Array.isArray(object.material)
          ? object.material
          : [object.material];

        list.forEach((material) => {
          materials.add(material);
        });
      }
    });

    materials.forEach((material) => {
      material.dispose();
    });
  }

  return {
    character,
    animate,
    dispose,
  };
}
