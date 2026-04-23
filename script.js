import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const LOW_SPEC_MODE = true;

// Scene / Camera / Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x30343c);
scene.fog = new THREE.FogExp2(0x30343c, LOW_SPEC_MODE ? 0.02 : 0.015);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  LOW_SPEC_MODE ? 220 : 420
);
camera.position.set(0, 1.7, 8);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOW_SPEC_MODE ? 0.75 : 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('container').appendChild(renderer.domElement);

// Lights
const hemi = new THREE.HemisphereLight(0x7f8894, 0x1d1f24, 0.45);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xaab2bf, 0.5);
scene.add(ambient);
const dir = new THREE.DirectionalLight(0xd4d9e2, 0.55);
dir.position.set(16, 28, 10);
scene.add(dir);

// Controls
const controls = new PointerLockControls(camera, document.body);
scene.add(controls.getObject());

// World
const CITY_SIZE = LOW_SPEC_MODE ? 160 : 240;
const HALF = CITY_SIZE / 2;
const BUILDING_COUNT = LOW_SPEC_MODE ? 110 : 220;

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(CITY_SIZE, CITY_SIZE),
  new THREE.MeshStandardMaterial({ color: 0x2f3239, roughness: 1.0, metalness: 0.0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const buildingMats = [
  new THREE.MeshStandardMaterial({ color: 0x575e69, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x5f5769, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x5a6660, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x665f59, roughness: 0.95 })
];
const buildingColliders = [];

function spawnBuildings() {
  // Tokyo alley style: narrow lanes + dense mid/low-rise facades
  const laneStep = 18;
  const laneHalfWidth = 3.4;
  const depth = 7;
  const maxLane = Math.floor((HALF - 12) / laneStep);

  for (let ix = -maxLane; ix <= maxLane; ix++) {
    for (let iz = -maxLane; iz <= maxLane; iz++) {
      const cx = ix * laneStep;
      const cz = iz * laneStep;

      // keep crossing area as alley
      if (Math.abs(cx) < 1 && Math.abs(cz) < 1) continue;

      for (const side of [-1, 1]) {
        const isAlongX = Math.random() > 0.5;
        const width = 4 + Math.random() * 4;
        const height = 6 + Math.random() * 18;
        const b = new THREE.Mesh(boxGeo, buildingMats[Math.floor(Math.random() * buildingMats.length)]);
        b.scale.set(width, height, depth);

        if (isAlongX) {
          b.position.set(cx + side * (laneHalfWidth + width * 0.5), height * 0.5, cz);
        } else {
          b.scale.set(depth, height, width);
          b.position.set(cx, height * 0.5, cz + side * (laneHalfWidth + width * 0.5));
        }
        // Keep spawn area clear
        if (Math.abs(b.position.x) < 9 && Math.abs(b.position.z - 8) < 9) {
          continue;
        }
        scene.add(b);
        buildingColliders.push({
          x: b.position.x,
          z: b.position.z,
          halfW: b.scale.x * 0.5 + 0.18,
          halfD: b.scale.z * 0.5 + 0.18
        });

        // simple shop signs / lanterns
        if (Math.random() < 0.35) {
          const sign = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 1.8, 0.14),
            new THREE.MeshStandardMaterial({
              color: Math.random() < 0.5 ? 0xe91e63 : 0x00bcd4,
              emissive: 0x111111,
              emissiveIntensity: 0.35
            })
          );
          sign.position.copy(b.position);
          sign.position.y = 2.2 + Math.random() * 2.5;
          if (isAlongX) {
            sign.position.x += side * (width * 0.5 + 0.35);
          } else {
            sign.position.z += side * (width * 0.5 + 0.35);
            sign.rotation.y = Math.PI / 2;
          }
          scene.add(sign);
        }

        if (Math.random() < 0.3) {
          const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 8, 8),
            new THREE.MeshStandardMaterial({
              color: 0xff7043,
              emissive: 0xff7043,
              emissiveIntensity: 0.35
            })
          );
          lantern.position.copy(b.position);
          lantern.position.y = 2.4;
          if (isAlongX) {
            lantern.position.x += side * (width * 0.5 + 0.2);
      } else {
            lantern.position.z += side * (width * 0.5 + 0.2);
          }
          scene.add(lantern);
        }
      }
    }
  }
}
spawnBuildings();

// NPC (simple humanoids)
const npcs = [];
const NPC_COUNT = LOW_SPEC_MODE ? 22 : 36;
const shirtPalette = [
  { hex: 0x3498db, name: '青' },
  { hex: 0xe74c3c, name: '赤' },
  { hex: 0x2ecc71, name: '緑' },
  { hex: 0x9b59b6, name: '紫' },
  { hex: 0xf1c40f, name: '黄' },
  { hex: 0x34495e, name: '濃紺' }
];
const pantsPalette = [
  { hex: 0x2c3e50, name: '紺' },
  { hex: 0x4b4b4b, name: 'グレー' },
  { hex: 0x3d2f1f, name: '茶色' },
  { hex: 0x1f3d5b, name: '青灰' }
];
const hairPalette = [
  { hex: 0x111111, name: '黒髪' },
  { hex: 0x3d2b1f, name: '茶髪' },
  { hex: 0x6b6b6b, name: '灰髪' }
];
const accessoryPalette = ['なし', '帽子', 'メガネ', 'リュック'];
const familyNames = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤'];
const givenNames = ['蓮', '蒼', '陽菜', '凛', '葵', '湊', '結衣', '颯太', '美咲', '悠'];

function createHumanoid() {
  const group = new THREE.Group();

  const skinColors = [0xffdbac, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524];
  const shirt = shirtPalette[Math.floor(Math.random() * shirtPalette.length)];
  const pants = pantsPalette[Math.floor(Math.random() * pantsPalette.length)];
  const hair = hairPalette[Math.floor(Math.random() * hairPalette.length)];
  const accessory = accessoryPalette[Math.floor(Math.random() * accessoryPalette.length)];
  const bodyType = Math.random() < 0.5 ? '細身' : 'がっしり';
  const bodyScale = bodyType === '細身' ? 0.92 : 1.08;
  const heightScale = 0.92 + Math.random() * 0.2;
  group.scale.set(bodyScale, heightScale, bodyScale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColors[Math.floor(Math.random() * skinColors.length)],
    roughness: 0.95
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirt.hex,
    roughness: 0.95
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pants.hex,
    roughness: 0.95
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
  head.position.y = 1.62;
  group.add(head);

  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 10, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: hair.hex, roughness: 0.9 })
  );
  hairMesh.position.y = 1.72;
  group.add(hairMesh);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.55, 0.2), shirtMat);
  torso.position.y = 1.18;
  group.add(torso);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), shirtMat);
  leftArm.position.set(0.28, 1.18, 0);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), shirtMat);
  rightArm.position.set(-0.28, 1.18, 0);
  group.add(rightArm);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), pantsMat);
  leftLeg.position.set(0.1, 0.68, 0);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), pantsMat);
  rightLeg.position.set(-0.1, 0.68, 0);
  group.add(rightLeg);

  if (accessory === '帽子') {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 })
    );
    hat.position.y = 1.84;
    group.add(hat);
  } else if (accessory === 'メガネ') {
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.06, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, metalness: 0.2 })
    );
    glasses.position.set(0, 1.62, 0.16);
    group.add(glasses);
  } else if (accessory === 'リュック') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.9 })
    );
    bag.position.set(0, 1.08, -0.14);
    group.add(bag);
  }

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.9, 0.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 1.05;
  group.add(hitbox);

  group.userData.isHuman = true;
  group.userData.features = {
    shirt: shirt.name,
    pants: pants.name,
    hair: hair.name,
    accessory,
    bodyType
  };

  return group;
}

for (let i = 0; i < NPC_COUNT; i++) {
  const npc = createHumanoid();
  npc.position.set(
    (Math.random() * 2 - 1) * (HALF - 8),
    0,
    (Math.random() * 2 - 1) * (HALF - 8)
  );
  npc.userData.vx = (Math.random() * 2 - 1) * 0.03;
  npc.userData.vz = (Math.random() * 2 - 1) * 0.03;
  npc.userData.phase = Math.random() * Math.PI * 2;
  npc.userData.profile = {
    name: `${familyNames[i % familyNames.length]} ${givenNames[(i * 3) % givenNames.length]}`,
    tone: ['疲れ気味', '無口', '焦り気味'][Math.floor(Math.random() * 3)]
  };
  scene.add(npc);
  npcs.push(npc);
}

// UI elements
const instructionsEl = document.getElementById('instructions');
const startButtonEl = document.getElementById('startButton');
const loopTimerEl = document.getElementById('loopTimer');
const hudTimerEl = document.getElementById('hudTimer');
const loopCountEl = document.getElementById('loopCount');
const hudLoopEl = document.getElementById('hudLoop');
const targetDescriptionEl = document.getElementById('targetDescription');
const resultOverlayEl = document.getElementById('resultOverlay');
const resultTitleEl = document.getElementById('resultTitle');
const resultMessageEl = document.getElementById('resultMessage');
const restartButtonEl = document.getElementById('restartButton');
const dialogueBoxEl = document.getElementById('dialogueBox');
const dialogueTextEl = document.getElementById('dialogueText');

// Game state
const TOTAL_TIME = 60;
let gameState = 'START';
let gameTimer = TOTAL_TIME;
let loopCount = 1;
let started = false;
let lastTime = performance.now();
let targetNpc = null;
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);
let clueCount = 0;
let dialogueTimer = null;
let wasMoving = false;

const keys = {};
const moveSpeed = 11.5;

class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bgmNodes = [];
    this.lastStepAt = 0;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  stopBgm() {
    for (const node of this.bgmNodes) {
      try { node.stop(); } catch (_) {}
      try { node.disconnect(); } catch (_) {}
    }
    this.bgmNodes = [];
  }

  startBgm() {
    if (!this.ctx || this.bgmNodes.length > 0) return;
    const notes = [110, 146.83, 174.61];
    for (const f of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.value = 0.025;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      this.bgmNodes.push(osc);
    }
  }

  beep(freq, duration, type = 'sine', volume = 0.08) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTalk() {
    this.beep(480, 0.07, 'square', 0.045);
  }

  playClue() {
    this.beep(760, 0.08, 'triangle', 0.06);
  }

  playSuccess() {
    this.beep(523.25, 0.12, 'sine', 0.07);
    setTimeout(() => this.beep(659.25, 0.12, 'sine', 0.07), 90);
    setTimeout(() => this.beep(783.99, 0.16, 'sine', 0.07), 180);
  }

  playStep() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastStepAt < 0.2) return;
    this.lastStepAt = now;
    this.beep(120, 0.04, 'triangle', 0.03);
  }
}

const audioManager = new AudioManager();

function updateHUD() {
  const t = gameTimer.toFixed(1);
  if (loopTimerEl) loopTimerEl.textContent = t;
  if (hudTimerEl) hudTimerEl.textContent = t;
  if (loopCountEl) loopCountEl.textContent = String(loopCount);
  if (hudLoopEl) hudLoopEl.textContent = String(loopCount);
}

function startGame() {
  if (started && gameState === 'PLAYING') return;
  audioManager.init();
  audioManager.startBgm();
  started = true;
  gameState = 'PLAYING';
  gameTimer = TOTAL_TIME;
  clueCount = 0;
  targetNpc = chooseTargetFromCrowd();
  updateHUD();
  updateTargetDescription();
  if (instructionsEl) instructionsEl.style.display = 'none';
  if (resultOverlayEl) resultOverlayEl.style.display = 'none';
  controls.lock();
}

function triggerLoop() {
  loopCount += 1;
  gameTimer = TOTAL_TIME;
  controls.getObject().position.set(0, 1.7, 8);
  if (targetDescriptionEl) {
    targetDescriptionEl.innerHTML = `<span style="color:#c0392b">時間切れ！ループ ${loopCount} 回目</span><br>同じ犯人を探して。`;
  }
  updateHUD();
}

function updateTargetDescription() {
  if (!targetDescriptionEl || !targetNpc) return;
  const f = targetNpc.userData.features;
  targetDescriptionEl.innerHTML = `
    シャツ: <strong>${f.shirt}</strong><br>
    ズボン: <strong>${f.pants}</strong><br>
    髪: <strong>${f.hair}</strong><br>
    体格: <strong>${f.bodyType}</strong><br>
    特徴: <strong>${f.accessory}</strong><br>
    手がかり: <strong>${clueCount}</strong> / 3（Eで会話）
  `;
}

function showDialogue(text) {
  if (!dialogueBoxEl || !dialogueTextEl) return;
  dialogueTextEl.textContent = text;
  dialogueBoxEl.style.display = 'block';
  if (dialogueTimer) clearTimeout(dialogueTimer);
  dialogueTimer = setTimeout(() => {
    dialogueBoxEl.style.display = 'none';
  }, 2600);
}

function getNearestTalkableHuman() {
  const playerPos = controls.getObject().position;
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();

  let nearest = null;
  let bestDist = 3.2;
  for (const npc of npcs) {
    const toNpc = new THREE.Vector3().subVectors(npc.position, playerPos);
    const dist = toNpc.length();
    if (dist > bestDist) continue;
    toNpc.y = 0;
    const facing = toNpc.normalize().dot(forward);
    if (facing < 0.45) continue;
    nearest = npc;
    bestDist = dist;
  }
  return nearest;
}

function talkToHuman(npc) {
  audioManager.playTalk();
  const f = targetNpc.userData.features;
  const clueLines = [
    `${npc.userData.profile.name}「${f.shirt}のシャツを見た気がする。」`,
    `${npc.userData.profile.name}「ズボンは${f.pants}だった。」`,
    `${npc.userData.profile.name}「${f.accessory}が目立ってた。」`,
    `${npc.userData.profile.name}「髪は${f.hair}だったはず。」`
  ];
  const neutralLines = [
    `${npc.userData.profile.name}「今日は空気が重いな…」`,
    `${npc.userData.profile.name}「似た人ばっかりで見分けつかん。」`,
    `${npc.userData.profile.name}「急いでる、またな。」`
  ];

  if (clueCount < 3 && Math.random() < 0.75) {
    const line = clueLines[Math.floor(Math.random() * clueLines.length)];
    clueCount += 1;
    gameTimer = Math.max(0, gameTimer - 5);
    showDialogue(`${line}（手がかり+1 / 時間-5秒）`);
    audioManager.playClue();
    updateHUD();
    updateTargetDescription();
  } else {
    showDialogue(neutralLines[Math.floor(Math.random() * neutralLines.length)]);
  }
}

function talkToNearbyHuman() {
  if (gameState !== 'PLAYING') return;
  const npc = getNearestTalkableHuman();
  if (!npc) {
    showDialogue('近くに話せる人がいない。正面の相手に近づいて E。');
    return;
  }
  if (npc === targetNpc) return;
  talkToHuman(npc);
}

function getSignature(human) {
  const f = human.userData.features;
  return `${f.shirt}|${f.pants}|${f.hair}|${f.accessory}|${f.bodyType}`;
}

function chooseTargetFromCrowd() {
  const counts = new Map();
  for (const npc of npcs) {
    const signature = getSignature(npc);
    counts.set(signature, (counts.get(signature) || 0) + 1);
  }
  const rareCandidates = npcs.filter((npc) => counts.get(getSignature(npc)) === 1);
  if (rareCandidates.length > 0) {
    return rareCandidates[Math.floor(Math.random() * rareCandidates.length)];
  }
  return npcs[Math.floor(Math.random() * npcs.length)];
}

function getRootHuman(obj) {
  let current = obj;
  while (current && current.parent) {
    if (current.userData && current.userData.isHuman) return current;
    current = current.parent;
  }
  return null;
}

function handleDetectClick() {
  if (gameState !== 'PLAYING') return;
  raycaster.setFromCamera(center, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const hit of hits) {
    const human = getRootHuman(hit.object);
    if (!human) continue;

    if (human === targetNpc) {
      gameState = 'WON';
      audioManager.playSuccess();
      audioManager.stopBgm();
      if (resultTitleEl) resultTitleEl.textContent = '確保成功！';
      if (resultMessageEl) resultMessageEl.textContent = `ループ ${loopCount} 回で犯人を見つけた！`;
      if (resultOverlayEl) resultOverlayEl.style.display = 'flex';
      controls.unlock();
    } else {
      talkToHuman(human);
    }
    break;
  }
}

function beginGameFromUserAction() {
  if (gameState !== 'START') return;
  startGame();
}

document.addEventListener('keydown', (event) => {
  keys[event.code] = true;
  if (event.code === 'Enter') beginGameFromUserAction();
  if (event.code === 'Escape') controls.unlock();
  if (event.code === 'KeyE') talkToNearbyHuman();
});

document.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  if (gameState === 'START') {
    beginGameFromUserAction();
  } else if (gameState === 'PLAYING') {
    handleDetectClick();
  }
});

if (instructionsEl) {
  instructionsEl.addEventListener('click', (e) => {
    e.stopPropagation();
    beginGameFromUserAction();
  });
}

if (startButtonEl) {
  startButtonEl.addEventListener('click', (e) => {
    e.stopPropagation();
    beginGameFromUserAction();
  });
}

if (restartButtonEl) {
  restartButtonEl.addEventListener('click', (e) => {
    e.stopPropagation();
    loopCount = 1;
    controls.getObject().position.set(0, 1.7, 8);
    startGame();
  });
}

// If pointer lock is not available, still keep game playable.
controls.addEventListener('unlock', () => {});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updatePlayer(delta) {
  if (gameState !== 'PLAYING') return;

  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();

  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const dirMove = new THREE.Vector3();

  if (keys.KeyW || keys.ArrowUp) dirMove.add(forward);
  if (keys.KeyS || keys.ArrowDown) dirMove.sub(forward);
  if (keys.KeyA || keys.ArrowLeft) dirMove.sub(right);
  if (keys.KeyD || keys.ArrowRight) dirMove.add(right);

  if (dirMove.lengthSq() > 0) {
    dirMove.normalize().multiplyScalar(moveSpeed * delta);
    const currentPos = controls.getObject().position;
    const nextX = currentPos.x + dirMove.x;
    const nextZ = currentPos.z + dirMove.z;

    let blockedX = false;
    let blockedZ = false;
    for (const c of buildingColliders) {
      const hitX = Math.abs(nextX - c.x) < c.halfW && Math.abs(currentPos.z - c.z) < c.halfD;
      const hitZ = Math.abs(currentPos.x - c.x) < c.halfW && Math.abs(nextZ - c.z) < c.halfD;
      if (hitX) blockedX = true;
      if (hitZ) blockedZ = true;
      if (blockedX && blockedZ) break;
    }

    if (!blockedX) currentPos.x = nextX;
    if (!blockedZ) currentPos.z = nextZ;
    audioManager.playStep();
    wasMoving = true;
  } else if (wasMoving) {
    wasMoving = false;
  }

  const pos = controls.getObject().position;
  pos.x = Math.max(-HALF + 2, Math.min(HALF - 2, pos.x));
  pos.z = Math.max(-HALF + 2, Math.min(HALF - 2, pos.z));
  pos.y = 1.7;
}

function updateNpcs(now) {
  const updateTick = LOW_SPEC_MODE ? Math.floor(now / 33) % 3 === 0 : Math.floor(now / 33) % 2 === 0;
  if (!updateTick) return;

  for (const npc of npcs) {
    npc.position.x += npc.userData.vx;
    npc.position.z += npc.userData.vz;
    npc.rotation.y = Math.atan2(npc.userData.vx, npc.userData.vz);
    npc.position.y = Math.sin(now * 0.002 + npc.userData.phase) * 0.02;

    if (Math.abs(npc.position.x) > HALF - 4) npc.userData.vx *= -1;
    if (Math.abs(npc.position.z) > HALF - 4) npc.userData.vz *= -1;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const delta = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (gameState === 'PLAYING') {
    gameTimer -= delta;
    if (gameTimer <= 0) {
      triggerLoop();
    }
    updateHUD();
  }

  updatePlayer(delta);
  updateNpcs(now);
  renderer.render(scene, camera);
}

updateHUD();
animate();