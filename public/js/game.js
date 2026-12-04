/* ================= DOM ================= */
const scoreEl       = document.getElementById('score');
const goldaEl       = document.getElementById('golda');
const uiEl          = document.getElementById('ui');
const goldaHudEl    = document.getElementById('goldaHud');
const kumysEl       = document.getElementById('kumys');
const kumysFill     = document.getElementById('kumysFill');
const kumysStatusEl = document.getElementById('kumysStatus');
const pauseBtn      = document.getElementById('pauseBtn');
const pauseScreen   = document.getElementById('pauseScreen');
const eventBanner   = document.getElementById('eventBanner');

/* ================= РЕЖИМЫ ================= */
const MODE = {
  BOOT: 'boot', MENU: 'menu', PLAY: 'play', OVER: 'over', PAUSE: 'pause',
  SHOP: 'shop', SETTINGS: 'settings', CASINO: 'casino', OFFLINE: 'offline', CRASH: 'crash'
};
let mode = MODE.BOOT;

/* ================= ДАННЫЕ ИГРОКА ================= */
let hwid = Store.rawGet('hwid', null);
if (!hwid) {
  hwid = generateHwid();
  Store.rawSet('hwid', hwid);
}

let bestScore  = Store.get('best', 0);
let bestGolda  = Store.get('bestGolda', 0);
let totalGolda = Store.get('totalGolda', 0);
let ownedSkins = Store.get('ownedSkins', ['default', 'golda']);
let currentSkin = Store.rawGet('currentSkin', 'default');
let rank = Store.rawGet('rank', calcRank(totalGolda));

let goldMultiplier = 1;
let activeEvent = null;

function saveData() {
  Store.set('best', Math.floor(bestScore));
  Store.set('bestGolda', bestGolda);
  Store.set('totalGolda', totalGolda);
  Store.set('ownedSkins', ownedSkins);
  Store.rawSet('currentSkin', currentSkin);
  Store.rawSet('rank', rank);
}

/* ================= СЦЕНА ================= */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x777777);
scene.fog = new THREE.Fog(0x777777, 35, 110);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 5, 9);
camera.lookAt(0, 1.2, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const sun = new THREE.DirectionalLight(0xdddddd, 0.55);
sun.position.set(10, 25, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
scene.add(sun);

/* ================= ПЕРСОНАЖ ================= */
const player = new THREE.Group();

const skinMatDefault = new THREE.MeshLambertMaterial({ color: 0xe0ac8a });
const hairMatDefault = new THREE.MeshLambertMaterial({ color: 0x2a1a0a });
const shirtMat       = new THREE.MeshLambertMaterial({ color: 0xffffff });
const sweaterMat     = new THREE.MeshLambertMaterial({ color: 0x1a2a4a });
const tieMat         = new THREE.MeshLambertMaterial({ color: 0x111122 });
const pantsMat       = new THREE.MeshLambertMaterial({ color: 0x1a1a2a });
const shoeMat        = new THREE.MeshLambertMaterial({ color: 0x222222 });
const bagMat         = new THREE.MeshLambertMaterial({ color: 0x1a1a2a });
const strapMat       = new THREE.MeshLambertMaterial({ color: 0xdd3333 });

const darkSkinMat    = new THREE.MeshLambertMaterial({ color: 0x6b4a3a });
const darkHairMat    = new THREE.MeshLambertMaterial({ color: 0x1a1008 });
const chainMat       = new THREE.MeshLambertMaterial({ color: 0xffcc00, emissive: 0x664400 });

const manSkinMat     = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
const manHairMat     = new THREE.MeshLambertMaterial({ color: 0x111111 });
const hoodieBlackMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
const hoodieGrayMat  = new THREE.MeshLambertMaterial({ color: 0x666666 });
const stringMat      = new THREE.MeshLambertMaterial({ color: 0x111111 });

function buildPlayer(skinId) {
  while (player.children.length) player.remove(player.children[0]);

  const isGold = skinId.indexOf('gold') !== -1;
  const baseSkin = skinId.replace('_gold', '');

  let bodyColor, hairColor, skinColor;
  let isSchool = false, isGolda = false, isMan = false;

  if (baseSkin === 'default') {
    isSchool = true;
    bodyColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : sweaterMat;
    hairColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : hairMatDefault;
    skinColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : skinMatDefault;
  } else if (baseSkin === 'golda') {
    isGolda = true;
    skinColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : darkSkinMat;
    bodyColor = skinColor;
    hairColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : darkHairMat;
  } else if (baseSkin === 'man') {
    isMan = true;
    skinColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : manSkinMat;
    hairColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : manHairMat;
    bodyColor = isGold ? new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x664400 }) : hoodieBlackMat;
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.38), bodyColor);
  torso.position.y = 1.45; torso.castShadow = true; player.add(torso);

  if (isSchool) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.36), isGold ? bodyColor : shirtMat);
    collar.position.y = 1.93; collar.castShadow = true; player.add(collar);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.04), isGold ? bodyColor : tieMat);
    tie.position.set(0, 1.7, 0.2); player.add(tie);

    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.05), isGold ? bodyColor : tieMat);
    tieKnot.position.set(0, 1.92, 0.2); player.add(tieKnot);

    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.25), isGold ? bodyColor : bagMat);
    bag.position.set(0, 1.5, -0.32); bag.castShadow = true; player.add(bag);

    const strapGeo = new THREE.BoxGeometry(0.08, 0.7, 0.04);
    const strapL = new THREE.Mesh(strapGeo, isGold ? bodyColor : strapMat); strapL.position.set(-0.25, 1.6, 0.2);
    const strapR = new THREE.Mesh(strapGeo, isGold ? bodyColor : strapMat); strapR.position.set(0.25, 1.6, 0.2);
    player.add(strapL, strapR);
  } else if (isGolda) {
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 10), isGold ? bodyColor : chainMat);
      ring.position.set(Math.cos(angle) * 0.12, 1.75 + Math.sin(angle) * 0.12, 0.19);
      ring.rotation.x = Math.PI / 2;
      player.add(ring);
    }
    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), isGold ? bodyColor : chainMat);
    pendant.position.set(0, 1.62, 0.19);
    player.add(pendant);
  } else if (isMan) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.4), bodyColor);
    hood.position.set(0, 1.9, -0.05); player.add(hood);

    const grayStripe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.3, 0.39), isGold ? bodyColor : hoodieGrayMat);
    grayStripe.position.set(0, 1.15, 0); player.add(grayStripe);

    const stringGeo = new THREE.BoxGeometry(0.03, 0.25, 0.03);
    const stringL = new THREE.Mesh(stringGeo, isGold ? bodyColor : stringMat); stringL.position.set(-0.1, 1.75, 0.2);
    const stringR = new THREE.Mesh(stringGeo, isGold ? bodyColor : stringMat); stringR.position.set(0.1, 1.75, 0.2);
    player.add(stringL, stringR);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), skinColor);
  head.position.y = 2.22; head.castShadow = true; player.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), hairColor);
  hair.position.y = 2.27; player.add(hair);

  const earGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinColor); earL.position.set(-0.3, 2.2, 0);
  const earR = new THREE.Mesh(earGeo, skinColor); earR.position.set(0.3, 2.2, 0);
  player.add(earL, earR);

  const eyeGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const eyeMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.1, 2.24, 0.27);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set(0.1, 2.24, 0.27);
  player.add(eyeL, eyeR);

  function makeArm(side) {
    const arm = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), bodyColor);
    upper.position.y = -0.32; upper.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinColor);
    hand.position.y = -0.7;
    arm.add(upper, hand);
    arm.position.set(side * 0.48, 1.8, 0);
    player.add(arm);
    return arm;
  }

  function makeLeg(side) {
    const leg = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), isGold ? bodyColor : pantsMat);
    thigh.position.y = -0.42; thigh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.42), isGold ? bodyColor : shoeMat);
    shoe.position.set(0, -0.9, 0.08); shoe.castShadow = true;
    leg.add(thigh, shoe);
    leg.position.set(side * 0.18, 0.9, 0);
    player.add(leg);
    return leg;
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return { armL, armR, legL, legR };
}

let skinParts = null;
let armL = null, armR = null, legL = null, legR = null;

function applySkin(id) {
  currentSkin = id;
  skinParts = buildPlayer(id);
  armL = skinParts.armL;
  armR = skinParts.armR;
  legL = skinParts.legL;
  legR = skinParts.legR;
  saveData();
}

player.position.set(0, 0, 0);
scene.add(player);

/* ================= МАТЕРИАЛЫ МИРА ================= */
const bodyMat   = new THREE.MeshLambertMaterial({ color: 0x4a5a3a });
const trackMat  = new THREE.MeshLambertMaterial({ color: 0x222222 });
const turretMat = new THREE.MeshLambertMaterial({ color: 0x556b3f });
const wheelMat  = new THREE.MeshLambertMaterial({ color: 0x111111 });
const busGlass  = new THREE.MeshLambertMaterial({ color: 0x223344 });
const busPlain  = new THREE.MeshLambertMaterial({ color: 0xf2d21a });
const goldMat   = new THREE.MeshLambertMaterial({ color: 0xffcc00, emissive: 0x664400 });
const lowMat    = new THREE.MeshLambertMaterial({ color: 0xdd2222 });
const highMat   = new THREE.MeshLambertMaterial({ color: 0x2244dd });

const bossBallMat  = new THREE.MeshLambertMaterial({ color: 0xffcc00, emissive: 0x442200 });
const droneBodyMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
const dronePropMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
const bombMat      = new THREE.MeshLambertMaterial({ color: 0x111111 });

const tankTrackGeo = new THREE.BoxGeometry(0.5, 0.6, 2.4);
const tankBodyGeo  = new THREE.BoxGeometry(1.4, 0.7, 2.2);
const turretGeo    = new THREE.CylinderGeometry(0.5, 0.55, 0.5, 12);
const barrelGeo    = new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8);
const wheelGeo     = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12);
const goldGeo      = new THREE.BoxGeometry(0.7, 0.22, 0.4);
const bossBallGeo  = new THREE.SphereGeometry(2.0, 32, 32);

/* ================= ТАБЛИЧКИ 6уча ================= */
function makeCitySign(text, x, z) {
  const sign = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x777777 })
  );
  pole.position.y = 1.25; pole.castShadow = true; sign.add(pole);

  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a4d2e'; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12; ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 140px Arial';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 128);

  const texture = new THREE.CanvasTexture(canvas);
  const green = new THREE.MeshLambertMaterial({ color: 0x1a4d2e });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.2, 0.08),
    [green, green, green, green, new THREE.MeshLambertMaterial({ map: texture }), green]
  );
  board.position.y = 2.6; board.castShadow = true; sign.add(board);

  sign.position.set(x, 0, z);
  scene.add(sign);
  return sign;
}

const signs = [];
for (let i = 0; i < 6; i++) {
  signs.push(makeCitySign('6уча', -5.5, -i * 60 - 20));
  signs.push(makeCitySign('6уча',  5.5, -i * 60 - 40));
}

/* ================= ТАНК ================= */
function makeTankModel() {
  const tank = new THREE.Group();

  const trackL = new THREE.Mesh(tankTrackGeo, trackMat); trackL.position.set(-0.65, 0.3, 0);
  const trackR = new THREE.Mesh(tankTrackGeo, trackMat); trackR.position.set(0.65, 0.3, 0);
  const body = new THREE.Mesh(tankBodyGeo, bodyMat); body.position.y = 0.85;
  const turret = new THREE.Mesh(turretGeo, turretMat); turret.position.y = 1.45;
  const barrel = new THREE.Mesh(barrelGeo, turretMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.45, -1.1);

  tank.add(trackL, trackR, body, turret, barrel);
  tank.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return tank;
}

const sideTanks = [];
for (let i = 0; i < 8; i++) {
  const t1 = makeTankModel();
  t1.position.set(-8 - Math.random() * 3, 0, -i * 45 - 10);
  t1.rotation.y = Math.random() * 0.4 - 0.2;
  scene.add(t1); sideTanks.push(t1);

  const t2 = makeTankModel();
  t2.position.set(8 + Math.random() * 3, 0, -i * 45 - 30);
  t2.rotation.y = Math.random() * 0.4 - 0.2;
  scene.add(t2); sideTanks.push(t2);
}

/* ================= АВТОБУС ТЦК ================= */
let busSideTexture = null;

function getBusTexture() {
  if (busSideTexture) return busSideTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2d21a'; ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = '#1a3fa0'; ctx.fillRect(0, 180, 1024, 76);
  ctx.fillStyle = '#223';
  for (let i = 0; i < 8; i++) ctx.fillRect(40 + i * 120, 30, 90, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 90px Arial';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ТЦК', 512, 210);

  busSideTexture = new THREE.CanvasTexture(canvas);
  return busSideTexture;
}

function makeBus() {
  const bus = new THREE.Group();
  const sideMat = new THREE.MeshLambertMaterial({ map: getBusTexture() });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.2, 5.0),
    [sideMat, sideMat, busPlain, busPlain, busGlass, busGlass]
  );
  body.position.y = 1.5; body.castShadow = true;
  bus.add(body);

  [[-0.9, -1.5], [0.9, -1.5], [-0.9, 1.5], [0.9, 1.5]].forEach(function (p) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(p[0], 0.35, p[1]);
    bus.add(w);
  });

  bus.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return bus;
}

/* ================= ДОРОГА ================= */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 460),
  new THREE.MeshLambertMaterial({ color: 0x4a4a3a })
);
ground.rotation.x = -Math.PI / 2;
ground.position.z = -170;
ground.receiveShadow = true;
scene.add(ground);

(function buildRoad() {
  const lanes = [-2, 0, 2];

  lanes.forEach(function (lane) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 460),
      new THREE.MeshLambertMaterial({ color: 0x3a3a3a })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(lane, 0.01, -170);
    strip.receiveShadow = true;
    scene.add(strip);

    const curbGeo = new THREE.BoxGeometry(0.12, 0.15, 460);
    const curbMat = new THREE.MeshLambertMaterial({ color: 0x9a9a9a });
    [-0.98, 0.98].forEach(function (dx) {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(lane + dx, 0.075, -170);
      curb.receiveShadow = true;
      scene.add(curb);
    });

    const dashGeo = new THREE.PlaneGeometry(0.12, 2.5);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    const dashCount = 50;
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    const s = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < dashCount; i++) {
      m.compose(new THREE.Vector3(lane, 0.02, 10 - i * 8), q, s);
      dashes.setMatrixAt(i, m);
    }
    dashes.instanceMatrix.needsUpdate = true;
    scene.add(dashes);
  });
})();

/* ================= ПУЛ ОБЪЕКТОВ ================= */
const obstacles = [];
const pool = { gold: [], low: [], high: [], tank: [], bus: [], bossBall: [], drone: [] };

function makeGoldBar() {
  const o = new THREE.Mesh(goldGeo, goldMat);
  o.userData = { type: 'gold' };
  return o;
}

function makeLow() {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.4), lowMat);
  bar.position.y = 0.25;
  const legGeo = new THREE.BoxGeometry(0.15, 0.5, 0.15);
  const legL = new THREE.Mesh(legGeo, lowMat); legL.position.set(-0.65, 0.25, 0);
  const legR = new THREE.Mesh(legGeo, lowMat); legR.position.set(0.65, 0.25, 0);
  g.add(bar, legL, legR);
  g.userData = { type: 'low' };
  return g;
}

function makeHigh() {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.4), highMat);
  beam.position.y = 1.5;
  const postGeo = new THREE.BoxGeometry(0.15, 2.2, 0.15);
  const postL = new THREE.Mesh(postGeo, highMat); postL.position.set(-0.85, 1.1, 0);
  const postR = new THREE.Mesh(postGeo, highMat); postR.position.set(0.85, 1.1, 0);
  g.add(beam, postL, postR);
  g.userData = { type: 'high' };
  return g;
}

function makeTankObstacle() {
  const t = makeTankModel();
  t.userData = { type: 'tank', speedMul: 1 };
  return t;
}

function makeBusObstacle() {
  const b = makeBus();
  b.userData = { type: 'bus', speedMul: 1 };
  return b;
}

function makeBossBall() {
  const g = new THREE.Group();

  const ball = new THREE.Mesh(bossBallGeo, bossBallMat);
  ball.position.y = 2.0;
  ball.castShadow = true;
  g.add(ball);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const eyeGeo = new THREE.SphereGeometry(0.25, 16, 16);

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.6, 2.6, 1.95);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat); eyeR.position.set(0.6, 2.6, 1.95);

  const mouthGroup = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const mouthPiece = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.1), eyeMat);
    mouthPiece.position.set(i * 0.35, 1.5 + Math.abs(i) * 0.1, 1.95);
    mouthGroup.add(mouthPiece);
  }

  g.add(eyeL, eyeR, mouthGroup);
  g.userData = { type: 'bossBall', speedMul: 1.5, timeLeft: 180 };
  return g;
}

function makeDrone() {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.8), droneBodyMat);
  body.position.y = 2.5; body.castShadow = true;

  const propGeo = new THREE.BoxGeometry(1.2, 0.05, 0.1);
  const propL = new THREE.Mesh(propGeo, dronePropMat); propL.position.set(-0.6, 2.6, 0);
  const propR = new THREE.Mesh(propGeo, dronePropMat); propR.position.set(0.6, 2.6, 0);

  const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), bombMat);
  bomb.position.set(0, 2.1, 0);

  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4),
    new THREE.MeshLambertMaterial({ color: 0x885522 })
  );
  fuse.position.set(0, 2.35, 0);

  g.add(body, propL, propR, bomb, fuse);
  g.userData = { type: 'drone', speedMul: 1.8 + Math.random() * 0.4 };
  return g;
}

function acquire(type) {
  const list = pool[type];
  let obj = list.pop();
  if (!obj) {
    if (type === 'gold') obj = makeGoldBar();
    else if (type === 'low') obj = makeLow();
    else if (type === 'high') obj = makeHigh();
    else if (type === 'tank') obj = makeTankObstacle();
    else if (type === 'bus') obj = makeBusObstacle();
    else if (type === 'bossBall') obj = makeBossBall();
    else if (type === 'drone') obj = makeDrone();
  }
  scene.add(obj);
  return obj;
}

function release(obj) {
  const t = obj.userData.type;
  scene.remove(obj);
  pool[t].push(obj);
}

function spawnObstacle() {
  const r = Math.random();
  let type, z = -70;

  if (r < 0.30)      { type = 'gold'; }
  else if (r < 0.50) { type = 'low'; }
  else if (r < 0.68) { type = 'high'; }
  else if (r < 0.80) { type = 'tank'; z = -90; }
  else if (r < 0.88) { type = 'bus'; z = -100; }
  else if (r < 0.94) { type = 'bossBall'; z = -100; }
  else               { type = 'drone'; z = -110; }

  let lane = [-2, 0, 2][Math.floor(Math.random() * 3)];

  if (type === 'bossBall') {
    lane = Math.random() < 0.5 ? -2 : 2;
  }

  const obj = acquire(type);
  obj.position.set(lane, 0, z);
  obj.rotation.set(0, 0, 0);

  if (type === 'gold') obj.position.y = 0.9;
  if (type === 'tank') obj.userData.speedMul = 1.6 + Math.random() * 0.6;
  if (type === 'bus') obj.userData.speedMul = 1.3 + Math.random() * 0.5;
  if (type === 'bossBall') obj.userData.timeLeft = 180;
  if (type === 'drone') obj.userData.speedMul = 1.8 + Math.random() * 0.4;

  obstacles.push(obj);
}

/* ================= СОСТОЯНИЕ ================= */
let laneIndex = 1;
let targetX = 0;
let speed = 0.55;
let baseSpeed = 0.55;
let score = 0;
let golda = 0;
let spawnTimer = 0;

let vy = 0;
let isJumping = false;
let isSliding = false;
let slideTimer = 0;

const SLIDE_DURATION = 32;
const GRAVITY = -0.024;
const JUMP_POWER = 0.42;

let kumysReady = true;
let kumysCooldown = 0;
const KUMYS_COOLDOWN = 1800;
let kumysActive = false;
let kumysTimer = 0;
const KUMYS_DURATION = 300;
let kumysGlowOn = false;

/* ================= СОБЫТИЯ СЕРВЕРА ================= */
function setGoldEvent(mult, until, title) {
  goldMultiplier = mult > 0 ? mult : 1;
  activeEvent = { mult: goldMultiplier, until: until, title: title || ('Удача ×' + goldMultiplier) };
  updateEventBanner();
}

function clearGoldEvent() {
  goldMultiplier = 1;
  activeEvent = null;
  updateEventBanner();
}

function updateEventBanner() {
  if (!eventBanner) return;
  if (!activeEvent || activeEvent.until <= Date.now()) {
    if (activeEvent && activeEvent.until <= Date.now()) activeEvent = null;
    if (!activeEvent) goldMultiplier = 1;
    eventBanner.style.display = 'none';
    return;
  }
  eventBanner.textContent = '🔥 ' + activeEvent.title;
  eventBanner.style.display = 'block';
}

/* ================= УПРАВЛЕНИЕ ================= */
function moveLeft()  { if (mode === MODE.PLAY && laneIndex > 0) { laneIndex--; targetX = [-2, 0, 2][laneIndex]; } }
function moveRight() { if (mode === MODE.PLAY && laneIndex < 2) { laneIndex++; targetX = [-2, 0, 2][laneIndex]; } }
function jump()      { if (mode === MODE.PLAY && !isJumping && !isSliding) { vy = JUMP_POWER; isJumping = true; } }
function slide()     { if (mode === MODE.PLAY && !isJumping && !isSliding) { isSliding = true; slideTimer = SLIDE_DURATION; } }

function useKumys() {
  if (mode === MODE.PLAY && kumysReady && !kumysActive) {
    kumysReady = false;
    kumysActive = true;
    kumysTimer = KUMYS_DURATION;
    kumysCooldown = KUMYS_COOLDOWN;
    kumysEl.classList.add('active');
    kumysStatusEl.textContent = 'АКТИВЕН';
  }
}

function togglePause() {
  if (mode === MODE.PLAY) {
    mode = MODE.PAUSE;
    pauseScreen.style.display = 'flex';
    pauseBtn.style.display = 'none';
  } else if (mode === MODE.PAUSE) {
    mode = MODE.PLAY;
    pauseScreen.style.display = 'none';
    pauseBtn.style.display = 'block';
    clock.getDelta();
  }
}

/* ---------- КЛАВИАТУРА ---------- */
addEventListener('keydown', function (e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  if (e.code === 'Escape' && (mode === MODE.PLAY || mode === MODE.PAUSE)) {
    togglePause(); e.preventDefault(); return;
  }
  if (e.code === 'ArrowLeft')  moveLeft();
  if (e.code === 'ArrowRight') moveRight();
  if (e.code === 'ArrowUp')    jump();
  if (e.code === 'ArrowDown')  slide();
  if (e.code === 'Space')      useKumys();
  if (e.code === 'Enter' && (mode === MODE.MENU || mode === MODE.OVER)) startGame();
  e.preventDefault();
});

/* ---------- СВАЙПЫ + ДВОЙНОЙ ТАП ---------- */
let touchStartX = 0, touchStartY = 0, touchStartTime = 0;
let lastTapTime = 0;
const SWIPE_THRESHOLD = 30;
const DOUBLE_TAP_DELAY = 300;

addEventListener('touchstart', function (e) {
  if (mode !== MODE.PLAY) return;
  const t = e.changedTouches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
  touchStartTime = Date.now();
}, { passive: true });

addEventListener('touchend', function (e) {
  if (mode !== MODE.PLAY) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  const dt = Date.now() - touchStartTime;

  const now = Date.now();
  if (Math.abs(dx) < 15 && Math.abs(dy) < 15 && dt < 250) {
    if (now - lastTapTime < DOUBLE_TAP_DELAY) {
      useKumys();
      lastTapTime = 0;
      return;
    }
    lastTapTime = now;
    return;
  }

  if (Math.abs(dx) > Math.abs(dy)) {
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      if (dx > 0) moveRight(); else moveLeft();
    }
  } else {
    if (Math.abs(dy) > SWIPE_THRESHOLD) {
      if (dy < 0) jump(); else slide();
    }
  }
}, { passive: true });

/* ================= СБРОС МИРА ================= */
function resetWorld() {
  obstacles.forEach(function (o) { release(o); });
  obstacles.length = 0;

  laneIndex = 1; targetX = 0;
  speed = 0.55; baseSpeed = 0.55;
  score = 0; golda = 0;

  vy = 0; isJumping = false; isSliding = false; slideTimer = 0;

  kumysReady = true; kumysActive = false; kumysCooldown = 0; kumysTimer = 0;
  kumysGlowOn = false;

  player.position.set(0, 0, 0);
  player.rotation.set(0, 0, 0);

  if (legL) { legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); }
  if (armL) { armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0); }

  kumysEl.classList.remove('active');
  kumysStatusEl.textContent = 'готов';
  kumysFill.style.width = '100%';

  spawnTimer = 0;
  scoreEl.textContent = '0';
  goldaEl.textContent = '0';
}

/* ================= ИГРОВОЙ ЦИКЛ ================= */
const clock = new THREE.Clock();
let runPhase = 0;
let menuPhase = 0;
let gameInitialized = false;

function gameInit() {
  if (gameInitialized) return;
  gameInitialized = true;
  applySkin(currentSkin);
  resetWorld();
  animate();
}

function idleUpdate(dt) {
  menuPhase += dt * 0.03;

  player.position.set(0, 0, 0);
  player.rotation.y = Math.sin(menuPhase) * 0.35;
  player.rotation.x = 0;
  player.rotation.z = 0;
  player.position.y = Math.sin(menuPhase * 2) * 0.03;

  if (legL) {
    legL.rotation.x = Math.sin(menuPhase * 2) * 0.05;
    legR.rotation.x = -Math.sin(menuPhase * 2) * 0.05;
    armL.rotation.x = -Math.sin(menuPhase * 2) * 0.08;
    armR.rotation.x = Math.sin(menuPhase * 2) * 0.08;
  }

  camera.position.x = Math.sin(menuPhase * 0.5) * 3;
  camera.position.y = 4.2;
  camera.position.z = 6 + Math.cos(menuPhase * 0.5) * 0.5;
  camera.lookAt(0, 1.4, 0);
}

function updateGame(dt) {
  baseSpeed = 0.55 + score * 0.0006;
  speed = baseSpeed;
  if (speed > 2.2) speed = 2.2;

  score += speed * dt * 0.3;
  scoreEl.textContent = Math.floor(score);

  /* --- кумыс --- */
  if (kumysActive) {
    kumysTimer -= dt;
    if (kumysTimer <= 0) {
      kumysActive = false;
      kumysEl.classList.remove('active');
      kumysStatusEl.textContent = 'перезарядка';
    }
  }

  if (!kumysReady) {
    kumysCooldown -= dt;
    const pct = Math.max(0, 100 - (kumysCooldown / KUMYS_COOLDOWN) * 100);
    kumysFill.style.width = (100 - pct) + '%';
    if (kumysCooldown <= 0) {
      kumysReady = true;
      kumysStatusEl.textContent = 'готов';
      kumysFill.style.width = '100%';
    }
  }

  if (kumysActive !== kumysGlowOn) {
    kumysGlowOn = kumysActive;
    const hex = kumysActive ? 0x332200 : 0x000000;
    player.traverse(function (o) {
      if (o.isMesh && o.material && o.material.emissive) o.material.emissive.setHex(hex);
    });
  }

  /* --- движение по линиям --- */
  player.position.x += (targetX - player.position.x) * 0.18 * dt;

  /* --- прыжок / подкат / бег --- */
  if (isJumping) {
    player.position.y += vy * dt;
    vy += GRAVITY * dt;
    if (player.position.y <= 0) {
      player.position.y = 0; vy = 0; isJumping = false;
    }
  }

  if (isSliding) {
    slideTimer -= dt;
    const t = 1 - slideTimer / SLIDE_DURATION;
    const ease = Math.sin(t * Math.PI);

    player.rotation.x = ease * 1.05;
    player.position.y = -ease * 0.35;

    legL.rotation.x = ease * 1.2;
    legR.rotation.x = ease * 1.2;
    armL.rotation.x = -ease * 0.9;
    armR.rotation.x = -ease * 0.9;

    if (slideTimer <= 0) {
      isSliding = false;
      player.rotation.x = 0;
      player.position.y = 0;
      legL.rotation.x = legR.rotation.x = 0;
      armL.rotation.x = armR.rotation.x = 0;
    }
  } else if (isJumping) {
    legL.rotation.x = -0.8; legR.rotation.x = -0.8;
    armL.rotation.x = -1.5; armR.rotation.x = -1.5;
  } else {
    runPhase += dt * 0.35;
    const swing = Math.sin(runPhase) * 0.8;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing;
    armR.rotation.x = swing;
    player.position.y = Math.abs(Math.sin(runPhase)) * 0.05;
    player.rotation.z = Math.sin(runPhase * 0.5) * 0.03;
    player.rotation.x = 0;
  }

  /* --- спавн --- */
  const spawnThreshold = Math.max(10, 45 - speed * 20);
  spawnTimer += dt;
  if (spawnTimer > spawnThreshold) {
    spawnObstacle();
    spawnTimer = 0;
  }

  /* --- объекты --- */
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    const t = o.userData.type;

    if (t === 'bossBall') {
      o.position.z += speed * dt * o.userData.speedMul;
      o.children[0].rotation.x -= 0.05 * dt;
      o.userData.timeLeft -= dt;
      if (o.userData.timeLeft <= 0) {
        release(o); obstacles.splice(i, 1); continue;
      }
    } else if (t === 'drone') {
      o.position.z += speed * dt * o.userData.speedMul;
      o.children.forEach(function (c) {
        if (c.geometry && c.geometry.parameters && c.geometry.parameters.width === 1.2) {
          c.rotation.y += 0.5 * dt;
        }
      });
    } else if (t === 'tank' || t === 'bus') {
      o.position.z += speed * dt * o.userData.speedMul;
      o.position.x += Math.sin((o.position.z + i) * 0.05) * 0.005 * dt;
    } else {
      o.position.z += speed * dt;
    }

    if (t === 'gold') o.rotation.y += 0.08;

    /* --- коллизии --- */
    const dz = Math.abs(o.position.z - player.position.z);
    let dx;

    if (t === 'bossBall') {
      const distToBall = Math.abs(o.position.x - player.position.x);
      dx = distToBall < 2.5 ? 0 : 10;
    } else {
      dx = Math.abs(o.position.x - player.position.x);
    }

    if (dz < 1.1 && dx < 0.9) {
      if (t === 'gold') {
        golda += goldMultiplier;
        goldaEl.textContent = golda;
        release(o); obstacles.splice(i, 1); continue;
      } else if (t === 'low') {
        if (player.position.y < 0.8 && !kumysActive) { endGame(); return; }
        else if (kumysActive) { release(o); obstacles.splice(i, 1); continue; }
      } else if (t === 'high') {
        if (!isSliding && !kumysActive) { endGame(); return; }
        else if (kumysActive) { release(o); obstacles.splice(i, 1); continue; }
      } else if (t === 'tank' || t === 'bus') {
        const canDodge = (t === 'tank' && player.position.y > 0.85);
        if (!canDodge && !kumysActive) { endGame(); return; }
        else if (kumysActive) { release(o); obstacles.splice(i, 1); continue; }
      } else if (t === 'bossBall') {
        if (!kumysActive) { endGame(); return; }
        else { release(o); obstacles.splice(i, 1); continue; }
      } else if (t === 'drone') {
        if (!isSliding && !kumysActive) { endGame(); return; }
        else if (kumysActive) { release(o); obstacles.splice(i, 1); continue; }
      }
    }

    if (o.position.z > 14) {
      release(o); obstacles.splice(i, 1);
    }
  }

  /* --- окружение --- */
  sideTanks.forEach(function (t) {
    t.position.z += speed * dt;
    if (t.position.z > 15) t.position.z -= 360;
  });

  signs.forEach(function (s) {
    s.position.z += speed * dt;
    if (s.position.z > 15) s.position.z -= 360;
  });

  if (activeEvent && activeEvent.until <= Date.now()) clearGoldEvent();
}

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta() * 60, 2);

  if (mode === MODE.PLAY) {
    updateGame(dt);
    renderer.render(scene, camera);
    return;
  }

  if (mode === MODE.PAUSE || mode === MODE.OVER || mode === MODE.CRASH || mode === MODE.OFFLINE) {
    renderer.render(scene, camera);
    return;
  }

  idleUpdate(dt);
  renderer.render(scene, camera);
}

addEventListener('resize', function () {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});