import * as THREE from 'three';
import {
  GEAR_MAP,
  SHIELD_MAP,
  SKIN_CATALOG,
  WEAPON_MAP,
} from '../game/catalog';
import { ZOMBIE_TIERS } from '../game/combat';
import type { ProceduralTextures } from './textures';
import type {
  CharacterAppearance,
  DaggerDefinition,
  PetDefinition,
  ShieldDefinition,
  SkinAnimationStyle,
  WeaponCategory,
  WeaponDefinition,
  ZombieSizeTier,
} from '../game/types';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Mesh;
  torsoMesh: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmMesh: THREE.Mesh;
  rightArmMesh: THREE.Mesh;
  leftLegMesh: THREE.Mesh;
  rightLegMesh: THREE.Mesh;
  hatGroup: THREE.Group;
  hairGroup: THREE.Group;
  scarfTailPivot: THREE.Group;
  scarfMidPivot: THREE.Group;
  leftEyeIrisMat: THREE.MeshStandardMaterial;
  rightEyeIrisMat: THREE.MeshStandardMaterial;
  helmGearGroup: THREE.Group;
  backGearGroup: THREE.Group;
  relicGearGroup: THREE.Group;
  gearWings: THREE.Object3D[];
  gearOrbs: THREE.Object3D[];
  daggerMount: THREE.Group;
  weaponCategory: WeaponCategory;
  shieldMount: THREE.Group;
  skinAuraGroup: THREE.Group;
  skinAuraStyle: SkinAnimationStyle;
  skinAuraItems: THREE.Object3D[];
  contactShadow: THREE.Mesh;
  walkCycle: number;
  prevGrounded: boolean;
  squashScaleY: number;
  slashTimer: number;
}

export function createPlayerRig(
  appearance: CharacterAppearance,
  shadowTexture: THREE.Texture,
  textures?: Pick<ProceduralTextures, 'metalBump'>,
): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const headMat = new THREE.MeshPhysicalMaterial({
    color: appearance.skinColor,
    roughness: 0.44,
    metalness: 0.08,
    clearcoat: 0.22,
    clearcoatRoughness: 0.35,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: appearance.shirtColor,
    roughness: 0.38,
    metalness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.22,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.018 } : {}),
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: appearance.pantsColor,
    roughness: 0.62,
    metalness: 0.18,
  });
  const trimSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    roughness: 0.22,
    metalness: 0.86,
    clearcoat: 0.55,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.025 } : {}),
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.3,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });

  // Sculpted Legs + Knee Guards + Armored Boots
  const legGeo = new THREE.BoxGeometry(0.42, 0.85, 0.44);
  legGeo.translate(0, -0.425, 0);
  const bootGeo = new THREE.BoxGeometry(0.48, 0.28, 0.52);
  const soleGeo = new THREE.BoxGeometry(0.5, 0.08, 0.54);
  const kneeGeo = new THREE.BoxGeometry(0.46, 0.18, 0.12);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.24, 0.85, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
  leftLegMesh.castShadow = true;
  const leftKnee = new THREE.Mesh(kneeGeo, trimSteelMat);
  leftKnee.position.set(0, -0.34, 0.22);
  const leftBoot = new THREE.Mesh(bootGeo, trimSteelMat);
  leftBoot.position.set(0, -0.7, 0.02);
  const leftSole = new THREE.Mesh(soleGeo, darkMat);
  leftSole.position.set(0, -0.82, 0.02);
  leftLegPivot.add(leftLegMesh, leftKnee, leftBoot, leftSole);
  bodyGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.24, 0.85, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rightLegMesh.castShadow = true;
  const rightKnee = new THREE.Mesh(kneeGeo, trimSteelMat);
  rightKnee.position.set(0, -0.34, 0.22);
  const rightBoot = new THREE.Mesh(bootGeo, trimSteelMat);
  rightBoot.position.set(0, -0.7, 0.02);
  const rightSole = new THREE.Mesh(soleGeo, darkMat);
  rightSole.position.set(0, -0.82, 0.02);
  rightLegPivot.add(rightLegMesh, rightKnee, rightBoot, rightSole);
  bodyGroup.add(rightLegPivot);

  // Sculpted Torso + Layered Cuirass + Aether Seam + Utility Belt & Pouches
  const torsoGeo = new THREE.BoxGeometry(0.96, 0.96, 0.54);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.position.set(0, 1.33, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  const chestBevel = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.48, 0.6),
    trimSteelMat,
  );
  chestBevel.position.set(0, 1.46, 0);
  const chestCoreLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.34, 0.63),
    eyeGlowMat,
  );
  chestCoreLine.position.set(0, 1.46, 0);
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.16, 0.58),
    darkMat,
  );
  belt.position.set(0, 0.92, 0);
  const beltBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.2, 0.64),
    trimSteelMat,
  );
  beltBuckle.position.set(0, 0.92, 0);
  const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.26), darkMat);
  pouchL.position.set(-0.52, 0.9, 0.06);
  const pouchR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.26), darkMat);
  pouchR.position.set(0.52, 0.9, 0.06);
  bodyGroup.add(chestBevel, chestCoreLine, belt, beltBuckle, pouchL, pouchR);

  // Forged Back Gear Mount (for Cloaks / Demon Wings / Astral Wings)
  const backGearGroup = new THREE.Group();
  backGearGroup.position.set(0, 1.38, -0.3);
  bodyGroup.add(backGearGroup);

  // Arms + Gauntlets
  const armGeo = new THREE.BoxGeometry(0.34, 0.86, 0.36);
  armGeo.translate(0, -0.38, 0);
  const gauntletGeo = new THREE.BoxGeometry(0.38, 0.32, 0.4);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.7, 1.72, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, headMat);
  leftArmMesh.castShadow = true;
  const leftGauntlet = new THREE.Mesh(gauntletGeo, trimSteelMat);
  leftGauntlet.position.set(0, -0.58, 0);
  leftArmPivot.add(leftArmMesh, leftGauntlet);

  // Shield Mount on Left Forearm
  const shieldMount = new THREE.Group();
  shieldMount.position.set(-0.24, -0.44, 0.12);
  shieldMount.rotation.y = -Math.PI * 0.42;
  leftArmPivot.add(shieldMount);
  bodyGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.7, 1.72, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, headMat);
  rightArmMesh.castShadow = true;
  const rightGauntlet = new THREE.Mesh(gauntletGeo, trimSteelMat);
  rightGauntlet.position.set(0, -0.58, 0);
  rightArmPivot.add(rightArmMesh, rightGauntlet);

  // Weapon Mount in Right Hand
  const daggerMount = new THREE.Group();
  daggerMount.position.set(0, -0.78, 0.14);
  daggerMount.rotation.x = Math.PI * 0.42;
  rightArmPivot.add(daggerMount);
  bodyGroup.add(rightArmPivot);

  // Flowing Multi-Segment Anime Scarf
  const scarfCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.16, 0.64),
    new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.45, metalness: 0.18 }),
  );
  scarfCollar.position.set(0, 1.81, 0);
  bodyGroup.add(scarfCollar);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0, 1.8, -0.32);
  const scarfMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    roughness: 0.42,
    metalness: 0.15,
  });
  const scarfSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.08), scarfMat);
  scarfSeg1.position.set(0, -0.26, -0.08);
  scarfSeg1.rotation.x = 0.25;
  scarfTailPivot.add(scarfSeg1);

  const scarfMidPivot = new THREE.Group();
  scarfMidPivot.position.set(0, -0.52, -0.14);
  const scarfSeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.06), scarfMat);
  scarfSeg2.position.set(0, -0.22, -0.06);
  scarfSeg2.rotation.x = 0.2;
  scarfMidPivot.add(scarfSeg2);
  scarfTailPivot.add(scarfMidPivot);
  bodyGroup.add(scarfTailPivot);

  // Head + Layered 3D Anime Eyes (Sclera, Glowing Iris, Pupil, Catchlight, Eyelash)
  const headGeo = new THREE.BoxGeometry(0.76, 0.74, 0.74);
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.set(0, 2.22, 0);
  headMesh.castShadow = true;
  bodyGroup.add(headMesh);

  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftEyeIrisMat = eyeGlowMat.clone();
  const rightEyeIrisMat = eyeGlowMat.clone();
  const scleraGeo = new THREE.BoxGeometry(0.2, 0.17, 0.04);
  const irisGeo = new THREE.BoxGeometry(0.13, 0.14, 0.05);
  const pupilGeo = new THREE.BoxGeometry(0.06, 0.08, 0.06);
  const catchGeo = new THREE.BoxGeometry(0.045, 0.045, 0.065);
  const lashGeo = new THREE.BoxGeometry(0.22, 0.045, 0.06);

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.18, 0.05, 0.37);
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    const iris = new THREE.Mesh(
      irisGeo,
      side < 0 ? leftEyeIrisMat : rightEyeIrisMat,
    );
    iris.position.set(side * -0.015, 0, 0.005);
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(side * -0.015, 0, 0.008);
    const catchlight = new THREE.Mesh(catchGeo, scleraMat);
    catchlight.position.set(side * -0.045, 0.04, 0.01);
    const lash = new THREE.Mesh(lashGeo, darkMat);
    lash.position.set(0, 0.095, 0.01);
    eyeGroup.add(sclera, iris, pupil, catchlight, lash);
    headMesh.add(eyeGroup);
  }

  const mouthGeo = new THREE.BoxGeometry(0.18, 0.04, 0.04);
  const mouth = new THREE.Mesh(mouthGeo, darkMat);
  mouth.position.set(0, -0.16, 0.37);
  headMesh.add(mouth);

  const hairGroup = new THREE.Group();
  headMesh.add(hairGroup);

  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.38, 0);
  headMesh.add(hatGroup);

  const helmGearGroup = new THREE.Group();
  helmGearGroup.position.set(0, 0.4, 0);
  headMesh.add(helmGearGroup);

  const relicGearGroup = new THREE.Group();
  bodyGroup.add(relicGearGroup);

  // Animated Skin Aura Group
  const skinAuraGroup = new THREE.Group();
  bodyGroup.add(skinAuraGroup);

  // Ground contact shadow
  const shadowGeo = new THREE.CircleGeometry(0.88, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  const rig: PlayerRig = {
    root,
    bodyGroup,
    headMesh,
    torsoMesh,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftArmMesh,
    rightArmMesh,
    leftLegMesh,
    rightLegMesh,
    hatGroup,
    hairGroup,
    scarfTailPivot,
    scarfMidPivot,
    leftEyeIrisMat,
    rightEyeIrisMat,
    helmGearGroup,
    backGearGroup,
    relicGearGroup,
    gearWings: [],
    gearOrbs: [],
    daggerMount,
    weaponCategory: 'dagger',
    shieldMount,
    skinAuraGroup,
    skinAuraStyle: 'none',
    skinAuraItems: [],
    contactShadow,
    walkCycle: 0,
    prevGrounded: true,
    squashScaleY: 1,
    slashTimer: 0,
  };

  updatePlayerRigAppearance(rig, appearance);
  updatePlayerRigWeapon(rig, '');
  updatePlayerRigShield(rig, '');
  return rig;
}

export function updatePlayerRigAppearance(
  rig: PlayerRig,
  appearance: CharacterAppearance,
): void {
  (rig.headMesh.material as THREE.MeshPhysicalMaterial).color.set(
    appearance.skinColor,
  );
  (rig.torsoMesh.material as THREE.MeshPhysicalMaterial).color.set(
    appearance.shirtColor,
  );
  (rig.leftLegMesh.material as THREE.MeshPhysicalMaterial).color.set(
    appearance.pantsColor,
  );

  while (rig.hatGroup.children.length > 0) {
    rig.hatGroup.remove(rig.hatGroup.children[0]);
  }
  while (rig.hairGroup.children.length > 0) {
    rig.hairGroup.remove(rig.hairGroup.children[0]);
  }
  while (rig.helmGearGroup.children.length > 0) {
    rig.helmGearGroup.remove(rig.helmGearGroup.children[0]);
  }
  while (rig.backGearGroup.children.length > 0) {
    rig.backGearGroup.remove(rig.backGearGroup.children[0]);
  }
  while (rig.relicGearGroup.children.length > 0) {
    rig.relicGearGroup.remove(rig.relicGearGroup.children[0]);
  }
  while (rig.skinAuraGroup.children.length > 0) {
    rig.skinAuraGroup.remove(rig.skinAuraGroup.children[0]);
  }
  rig.skinAuraItems = [];
  rig.gearWings = [];
  rig.gearOrbs = [];

  const skinDef = appearance.equippedSkinId
    ? SKIN_CATALOG.find((s) => s.id === appearance.equippedSkinId)
    : undefined;
  rig.skinAuraStyle = skinDef?.animationStyle ?? 'none';

  // Spiky 3D Anime Hair + Synced Eye Iris Glow per Skin Portrait Key
  const animePalette: Record<string, { hair: string; highlight: string; iris: string }> = {
    hellfire: { hair: '#450a0a', highlight: '#f97316', iris: '#fb7185' },
    cryo: { hair: '#e0f2fe', highlight: '#38bdf8', iris: '#22d3ee' },
    tempest: { hair: '#312e81', highlight: '#a855f7', iris: '#c084fc' },
    seraph: { hair: '#fef9c3', highlight: '#fbbf24', iris: '#fde047' },
    eclipse: { hair: '#090d16', highlight: '#e11d48', iris: '#f43f5e' },
    initiate: { hair: '#0f172a', highlight: '#22d3ee', iris: '#38bdf8' },
  };
  const pal = animePalette[skinDef?.portraitKey ?? 'initiate'] ?? animePalette.initiate;
  rig.leftEyeIrisMat.color.set(pal.iris);
  rig.leftEyeIrisMat.emissive.set(pal.iris);
  rig.rightEyeIrisMat.color.set(pal.iris);
  rig.rightEyeIrisMat.emissive.set(pal.iris);

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: pal.hair,
    roughness: 0.38,
    metalness: 0.2,
    clearcoat: 0.3,
  });
  const hairTipMat = new THREE.MeshStandardMaterial({
    color: pal.highlight,
    emissive: pal.highlight,
    emissiveIntensity: 0.32,
    roughness: 0.3,
  });
  const hairCrown = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.8), hairMat);
  hairCrown.position.set(0, 0.34, -0.02);
  const backMane = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.54, 0.16), hairMat);
  backMane.position.set(0, 0.06, -0.36);
  rig.hairGroup.add(hairCrown, backMane);

  const spikeSpecs: [number, number, number, number, number, number][] = [
    [-0.24, 0.48, 0.08, 0.22, 0.45, -0.35],
    [0, 0.54, 0.04, 0.24, 0.52, 0.05],
    [0.24, 0.48, 0.08, 0.22, 0.44, 0.35],
    [-0.36, 0.26, -0.1, 0.18, 0.4, -0.75],
    [0.36, 0.26, -0.1, 0.18, 0.4, 0.75],
  ];
  spikeSpecs.forEach(([sx, sy, sz, rx, ry, rz], idx) => {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, ry, 4),
      idx === 1 ? hairTipMat : hairMat,
    );
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    rig.hairGroup.add(spike);
  });

  for (const bx of [-0.22, 0, 0.22]) {
    const bang = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.32, 4),
      bx === 0 ? hairTipMat : hairMat,
    );
    bang.position.set(bx, 0.24, 0.4);
    bang.rotation.x = Math.PI * 0.92;
    rig.hairGroup.add(bang);
  }

  // Render skin hat only when a skin is equipped and no dedicated Helm Gear overrides it
  const equippedHelmId = appearance.equippedGear?.helmId ?? null;
  if (skinDef && !equippedHelmId) {
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: skinDef.accentColor,
      roughness: 0.25,
      metalness: 0.72,
      clearcoat: 0.5,
    });
    if (skinDef.hatType === 'cap') {
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.8), accentMat);
      dome.position.y = 0.1;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.45), accentMat);
      brim.position.set(0, 0.02, 0.45);
      rig.hatGroup.add(dome, brim);
    } else if (skinDef.hatType === 'crown') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.78), accentMat);
      band.position.y = 0.08;
      rig.hatGroup.add(band);
      for (const px of [-0.26, 0, 0.26]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), accentMat);
        spike.position.set(px, 0.26, 0.28);
        rig.hatGroup.add(spike);
      }
    } else if (skinDef.hatType === 'visor') {
      const visorMat = new THREE.MeshStandardMaterial({
        color: skinDef.accentColor,
        emissive: skinDef.accentColor,
        emissiveIntensity: 0.85,
        roughness: 0.15,
      });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.16), visorMat);
      visor.position.set(0, -0.28, 0.36);
      rig.hatGroup.add(visor);
    } else if (skinDef.hatType === 'hood') {
      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.3, 0.88),
        new THREE.MeshPhysicalMaterial({
          color: skinDef.torsoColor,
          roughness: 0.58,
          metalness: 0.25,
        }),
      );
      hood.position.set(0, 0.08, -0.04);
      const hoodTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.07, 0.92),
        accentMat,
      );
      hoodTrim.position.set(0, -0.04, -0.04);
      rig.hatGroup.add(hood, hoodTrim);
    } else if (skinDef.hatType === 'halo') {
      const haloMat = new THREE.MeshStandardMaterial({
        color: skinDef.accentColor,
        emissive: skinDef.accentColor,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 22), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.32;
      rig.hatGroup.add(halo);
    }
  }

  // ODAM JIHOZLARI — Equippable 3D Helms, Cloaks/Wings & Combat Relics
  const gearIds = [
    appearance.equippedGear?.helmId,
    appearance.equippedGear?.cloakId,
    appearance.equippedGear?.relicId,
  ].filter((id): id is string => Boolean(id));

  for (const gid of gearIds) {
    const gear = GEAR_MAP[gid];
    if (!gear) continue;
    const gPrimary = new THREE.MeshPhysicalMaterial({
      color: gear.primaryColor,
      roughness: 0.28,
      metalness: 0.78,
      clearcoat: 0.55,
    });
    const gAccent = new THREE.MeshPhysicalMaterial({
      color: gear.accentColor,
      roughness: 0.22,
      metalness: 0.85,
      clearcoat: 0.6,
    });
    const gGlow = new THREE.MeshStandardMaterial({
      color: gear.glowColor,
      emissive: gear.glowColor,
      emissiveIntensity: 0.95,
      roughness: 0.16,
    });

    if (gear.visualStyle === 'horned_helm') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.86), gPrimary);
      cap.position.y = 0.02;
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.22), gAccent);
      brow.position.set(0, -0.08, 0.36);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 5), gGlow);
        horn.position.set(side * 0.44, 0.26, 0.08);
        horn.rotation.z = side * -0.52;
        horn.rotation.x = 0.22;
        rig.helmGearGroup.add(horn);
      }
      rig.helmGearGroup.add(cap, brow);
    } else if (gear.visualStyle === 'aether_crown') {
      const baseRing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.2, 0.84), gPrimary);
      baseRing.position.y = 0.06;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gGlow);
      gem.position.set(0, 0.24, 0.42);
      rig.helmGearGroup.add(baseRing, gem);
      for (const px of [-0.32, 0, 0.32]) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 4), gAccent);
        spire.position.set(px, 0.34, 0.32);
        rig.helmGearGroup.add(spire);
      }
    } else if (gear.visualStyle === 'eclipse_visor') {
      const helmShell = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.88), gPrimary);
      helmShell.position.y = 0.02;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.2, 0.18), gGlow);
      visor.position.set(0, -0.24, 0.36);
      const eclipseRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 22), gGlow);
      eclipseRing.rotation.x = Math.PI * 0.44;
      eclipseRing.position.y = 0.34;
      rig.helmGearGroup.add(helmShell, visor, eclipseRing);
    } else if (gear.visualStyle === 'shadow_cloak') {
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.15, 0.14), gPrimary);
      mantle.position.set(0, -0.18, -0.06);
      mantle.rotation.x = 0.14;
      const claspL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), gAccent);
      claspL.position.set(-0.42, 0.38, 0.05);
      const claspR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), gAccent);
      claspR.position.set(0.42, 0.38, 0.05);
      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.16), gGlow);
      runeStrip.position.set(0, -0.2, -0.07);
      runeStrip.rotation.x = 0.14;
      rig.backGearGroup.add(mantle, claspL, claspR, runeStrip);
    } else if (
      gear.visualStyle === 'hellfire_wings' ||
      gear.visualStyle === 'astral_wings'
    ) {
      const bladesCount = gear.visualStyle === 'astral_wings' ? 3 : 2;
      for (const side of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(side * 0.24, 0.15, -0.06);
        for (let b = 0; b < bladesCount; b++) {
          const bladeLen = 1.25 - b * 0.22;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(bladeLen, 0.22, 0.07),
            b === 0 ? gPrimary : gGlow,
          );
          blade.position.set(side * (bladeLen * 0.52), 0.25 - b * 0.3, -0.04);
          blade.rotation.z = side * (0.38 - b * 0.32);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), gAccent);
          tip.position.set(side * (bladeLen + 0.1), 0.32 - b * 0.32, -0.04);
          tip.rotation.z = side * -Math.PI * 0.42;
          wingPivot.add(blade, tip);
        }
        rig.backGearGroup.add(wingPivot);
        rig.gearWings.push(wingPivot);
      }
    } else if (
      gear.visualStyle === 'aether_core' ||
      gear.visualStyle === 'crimson_orb' ||
      gear.visualStyle === 'immortal_sigil'
    ) {
      // Heavy Pauldrons + Chest Sigil
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.62), gPrimary);
        pauldron.position.set(side * 0.68, 1.84, 0);
        pauldron.rotation.z = side * -0.18;
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 4), gAccent);
        crest.position.set(side * 0.78, 2.04, 0);
        crest.rotation.z = side * -0.35;
        rig.relicGearGroup.add(pauldron, crest);
      }
      const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), gGlow);
      coreGem.position.set(0, 1.44, 0.33);
      rig.relicGearGroup.add(coreGem);

      if (gear.visualStyle === 'crimson_orb' || gear.visualStyle === 'immortal_sigil') {
        const orbCount = gear.visualStyle === 'immortal_sigil' ? 3 : 2;
        for (let o = 0; o < orbCount; o++) {
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gGlow);
          rig.relicGearGroup.add(orb);
          rig.gearOrbs.push(orb);
        }
      }
    }
  }

  // Animated 3D Skin Attachments (10,000+ Coin Skins)
  if (!skinDef || skinDef.animationStyle === 'none') return;

  const glowMat = new THREE.MeshStandardMaterial({
    color: skinDef.accentColor,
    emissive: skinDef.accentColor,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.45,
  });

  if (
    skinDef.animationStyle === 'embers' ||
    skinDef.animationStyle === 'frost_shards' ||
    skinDef.animationStyle === 'shadow_wisps'
  ) {
    const geo =
      skinDef.animationStyle === 'frost_shards'
        ? new THREE.OctahedronGeometry(0.14, 0)
        : skinDef.animationStyle === 'embers'
        ? new THREE.BoxGeometry(0.14, 0.14, 0.14)
        : new THREE.SphereGeometry(0.13, 8, 8);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(geo, glowMat);
      rig.skinAuraGroup.add(m);
      rig.skinAuraItems.push(m);
    }
  } else if (skinDef.animationStyle === 'lightning_arcs') {
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95 + i * 0.18, 0.04, 6, 24),
        glowMat,
      );
      ring.position.y = 1.35;
      ring.rotation.x = i === 0 ? 0.55 : -0.55;
      rig.skinAuraGroup.add(ring);
      rig.skinAuraItems.push(ring);
    }
  } else if (skinDef.animationStyle === 'seraph_wings') {
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: skinDef.accentColor,
      emissive: skinDef.torsoColor,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 0.5,
    });
    for (const side of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.28, 1.55, -0.32);
      const primary = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.08), wingMat);
      primary.position.set(side * 0.58, 0.12, -0.05);
      primary.rotation.z = side * 0.25;
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.07), glowMat);
      feather.position.set(side * 0.72, -0.18, -0.05);
      feather.rotation.z = side * -0.1;
      wingPivot.add(primary, feather);
      rig.skinAuraGroup.add(wingPivot);
      rig.skinAuraItems.push(wingPivot);
    }
  } else if (skinDef.animationStyle === 'cosmic_halo') {
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.045, 8, 28), glowMat);
    ring1.position.y = 1.45;
    ring1.rotation.x = Math.PI * 0.38;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 8, 28), glowMat);
    ring2.position.y = 1.45;
    ring2.rotation.y = Math.PI * 0.38;
    rig.skinAuraGroup.add(ring1, ring2);
    rig.skinAuraItems.push(ring1, ring2);

    const orbGeo = new THREE.OctahedronGeometry(0.13, 0);
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(orbGeo, glowMat);
      rig.skinAuraGroup.add(orb);
      rig.skinAuraItems.push(orb);
    }
  }
}

export function createShieldMesh(shield: ShieldDefinition): THREE.Group {
  const group = new THREE.Group();
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: shield.primaryColor,
    roughness: 0.32,
    metalness: 0.58,
    clearcoat: 0.55,
  });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: shield.rimColor,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.65,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: shield.glowColor,
    emissive: shield.glowColor,
    emissiveIntensity: 0.75,
    roughness: 0.16,
    metalness: 0.5,
  });

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.94, 0.1), faceMat);
  plate.castShadow = true;
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 0.13), rimMat);
  rimL.position.x = -0.37;
  const rimR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 0.13), rimMat);
  rimR.position.x = 0.37;
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.14), rimMat);
  trimTop.position.y = 0.45;
  const trimBot = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.36, 4), rimMat);
  trimBot.rotation.z = Math.PI;
  trimBot.rotation.y = Math.PI / 4;
  trimBot.position.y = -0.59;
  const bossGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), glowMat);
  bossGem.position.set(0, 0.05, 0.09);
  group.add(plate, rimL, rimR, trimTop, trimBot, bossGem);

  if (shield.emblem === 'cosmic' || shield.emblem === 'frost') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 6, 18), glowMat);
    halo.position.set(0, 0.05, 0.08);
    group.add(halo);
  }
  return group;
}

export function updatePlayerRigShield(rig: PlayerRig, shieldId: string): void {
  while (rig.shieldMount.children.length > 0) {
    rig.shieldMount.remove(rig.shieldMount.children[0]);
  }
  const shield = shieldId ? SHIELD_MAP[shieldId] : undefined;
  if (!shield) return;
  const mesh = createShieldMesh(shield);
  rig.shieldMount.add(mesh);
}

export function animatePlayerRig(
  rig: PlayerRig,
  speed: number,
  grounded: boolean,
  vy: number,
  elapsed: number,
  dt: number,
  shieldBlocking = false,
): void {
  if (rig.prevGrounded && !grounded && vy > 2) {
    rig.squashScaleY = 1.18;
  } else if (!rig.prevGrounded && grounded) {
    rig.squashScaleY = 0.78;
  }
  rig.prevGrounded = grounded;
  rig.squashScaleY += (1 - rig.squashScaleY) * (1 - Math.exp(-14 * dt));
  const xzScale = 1 / Math.sqrt(rig.squashScaleY);
  rig.bodyGroup.scale.set(xzScale, rig.squashScaleY, xzScale);

  const isRanged = rig.weaponCategory !== 'dagger';

  if (rig.slashTimer > 0) {
    rig.slashTimer = Math.max(0, rig.slashTimer - dt);
    if (isRanged) {
      const recoil = Math.sin((1 - rig.slashTimer / 0.18) * Math.PI);
      rig.rightArmPivot.rotation.x = -1.52 - recoil * 0.28;
      rig.rightArmPivot.rotation.z = -0.08;
      rig.torsoMesh.rotation.y = recoil * 0.14;
    } else {
      const p = 1 - rig.slashTimer / 0.24;
      rig.rightArmPivot.rotation.x = -2.1 + Math.sin(p * Math.PI) * 2.4;
      rig.rightArmPivot.rotation.z = -0.35 + Math.sin(p * Math.PI) * 0.75;
      rig.torsoMesh.rotation.y = Math.sin(p * Math.PI) * 0.36;
    }
  } else {
    rig.rightArmPivot.rotation.z *= 1 - Math.exp(-14 * dt);
    rig.torsoMesh.rotation.y *= 1 - Math.exp(-14 * dt);
  }

  // Dynamic Forward Sprint Lean + Flowing Anime Scarf
  const targetLeanX = !grounded ? -0.08 : speed > 10 ? 0.18 : speed > 0.4 ? 0.06 : 0;
  rig.bodyGroup.rotation.x += (targetLeanX - rig.bodyGroup.rotation.x) * (1 - Math.exp(-12 * dt));
  const scarfLift = Math.min(1.15, speed * 0.075 + (!grounded ? 0.45 : 0) + (rig.slashTimer > 0 ? 0.35 : 0));
  rig.scarfTailPivot.rotation.x = 0.15 + scarfLift + Math.sin(elapsed * (4.2 + speed * 0.45)) * 0.16;
  rig.scarfMidPivot.rotation.x = 0.2 + scarfLift * 0.45 + Math.cos(elapsed * (5.6 + speed * 0.55)) * 0.22;

  if (!grounded) {
    rig.leftArmPivot.rotation.x = -2.2;
    if (rig.slashTimer <= 0) {
      rig.rightArmPivot.rotation.x = isRanged ? -1.42 : -2.2;
    }
    rig.leftLegPivot.rotation.x = 0.35;
    rig.rightLegPivot.rotation.x = -0.35;
    rig.bodyGroup.position.y = 0;
  } else if (speed > 0.4) {
    rig.walkCycle += speed * dt * 1.15;
    const swing = Math.sin(rig.walkCycle) * (speed > 10 ? 0.95 : 0.65);
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.85;
    if (rig.slashTimer <= 0) {
      rig.rightArmPivot.rotation.x = isRanged ? -1.44 + swing * 0.12 : swing * 0.85;
    }
    rig.bodyGroup.position.y = Math.abs(Math.sin(rig.walkCycle)) * 0.08;
  } else {
    const damp = 1 - Math.exp(-10 * dt);
    rig.leftLegPivot.rotation.x *= 1 - damp;
    rig.rightLegPivot.rotation.x *= 1 - damp;
    rig.leftArmPivot.rotation.x =
      rig.leftArmPivot.rotation.x * (1 - damp) + Math.sin(elapsed * 2) * 0.05;
    if (rig.slashTimer <= 0) {
      rig.rightArmPivot.rotation.x = isRanged
        ? -1.4 + Math.sin(elapsed * 2.4) * 0.04
        : rig.rightArmPivot.rotation.x * (1 - damp) - Math.sin(elapsed * 2) * 0.05;
    }
    rig.bodyGroup.position.y = Math.sin(elapsed * 2.4) * 0.03;
  }

  if (shieldBlocking) {
    rig.leftArmPivot.rotation.x = -1.15;
    rig.leftArmPivot.rotation.y = 0.95;
    rig.leftArmPivot.rotation.z = 0.15;
  } else {
    rig.leftArmPivot.rotation.y *= 1 - Math.exp(-14 * dt);
    rig.leftArmPivot.rotation.z *= 1 - Math.exp(-14 * dt);
  }

  // Animate Equipped Wings & Orbiting Relics (Odam Jihozlari)
  if (rig.gearWings.length >= 2) {
    const flap = Math.sin(elapsed * 4.2) * 0.24;
    rig.gearWings[0].rotation.y = 0.28 + flap;
    rig.gearWings[1].rotation.y = -0.28 - flap;
  }
  for (let o = 0; o < rig.gearOrbs.length; o++) {
    const angle = elapsed * 2.6 + (o / rig.gearOrbs.length) * Math.PI * 2;
    rig.gearOrbs[o].position.set(
      Math.cos(angle) * 1.18,
      1.6 + Math.sin(elapsed * 3.4 + o) * 0.22,
      Math.sin(angle) * 1.18,
    );
    rig.gearOrbs[o].rotation.y = elapsed * 3.0;
  }

  // Animated 3D Skin Effects
  const style = rig.skinAuraStyle;
  const items = rig.skinAuraItems;
  if (
    style === 'embers' ||
    style === 'frost_shards' ||
    style === 'shadow_wisps'
  ) {
    for (let i = 0; i < items.length; i++) {
      const a = elapsed * (style === 'embers' ? 2.6 : 1.9) + (i / items.length) * Math.PI * 2;
      const r = 0.95;
      items[i].position.set(
        Math.cos(a) * r,
        1.15 + Math.sin(elapsed * 3.5 + i) * 0.42,
        Math.sin(a) * r,
      );
      items[i].rotation.y = elapsed * 2.2 + i;
      items[i].rotation.x = elapsed * 1.4;
    }
  } else if (style === 'lightning_arcs' && items.length >= 2) {
    items[0].rotation.z = elapsed * 3.5;
    items[0].rotation.y = elapsed * 2.1;
    items[1].rotation.z = -elapsed * 3.8;
    items[1].rotation.y = -elapsed * 1.8;
  } else if (style === 'seraph_wings' && items.length >= 2) {
    const flap = Math.sin(elapsed * 4.5) * 0.28;
    items[0].rotation.y = 0.35 + flap;
    items[1].rotation.y = -0.35 - flap;
  } else if (style === 'cosmic_halo' && items.length >= 6) {
    items[0].rotation.z = elapsed * 1.8;
    items[1].rotation.x = elapsed * 1.6;
    for (let i = 2; i < items.length; i++) {
      const a = elapsed * 2.8 + ((i - 2) / 4) * Math.PI * 2;
      items[i].position.set(
        Math.cos(a) * 1.15,
        1.5 + Math.sin(elapsed * 3 + i) * 0.3,
        Math.sin(a) * 1.15,
      );
      items[i].rotation.y = elapsed * 3;
    }
  }
}

export function createPetMesh(pet: PetDefinition): THREE.Group {
  const group = new THREE.Group();
  const primary = new THREE.MeshPhysicalMaterial({
    color: pet.primaryColor,
    roughness: 0.4,
    metalness: 0.15,
    clearcoat: 0.3,
  });
  const secondary = new THREE.MeshStandardMaterial({
    color: pet.secondaryColor,
    roughness: 0.5,
    metalness: 0.12,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: pet.accentColor,
    roughness: 0.22,
    metalness: 0.55,
    emissive:
      pet.rarity === 'Legendary' || pet.rarity === 'Mythic'
        ? pet.accentColor
        : '#000000',
    emissiveIntensity: pet.rarity === 'Mythic' ? 0.65 : 0.35,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.72), primary);
  body.position.y = 0.45;
  body.castShadow = true;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.16), secondary);
  belly.position.set(0, 0.38, 0.35);
  group.add(belly);

  const eyeGeo = new THREE.BoxGeometry(0.1, 0.12, 0.06);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.18, 0.54, 0.37);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.18, 0.54, 0.37);
  group.add(lEye, rEye);

  if (pet.silhouette === 'pup' || pet.silhouette === 'fox') {
    const earGeo = new THREE.ConeGeometry(0.14, 0.32, 4);
    const lEar = new THREE.Mesh(earGeo, primary);
    lEar.position.set(-0.22, 0.9, 0.1);
    const rEar = new THREE.Mesh(earGeo, primary);
    rEar.position.set(0.22, 0.9, 0.1);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.45), accent);
    tail.position.set(0, 0.48, -0.48);
    tail.rotation.x = 0.45;
    group.add(lEar, rEar, tail);
  } else if (pet.silhouette === 'chick' || pet.silhouette === 'owl' || pet.silhouette === 'phoenix') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), accent);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.44, 0.46);
    const wingGeo = new THREE.BoxGeometry(0.16, 0.32, 0.44);
    const lWing = new THREE.Mesh(wingGeo, secondary);
    lWing.position.set(-0.42, 0.48, 0);
    const rWing = new THREE.Mesh(wingGeo, secondary);
    rWing.position.set(0.42, 0.48, 0);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), accent);
    crest.position.set(0, 0.88, 0);
    group.add(beak, lWing, rWing, crest);
  } else if (pet.silhouette === 'dragon' || pet.silhouette === 'unicorn') {
    const wingGeo = new THREE.BoxGeometry(0.55, 0.08, 0.4);
    const lWing = new THREE.Mesh(wingGeo, accent);
    lWing.position.set(-0.55, 0.62, -0.05);
    lWing.rotation.z = 0.35;
    const rWing = new THREE.Mesh(wingGeo, accent);
    rWing.position.set(0.55, 0.62, -0.05);
    rWing.rotation.z = -0.35;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 6), accent);
    horn.position.set(0, 0.92, 0.22);
    horn.rotation.x = 0.3;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.55), secondary);
    tail.position.set(0, 0.4, -0.55);
    group.add(lWing, rWing, horn, tail);
  } else if (pet.silhouette === 'bot') {
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), secondary);
    antenna.position.set(0, 0.92, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), accent);
    bulb.position.set(0, 1.12, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.08), accent);
    visor.position.set(0, 0.54, 0.36);
    group.add(antenna, bulb, visor);
  } else if (pet.silhouette === 'golem') {
    const shoulderGeo = new THREE.BoxGeometry(0.28, 0.36, 0.34);
    const lArm = new THREE.Mesh(shoulderGeo, secondary);
    lArm.position.set(-0.48, 0.45, 0);
    const rArm = new THREE.Mesh(shoulderGeo, secondary);
    rArm.position.set(0.48, 0.45, 0);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accent);
    rune.position.set(0, 0.55, 0.38);
    group.add(lArm, rArm, rune);
  } else {
    const finGeo = new THREE.BoxGeometry(0.26, 0.16, 0.28);
    const lFin = new THREE.Mesh(finGeo, accent);
    lFin.position.set(-0.46, 0.35, 0.1);
    const rFin = new THREE.Mesh(finGeo, accent);
    rFin.position.set(0.46, 0.35, 0.1);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.26), secondary);
    crown.position.set(0, 0.84, 0);
    group.add(lFin, rFin, crown);
  }

  return group;
}

export function createTreeGroup(isPine = false, textures?: Pick<ProceduralTextures, 'woodMap' | 'woodBump'>): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: textures?.woodMap ? 0x9c7b63 : 0x1c1917,
    ...(textures?.woodMap ? { map: textures.woodMap, bumpMap: textures.woodBump, bumpScale: 0.08 } : {}),
    roughness: 0.88,
  });
  const leafColor = isPine ? 0x111f2b : 0x1a2e22;
  const leafLight = isPine ? 0x1e3345 : 0x2b4a32;
  const leafMat1 = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: leafLight, roughness: 0.7 });
  const mossRune = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });

  // Flared root buttresses
  const rootBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 1.9), trunkMat);
  rootBase.position.y = 0.21;
  rootBase.receiveShadow = true;
  const rootCross1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 0.7), trunkMat);
  rootCross1.position.y = 0.14;
  const rootCross2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 2.3), trunkMat);
  rootCross2.position.y = 0.14;

  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.7, 1.05), trunkMat);
  trunk.position.y = 1.85;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  const barkSigil = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.65, 1.14), mossRune);
  barkSigil.position.y = 1.7;
  tree.add(rootBase, rootCross1, rootCross2, trunk, barkSigil);

  const branchL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 0.34), trunkMat);
  branchL.position.set(-1.05, 2.85, 0);
  branchL.rotation.z = 0.42;
  const branchR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.34), trunkMat);
  branchR.position.set(1.0, 3.15, 0.1);
  branchR.rotation.z = -0.38;
  tree.add(branchL, branchR);

  if (isPine) {
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(2.45, 2.4, 5), leafMat1);
    tier1.rotation.y = Math.PI / 5;
    tier1.position.y = 3.7;
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.1, 5), leafMat2);
    tier2.rotation.y = Math.PI / 3;
    tier2.position.y = 5.0;
    tier2.castShadow = true;
    const tier3 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.7, 5), leafMat1);
    tier3.position.y = 6.2;
    tree.add(tier1, tier2, tier3);
  } else {
    const baseCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.85, 3.4), leafMat1);
    baseCanopy.position.y = 4.2;
    baseCanopy.castShadow = true;
    const midCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 2.6), leafMat2);
    midCanopy.position.set(0.25, 5.25, -0.15);
    midCanopy.rotation.y = 0.3;
    const topCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.7), leafMat1);
    topCanopy.position.y = 6.1;
    tree.add(baseCanopy, midCanopy, topCanopy);
  }

  return tree;
}

export function createTombstoneProp(accentHex = 0x22c55e, textures?: Pick<ProceduralTextures, 'wallMap' | 'wallBump'>): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: textures?.wallMap ? 0x64748b : 0x273244,
    ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.08 } : {}),
    roughness: 0.82,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.45 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.85), trimMat);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.0, 0.44), stoneMat);
  slab.position.y = 1.1;
  slab.rotation.z = 0.05;
  slab.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.46, 0.48), trimMat);
  cap.position.y = 2.22;
  cap.rotation.z = 0.05;
  const rune = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.74, 0.5), runeMat);
  rune.position.y = 1.24;
  rune.rotation.z = 0.05;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.5), runeMat);
  cross.position.y = 1.4;
  cross.rotation.z = 0.05;

  group.add(plinth, slab, cap, rune, cross);
  return group;
}

export function createBrazierTorchProp(flameHex = 0xf97316, textures?: Pick<ProceduralTextures, 'metalBump' | 'glowSprite'>): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x27272a,
    roughness: 0.36,
    metalness: 0.86,
    clearcoat: 0.35,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.04 } : {}),
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: flameHex,
    emissive: flameHex,
    emissiveIntensity: 1.45,
    roughness: 0.12,
  });

  const foot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.3, 1.18), ironMat);
  foot.position.y = 0.15;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.25, 0.54), ironMat);
  post.position.y = 1.22;
  post.castShadow = true;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.84), ironMat);
  collar.position.y = 2.22;
  const bowl = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 1.26), ironMat);
  bowl.position.y = 2.48;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 16), flameMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.72;
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), flameMat);
  flame.scale.set(0.88, 1.35, 0.88);
  flame.position.y = 3.12;

  group.add(foot, post, collar, bowl, ring, flame);

  if (textures?.glowSprite) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: flameHex,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(4.2, 4.2, 1);
    halo.position.y = 3.1;
    halo.raycast = () => {};
    group.add(halo);
  }

  return group;
}

export function createHatcheryPavilion(textures?: Pick<ProceduralTextures, 'wallMap' | 'wallBump' | 'roofMap' | 'roofBump' | 'metalBump' | 'runeDecal' | 'glowSprite'>): {
  group: THREE.Group;
  giantEgg: THREE.Mesh;
} {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: textures?.wallMap ? 0x64748b : 0x1e293b,
    ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.09 } : {}),
    roughness: 0.62,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.55,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.03 } : {}),
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: textures?.roofMap ? 0x4338ca : 0x1e1b4b,
    ...(textures?.roofMap ? { map: textures.roofMap, bumpMap: textures.roofBump, bumpScale: 0.08 } : {}),
    roughness: 0.38,
    metalness: 0.45,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.06 } : {}),
    roughness: 0.76,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 9.8), plinthMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.3, 8.6), wallMat);
  body.position.y = 2.65;
  body.castShadow = true;
  body.receiveShadow = true;

  // Corner Gothic Buttresses + Roof Finials
  for (const sx of [-4.28, 4.28]) {
    for (const sz of [-4.28, 4.28]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.84, 4.7, 0.84), trimMat);
      col.position.set(sx, 2.75, sz);
      col.castShadow = true;
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), trimMat);
      finial.position.set(sx, 5.7, sz);
      group.add(col, finial);
    }
  }

  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 3.1, 0.5), trimMat);
  jambL.position.set(-1.35, 1.85, 4.42);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.66, 3.1, 0.5), trimMat);
  jambR.position.set(1.35, 1.85, 4.42);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 0.54), trimMat);
  lintel.position.set(0, 3.45, 4.42);
  const doorVoid = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.85, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x050814, emissive: 0x881337, emissiveIntensity: 0.32, roughness: 0.4 }),
  );
  doorVoid.position.set(0, 1.72, 4.28);

  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.68, 9.9), roofMat);
  roofBase.position.y = 5.05;
  roofBase.castShadow = true;
  const roofUpper = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 7.6), roofMat);
  roofUpper.position.y = 5.62;
  roofUpper.castShadow = true;

  const altarHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.09, 8, 28),
    trimMat,
  );
  altarHalo.rotation.x = Math.PI / 2;
  altarHalo.position.y = 5.92;

  const giantEgg = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 22, 22),
    new THREE.MeshPhysicalMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.92,
      roughness: 0.14,
      metalness: 0.35,
      clearcoat: 0.9,
    }),
  );
  giantEgg.scale.set(1, 1.34, 1);
  giantEgg.position.y = 7.45;
  giantEgg.castShadow = true;

  if (textures?.runeDecal) {
    const floorRune = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshBasicMaterial({ map: textures.runeDecal, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    floorRune.rotation.x = -Math.PI / 2;
    floorRune.position.set(0, 0.035, 6.2);
    group.add(floorRune);
  }

  if (textures?.glowSprite) {
    const eggAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xf472b6,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    eggAura.scale.set(7.5, 7.5, 1);
    eggAura.position.y = 7.45;
    eggAura.raycast = () => {};
    group.add(eggAura);
  }

  group.add(plinth, body, jambL, jambR, lintel, doorVoid, roofBase, roofUpper, altarHalo, giantEgg);
  return { group, giantEgg };
}

export function createShopPavilion(textures?: Pick<ProceduralTextures, 'wallMap' | 'wallBump' | 'roofMap' | 'roofBump' | 'woodMap' | 'woodBump' | 'metalBump' | 'glowSprite'>): {
  group: THREE.Group;
  coinSign: THREE.Mesh;
} {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: textures?.wallMap ? 0x52525b : 0x18181b,
    ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.09 } : {}),
    roughness: 0.62,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.5,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.03 } : {}),
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    ...(textures?.woodMap ? { map: textures.woodMap, bumpMap: textures.woodBump, bumpScale: 0.06 } : {}),
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: textures?.roofMap ? 0xb91c1c : 0x7f1d1d,
    ...(textures?.roofMap ? { map: textures.roofMap, bumpMap: textures.roofBump, bumpScale: 0.08 } : {}),
    roughness: 0.42,
    metalness: 0.35,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 0.55, 9.8),
    new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.06 } : {}),
      roughness: 0.76,
    }),
  );
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.3, 8.6), wallMat);
  body.position.y = 2.65;
  body.castShadow = true;
  body.receiveShadow = true;

  for (const sx of [-4.28, 4.28]) {
    for (const sz of [-4.28, 4.28]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 4.65, 0.74), accentMat);
      trim.position.set(sx, 2.75, sz);
      trim.castShadow = true;
      group.add(trim);
    }
  }

  const awning = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.36, 2.4), timberMat);
  awning.position.set(0, 3.65, 5.2);
  awning.rotation.x = 0.22;
  awning.castShadow = true;

  // Support beams + Warm Porch Lanterns
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
  });
  for (const lx of [-3.6, 3.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.3, 0.36), timberMat);
    post.position.set(lx, 1.9, 5.95);
    post.castShadow = true;
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.46), lanternMat);
    lantern.position.set(lx, 3.1, 6.2);
    group.add(post, lantern);
    if (textures?.glowSprite) {
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      spr.scale.set(3.2, 3.2, 1);
      spr.position.set(lx, 3.1, 6.2);
      spr.raycast = () => {};
      group.add(spr);
    }
  }

  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.25, 1.2), timberMat);
  counter.position.set(0, 0.95, 4.85);
  counter.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.16, 1.35), accentMat);
  counterTop.position.set(0, 1.62, 4.85);

  // Supply Crate Prop beside Counter
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), timberMat);
  crate.position.set(-3.1, 0.85, 5.0);
  crate.rotation.y = 0.25;
  crate.castShadow = true;

  const roofEave = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 9.6), accentMat);
  roofEave.position.y = 4.95;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.1, 2.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.45;
  roof.castShadow = true;

  const coinSign = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.22, 0.34, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 0.8,
    }),
  );
  coinSign.rotation.x = Math.PI / 2;
  coinSign.position.set(0, 5.35, 4.8);

  group.add(plinth, body, awning, counter, counterTop, crate, roofEave, roof, coinSign);
  return { group, coinSign };
}

export function createCottage(roofColor: number, textures?: Pick<ProceduralTextures, 'wallMap' | 'wallBump' | 'roofMap' | 'roofBump' | 'woodMap' | 'woodBump' | 'glowSprite'>): THREE.Group {
  const group = new THREE.Group();
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.45, 7.4),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }),
  );
  plinth.position.y = 0.225;
  plinth.receiveShadow = true;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 3.9, 6.8),
    new THREE.MeshStandardMaterial({
      color: textures?.wallMap ? 0x64748b : 0x1e293b,
      ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.08 } : {}),
      roughness: 0.74,
    }),
  );
  base.position.y = 2.15;
  base.castShadow = true;
  base.receiveShadow = true;

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    ...(textures?.woodMap ? { map: textures.woodMap, bumpMap: textures.woodBump, bumpScale: 0.06 } : {}),
    roughness: 0.72,
    metalness: 0.25,
  });
  for (const sx of [-3.85, 3.85]) {
    for (const sz of [-3.35, 3.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.58, 4.15, 0.58), timberMat);
      post.position.set(sx, 2.2, sz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.4, 2.8, 4),
    new THREE.MeshPhysicalMaterial({
      color: roofColor,
      ...(textures?.roofMap ? { map: textures.roofMap, bumpMap: textures.roofBump, bumpScale: 0.08 } : {}),
      roughness: 0.5,
      metalness: 0.25,
    }),
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.45;
  roof.castShadow = true;

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.1, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.84 }),
  );
  chimney.position.set(1.8, 5.55, -1.2);
  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 1.25), timberMat);
  chimneyRim.position.set(1.8, 6.65, -1.2);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.45, 0.28), timberMat);
  door.position.set(0, 1.4, 3.45);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.65, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  doorFrame.position.set(0, 1.45, 3.38);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    emissive: 0xf97316,
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });
  for (const wx of [-2.15, 2.15]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.36), timberMat);
    sill.position.set(wx, 1.56, 3.5);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.12, 0.24), windowMat);
    win.position.set(wx, 2.2, 3.46);
    group.add(sill, win);
    if (textures?.glowSprite) {
      const wGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: 0xfb923c,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      wGlow.scale.set(3.0, 3.0, 1);
      wGlow.position.set(wx, 2.2, 3.7);
      wGlow.raycast = () => {};
      group.add(wGlow);
    }
  }

  group.add(plinth, base, roof, chimney, chimneyRim, doorFrame, door);
  return group;
}

export function createPlazaFountain(textures?: Pick<ProceduralTextures, 'wallMap' | 'wallBump' | 'metalBump' | 'runeDecal' | 'glowSprite'>): {
  group: THREE.Group;
  starCrystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: textures?.wallMap ? 0x475569 : 0x1e293b,
    ...(textures?.wallMap ? { map: textures.wallMap, bumpMap: textures.wallBump, bumpScale: 0.08 } : {}),
    roughness: 0.62,
    metalness: 0.28,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    roughness: 0.26,
    metalness: 0.84,
    clearcoat: 0.5,
    ...(textures?.metalBump ? { bumpMap: textures.metalBump, bumpScale: 0.03 } : {}),
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
  });

  // Stepped Stone Plinth + Octagonal Fountain Basin
  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.3, 8), stoneMat);
  stepBase.position.y = 0.15;
  stepBase.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.35, 0.85, 8), stoneMat);
  rim.position.y = 0.58;
  rim.castShadow = true;
  rim.receiveShadow = true;

  const rimBand = new THREE.Mesh(new THREE.CylinderGeometry(3.32, 3.32, 0.18, 8), trimMat);
  rimBand.position.y = 0.96;

  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 0.72, 8), waterMat);
  water.position.y = 0.62;

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.05, 2.4, 8), stoneMat);
  pillar.position.y = 1.6;
  pillar.castShadow = true;

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.07, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.05,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 2.75;

  const starCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.92,
      metalness: 0.65,
      roughness: 0.12,
      clearcoat: 0.95,
    }),
  );
  starCrystal.position.y = 3.75;
  starCrystal.castShadow = true;

  if (textures?.runeDecal) {
    const runeFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 10.5),
      new THREE.MeshBasicMaterial({ map: textures.runeDecal, transparent: true, opacity: 0.78, depthWrite: false }),
    );
    runeFloor.rotation.x = -Math.PI / 2;
    runeFloor.position.y = 0.04;
    group.add(runeFloor);
  }

  if (textures?.glowSprite) {
    const coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    coreGlow.scale.set(6.5, 6.5, 1);
    coreGlow.position.y = 3.75;
    coreGlow.raycast = () => {};
    group.add(coreGlow);
  }

  group.add(stepBase, rim, rimBand, water, pillar, halo, starCrystal);
  return { group, starCrystal };
}

export function createWeaponMesh(
  weapon: WeaponDefinition,
): THREE.Group {
  const group = new THREE.Group();
  const primaryHex = weapon.bladeColor;
  const accentHex = weapon.edgeColor;
  const glowHex = weapon.glowColor;
  const guardHex = weapon.guardColor;

  const hiltMat = new THREE.MeshStandardMaterial({
    color: weapon.hiltColor,
    roughness: 0.62,
    metalness: 0.25,
  });
  const guardMat = new THREE.MeshPhysicalMaterial({
    color: guardHex,
    roughness: 0.2,
    metalness: 0.86,
    clearcoat: 0.6,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    emissive: weapon.style === 'iron' ? '#000000' : glowHex,
    emissiveIntensity: weapon.style === 'iron' ? 0 : 0.45,
    roughness: 0.16,
    metalness: 0.82,
    clearcoat: 0.65,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: glowHex,
    emissiveIntensity: weapon.style === 'iron' ? 0.08 : 0.9,
    roughness: 0.1,
    metalness: 0.88,
  });

  if (weapon.category === 'bow') {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.14), hiltMat);
    const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.12), bladeMat);
    upperLimb.position.set(0, 0.46, -0.08);
    upperLimb.rotation.x = -0.34;
    const lowerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.12), bladeMat);
    lowerLimb.position.set(0, -0.46, -0.08);
    lowerLimb.rotation.x = 0.34;
    const upperTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), edgeMat);
    upperTip.position.set(0, 0.78, -0.2);
    const lowerTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), edgeMat);
    lowerTip.position.set(0, -0.78, -0.2);
    const stringMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.52, 6),
      edgeMat,
    );
    stringMesh.position.set(0, 0, -0.22);
    const arrowShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1.08, 6),
      guardMat,
    );
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(0, 0.06, 0.25);
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 4), edgeMat);
    arrowHead.rotation.x = Math.PI / 2;
    arrowHead.position.set(0, 0.06, 0.84);

    group.add(
      grip,
      upperLimb,
      lowerLimb,
      upperTip,
      lowerTip,
      stringMesh,
      arrowShaft,
      arrowHead,
    );

    if (
      weapon.style === 'phoenix_bow' ||
      weapon.style === 'aether_bow' ||
      weapon.style === 'void_bow'
    ) {
      const wingGuard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.3), guardMat);
      wingGuard.position.set(0, 0, 0.12);
      const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 16), edgeMat);
      sightRing.position.set(0, 0.06, 0.28);
      group.add(wingGuard, sightRing);
    }
    return group;
  }

  if (weapon.category === 'rifle') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.42), hiltMat);
    stock.position.set(0, -0.03, -0.28);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.25, 0.64), bladeMat);
    receiver.position.set(0, 0.03, 0.16);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.055, 0.72, 8),
      guardMat,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.07, 0.74);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 6, 12), edgeMat);
    muzzle.position.set(0, 0.07, 1.1);
    const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.16), guardMat);
    magazine.position.set(0, -0.22, 0.24);
    magazine.rotation.x = 0.22;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.12), hiltMat);
    grip.position.set(0, -0.18, -0.02);
    grip.rotation.x = -0.25;
    const holoSight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.22), edgeMat);
    holoSight.position.set(0, 0.2, 0.15);

    group.add(stock, receiver, barrel, muzzle, magazine, grip, holoSight);
    if (
      weapon.style === 'plasma_rifle' ||
      weapon.style === 'hellfire_rifle' ||
      weapon.style === 'railgun_rifle'
    ) {
      const coreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.62), edgeMat);
      coreStrip.position.set(0, 0.06, 0.44);
      group.add(coreStrip);
      if (weapon.style === 'railgun_rifle') {
        const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.76), edgeMat);
        lowerRail.position.set(0, -0.03, 0.74);
        group.add(lowerRail);
      }
    }
    return group;
  }

  if (weapon.category === 'slingshot') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.44, 8), hiltMat);
    handle.position.set(0, -0.24, 0);
    const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.11), bladeMat);
    prongL.position.set(-0.2, 0.22, 0.04);
    prongL.rotation.z = 0.38;
    const prongR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.11), bladeMat);
    prongR.position.set(0.2, 0.22, 0.04);
    prongR.rotation.z = -0.38;
    const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), guardMat);
    bandL.position.set(-0.18, 0.4, -0.15);
    bandL.rotation.y = -0.45;
    const bandR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), guardMat);
    bandR.position.set(0.18, 0.4, -0.15);
    bandR.rotation.y = 0.45;
    const loadedOrb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), edgeMat);
    loadedOrb.position.set(0, 0.38, -0.02);

    group.add(handle, prongL, prongR, bandL, bandR, loadedOrb);
    if (weapon.style === 'inferno_sling' || weapon.style === 'singularity_sling') {
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 6, 18), edgeMat);
      auraRing.position.set(0, 0.38, -0.02);
      group.add(auraRing);
    }
    return group;
  }

  // Dagger family (9 distinct tiers)
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 8), hiltMat);
  grip.position.y = -0.16;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), edgeMat);
  pommel.position.y = -0.36;
  group.add(grip, pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.095, 0.15), guardMat);
  guard.position.y = 0.02;
  group.add(guard);

  if (weapon.style !== 'iron') {
    const wingGeo = new THREE.ConeGeometry(0.095, 0.3, 4);
    const lWing = new THREE.Mesh(wingGeo, guardMat);
    lWing.position.set(-0.23, 0.1, 0);
    lWing.rotation.z = 0.65;
    const rWing = new THREE.Mesh(wingGeo, guardMat);
    rWing.position.set(0.23, 0.1, 0);
    rWing.rotation.z = -0.65;
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), edgeMat);
    coreGem.position.set(0, 0.04, 0.08);
    group.add(lWing, rWing, coreGem);
  }

  if (
    weapon.style === 'celestial' ||
    weapon.style === 'immortal_blade'
  ) {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 0.06), bladeMat);
    spine.position.y = 0.56;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 4), edgeMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.22;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 6, 16), edgeMat);
    ring.position.y = 0.46;
    group.add(spine, tip, ring);
    if (weapon.style === 'immortal_blade') {
      const twinHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), guardMat);
      twinHalo.rotation.y = Math.PI / 2;
      twinHalo.position.y = 0.56;
      group.add(twinHalo);
    }
  } else if (weapon.style === 'venom') {
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16 - i * 0.02, 0.24, 0.05), bladeMat);
      seg.position.set(i % 2 === 0 ? -0.03 : 0.03, 0.18 + i * 0.21, 0);
      seg.rotation.z = i % 2 === 0 ? -0.18 : 0.18;
      group.add(seg);
    }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), edgeMat);
    tip.position.y = 1.04;
    group.add(tip);
  } else if (weapon.style === 'storm' || weapon.style === 'abyssal_blade') {
    const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.84, 0.055), bladeMat);
    prongL.position.set(-0.075, 0.48, 0);
    const prongR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.94, 0.055), edgeMat);
    prongR.position.set(0.075, 0.54, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), edgeMat);
    tip.position.set(0.075, 1.12, 0);
    group.add(prongL, prongR, tip);
  } else if (weapon.style === 'shadow_blade') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.055), bladeMat);
    blade.position.y = 0.48;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.075), edgeMat);
    edge.position.set(0.06, 0.48, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 4), edgeMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.06;
    group.add(blade, edge, tip);
  } else {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.05), bladeMat);
    blade.position.y = 0.44;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.07), edgeMat);
    ridge.position.y = 0.44;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.3, 4), edgeMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 0.96;
    group.add(blade, ridge, tip);
  }

  return group;
}

export function createDaggerMesh(dagger: DaggerDefinition): THREE.Group {
  return createWeaponMesh(dagger);
}

export function createSecretWeaponPickupMesh(weapon: WeaponDefinition): {
  group: THREE.Group;
  weaponPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.82,
    clearcoat: 0.5,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.28, 12), baseMat);
  plinth.position.y = 0.14;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 8, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.3;

  const weaponPivot = new THREE.Group();
  weaponPivot.position.y = 1.25;
  const weaponModel = createWeaponMesh(weapon);
  weaponModel.scale.setScalar(1.35);
  weaponModel.rotation.x = Math.PI * 0.28;
  weaponPivot.add(weaponModel);

  group.add(plinth, ring, weaponPivot);
  return { group, weaponPivot };
}

export function updatePlayerRigWeapon(
  rig: PlayerRig,
  weaponId: string,
): void {
  while (rig.daggerMount.children.length > 0) {
    rig.daggerMount.remove(rig.daggerMount.children[0]);
  }
  const weapon = weaponId ? WEAPON_MAP[weaponId] : undefined;
  if (!weapon) {
    rig.weaponCategory = 'dagger';
    return;
  }
  rig.weaponCategory = weapon.category;

  if (weapon.category === 'dagger') {
    rig.daggerMount.position.set(0, -0.78, 0.14);
    rig.daggerMount.rotation.set(Math.PI * 0.42, 0, 0);
  } else {
    rig.daggerMount.position.set(0, -0.76, 0.1);
    rig.daggerMount.rotation.set(Math.PI * 0.48, 0, 0);
  }

  const mesh = createWeaponMesh(weapon);
  mesh.scale.setScalar(weapon.category === 'dagger' ? 1.06 : 1.1);
  rig.daggerMount.add(mesh);
}

export function updatePlayerRigDagger(rig: PlayerRig, daggerId: string): void {
  updatePlayerRigWeapon(rig, daggerId);
}

export interface ZombieRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  freezeCube: THREE.Mesh;
  bossAuraRing?: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
}

export function createZombieRig(
  tier: ZombieSizeTier,
  shadowTexture: THREE.Texture,
  scaleOverride?: number,
  isMajorBoss = false,
): ZombieRig {
  const cfg = ZOMBIE_TIERS[tier];
  const finalScale = scaleOverride ?? cfg.scale;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(finalScale);
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skinColor,
    roughness: 0.68,
    metalness: 0.08,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: cfg.shirtColor,
    roughness: 0.76,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.84,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe7e5e4,
    roughness: 0.45,
  });
  const veinGlowMat = new THREE.MeshStandardMaterial({
    color: tier === 'giant' ? 0xfb7185 : 0x4ade80,
    emissive: tier === 'giant' ? 0xe11d48 : 0x16a34a,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: tier === 'giant' ? 0xfef08a : 0xff4d6d,
    emissive: tier === 'giant' ? 0xf59e0b : 0xdc2626,
    emissiveIntensity: 1.45,
  });

  const legGeo = new THREE.BoxGeometry(0.4, 0.82, 0.42);
  legGeo.translate(0, -0.41, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.22, 0.82, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.22, 0.82, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.96, 0.54), shirtMat);
  torso.position.y = 1.29;
  torso.castShadow = true;

  // Tattered collar rags + glowing plague core seam + exposed ribs
  const tatteredCollar = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 0.6), pantsMat);
  tatteredCollar.position.set(0, 1.72, 0);
  tatteredCollar.rotation.z = 0.06;
  const plagueCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.57), veinGlowMat);
  plagueCore.position.set(0.14, 1.36, 0);
  bodyGroup.add(tatteredCollar, plagueCore);

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.07), boneMat);
    rib.position.set(0, 1.15 + r * 0.18, 0.28);
    bodyGroup.add(rib);
  }

  const armGeo = new THREE.BoxGeometry(0.32, 0.34, 0.94);
  armGeo.translate(0, 0, 0.38);
  const clawGeo = new THREE.BoxGeometry(0.28, 0.16, 0.2);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.66, 1.56, 0.08);
  leftArm.castShadow = true;
  const lClaw = new THREE.Mesh(clawGeo, boneMat);
  lClaw.position.set(0, -0.08, 0.86);
  leftArm.add(lClaw);

  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.66, 1.56, 0.08);
  rightArm.castShadow = true;
  const rClaw = new THREE.Mesh(clawGeo, boneMat);
  rClaw.position.set(0, -0.08, 0.86);
  rightArm.add(rClaw);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.78, 0.78), skinMat);
  head.position.set(0, 2.18, 0);
  head.rotation.z = tier === 'giant' ? 0 : 0.07;
  head.castShadow = true;

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.14), pantsMat);
  brow.position.set(0, 0.19, 0.37);

  const eyeGeo = new THREE.BoxGeometry(0.15, 0.12, 0.07);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.18, 0.06, 0.4);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.18, 0.06, 0.4);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), boneMat);
  jaw.position.set(0, -0.18, 0.4);
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), boneMat);
  fangL.position.set(-0.15, -0.09, 0.42);
  const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), boneMat);
  fangR.position.set(0.15, -0.09, 0.42);
  head.add(brow, lEye, rEye, jaw, fangL, fangR);

  bodyGroup.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);

  let bossAuraRing: THREE.Mesh | undefined;

  if (tier === 'large' || tier === 'giant') {
    const armorMat = new THREE.MeshPhysicalMaterial({
      color: tier === 'giant' ? 0xf59e0b : 0x475569,
      emissive: tier === 'giant' ? 0x991b1b : 0x000000,
      emissiveIntensity: tier === 'giant' ? 0.65 : 0,
      metalness: 0.84,
      roughness: 0.2,
      clearcoat: 0.55,
    });
    const pauldronGeo = new THREE.BoxGeometry(0.48, 0.36, 0.66);
    const lPad = new THREE.Mesh(pauldronGeo, armorMat);
    lPad.position.set(-0.7, 1.8, 0);
    const rPad = new THREE.Mesh(pauldronGeo, armorMat);
    rPad.position.set(0.7, 1.8, 0);
    const lSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), boneMat);
    lSpike.position.set(-0.75, 2.08, 0);
    lSpike.rotation.z = 0.3;
    const rSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), boneMat);
    rSpike.position.set(0.75, 2.08, 0);
    rSpike.rotation.z = -0.3;
    bodyGroup.add(lPad, rPad, lSpike, rSpike);

    if (tier === 'giant') {
      const hornGeo = new THREE.ConeGeometry(0.16, 0.62, 4);
      const lHorn = new THREE.Mesh(hornGeo, armorMat);
      lHorn.position.set(-0.32, 2.8, 0);
      lHorn.rotation.z = 0.35;
      const rHorn = new THREE.Mesh(hornGeo, armorMat);
      rHorn.position.set(0.32, 2.8, 0);
      rHorn.rotation.z = -0.35;
      const crownRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.065, 6, 18),
        eyeMat,
      );
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.set(0, 2.9, 0);
      const cape = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 1.32, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.8 }),
      );
      cape.position.set(0, 1.15, -0.34);
      cape.rotation.x = 0.14;
      bodyGroup.add(lHorn, rHorn, crownRing, cape);

      bossAuraRing = new THREE.Mesh(
        new THREE.RingGeometry(1.15 * finalScale, 1.42 * finalScale, 32),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      bossAuraRing.rotation.x = -Math.PI / 2;
      bossAuraRing.position.y = 0.05;
      root.add(bossAuraRing);

      if (isMajorBoss) {
        const spikeMat = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0xe11d48,
          emissiveIntensity: 0.92,
          metalness: 0.84,
          roughness: 0.18,
        });
        for (let s = 0; s < 4; s++) {
          const spine = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), spikeMat);
          spine.position.set(0, 1.1 + s * 0.28, -0.36);
          spine.rotation.x = -0.95;
          bodyGroup.add(spine);
        }
        const legBaseMat = new THREE.MeshStandardMaterial({
          color: 0x18181b,
          roughness: 0.38,
          metalness: 0.78,
        });
        for (const side of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            const spiderArm = new THREE.Group();
            spiderArm.position.set(side * 0.45, 1.35 + k * 0.3, -0.22);
            const upper = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), legBaseMat);
            upper.position.set(side * 0.45, 0.25, -0.15);
            upper.rotation.z = side * 0.45;
            const claw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 4), spikeMat);
            claw.position.set(side * 0.9, -0.15, -0.25);
            claw.rotation.z = side * 2.5;
            spiderArm.add(upper, claw);
            bodyGroup.add(spiderArm);
          }
        }
      }
    }
  }

  const shadowGeo = new THREE.CircleGeometry(0.8 * finalScale, 16);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  shadow.position.y = 0.02;
  root.add(shadow);

  const barY = 2.98 * finalScale;
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38 * Math.max(1, finalScale * 0.72), 0.16),
    new THREE.MeshBasicMaterial({ color: 0x090d16, side: THREE.DoubleSide }),
  );
  hpBarBg.position.set(0, barY, 0);
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28 * Math.max(1, finalScale * 0.72), 0.1),
    new THREE.MeshBasicMaterial({
      color: tier === 'giant' ? 0xf43f5e : 0x22c55e,
      side: THREE.DoubleSide,
    }),
  );
  hpBarFill.position.set(0, 0, 0.01);
  hpBarBg.add(hpBarFill);
  hpBarBg.visible = false;
  root.add(hpBarBg);

  const freezeCube = new THREE.Mesh(
    new THREE.BoxGeometry(1.5 * finalScale, 2.5 * finalScale, 1.5 * finalScale),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  freezeCube.position.y = 1.25 * finalScale;
  freezeCube.visible = false;
  root.add(freezeCube);

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hpBarBg,
    hpBarFill,
    freezeCube,
    bossAuraRing,
    materials: [skinMat, shirtMat, pantsMat],
  };
}

export interface SpikeTrapRig {
  group: THREE.Group;
  warningPlate: THREE.Mesh;
  warningMat: THREE.MeshStandardMaterial;
  spikesGroup: THREE.Group;
}

export function createSpikeTrapMesh(): SpikeTrapRig {
  const group = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const warningMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0xef4444,
    emissiveIntensity: 0.1,
    roughness: 0.35,
    metalness: 0.45,
  });
  const spikeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    emissive: 0x991b1b,
    emissiveIntensity: 0.4,
    roughness: 0.15,
    metalness: 0.92,
    clearcoat: 0.7,
  });

  const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 2.5), frameMat);
  baseFrame.position.y = 0.06;
  baseFrame.receiveShadow = true;

  const warningPlate = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 2.05), warningMat);
  warningPlate.position.y = 0.07;

  const spikesGroup = new THREE.Group();
  const offsets: [number, number][] = [
    [0, 0],
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ];
  const coneGeo = new THREE.ConeGeometry(0.18, 1.3, 4);
  for (const [ox, oz] of offsets) {
    const spike = new THREE.Mesh(coneGeo, spikeMat);
    spike.position.set(ox, 0.55, oz);
    spike.rotation.y = Math.PI / 4;
    spike.castShadow = true;
    spikesGroup.add(spike);
  }
  spikesGroup.position.y = -1.25;

  group.add(baseFrame, warningPlate, spikesGroup);
  return { group, warningPlate, warningMat, spikesGroup };
}
