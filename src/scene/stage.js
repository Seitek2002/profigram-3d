import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMaterials } from './kit.js';
import { buildClinic, makeWalker, ROOMS, STOREY, FACADE_H, WALL_H, X0, X1, Z0, Z1, PORTAL_SCREEN } from './clinic.js';
import { createBaker } from './bake.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
/* Разница азимутов по кратчайшей дуге, от −180 до 180. */
const turn = (a, b) => ((((b - a + 180) % 360) + 360) % 360) - 180;

/* Угол обзора по умолчанию — длинный объектив, макет выглядит как миниатюра. */
const FOV = 22;

/* Маршруты прохожих в локальных координатах этажей: замкнутые петли, без разворотов на месте. */
const WALKS = [
  { floor: 1, speed: 0.74, offset: 0.1, path: [[-4.0, 7.4], [-4.0, 4.6], [-7.8, 4.6], [-7.8, 7.4], [-4.0, 7.4]] },
  { floor: 1, speed: 0.86, offset: 0.45, path: [[-2.4, -0.25], [12.2, -0.25], [12.2, 0.3], [-2.4, 0.3], [-2.4, -0.25]] },
  { floor: 2, speed: 0.8, offset: 0.2, path: [[-7.4, -1.25], [12.2, -1.25], [12.2, -0.7], [-7.4, -0.7], [-7.4, -1.25]] },
];
const STRIDE = 1.36;

/*
 * Упрощённая страница «Интерактивной смены» для экрана монитора. Её видно издалека, пока камера
 * летит к стойке; ближе поверх неё проявляется настоящая страница. Координаты — CSS-пиксели
 * страницы шириной 1440 (широкое окно) или 390 (телефон): [x, y, ширина, высота, скругление, цвет].
 */
/* Цвета — по имени из палитры темы (SKETCH_COLORS ниже). */
const INK = 'ink';
const TEXT = 'text';
const CARD = 'card';
const GLASS = 'glass';
const DARK = 'dark';
const SAGE = 'sage';
const SKETCH_WIDE = [
  [44, 26, 24, 24, 12, DARK],
  [78, 32, 92, 13, 6, INK],
  [1053, 34, 82, 9, 4, TEXT],
  [1170, 34, 82, 9, 4, TEXT],
  [1277, 16, 106, 44, 22, DARK],
  [42, 148, 176, 36, 18, GLASS],
  [56, 162, 8, 8, 4, 'dot'],
  [72, 162, 128, 8, 4, TEXT],
  [46, 222, 556, 44, 10, INK],
  [46, 312, 452, 44, 10, INK],
  [882, 294, 428, 10, 5, TEXT],
  [882, 322, 418, 10, 5, TEXT],
  [882, 350, 250, 10, 5, TEXT],
  [42, 426, 1340, 74, 26, GLASS],
  [48, 432, 186, 62, 20, CARD],
  ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [
    [66 + i * 190, 446, 34, 8, 4, TEXT],
    [66 + i * 190, 466, 62 + ((i * 23) % 30), 10, 5, INK],
  ]),
  [42, 556, 58, 24, 12, SAGE],
  [116, 563, 74, 9, 4, TEXT],
  [44, 607, 306, 28, 8, INK],
  [44, 652, 330, 28, 8, INK],
  [44, 716, 400, 9, 4, TEXT],
  [44, 743, 392, 9, 4, TEXT],
  [44, 770, 410, 9, 4, TEXT],
  [42, 812, 410, 140, 20, CARD],
  [512, 545, 870, 440, 24, CARD],
  [540, 572, 10, 10, 5, 'accent'],
  [558, 572, 120, 9, 4, TEXT],
  [1240, 562, 116, 28, 14, 'tint'],
  [540, 640, 182, 22, 6, INK],
  [540, 686, 812, 106, 18, SAGE],
  [566, 712, 48, 8, 4, TEXT],
  [566, 734, 104, 30, 6, INK],
  [726, 712, 120, 8, 4, TEXT],
  [726, 734, 140, 16, 6, INK],
  [726, 762, 190, 8, 4, TEXT],
  [1162, 716, 170, 44, 22, DARK],
  [540, 812, 150, 8, 4, TEXT],
  [540, 838, 812, 64, 16, 'soft'],
];
const SKETCH_TALL = [
  [14, 20, 24, 24, 12, DARK],
  [46, 26, 80, 12, 6, INK],
  [268, 12, 96, 40, 20, DARK],
  [16, 84, 174, 36, 18, GLASS],
  [30, 98, 8, 8, 4, 'dot'],
  [46, 98, 126, 8, 4, TEXT],
  [16, 148, 278, 34, 9, INK],
  [16, 196, 226, 34, 9, INK],
  [16, 256, 344, 9, 4, TEXT],
  [16, 282, 330, 9, 4, TEXT],
  [16, 308, 350, 9, 4, TEXT],
  [16, 334, 60, 9, 4, TEXT],
  [12, 372, 390, 68, 24, GLASS],
  [18, 378, 86, 56, 18, CARD],
  [30, 392, 34, 8, 4, TEXT],
  [30, 410, 58, 10, 5, INK],
  [122, 392, 34, 8, 4, TEXT],
  [122, 410, 82, 10, 5, INK],
  [236, 392, 34, 8, 4, TEXT],
  [236, 410, 84, 10, 5, INK],
  [16, 460, 60, 26, 13, SAGE],
  [92, 468, 72, 9, 4, TEXT],
  [16, 510, 250, 30, 8, INK],
  [16, 552, 236, 30, 8, INK],
  [16, 604, 340, 9, 4, TEXT],
  [16, 630, 330, 9, 4, TEXT],
  [16, 656, 300, 9, 4, TEXT],
  [16, 682, 200, 9, 4, TEXT],
  [12, 704, 350, 96, 18, CARD],
  [12, 818, 350, 220, 20, CARD],
];

/* Текст — бледными полосами: тонкий шрифт страницы издалека выглядит светлее сплошной заливки.
   В тёмной теме страница сценариев тёмная, и рисунок на мониторе тоже. */
const SKETCH_COLORS = {
  light: {
    page: '#e9e8e4',
    top: '#efeeea',
    bottom: '#e8e7e2',
    ink: 'rgba(28, 32, 30, 0.3)',
    text: 'rgba(74, 80, 76, 0.2)',
    card: '#fbfbf9',
    glass: 'rgba(255, 255, 255, 0.6)',
    dark: '#1f2522',
    sage: '#dcebd6',
    dot: '#2c5842',
    accent: '#a8c79c',
    tint: 'rgba(28, 32, 30, 0.07)',
    soft: '#f2f1ee',
  },
  dark: {
    page: '#121715',
    top: '#161c19',
    bottom: '#111614',
    ink: 'rgba(236, 235, 230, 0.34)',
    text: 'rgba(185, 190, 184, 0.22)',
    card: '#1b2220',
    glass: 'rgba(255, 255, 255, 0.06)',
    dark: '#e9e8e3',
    sage: 'rgba(168, 199, 156, 0.2)',
    dot: '#b7d5ab',
    accent: '#a8c79c',
    tint: 'rgba(255, 255, 255, 0.08)',
    soft: '#1f2724',
  },
};

/*
 * Свет макета в каждой теме. Меняются только значения (цвет, яркость), а не набор источников,
 * поэтому смена темы не перекомпилирует шейдеры и проходит без рывка.
 * Тёмная тема — макет в тёмной студии: рассеянного света меньше, тени глубже, ключевой свет
 * чуть теплее, холодный контровой подсвечивает края, а экраны мониторов светятся.
 */
const LOOKS = {
  light: {
    exposure: 1.0,
    env: 0.3,
    hemi: ['#fdfdfb', '#c6c2ba', 0.72],
    sun: ['#fff7ec', 2.95],
    fill: ['#e6eef2', 0.4],
    catcher: ['#34322d', 0.16],
    screens: 0.1,
    guides: '#59605b',
    pool: [
      [0, 'rgba(40,36,30,0.3)'],
      [0.55, 'rgba(40,36,30,0.13)'],
      [1, 'rgba(40,36,30,0)'],
    ],
  },
  dark: {
    exposure: 0.95,
    env: 0.17,
    hemi: ['#e4ebf2', '#3b403d', 0.46],
    sun: ['#ffeedb', 2.75],
    fill: ['#a9bfd3', 0.62],
    catcher: ['#000000', 0.3],
    screens: 0.35,
    guides: '#a3aca6',
    /* Под макетом — мягкое пятно света, как от софита на тёмном полу. */
    pool: [
      [0, 'rgba(214,228,220,0.12)'],
      [0.55, 'rgba(214,228,220,0.045)'],
      [1, 'rgba(214,228,220,0)'],
    ],
  },
};

function sketchShift(g, x, y, w, h, wide, colors) {
  const items = wide ? SKETCH_WIDE : SKETCH_TALL;
  const s = w / (wide ? 1440 : 390);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const bg = g.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, colors.top);
  bg.addColorStop(1, colors.bottom);
  g.fillStyle = bg;
  g.fillRect(x, y, w, h);
  for (const [ix, iy, iw, ih, r, color] of items) {
    g.fillStyle = colors[color];
    g.beginPath();
    if (g.roundRect) g.roundRect(x + ix * s, y + iy * s, iw * s, ih * s, r * s);
    else g.rect(x + ix * s, y + iy * s, iw * s, ih * s);
    g.fill();
  }
  g.restore();
}

export class Stage {
  constructor(canvas, { shots, getRect, getClip, mobile = false, motion = true, slow = 1, theme = 'light', onFrame, onLost }) {
    this.canvas = canvas;
    this.theme = LOOKS[theme] ? theme : 'light';
    this.shots = shots;
    this.getRect = getRect;
    /* Необязательная область отсечения: на телефоне макет рисуется только внутри «окна». */
    this.getClip = getClip || null;
    this.cleared = false;
    this.mobile = mobile;
    this.motion = motion;
    /* Замедление перелётов для отладки (?debug&slow=N). */
    this.slow = slow;
    /* Фоновое движение (прохожие, лёгкое покачивание камеры) можно остановить кнопкой. */
    this.ambient = motion;
    this.onFrame = onFrame;
    this.dprCap = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 2);
    this.slowFrames = 0;
    this.p = 0;
    this.target = 0;
    this.flight = null;
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    this.hover = null;
    this.intro = motion ? 0 : 1;
    this.last = performance.now();
    this.lastRender = 0;
    this.forceRender = true;
    this.running = false;
    this.bench = [];
    /* Переход к странице сценариев: 0 — обычный тур, 1 — камера вплотную к монитору регистратуры. */
    this.portalU = 0;
    this.portalAnim = null;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1000);

    const hemi = new THREE.HemisphereLight('#fdfdfb', '#c6c2ba', 0.72);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff7ec', 2.95);
    const dir = new THREE.Vector3(-0.56, 0.78, 0.3).normalize();
    sun.position.copy(dir.multiplyScalar(70));
    sun.target.position.set(0, 1.5, 0);
    sun.castShadow = true;
    const size = mobile ? 1536 : 2048;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.radius = 2.4;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 30, far: 120 });
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#e6eef2', 0.4);
    fill.position.set(40, 22, 30);
    scene.add(fill);
    this.lights = { hemi, sun, fill };

    const materials = createMaterials();
    this.materials = materials;
    const clinic = buildClinic(materials);
    this.clinic = clinic;
    scene.add(clinic.siteGroup, clinic.f1, clinic.f2, clinic.guides);

    /* Тень-подложка под зданием и «ловец» теней. */
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.ShadowMaterial({ color: '#34322d', opacity: 0.16 }),
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.56;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);
    this.catcher = shadowCatcher.material;
    this.groundBlob = this.makeGroundBlob();
    scene.add(this.groundBlob);
    this.screen = this.makeScreen();
    this.applyLook();

    this.walkers = [];
    if (!mobile && motion) {
      WALKS.forEach((w, i) => {
        const actor = makeWalker(materials, i);
        actor.mesh.castShadow = false;
        const group = new THREE.Group();
        group.name = `walker-${i}`;
        const blob = new THREE.Mesh(
          new THREE.CircleGeometry(0.3, 24),
          new THREE.MeshBasicMaterial({ color: '#2b2720', transparent: true, opacity: 0.13, depthWrite: false }),
        );
        blob.rotation.x = -Math.PI / 2;
        blob.position.y = w.floor === 1 ? 0.04 : 0.065;
        group.add(actor.mesh, blob);
        (w.floor === 1 ? clinic.f1 : clinic.f2).add(group);
        const lengths = [];
        let total = 0;
        for (let k = 1; k < w.path.length; k++) {
          const l = Math.hypot(w.path[k][0] - w.path[k - 1][0], w.path[k][1] - w.path[k - 1][1]);
          lengths.push(l);
          total += l;
        }
        this.walkers.push({ ...w, actor, group, lengths, total, s: w.offset * total, phase: i * 1.7, heading: null });
      });
      this.updateWalkers(0);
    }

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.tmp = new THREE.Vector3();
    this.alinaKey = '';
    this.f2Casting = true;
    this.lastLift = -999;

    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        this.stop();
        if (onLost) onLost();
      },
      { once: true },
    );

    this.resize();
    this.applyPose(this.poseAt(0));
    renderer.shadowMap.needsUpdate = true;
  }

  /*
   * Пятно под зданием: в светлой теме — мягкая тень, в тёмной — свет на полу.
   * Текстуры для обеих тем готовятся сразу: перезаливка текстуры в момент смены темы
   * стоила бы видимого рывка, а замена готовой — бесплатна.
   */
  makeGroundBlob() {
    const pools = {};
    for (const [theme, look] of Object.entries(LOOKS)) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 30, 128, 128, 128);
      for (const [at, color] of look.pool) grd.addColorStop(at, color);
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      pools[theme] = tex;
    }
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 34),
      new THREE.MeshBasicMaterial({ map: pools[this.theme], transparent: true, depthWrite: false, toneMapped: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0.6, -0.555, 0.4);
    mesh.renderOrder = -1;
    mesh.userData.pools = pools;
    return mesh;
  }

  /* Текстуры всех тем сразу загружаем в видеопамять. */
  uploadThemeTextures() {
    for (const tex of Object.values(this.groundBlob.userData.pools)) this.renderer.initTexture(tex);
    for (const v of Object.values(this.screen.variants)) this.renderer.initTexture(v.texture);
  }

  /* ——— Тема ——— */

  applyLook() {
    const look = LOOKS[this.theme];
    const { hemi, sun, fill } = this.lights;
    hemi.color.set(look.hemi[0]);
    hemi.groundColor.set(look.hemi[1]);
    hemi.intensity = look.hemi[2];
    sun.color.set(look.sun[0]);
    sun.intensity = look.sun[1];
    fill.color.set(look.fill[0]);
    fill.intensity = look.fill[1];
    this.renderer.toneMappingExposure = look.exposure;
    this.scene.environmentIntensity = look.env;
    this.catcher.color.set(look.catcher[0]);
    this.catcher.opacity = look.catcher[1];
    this.materials.screen.emissiveIntensity = look.screens;
    this.clinic.guides.material.color.set(look.guides);
    this.groundBlob.material.map = this.groundBlob.userData.pools[this.theme];
    this.screen.mesh.material.map = this.screen.variants[this.theme].texture;
  }

  setTheme(theme) {
    if (!LOOKS[theme] || theme === this.theme) return;
    this.theme = theme;
    this.applyLook();
    /* Рисуем сразу, а не в следующем кадре: под раскрывающимся кругом макет уже в новом свете. */
    if (this.running && this.currentPose) this.render();
    this.wake();
  }

  /* Экран свободного монитора регистратуры: светится уменьшенной страницей сценариев. */
  makeScreen() {
    const S = PORTAL_SCREEN;
    const w = S.width - 2 * S.bezel;
    const h = S.height - 2 * S.bezel;
    /* Свой рисунок для каждой темы — смена темы только подменяет текстуру. */
    const variants = {};
    for (const theme of Object.keys(LOOKS)) {
      const canvas = document.createElement('canvas');
      canvas.height = 384;
      canvas.width = Math.round((384 * w) / h);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      variants[theme] = { canvas, texture };
    }
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: variants[this.theme].texture, toneMapped: false }),
    );
    mesh.position.fromArray(S.center);
    mesh.rotation.y = Math.PI;
    mesh.name = 'portal-screen';
    this.clinic.f1.add(mesh);
    return { mesh, variants, w, h, aspect: 0 };
  }

  /* Рисунок на экране повторяет раскладку страницы при текущих пропорциях окна браузера. */
  drawScreen() {
    const sc = this.screen;
    const A = this.width / Math.max(1, this.height);
    if (Math.abs(A - sc.aspect) < 0.004) return;
    sc.aspect = A;
    const { pw, ph } = this.portalSize();
    for (const [theme, { canvas, texture }] of Object.entries(sc.variants)) {
      const g = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const colors = SKETCH_COLORS[theme];
      g.fillStyle = colors.page;
      g.fillRect(0, 0, W, H);
      const rw = (pw / sc.w) * W;
      const rh = (ph / sc.h) * H;
      sketchShift(g, (W - rw) / 2, (H - rh) / 2, rw, rh, A >= 1, colors);
      texture.needsUpdate = true;
      /* Рисунок другой темы загружаем сейчас же, а не в момент её включения. */
      if (theme !== this.theme) this.renderer.initTexture(texture);
    }
  }

  /* ——— Подготовка: всё тяжёлое делаем до показа, чтобы потом ничего не дёргалось ——— */

  async prepare(onProgress = () => {}) {
    const report = async (p, step) => {
      onProgress(p, step);
      await nextFrame();
    };
    await report(0.12, 'build');

    this.bakeShadows();
    await report(0.34, 'shadows');

    /* Все варианты шейдеров (кабинеты с подсветкой, Алина, направляющие) компилируем сразу. */
    const intro = this.intro;
    this.intro = 1;
    this.warmVisibility(true);
    try {
      if (this.renderer.compileAsync) await this.renderer.compileAsync(this.scene, this.camera);
      else this.renderer.compile(this.scene, this.camera);
    } catch (err) {
      this.renderer.compile(this.scene, this.camera);
    }
    await report(0.56, 'shaders');

    /* Прогон всех ракурсов: геометрия и тени загружаются в видеопамять заранее. */
    for (let i = 0; i < this.shots.length; i++) {
      this.applyPose(this.shotPose(i));
      if (i === 0) this.warmVisibility(true);
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.scene, this.camera);
      await report(0.56 + (0.28 * (i + 1)) / this.shots.length, 'views');
    }
    /* Ракурсы у монитора регистратуры — для перехода к странице сценариев. */
    for (const u of [0.6, 1]) {
      this.applyPose(this.portalPose(this.shotPose(1), u));
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.scene, this.camera);
    }
    this.warmVisibility(false);
    this.uploadThemeTextures();

    this.calibrate();
    this.intro = intro;
    this.alinaKey = '';
    this.lastLift = -999;
    this.applyPose(this.poseAt(this.p));
    this.renderer.shadowMap.needsUpdate = true;
    await report(1, 'ready');
  }

  bakeShadows() {
    const { clinic, scene } = this;
    const baker = createBaker(this.renderer);
    const hide = [clinic.alina, ...this.walkers.map((w) => w.group)];
    const lift = clinic.f2.position.y;
    clinic.f2.position.y = STOREY;
    clinic.f2.updateMatrixWorld(true);
    try {
      const ground = baker.bake(scene, {
        show: [clinic.siteGroup, clinic.f1],
        hide,
        bounds: [-21, -15, 21, 17],
        floorY: -0.56,
        clip: 0.012,
        height: 1.6,
        texel: 0.05,
        near: 0.08,
        far: 0.55,
        mix: 0.5,
      });
      const f1 = baker.bake(scene, {
        show: [clinic.siteGroup, clinic.f1],
        hide,
        bounds: [-14.62, -9.62, 14.62, 10.92],
        floorY: 0,
        clip: 0.035,
        height: 1.25,
        texel: 0.024,
        near: 0.05,
        far: 0.28,
        mix: 0.55,
      });
      const f2 = baker.bake(scene, {
        show: [clinic.f2],
        hide,
        bounds: [X0 - 0.37, Z0, X1 + 0.37, Z1 + 0.47],
        floorY: STOREY,
        clip: 0.062,
        height: 1.25,
        texel: 0.024,
        near: 0.05,
        far: 0.28,
        mix: 0.55,
      });
      scene.add(baker.overlay(ground, { y: -0.553, strength: 0.55 }));
      clinic.f1.add(baker.overlay(f1, { y: 0.031, strength: 0.6 }));
      clinic.f2.add(baker.overlay(f2, { y: 0.058, strength: 0.6 }));
    } finally {
      clinic.f2.position.y = lift;
      clinic.f2.updateMatrixWorld(true);
      baker.dispose();
    }
  }

  /* На время прогрева показываем всё, что иначе появляется позже. */
  warmVisibility(on) {
    const { clinic } = this;
    for (const hl of Object.values(clinic.highlights)) hl.userData.setWeight(on ? 1 : 0);
    if (on) {
      clinic.guides.visible = true;
      clinic.alina.visible = true;
      clinic.f2.visible = true;
    } else {
      this.alinaKey = '';
    }
  }

  /* Подбираем плотность пикселей так, чтобы кадр укладывался в бюджет с запасом. */
  calibrate() {
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const device = window.devicePixelRatio || 1;
    const cap = Math.min(device, 2);
    const levels = [2, 1.75, 1.5, 1.25, 1].filter((d) => d <= cap + 0.01);
    if (!levels.length) levels.push(Math.max(0.75, cap));
    const budget = this.mobile ? 12 : 9;
    this.applyPose(this.shotPose(0));
    let chosen = levels[levels.length - 1];
    for (const d of levels) {
      this.dprCap = d;
      this.resize();
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.scene, this.camera);
      sync();
      const frames = 5;
      const t0 = performance.now();
      for (let i = 0; i < frames; i++) {
        this.renderer.shadowMap.needsUpdate = true;
        this.renderer.render(this.scene, this.camera);
        sync();
      }
      const ms = (performance.now() - t0) / frames;
      this.bench.push([d, Math.round(ms * 10) / 10]);
      if (ms <= budget) {
        chosen = d;
        break;
      }
    }
    this.dprCap = chosen;
    this.resize();
  }

  /* ——— Позы камеры ——— */

  shotPose(index) {
    const s = this.shots[clamp(index, 0, this.shots.length - 1)];
    const floorY = s.floor === 2 ? STOREY + s.lift : 0;
    return {
      t: [s.target[0], floorY + s.target[1], s.target[2]],
      az: s.az,
      el: s.el,
      radius: s.radius,
      fov: s.fov || FOV,
      lift: s.lift,
      rect: this.getRect(s.layout, index),
      drift: s.drift || 0,
      rooms: s.room ? { [s.room]: 1 } : {},
      alina: s.alina || null,
      index,
    };
  }

  /*
   * Переход между двумя ракурсами. Камера не скользит по прямой, а перелетает по дуге:
   * разворачивается вокруг здания по кратчайшему пути, по дороге поднимается и отходит,
   * чтобы было видно, откуда и куда она летит, и опускается уже в новом кабинете.
   * В середине пути объектив становится длиннее — пролёт выглядит как обзор макета-миниатюры,
   * а в кабинете снова чувствуется глубина.
   */
  mix(a, b, e) {
    const dist = Math.hypot(b.t[0] - a.t[0], b.t[1] - a.t[1], b.t[2] - a.t[2]);
    const daz = turn(a.az, b.az);
    const swing = Math.abs(daz);
    const arc = Math.sin(Math.PI * e);
    /* Между кабинетами — заметный подъём; из обзора в кабинет и обратно камера летит без «горки». */
    const close = Math.min(a.radius, b.radius) / Math.max(a.radius, b.radius);
    /* Смена этажа: второй этаж улетает или садится. Камера отходит дальше, чтобы этаж
       проходил за краем кадра, а не перед самым объективом. */
    const floorSwap = Math.max(a.lift, b.lift) > 30 && Math.min(a.lift, b.lift) < 1;
    const hop = Math.min(20, dist * 0.9 + swing * 0.12) * close;
    const back = (Math.min(0.5, dist / 26 + swing / 360) + (floorSwap ? 0.6 : 0)) * close;
    /* Разворот сосредоточен в середине пути: сначала камера трогается, в конце — успокаивается. */
    const eTurn = smooth(e);
    /* Второй этаж возвращается заранее и мягко садится, пока камера ещё подлетает. Улетает он
       зеркально: сначала камера отходит от кабинета, потом этаж поднимается и открывает первый.
       Из общего плана (этаж уже приподнят) — улетает сразу, чтобы не нависать над кадром. */
    let liftE;
    if (b.lift <= a.lift) liftE = smooth((e - 0.1) / 0.7);
    else liftE = a.lift < 1 ? smooth((e - 0.2) / 0.7) : 1 - Math.pow(1 - e, 2.6);
    const rooms = {};
    const wa = 1 - smooth(e * 2.1);
    const wb = smooth((e - 0.45) * 1.9);
    for (const [k, v] of Object.entries(a.rooms)) rooms[k] = (rooms[k] || 0) + v * wa;
    for (const [k, v] of Object.entries(b.rooms)) rooms[k] = Math.max(rooms[k] || 0, v * wb);
    for (const k of Object.keys(rooms)) if (a.rooms[k] && b.rooms[k]) rooms[k] = 1;
    const fa = a.fov || FOV;
    const fb = b.fov || FOV;
    return {
      t: [lerp(a.t[0], b.t[0], e), lerp(a.t[1], b.t[1], e), lerp(a.t[2], b.t[2], e)],
      az: a.az + daz * eTurn,
      el: Math.min(76, lerp(a.el, b.el, e) + hop * arc),
      /* Масштаб меняется по логарифму — наезд из общего плана в кабинет выглядит равномерным. */
      radius: Math.exp(lerp(Math.log(a.radius), Math.log(b.radius), e)) * (1 + back * arc),
      fov: lerp(lerp(fa, fb, e), FOV, arc * (floorSwap ? 1 : 0.45)),
      lift: lerp(a.lift, b.lift, liftE),
      rect: {
        x: lerp(a.rect.x, b.rect.x, e),
        y: lerp(a.rect.y, b.rect.y, e),
        w: lerp(a.rect.w, b.rect.w, e),
        h: lerp(a.rect.h, b.rect.h, e),
      },
      drift: lerp(a.drift, b.drift, e),
      rooms,
      alina: e < 0.5 ? a.alina : b.alina,
    };
  }

  poseAt(p) {
    const n = this.shots.length;
    const i = clamp(Math.floor(p), 0, n - 1);
    const j = Math.min(n - 1, i + 1);
    const f = clamp(p - i, 0, 1);
    if (i === j || f < 1e-4) return this.shotPose(i);
    return this.mix(this.shotPose(i), this.shotPose(j), easeSine(f));
  }

  /* Скролл задаёт непрерывную позицию тура. */
  setProgress(t) {
    this.target = clamp(t, 0, this.shots.length - 1);
    if (!this.motion && !this.flight) this.p = this.target;
    this.wake();
  }

  /* Расстояние от камеры до цели: у обычных ракурсов оно следует из радиуса и рамки кадра. */
  poseDist(pose) {
    if (pose.dist) return pose.dist;
    const r = pose.rect;
    const fov = (pose.fov || FOV) * DEG;
    const targetPx = Math.max(60, 0.5 * Math.min(r.w, r.h));
    return (pose.radius * (this.height / 2)) / (Math.tan(fov / 2) * targetPx);
  }

  /* ——— Переход к странице сценариев ———
     Камера облетает здание, опускается к стойке регистратуры и подходит к свободному монитору
     так близко, что страница на его экране совпадает с окном браузера. */

  /* Страница на экране вписана в него с пропорциями окна браузера. */
  portalSize() {
    const S = PORTAL_SCREEN;
    const sw = S.width - 2 * S.bezel;
    const sh = S.height - 2 * S.bezel;
    const A = this.width / Math.max(1, this.height);
    return A >= sw / sh ? { pw: sw, ph: sw / A } : { pw: sh * A, ph: sh };
  }

  /*
   * u от 0 до 1. Расстояние до цели уменьшается по логарифму — приближение выглядит равномерным
   * на любом масштабе. Пока камера дальше пяти метров, она облетает здание и меняет цель,
   * оставаясь выше стен; ближе — только опускается к экрану, глядя на него всё прямее.
   */
  portalPose(base, u) {
    const S = PORTAL_SCREEN;
    const fovDeg = base.fov || FOV;
    const dF = this.portalSize().ph / 2 / Math.tan((fovDeg * DEG) / 2);
    const d0 = Math.max(this.poseDist(base), dF * 2);
    const L0 = Math.log(d0);
    const LF = Math.log(dF);
    const LO = Math.log(clamp(5, dF * 1.5, d0 * 0.9));
    const kO = clamp((L0 - LO) / (L0 - LF), 0.2, 0.8);
    const a = smooth(u / kO);
    const b = smooth((u - kO) / (1 - kO));
    let az = S.az;
    while (az - base.az > 180) az -= 360;
    while (az - base.az < -180) az += 360;
    const EL_MID = 36;
    const liftE = 1 - Math.pow(1 - clamp(u / kO, 0, 1), 2.6);
    const fade = 1 - smooth(u / (kO * 0.6));
    const rooms = {};
    for (const [id, w] of Object.entries(base.rooms)) rooms[id] = w * fade;
    const r = base.rect;
    return {
      t: [lerp(base.t[0], S.center[0], a), lerp(base.t[1], S.center[1], a), lerp(base.t[2], S.center[2], a)],
      az: lerp(base.az, az, a),
      el: u <= kO ? lerp(base.el, EL_MID, a) : lerp(EL_MID, 0, b),
      dist: Math.exp(lerp(L0, LF, u)),
      radius: base.radius,
      fov: fovDeg,
      lift: lerp(base.lift, Math.max(base.lift, 40), liftE),
      rect: { x: lerp(r.x, 0, a), y: lerp(r.y, 0, a), w: lerp(r.w, this.width, a), h: lerp(r.h, this.height, a) },
      drift: base.drift * (1 - a),
      rooms,
      alina: base.alina,
      portal: u,
    };
  }

  /* Углы страницы на экране монитора в координатах окна — по ним кладётся настоящая страница. */
  portalQuad() {
    if (this.portalU <= 0) return null;
    const S = PORTAL_SCREEN;
    const { pw, ph } = this.portalSize();
    const cam = this.camera;
    const v = this.tmp;
    const pts = [];
    /* Зритель смотрит в +z, поэтому его «право» — это −x. */
    for (const [ox, oy] of [[pw / 2, ph / 2], [-pw / 2, ph / 2], [-pw / 2, -ph / 2], [pw / 2, -ph / 2]]) {
      v.set(S.center[0] + ox, S.center[1] + oy, S.center[2]).applyMatrix4(cam.matrixWorldInverse);
      if (v.z > -cam.near) return null;
      v.applyMatrix4(cam.projectionMatrix);
      pts.push([((v.x + 1) / 2) * this.width, ((1 - v.y) / 2) * this.height]);
    }
    const ys = pts.map((p) => p[1]);
    return { pts, w: this.width, h: this.height, s: (Math.max(...ys) - Math.min(...ys)) / this.height };
  }

  /* to: 1 — к монитору, 0 — обратно к главе. onDone вызывается после последнего кадра перехода. */
  setPortal(to, { instant = false, duration = 2000, onDone = null } = {}) {
    to = clamp(to, 0, 1);
    const span = Math.abs(to - this.portalU);
    if (instant || !this.motion || span < 1e-4) {
      this.portalAnim = null;
      this.portalU = to;
      this.forceRender = true;
      this.wake();
      if (onDone) requestAnimationFrame(() => requestAnimationFrame(onDone));
      return;
    }
    this.portalAnim = { from: this.portalU, to, start: performance.now(), duration: duration * Math.max(0.5, span), onDone };
    this.wake();
  }

  /* Переход через несколько глав — прямой пролёт, без промежуточных кабинетов. */
  flyTo(index) {
    if (!this.motion) {
      this.p = this.target = index;
      this.wake();
      return;
    }
    const from = this.currentPose || this.poseAt(this.p);
    const to = this.shotPose(index);
    const dist = Math.hypot(to.t[0] - from.t[0], to.t[2] - from.t[2]) + Math.abs(to.t[1] - from.t[1]) * 2;
    this.flight = { from, to: index, start: performance.now(), duration: (1100 + Math.min(900, dist * 40)) * this.slow };
    this.target = index;
    this.wake();
  }

  /* ——— Применение позы ——— */

  applyPose(pose) {
    const { clinic, camera } = this;
    this.currentPose = pose;

    const introLift = (1 - easeInOut(this.intro)) * 14;
    const lift = pose.lift + introLift;
    clinic.f2.position.y = STOREY + lift;
    clinic.f2.visible = lift < 34;
    const casting = lift < 13;
    if (casting !== this.f2Casting) {
      this.f2Casting = casting;
      clinic.f2.traverse((o) => {
        if (o.isMesh && o.material !== this.materials.glass && o.material.type !== 'MeshBasicMaterial') o.castShadow = casting;
      });
    }
    if (Math.abs(lift - this.lastLift) > 1e-3) {
      this.lastLift = lift;
      this.renderer.shadowMap.needsUpdate = true;
      this.updateGuides(lift);
    }

    for (const [id, hl] of Object.entries(clinic.highlights)) {
      let w = pose.rooms[id] || 0;
      if (this.hover === id) w = Math.max(w, 0.55);
      hl.userData.setWeight(w);
    }

    this.updateAlina(pose.alina);

    const W = this.width;
    const H = this.height;
    const r = pose.rect;
    const dist = this.poseDist(pose);
    camera.fov = pose.fov || FOV;

    const time = performance.now() * 0.001;
    const drift = this.motion && this.ambient ? pose.drift * Math.sin(time * 0.16) * 3.2 : 0;
    /* У монитора камера должна встать точно напротив экрана, поэтому отклик на курсор гасим. */
    const portal = pose.portal || 0;
    const sway = 1 - smooth(portal * 2.5);
    const az = (pose.az + drift + this.pointer.sx * 2.2 * sway) * DEG;
    const el = clamp(pose.el - this.pointer.sy * 1.4 * sway, portal > 0 ? -10 : 8, 80) * DEG;
    const [tx, ty, tz] = pose.t;
    camera.position.set(tx + dist * Math.cos(el) * Math.sin(az), ty + dist * Math.sin(el), tz + dist * Math.cos(el) * Math.cos(az));
    camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, tz);
    camera.near = Math.max(0.05, dist * 0.35);
    camera.far = dist * 2 + 80;
    camera.setViewOffset(W, H, W / 2 - (r.x + r.w / 2), H / 2 - (r.y + r.h / 2), W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  updateGuides(lift) {
    const { guides } = this.clinic;
    const bottom = FACADE_H + 0.02;
    const top = STOREY + lift - 0.44;
    const show = top - bottom > 0.8 && lift < 16;
    guides.visible = show;
    if (!show) return;
    const pos = guides.geometry.attributes.position;
    const corners = [
      [X0 - 0.02, Z1 + 0.02],
      [X1 + 0.02, Z1 + 0.02],
      [X1 + 0.02, Z0 - 0.02],
      [X0 - 0.02, Z0 - 0.02],
    ];
    corners.forEach(([x, z], i) => {
      pos.setXYZ(i * 2, x, bottom, z);
      pos.setXYZ(i * 2 + 1, x, top, z);
    });
    pos.needsUpdate = true;
    guides.computeLineDistances();
    guides.material.opacity = 0.5 * smooth((top - bottom - 0.8) / 2) * (1 - smooth((lift - 10) / 6));
  }

  updateAlina(spec) {
    const { alina, alinaActor, halo, f1, f2 } = this.clinic;
    const key = spec ? `${spec.floor}:${spec.pose}:${spec.x}:${spec.z}:${spec.ry || 0}` : 'none';
    if (key === this.alinaKey) return;
    this.alinaKey = key;
    this.renderer.shadowMap.needsUpdate = true;
    if (!spec) {
      alina.visible = false;
      return;
    }
    alina.visible = true;
    const parent = spec.floor === 2 ? f2 : f1;
    if (alina.parent !== parent) parent.add(alina);
    alina.position.set(spec.x, 0, spec.z);
    alina.rotation.set(0, spec.ry || 0, 0);
    alinaActor.pose(spec.pose);
    /* Кольцо под ногами — только когда Алина стоит. */
    halo.visible = spec.pose === 'stand';
    halo.position.set(0, spec.floor === 2 ? 0.066 : 0.04, 0);
  }

  updateWalkers(dt) {
    for (const w of this.walkers) {
      w.s = (w.s + dt * w.speed) % w.total;
      let s = w.s;
      let i = 0;
      while (i < w.lengths.length - 1 && s > w.lengths[i]) {
        s -= w.lengths[i];
        i++;
      }
      const a = w.path[i];
      const b = w.path[i + 1];
      const f = clamp(s / w.lengths[i], 0, 1);
      const x = lerp(a[0], b[0], f);
      const z = lerp(a[1], b[1], f);
      const target = Math.atan2(b[0] - a[0], b[1] - a[1]);
      if (w.heading === null) w.heading = target;
      const diff = ((((target - w.heading + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      w.heading += diff * Math.min(1, dt * 5);
      w.group.position.set(x, 0, z);
      w.group.rotation.y = w.heading;
      w.phase += (dt * w.speed * TAU) / STRIDE;
      w.actor.pose('walk', { phase: w.phase });
    }
  }

  /* ——— Проекция и выбор кабинета ——— */

  anchor(roomId, height = WALL_H + 0.35) {
    const room = ROOMS[roomId];
    const y = room.floor === 2 ? this.clinic.f2.position.y : 0;
    return this.project(room.pin[0], y + height, room.pin[1]);
  }

  project(x, y, z) {
    const v = this.tmp.set(x, y, z).project(this.camera);
    return {
      x: ((v.x + 1) / 2) * this.width,
      y: ((1 - v.y) / 2) * this.height,
      visible: v.z < 1 && v.z > -1,
    };
  }

  roomVisible(roomId) {
    const room = ROOMS[roomId];
    if (room.floor === 1) return true;
    return this.clinic.f2.visible && this.clinic.f2.position.y < STOREY + 14;
  }

  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const lift = this.clinic.f2.position.y - STOREY;
    const candidates = this.clinic.pickables.filter((p) =>
      p.userData.floor === 1 ? lift > 3 : this.roomVisible(p.userData.room),
    );
    const hits = this.raycaster.intersectObjects(candidates, false);
    return hits.length ? hits[0].object.userData.room : null;
  }

  setHover(id) {
    if (this.hover === id) return;
    this.hover = id;
    this.wake();
  }

  setPointer(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.wake();
  }

  /* ——— Цикл ——— */

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.drawScreen();
    this.forceRender = true;
    this.wake();
  }

  wake() {
    this.forceRender = true;
    if (!this.running) return;
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  start() {
    this.running = true;
    this.last = performance.now();
    this.wake();
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  render() {
    const { renderer } = this;
    const clip = this.getClip ? this.getClip() : null;
    const area = clip || this.currentPose.rect;
    /* Если окно с макетом целиком за пределами экрана (телефон, читаем текст), не рисуем. */
    if (area.y + area.h < -40 || area.y > this.height + 40) {
      if (!this.cleared) {
        renderer.setScissorTest(false);
        renderer.clear();
        this.cleared = true;
      }
      return false;
    }
    this.cleared = false;
    if (clip) {
      const y0 = clamp(clip.y, 0, this.height);
      const y1 = clamp(clip.y + clip.h, 0, this.height);
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissor(0, this.height - y1, this.width, Math.max(0, y1 - y0));
      renderer.setScissorTest(true);
      renderer.render(this.scene, this.camera);
      renderer.setScissorTest(false);
    } else {
      renderer.render(this.scene, this.camera);
    }
    return true;
  }

  tick(now) {
    this.raf = 0;
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let essential = this.forceRender;

    if (this.intro < 1) {
      this.intro = Math.min(1, this.intro + dt / 2.1);
      essential = true;
    }

    let portalDone = null;
    if (this.portalAnim) {
      const pa = this.portalAnim;
      const k = clamp((now - pa.start) / pa.duration, 0, 1);
      this.portalU = lerp(pa.from, pa.to, easeInOut(k));
      essential = true;
      if (k >= 1) {
        this.portalAnim = null;
        this.portalU = pa.to;
        portalDone = pa.onDone;
      }
    }

    let pose;
    if (this.flight) {
      const f = this.flight;
      const k = clamp((now - f.start) / f.duration, 0, 1);
      pose = this.mix(f.from, this.shotPose(f.to), easeInOut(k));
      if (k >= 1) {
        this.flight = null;
        this.p = this.target = f.to;
      }
      essential = true;
    } else {
      const diff = this.target - this.p;
      if (Math.abs(diff) > 1e-4) {
        this.p += diff * (1 - Math.exp(-dt * 7));
        essential = true;
      } else {
        this.p = this.target;
      }
      pose = this.poseAt(this.p);
    }
    if (this.portalU > 1e-4) pose = this.portalPose(pose, this.portalU);

    const ps = this.pointer;
    const k = 1 - Math.exp(-dt * 4);
    ps.sx += (ps.x - ps.sx) * k;
    ps.sy += (ps.y - ps.sy) * k;
    if (Math.abs(ps.x - ps.sx) + Math.abs(ps.y - ps.sy) > 1e-3) essential = true;

    const ambient = this.motion && this.ambient && (pose.drift > 0.01 || this.walkers.length > 0);
    if (this.walkers.length && this.motion && this.ambient) this.updateWalkers(dt);

    /* Только фоновое движение — рисуем 30 кадров в секунду: глазу незаметно, видеокарте вдвое легче. */
    if (!essential && ambient && now - this.lastRender < 30) {
      this.raf = requestAnimationFrame((t) => this.tick(t));
      return;
    }

    this.applyPose(pose);
    const drawn = this.render();
    if (drawn) {
      this.lastRender = now;
      if (essential) this.govern(dt);
    }
    if (this.onFrame) this.onFrame(this);
    this.forceRender = false;

    if (essential || ambient) this.raf = requestAnimationFrame((t) => this.tick(t));
    if (portalDone) portalDone();
  }

  /* Страховка: если кадры стабильно не успевают, ступенькой снижаем плотность пикселей. */
  govern(dt) {
    this.slowFrames = dt > 1 / 36 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 3);
    if (this.slowFrames < 90) return;
    this.slowFrames = 0;
    if (this.dprCap > 1.01) {
      this.dprCap = Math.max(1, this.dprCap - 0.25);
      this.resize();
    }
  }
}
