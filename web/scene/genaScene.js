import * as THREE from 'three';
import {
  createGlowTexture,
  createIslandGrassTexture,
  createLalibelaStoneTextures,
  createPitStoneTexture,
  createRockUndersideTexture,
  createTibebStripDataUrl,
} from './textures.js';
import { buildGiftMesh } from './giftBuilder.js';

const PIT_HALF = 4.05; // Square carved trench opening half-size (inner cross church sits inside)
const PIT_DEPTH = 2.65;
const ISLAND_RADIUS = 10.6;

// Precomputed natural gift placement spots around Bete Giyorgis outside the sunken pit
const GIFT_SLOTS = [
  { x: 3.1, z: 5.15, ry: 0.45 },
  { x: -1.65, z: 5.55, ry: -0.35 },
  { x: 5.2, z: 2.35, ry: 1.1 },
  { x: 1.1, z: 6.2, ry: 0.15 },
  { x: -4.2, z: 4.5, ry: -0.6 },
  { x: 5.65, z: -1.4, ry: 1.45 },
  { x: -5.3, z: 2.1, ry: -1.1 },
  { x: 4.2, z: -4.6, ry: 2.1 },
  { x: -3.2, z: -5.4, ry: -2.2 },
  { x: 0.5, z: 7.45, ry: -0.15 },
  { x: 6.8, z: 0.4, ry: 0.85 },
  { x: -6.4, z: -0.8, ry: -1.6 },
  { x: 2.8, z: 6.9, ry: 0.65 },
  { x: -2.9, z: 6.95, ry: -0.4 },
  { x: 6.5, z: 3.8, ry: 1.25 },
  { x: -5.8, z: 4.1, ry: -0.7 },
];

export class GenaScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.onGiftClick = callbacks.onGiftClick || (() => {});
    this.onReady = callbacks.onReady || (() => {});

    this.reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1f2344, 0.0175);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false, // Needed for instant 9:16 Story PNG capture
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.canvas.parentElement.clientWidth<850?1.35:1.6));
    this.renderer.setSize(this.canvas.parentElement.clientWidth, this.canvas.parentElement.clientHeight);
    this.renderer.shadowMap.enabled = this.canvas.parentElement.clientWidth>850;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(44, this.canvas.parentElement.clientWidth / this.canvas.parentElement.clientHeight, 0.1, 180);

    // Smooth camera orbit / focus states
    this.mode = 'landing'; // 'landing' | 'owner' | 'wrap' | 'giftFocus'
    this.targetOrbit = { theta: 0.56, phi: 1.08, radius: 21 };
    this.currentOrbit = { ...this.targetOrbit };
    this.defaultOrbit = { ...this.targetOrbit };
    this.targetLookAt = new THREE.Vector3(-2.3, 1.9, -0.2);
    this.currentLookAt = this.targetLookAt.clone();

    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // Dynamic refs
    this.clock = new THREE.Clock();
    this.flames = [];
    this.flickerLights = [];
    this.giftMeshes = [];
    this.showcaseGifts = [];
    this.previewGift = null;
    this.particles = [];
    this.starHalo = null;
    this.starsMesh = null;
    this.islandGroup = new THREE.Group();
    this.scene.add(this.islandGroup);

    this.glowTex = createGlowTexture('rgba(255,248,215,1)', 'rgba(255,175,70,0.52)');
    this.coolGlowTex = createGlowTexture('rgba(255,252,235,1)', 'rgba(205,216,255,0.45)');

    this.buildSkyAndMountains();
    this.buildLights();
    this.buildFloatingIsland();
    this.buildBeteGiyorgis();
    this.buildGrassAndFlowers();
    this.buildTreesAndTukul();
    this.buildPilgrimsAndClergy();
    this.buildCandlesAndLanterns();
    this.buildStarOfBethlehem();
    const count=150, particles=new THREE.BufferGeometry();
    const pos=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const a=Math.random()*2*Math.PI,dist=5+Math.random()*6;
      pos.set([Math.sin(a)*dist,Math.random()*8,Math.cos(a)*dist],i*3);
    }
    particles.setAttribute('position',new THREE.BufferAttribute(pos,3));
    this.sparks=new THREE.Points(particles,new THREE.PointsMaterial({color:0xffc851,size:.24,map:this.glowTex,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false}));
    this.islandGroup.add(this.sparks);

    this.bindEvents();
    this.setMode("landing");
    this.currentOrbit={...this.targetOrbit};
    this.currentLookAt.copy(this.targetLookAt);
    this.animate();

    window.setTimeout(() => this.onReady(), 120);
  }

  buildSkyAndMountains() {
    // Rich twilight sky dome transitioning from midnight indigo to dusty plum horizon
    const skyGeo = new THREE.SphereGeometry(95, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#141838') },
        midColor: { value: new THREE.Color('#2f2756') },
        horizonColor: { value: new THREE.Color('#443569') },
        bottomColor: { value: new THREE.Color('#1d2344') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
          col = mix(col, topColor, smoothstep(0.22, 0.78, h));
          if (h < 0.0) {
            col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.4, h));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Starfield
    const starCount = 1800;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (0.38+Math.random()*.16) * Math.PI;
      const r = 25 + Math.random() * 16;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r + 1.5;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8e7,
      size: 0.28,
      fog:false,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.starsMesh = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starsMesh);

    // Layered dark purple-blue Simien / Lasta mountain silhouette rings
    const layers = [
      { radius: 44, baseHeight: 1.8, amp: 2.3, color: 0x26294b, y: -8.1 },
      { radius: 60, baseHeight: 4.0, amp: 3.1, color: 0x312a54, y: -8.6 },
    ];
    layers.forEach((layer, idx) => {
      const segs = 96;
      const shapeGeo = new THREE.BufferGeometry();
      const verts = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const h =
          layer.baseHeight +
          Math.sin(a * 5 + idx * 1.4) * layer.amp * 0.55 +
          Math.sin(a * 11 - idx * 0.8) * layer.amp * 0.28 +
          Math.cos(a * 17 + idx) * layer.amp * 0.14;
        verts.push(Math.cos(a) * layer.radius, layer.y - 16, Math.sin(a) * layer.radius);
        verts.push(Math.cos(a) * layer.radius, layer.y + h, Math.sin(a) * layer.radius);
      }
      const indices = [];
      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      shapeGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      shapeGeo.setIndex(indices);
      shapeGeo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({
        color: layer.color,
        side: THREE.DoubleSide,
        fog: true,
      });
      this.scene.add(new THREE.Mesh(shapeGeo, mat));
    });

    // Soft valley mist cloud layers below the floating island
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x2a3159,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const mist1 = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mistMat);
    mist1.rotation.x = -Math.PI / 2;
    mist1.position.y = -7.6;
    this.scene.add(mist1);
  }

  buildLights() {
    // Cool indigo-violet twilight ambient fill
    const hemi = new THREE.HemisphereLight(0xbbbff1, 0x4b3b34, 1.06);
    this.scene.add(hemi);

    // Soft moonlight directional rim light
    const moon = new THREE.DirectionalLight(0xcdd4ff, 0.95);
    moon.position.set(-14, 22, -16);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.near = 2;
    moon.shadow.camera.far = 55;
    const d = 14;
    moon.shadow.camera.left = -d;
    moon.shadow.camera.right = d;
    moon.shadow.camera.top = d;
    moon.shadow.camera.bottom = -d;
    moon.shadow.bias = -0.0006;
    this.scene.add(moon);

    // Warm golden sanctuary glow rising from the church windows
    const warmCore = new THREE.PointLight(0xffb859, 48, 24, 1.4);
    warmCore.position.set(0, 1.8, 0);
    this.islandGroup.add(warmCore);
    this.flickerLights.push({ light: warmCore, base: 48, speed: 3.1, phase: 0 });

    // Front doorway spill light casting warm orange across the sunken pit & front lawn
    const doorLight = new THREE.PointLight(0xffb355, 32, 16, 1.4);
    doorLight.position.set(0, 0.2, 4.1);
    this.islandGroup.add(doorLight);
    this.flickerLights.push({ light: doorLight, base: 32, speed: 4.3, phase: 1.7 });

    // Warm front grass fill light illuminating foreground gifts and bows clearly
    const lawnFill = new THREE.PointLight(0xffcf88, 16, 14, 1.45);
    lawnFill.position.set(3.2, 2.2, 6.4);
    this.islandGroup.add(lawnFill);

    // Side gentle warm rim light for stone definition
    const sideWarm = new THREE.PointLight(0xf6a154, 16, 15, 1.5);
    sideWarm.position.set(5.1, 1.3, 2.1);
    this.islandGroup.add(sideWarm);
    this.flickerLights.push({ light: sideWarm, base: 16, speed: 2.8, phase: 3.2 });
  }

  buildFloatingIsland() {
    const grassTex = createIslandGrassTexture();
    const pitStoneTex = createPitStoneTexture();
    const rockTex = createRockUndersideTexture();

    // Top circular grassy ring WITH a square hole carved out for the sunken church pit
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, ISLAND_RADIUS, 0, Math.PI * 2, false);

    const hole = new THREE.Path();
    hole.moveTo(-PIT_HALF, -PIT_HALF);
    hole.lineTo(PIT_HALF, -PIT_HALF);
    hole.lineTo(PIT_HALF, PIT_HALF);
    hole.lineTo(-PIT_HALF, PIT_HALF);
    hole.closePath();
    ringShape.holes.push(hole);

    const topGeo = new THREE.ShapeGeometry(ringShape, 48);
    topGeo.rotateX(-Math.PI / 2);

    // Remap planar UVs so grass radial texture centers cleanly
    const pos = topGeo.attributes.position;
    const uvs = [];
    for (let i = 0; i < pos.count; i++) {
      uvs.push(pos.getX(i) / (ISLAND_RADIUS * 2) + 0.5, pos.getZ(i) / (ISLAND_RADIUS * 2) + 0.5);
    }
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.94,
      metalness: 0.0,
    });
    const topRing = new THREE.Mesh(topGeo, grassMat);
    topRing.receiveShadow = true;
    this.islandGroup.add(topRing);

    // Pit floor (solid rock floor down at -PIT_DEPTH)
    const pitMat = new THREE.MeshStandardMaterial({
      map: pitStoneTex,
      roughness: 0.92,
      metalness: 0.04,
    });
    const pitFloor = new THREE.Mesh(
      new THREE.BoxGeometry(PIT_HALF * 2 + 0.4, 0.5, PIT_HALF * 2 + 0.4),
      pitMat
    );
    pitFloor.position.y = -PIT_DEPTH - 0.25;
    pitFloor.receiveShadow = true;
    this.islandGroup.add(pitFloor);

    // 4 carved inner vertical rock walls enclosing the sunken courtyard
    const wallThick = 0.28;
    const wallSpecs = [
      { w: PIT_HALF * 2 + wallThick, d: wallThick, x: 0, z: -PIT_HALF },
      { w: PIT_HALF * 2 + wallThick, d: wallThick, x: 0, z: PIT_HALF },
      { w: wallThick, d: PIT_HALF * 2 + wallThick, x: -PIT_HALF, z: 0 },
      { w: wallThick, d: PIT_HALF * 2 + wallThick, x: PIT_HALF, z: 0 },
    ];
    wallSpecs.forEach((ws) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ws.w, PIT_DEPTH + 0.06, ws.d), pitMat);
      m.position.set(ws.x, -PIT_DEPTH / 2 - 0.01, ws.z);
      m.receiveShadow = true;
      m.castShadow = true;
      this.islandGroup.add(m);
    });

    // Subtle stone lip rim framing the pit edge
    const lipMat = new THREE.MeshStandardMaterial({
      map: pitStoneTex,
      roughness: 0.88,
      color: 0xc29380,
    });
    const lipSpecs = [
      { w: PIT_HALF * 2 + 0.55, d: 0.34, x: 0, z: -PIT_HALF - 0.02 },
      { w: PIT_HALF * 2 + 0.55, d: 0.34, x: 0, z: PIT_HALF + 0.02 },
      { w: 0.34, d: PIT_HALF * 2 + 0.55, x: -PIT_HALF - 0.02, z: 0 },
      { w: 0.34, d: PIT_HALF * 2 + 0.55, x: PIT_HALF + 0.02, z: 0 },
    ];
    lipSpecs.forEach((ls) => {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(ls.w, 0.14, ls.d), lipMat);
      lip.position.set(ls.x, 0.02, ls.z);
      lip.receiveShadow = true;
      this.islandGroup.add(lip);
    });

    // Sculpted rocky volcanic underside cone (openEnded = true so it NEVER plugs the sunken pit!)
    const underGeo = new THREE.CylinderGeometry(ISLAND_RADIUS * 1.005, 1.35, 6.4, 36, 6, true);
    const up = underGeo.attributes.position;
    for (let i = 0; i < up.count; i++) {
      const vx = up.getX(i);
      const vy = up.getY(i);
      const vz = up.getZ(i);
      const a = Math.atan2(vz, vx);
      const t = (vy + 3.2) / 6.4; // 0 bottom, 1 top
      if (t < 0.96) {
        const crag =
          1 +
          Math.sin(a * 7 + vy * 0.9) * 0.09 +
          Math.cos(a * 11 - vy * 1.3) * 0.07;
        up.setX(i, vx * crag);
        up.setZ(i, vz * crag);
        if (t < 0.25) {
          up.setY(i, vy + Math.sin(a * 5) * 0.55);
        }
      }
    }
    underGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      roughness: 0.96,
      metalness: 0.04,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const under = new THREE.Mesh(underGeo, rockMat);
    under.position.y = -3.22;
    this.islandGroup.add(under);

    // Floating craggy mini basalt rocks underneath for dreamy Lalibela floating effect
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const dist = 5.4 + (i % 3) * 1.5;
      const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.22, 0), rockMat);
      crag.position.set(Math.cos(a) * dist, -5.2 - (i % 2) * 1.1, Math.sin(a) * dist);
      crag.rotation.set(i * 0.7, i * 1.2, i * 0.4);
      this.islandGroup.add(crag);
    }

    // Rear/side trench staircase hint leading down to the church
    const stepMat = new THREE.MeshStandardMaterial({ map: pitStoneTex, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.55), stepMat);
      step.position.set(0, -i * 0.44 - 0.18, -PIT_HALF + 0.4 + i * 0.44);
      step.receiveShadow = true;
      this.islandGroup.add(step);
    }
  }

  buildBeteGiyorgis() {
    const { map, bumpMap } = createLalibelaStoneTextures();
    const stoneMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.06,
      roughness: 0.87,
      metalness: 0.04,
    });

    const trimMat = new THREE.MeshStandardMaterial({
      map,
      color: 0xc8826a,
      roughness: 0.84,
      metalness: 0.03,
    });

    const glowWinMat = new THREE.MeshBasicMaterial({ color: 0xffdf8d });
    const glowCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf });

    const church = new THREE.Group();
    church.position.y = -PIT_DEPTH;

    const armW = 2.65;
    const armL = 5.6;
    const bodyH = 6.2;

    // Intersecting cruciform monolith arms (Greek cross)
    const armNS = new THREE.Mesh(new THREE.BoxGeometry(armW, bodyH, armL), stoneMat);
    armNS.position.y = bodyH / 2;
    armNS.castShadow = true;
    armNS.receiveShadow = true;
    church.add(armNS);

    const armEW = new THREE.Mesh(new THREE.BoxGeometry(armL, bodyH, armW), stoneMat);
    armEW.position.y = bodyH / 2;
    armEW.castShadow = true;
    armEW.receiveShadow = true;
    church.add(armEW);

    // Carved stepped plinth base
    for (let s = 0; s < 3; s++) {
      const h = 0.24;
      const pad = (3 - s) * 0.22;
      const pNS = new THREE.Mesh(new THREE.BoxGeometry(armW + pad, h, armL + pad), trimMat);
      pNS.position.y = s * h + h / 2;
      pNS.receiveShadow = true;
      church.add(pNS);
      const pEW = new THREE.Mesh(new THREE.BoxGeometry(armL + pad, h, armW + pad), trimMat);
      pEW.position.y = s * h + h / 2;
      pEW.receiveShadow = true;
      church.add(pEW);
    }

    // Horizontal stone cornice bands mimicking Aksumite strata
    for (const bandY of [2.55, 5.15, 6.18]) {
      const bNS = new THREE.Mesh(new THREE.BoxGeometry(armW + 0.18, 0.2, armL + 0.18), trimMat);
      bNS.position.y = bandY;
      church.add(bNS);
      const bEW = new THREE.Mesh(new THREE.BoxGeometry(armL + 0.18, 0.2, armW + 0.18), trimMat);
      bEW.position.y = bandY;
      church.add(bEW);
    }

    // Triple nested sculpted cross roof relief (Bete Giyorgis's famous signature)
    for (let tier = 0; tier < 3; tier++) {
      const shrink = tier * 0.56;
      const y = bodyH + 0.08 + tier * 0.16;
      const rNS = new THREE.Mesh(new THREE.BoxGeometry(armW - shrink, 0.14, armL - shrink), trimMat);
      rNS.position.y = y;
      rNS.castShadow = true;
      rNS.receiveShadow = true;
      church.add(rNS);
      const rEW = new THREE.Mesh(new THREE.BoxGeometry(armL - shrink, 0.14, armW - shrink), trimMat);
      rEW.position.y = y;
      rEW.castShadow = true;
      rEW.receiveShadow = true;
      church.add(rEW);
    }

    // Helper: create ogival arched upper window with glowing interior & cruciform stone mullion (zero z-fighting!)
    const makeUpperWindow = () => {
      const wGroup = new THREE.Group();
      const winShape = new THREE.Shape();
      winShape.moveTo(-0.34, -0.58);
      winShape.lineTo(0.34, -0.58);
      winShape.lineTo(0.34, 0.12);
      winShape.quadraticCurveTo(0.32, 0.5, 0, 0.68);
      winShape.quadraticCurveTo(-0.32, 0.5, -0.34, 0.12);
      winShape.closePath();

      // Protruding stone surround arch brow pushed clearly behind the glowing pane
      const frameGeo = new THREE.ExtrudeGeometry(winShape, { depth: 0.09, bevelEnabled: false });
      const frame = new THREE.Mesh(frameGeo, trimMat);
      frame.scale.set(1.26, 1.18, 1);
      frame.position.set(0, 0.01, -0.04);
      wGroup.add(frame);

      // Glowing glass pane strictly in front of frame front face (0.05)
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(winShape), glowWinMat);
      glass.position.z = 0.075;
      wGroup.add(glass);

      const core = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.68), glowCoreMat);
      core.position.set(0, -0.08, 0.095);
      wGroup.add(core);

      // Cruciform stone mullions clearly proud of glass
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.18, 0.05), stoneMat);
      vBar.position.set(0, 0.02, 0.12);
      wGroup.add(vBar);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.085, 0.05), stoneMat);
      hBar.position.set(0, -0.02, 0.12);
      wGroup.add(hBar);

      // Soft warm glow halo radiating from arched window
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(2.1, 2.35, 1);
      halo.position.set(0, 0.02, 0.25);
      wGroup.add(halo);

      return wGroup;
    };

    // Helper: create lower Aksumite blind/recessed square window with protruding lintel bosses
    const makeLowerWindow = () => {
      const wGroup = new THREE.Group();
      const recess = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x3b1f18, roughness: 0.95 })
      );
      wGroup.add(recess);

      // Outer stone lintels
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.13, 0.18), trimMat);
      frameTop.position.set(0, 0.36, 0.04);
      wGroup.add(frameTop);
      const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.13, 0.18), trimMat);
      frameBot.position.set(0, -0.36, 0.04);
      wGroup.add(frameBot);
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.85, 0.18), trimMat);
      frameL.position.set(-0.38, 0, 0.04);
      wGroup.add(frameL);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.85, 0.18), trimMat);
      frameR.position.set(0.38, 0, 0.04);
      wGroup.add(frameR);

      // Cross bar inside
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.14), trimMat);
      cv.position.z = 0.03;
      wGroup.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.14), trimMat);
      ch.position.z = 0.03;
      wGroup.add(ch);

      return wGroup;
    };

    // Place upper glowing arched windows on all 4 arm faces + inner cross wings
    const armHalf = armL / 2;
    const armFaces = [
      { x: 0, z: armHalf + 0.01, ry: 0, isDoor: true },
      { x: 0, z: -armHalf - 0.01, ry: Math.PI, isDoor: false },
      { x: armHalf + 0.01, z: 0, ry: Math.PI / 2, isDoor: false },
      { x: -armHalf - 0.01, z: 0, ry: -Math.PI / 2, isDoor: false },
    ];
    armFaces.forEach((f) => {
      const uw = makeUpperWindow();
      uw.position.set(f.x, 4.02, f.z);
      uw.rotation.y = f.ry;
      church.add(uw);

      if (f.isDoor) {
        // Warm glowing front sanctuary entrance doorway
        const doorGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 1.48),
          new THREE.MeshBasicMaterial({ color: 0xffe9a8 })
        );
        doorGlow.position.set(f.x, 1.04, f.z + 0.04);
        doorGlow.rotation.y = f.ry;
        church.add(doorGlow);

        const doorArch = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.2, 0.22), trimMat);
        doorArch.position.set(f.x, 1.82, f.z + 0.06);
        doorArch.rotation.y = f.ry;
        church.add(doorArch);
      } else {
        const lw = makeLowerWindow();
        lw.position.set(f.x, 1.55, f.z + 0.02 * Math.sign(f.z || 1));
        lw.rotation.y = f.ry;
        church.add(lw);
      }
    });

    // Side recessed inner-wing windows (gives the iconic Bete Giyorgis side density)
    const sideWinPositions = [
      { x: 2.08, z: 1.33, ry: 0 },
      { x: -2.08, z: 1.33, ry: 0 },
      { x: 2.08, z: -1.33, ry: Math.PI },
      { x: -2.08, z: -1.33, ry: Math.PI },
      { x: 1.33, z: 2.08, ry: Math.PI / 2 },
      { x: 1.33, z: -2.08, ry: Math.PI / 2 },
      { x: -1.33, z: 2.08, ry: -Math.PI / 2 },
      { x: -1.33, z: -2.08, ry: -Math.PI / 2 },
    ];
    sideWinPositions.forEach((sw) => {
      const uw = makeUpperWindow();
      uw.scale.set(0.84, 0.86, 1);
      uw.position.set(sw.x, 4.02, sw.z);
      uw.rotation.y = sw.ry;
      church.add(uw);

      const lw = makeLowerWindow();
      lw.scale.set(0.82, 0.82, 1);
      lw.position.set(sw.x, 1.55, sw.z);
      lw.rotation.y = sw.ry;
      church.add(lw);
    });

    this.islandGroup.add(church);
  }

  buildGrassAndFlowers() {
    // Tapered soft highland grass blades instanced outside the sunken pit & gift spots
    const bladeGeo = new THREE.ConeGeometry(0.042, 0.34, 3);
    bladeGeo.translate(0, 0.17, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x6f9642,
      emissive: 0x1e2c11,
      roughness: 0.88,
      flatShading: false,
    });

    const isNearGiftSlot = (x, z, pad = 1.0) =>
      GIFT_SLOTS.some((s) => Math.hypot(x - s.x, z - s.z) < pad);

    const maxBlades = 2200;
    const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, maxBlades);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;

    for (let i = 0; i < 4800 && placed < maxBlades; i++) {
      const r = Math.sqrt(Math.random()) * (ISLAND_RADIUS - 0.35);
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < PIT_HALF + 0.52 && Math.abs(z) < PIT_HALF + 0.52) continue;
      if (isNearGiftSlot(x, z, 0.92)) continue;

      dummy.position.set(x, 0, z);
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.25,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.25
      );
      const sc = 0.6 + Math.random() * 0.85;
      dummy.scale.set(sc * 0.95, sc * (0.75 + (r / ISLAND_RADIUS) * 0.4), sc * 0.95);
      dummy.updateMatrix();
      grassInst.setMatrixAt(placed, dummy.matrix);

      color.setHSL(0.24 + (Math.random() - 0.5) * 0.04, 0.36, 0.38 + Math.random() * 0.14);
      grassInst.setColorAt(placed, color);
      placed++;
    }
    grassInst.count = placed;
    grassInst.instanceMatrix.needsUpdate = true;
    grassInst.instanceColor.needsUpdate = true;
    this.islandGroup.add(grassInst);

    // Small yellow Adey Abeba wildflowers scattered on the highland grass
    const flowerGeo = new THREE.DodecahedronGeometry(0.085, 0);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xf4c531,
      emissive: 0x3b2c00,
      roughness: 0.7,
    });
    const maxFlowers = 95;
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, maxFlowers);
    let fPlaced = 0;
    for (let i = 0; i < 400 && fPlaced < maxFlowers; i++) {
      const r = Math.sqrt(Math.random()) * (ISLAND_RADIUS - 0.8);
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < PIT_HALF + 0.6 && Math.abs(z) < PIT_HALF + 0.6) continue;
      dummy.position.set(x, 0.09, z);
      dummy.scale.set(1.25, 0.45, 1.25);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fPlaced, dummy.matrix);
      fPlaced++;
    }
    flowerInst.count = fPlaced;
    flowerInst.instanceMatrix.needsUpdate = true;
    this.islandGroup.add(flowerInst);
  }

  buildTreesAndTukul() {
    // Warmly lit traditional Ethiopian thatched-roof Tukul hut behind the church
    const tukul = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xb99474, roughness: 0.9 });
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0x826541, roughness: 0.95, flatShading: true });
    const tWall = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 1.35, 16), wallMat);
    tWall.position.y = 0.68;
    tWall.castShadow = true;
    tukul.add(tWall);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.45, 16), thatchMat);
    roof.position.y = 2.02;
    roof.castShadow = true;
    tukul.add(roof);

    const tDoor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.82),
      new THREE.MeshBasicMaterial({ color: 0xffc76e })
    );
    tDoor.position.set(0, 0.44, 1.21);
    tukul.add(tDoor);

    const tLight = new THREE.PointLight(0xffb554, 6, 6, 1.6);
    tLight.position.set(0, 0.6, 1.7);
    tukul.add(tLight);

    tukul.position.set(-6.3, 0, -4.1);
    tukul.rotation.y = 0.72;
    this.islandGroup.add(tukul);

    // Evergreen juniper/pine trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x473324, roughness: 0.95 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x264427, roughness: 0.9, flatShading: true });
    const pineCoords = [
      { x: -7.4, z: -1.6, s: 1.05 },
      { x: -5.2, z: -6.9, s: 1.25 },
      { x: -3.4, z: -7.5, s: 0.9 },
      { x: 6.4, z: -5.3, s: 1.1 },
      { x: -7.9, z: 1.4, s: 0.88 },
    ];
    pineCoords.forEach((p) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.1, 6), trunkMat);
      trunk.position.y = 0.55;
      g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.22, 1.35 - i * 0.15, 7), pineMat);
        c.position.y = 1.4 + i * 0.85;
        c.castShadow = true;
        g.add(c);
      }
      g.scale.setScalar(p.s);
      g.position.set(p.x, 0, p.z);
      this.islandGroup.add(g);
    });

    // Iconic flat-topped Ethiopian Acacia tree on the back ridge
    const acacia = new THREE.Group();
    const aTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 2.8, 7), trunkMat);
    aTrunk.position.y = 1.4;
    aTrunk.rotation.z = 0.08;
    aTrunk.castShadow = true;
    acacia.add(aTrunk);

    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.5, 6), trunkMat);
    branch1.position.set(0.55, 2.55, 0.15);
    branch1.rotation.z = -0.78;
    acacia.add(branch1);

    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.35, 6), trunkMat);
    branch2.position.set(-0.5, 2.45, -0.15);
    branch2.rotation.z = 0.82;
    acacia.add(branch2);

    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x304a2b, roughness: 0.92, flatShading: true });
    [
      { x: 0, y: 3.15, z: 0, rx: 1.9, ry: 0.34, rz: 1.45 },
      { x: 1.25, y: 3.05, z: 0.2, rx: 1.2, ry: 0.28, rz: 1.0 },
      { x: -1.1, y: 2.95, z: -0.25, rx: 1.15, ry: 0.28, rz: 0.95 },
    ].forEach((cap) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), canopyMat);
      m.scale.set(cap.rx, cap.ry, cap.rz);
      m.position.set(cap.x, cap.y, cap.z);
      m.castShadow = true;
      acacia.add(m);
    });
    acacia.position.set(2.5, 0, -7.2);
    this.islandGroup.add(acacia);
  }

  makePilgrim({ x, y = 0, z, ry = 0, scale = 1, isPriest = false, hasCandle = true }) {
    const g = new THREE.Group();
    const robeColor = isPriest ? 0x8f1a2c : 0xf4efe4;
    const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.72 });

    // Flowing robe silhouette
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.31, 1.32, 12), robeMat);
    robe.position.y = 0.66;
    robe.castShadow = true;
    g.add(robe);

    // Traditional green/yellow/red tibeb hem border stripe around bottom of netela
    const stripeSpecs = isPriest
      ? [
          { y: 0.14, color: 0xe3b23c, h: 0.09 },
          { y: 0.24, color: 0xf6ebd2, h: 0.03 },
        ]
      : [
          { y: 0.15, color: 0xd12634, h: 0.045 },
          { y: 0.2, color: 0xebba34, h: 0.045 },
          { y: 0.25, color: 0x207244, h: 0.045 },
        ];
    stripeSpecs.forEach((s) => {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.285, 0.295, s.h, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: s.color, side: THREE.DoubleSide })
      );
      band.position.y = s.y;
      g.add(band);
    });

    // Head & netela shawl wrap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
    head.position.y = 1.48;
    g.add(head);

    if (!isPriest) {
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68),
        robeMat
      );
      hood.position.set(0, 1.5, -0.02);
      hood.rotation.x = -0.35;
      g.add(hood);
    } else {
      // Priest golden shawl collar + white turban
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.29, 0.36, 12),
        new THREE.MeshStandardMaterial({ color: 0xd4a63a, roughness: 0.45, metalness: 0.35 })
      );
      collar.position.y = 1.15;
      g.add(collar);

      const turban = new THREE.Mesh(
        new THREE.CylinderGeometry(0.175, 0.165, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.8 })
      );
      turban.position.y = 1.58;
      g.add(turban);

      // Vibrant Ethiopian ceremonial umbrella (Debab) with green/yellow/red/blue panels
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 1.85, 6),
        new THREE.MeshStandardMaterial({ color: 0xc29338, metalness: 0.55, roughness: 0.35 })
      );
      pole.position.set(0.14, 1.5, 0.14);
      g.add(pole);

      const umbrellaColors = [0xd62834, 0xf2c12e, 0x1e7a44, 0x1d4088];
      const segs = 12;
      const domeGroup = new THREE.Group();
      domeGroup.position.set(0.14, 2.38, 0.14);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const wedge = new THREE.Mesh(
          new THREE.ConeGeometry(0.76, 0.34, 3, 1, true, a0, Math.PI * 2 / segs),
          new THREE.MeshStandardMaterial({
            color: umbrellaColors[i % umbrellaColors.length],
            side: THREE.DoubleSide,
            roughness: 0.6,
          })
        );
        wedge.position.y = 0.08;
        domeGroup.add(wedge);
      }
      // Properly sculpted multi-panel umbrella canopy
      const canopyGeo = new THREE.SphereGeometry(0.74, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
      const canopyPos = canopyGeo.attributes.position;
      const panelColors = [];
      const tmpC = new THREE.Color();
      const nonIdx = canopyGeo.toNonIndexed();
      const pAttr = nonIdx.attributes.position;
      for (let i = 0; i < pAttr.count; i += 3) {
        const mx = (pAttr.getX(i) + pAttr.getX(i + 1) + pAttr.getX(i + 2)) / 3;
        const mz = (pAttr.getZ(i) + pAttr.getZ(i + 1) + pAttr.getZ(i + 2)) / 3;
        const ang = Math.atan2(mz, mx) + Math.PI;
        const slice = Math.floor((ang / (Math.PI * 2)) * 8) % 4;
        tmpC.setHex(umbrellaColors[slice]);
        for (let k = 0; k < 3; k++) panelColors.push(tmpC.r, tmpC.g, tmpC.b);
      }
      nonIdx.setAttribute('color', new THREE.Float32BufferAttribute(panelColors, 3));
      const canopy = new THREE.Mesh(
        nonIdx,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          roughness: 0.65,
        })
      );
      canopy.scale.set(1.0, 0.56, 1.0);
      canopy.position.y = 0.05;
      canopy.castShadow = true;
      domeGroup.add(canopy);

      // Gold fringe rim + spire cross finial
      const fringe = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.032, 6, 24),
        new THREE.MeshStandardMaterial({ color: 0xe8bc42, roughness: 0.45, metalness: 0.4 })
      );
      fringe.rotation.x = Math.PI / 2;
      fringe.position.y = 0.14;
      domeGroup.add(fringe);

      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.24, 6),
        new THREE.MeshStandardMaterial({ color: 0xf4cc55, metalness: 0.7, roughness: 0.3 })
      );
      finial.position.y = 0.55;
      domeGroup.add(finial);

      g.add(domeGroup);
      // Clear previous jagged wedge helpers
      domeGroup.children
        .filter((ch) => ch.geometry && ch.geometry.type === 'ConeGeometry' && ch.position.y === 0.08)
        .forEach((ch) => domeGroup.remove(ch));
      void canopyPos;
    }

    if (hasCandle) {
      const candleStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6),
        new THREE.MeshBasicMaterial({ color: 0xf7e3af })
      );
      candleStick.position.set(0.08, 1.04, 0.34);
      g.add(candleStick);

      const flame = this.addFlameSprite(0.32, g, new THREE.Vector3(0.08, 1.24, 0.34));
      this.flames.push(flame);
    }

    g.scale.setScalar(scale);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.islandGroup.add(g);
  }

  buildPilgrimsAndClergy() {
    // Pilgrims standing on the grassy rim around the pit
    this.makePilgrim({ x: -1.8, z: 4.55, ry: 2.9, scale: 0.96 });
    this.makePilgrim({ x: -2.8, z: 4.2, ry: 2.6, scale: 0.94 });
    this.makePilgrim({ x: -0.95, z: 4.48, ry: 3.1, scale: 0.62 }); // Child pilgrim holding candle

    // Pilgrims near the right back pit corner
    this.makePilgrim({ x: 4.55, z: -2.4, ry: -1.9, scale: 0.95 });
    this.makePilgrim({ x: 4.95, z: -1.65, ry: -2.1, scale: 0.92 });

    // Clergy priest in crimson & gold holding the ceremonial Debab umbrella!
    this.makePilgrim({ x: 4.6, z: 0.85, ry: -1.7, scale: 1.02, isPriest: true, hasCandle: false });

    // Pilgrims inside the sunken pit near the front glowing doorway
    this.makePilgrim({ x: 1.5, y: -PIT_DEPTH, z: 3.35, ry: 3.0, scale: 0.92 });
    this.makePilgrim({ x: -1.55, y: -PIT_DEPTH, z: 3.2, ry: 3.2, scale: 0.9 });
  }

  addFlameSprite(scale, parent, pos) {
    const mat = new THREE.SpriteMaterial({
      map: this.glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.set(scale, scale * 1.15, 1);
    sprite.userData = { baseScale: scale, phase: Math.random() * Math.PI * 2 };
    parent.add(sprite);
    return sprite;
  }

  buildCandlesAndLanterns() {
    const waxMat = new THREE.MeshBasicMaterial({ color: 0xf6e6b8 });
    const candleGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.24, 7);

    // Candles lining all 4 edges of the sunken church pit
    const rimDist = PIT_HALF + 0.16;
    const spots = [
      [-3.1, rimDist], [-1.9, rimDist], [-0.8, rimDist], [0.9, rimDist], [2.1, rimDist], [3.2, rimDist],
      [rimDist, 3.0], [rimDist, 1.8], [rimDist, 0.2], [rimDist, -1.1], [rimDist, -2.9],
      [-rimDist, 2.8], [-rimDist, 1.1], [-rimDist, -1.4], [-rimDist, -3.1],
      [-2.5, -rimDist], [2.4, -rimDist],
    ];
    spots.forEach(([x, z], idx) => {
      const c = new THREE.Mesh(candleGeo, waxMat);
      c.position.set(x, 0.12, z);
      this.islandGroup.add(c);
      const flame = this.addFlameSprite(0.42 + (idx % 3) * 0.07, this.islandGroup, new THREE.Vector3(x, 0.32, z));
      this.flames.push(flame);
    });

    // Vintage wooden lantern posts casting warm pools across the grass
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b281d, roughness: 0.9 });
    const lanterns = [
      { x: 4.5, z: -2.05, ry: -0.9 },
      { x: -4.45, z: 3.15, ry: 2.1 },
    ];
    lanterns.forEach((l) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.25, 6), postMat);
      post.position.y = 1.12;
      g.add(post);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), postMat);
      arm.position.set(0.28, 2.2, 0);
      g.add(arm);

      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.26, 0.2),
        new THREE.MeshBasicMaterial({ color: 0xffe49c })
      );
      lamp.position.set(0.55, 1.98, 0);
      g.add(lamp);

      const fl = this.addFlameSprite(1.15, g, new THREE.Vector3(0.55, 1.98, 0));
      this.flames.push(fl);

      const pLight = new THREE.PointLight(0xffb85c, 9, 9, 1.6);
      pLight.position.set(0.55, 1.95, 0);
      g.add(pLight);

      g.position.set(l.x, 0, l.z);
      g.rotation.y = l.ry;
      this.islandGroup.add(g);
    });
  }

  buildStarOfBethlehem() {
    const starGroup = new THREE.Group();
    starGroup.position.set(0, 6.25, -2.0);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0xfffce8 })
    );
    starGroup.add(core);

    // Sculpted four-pointed star rays
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xfff4c6,
      transparent: true,
      opacity: 0.94,
    });
    const vRay = new THREE.Mesh(new THREE.ConeGeometry(0.12, 2.0, 4), rayMat);
    vRay.position.y = 1.0;
    starGroup.add(vRay);
    const vRayDown = vRay.clone();
    vRayDown.rotation.z = Math.PI;
    vRayDown.position.y = -1.25;
    vRayDown.scale.set(0.95, 1.3, 0.95);
    starGroup.add(vRayDown);

    const hRayL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.75, 4), rayMat);
    hRayL.rotation.z = -Math.PI / 2;
    hRayL.position.x = 0.88;
    starGroup.add(hRayL);
    const hRayR = hRayL.clone();
    hRayR.rotation.z = Math.PI / 2;
    hRayR.position.x = -0.88;
    starGroup.add(hRayR);

    this.starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.coolGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.starHalo.scale.set(6.2, 6.2, 1);
    starGroup.add(this.starHalo);

    this.scene.add(starGroup);
  }

  /**
   * Populate the landing showcase gifts gently floating onto the island
   */
  setShowcaseGifts(configs) {
    this.clearShowcaseGifts();
    configs.forEach((cfg, idx) => {
      const slot = GIFT_SLOTS[idx % GIFT_SLOTS.length];
      const mesh = buildGiftMesh(cfg);
      mesh.scale.setScalar(0.84);
      mesh.position.set(slot.x, 4.5 + idx * 1.4, slot.z);
      mesh.rotation.y = slot.ry;
      mesh.userData = {
        targetY: 0,
        startY: 3.8 + idx * 0.9,
        delay: idx * 0.65,
        elapsed: 0,
        isShowcase: true,
      };
      this.islandGroup.add(mesh);
      this.showcaseGifts.push(mesh);
    });
  }

  clearShowcaseGifts() {
    this.showcaseGifts.forEach((m) => this.releaseGift(m));
    this.showcaseGifts = [];
  }

  /**
   * Sync placed gifts for a Gena page
   */
  setGifts(gifts) {
    this.clearShowcaseGifts();
    this.giftMeshes.forEach((m) => this.releaseGift(m));
    this.giftMeshes = [];

    gifts.forEach((gift, idx) => {
      const slot = GIFT_SLOTS[idx % GIFT_SLOTS.length];
      const mesh = buildGiftMesh(gift.config);
      mesh.scale.setScalar(0.95);
      mesh.position.set(slot.x, 0, slot.z);
      mesh.rotation.y = slot.ry;
      mesh.userData = { giftId: gift.id, slot };
      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData.giftId = gift.id;
        }
      });
      this.islandGroup.add(mesh);
      this.giftMeshes.push(mesh);
    });
  }

  /**
   * Spawn a burst of gold, ivory, and green petal/leaf celebration particles
   */
  spawnCelebrationBurst(pos) {
    const colors = [0xf2c94c, 0xfff5dc, 0x3b8a4e, 0xd83f48];
    const geo = new THREE.PlaneGeometry(0.16, 0.1);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.set(pos.x + (Math.random() - 0.5) * 1.4, pos.y + 1.8 + Math.random() * 1.4, pos.z + (Math.random() - 0.5) * 1.4);
      p.userData = {
        vx: (Math.random() - 0.5) * 1.8,
        vy: 0.4 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 1.8,
        rotSpeed: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 1.8 + Math.random() * 1.1,
      };
      this.islandGroup.add(p);
      this.particles.push(p);
    }
  }

  /**
   * Live 3D gift preview when customizing in "Wrap the box"
   */
  releaseGift(m) {
    this.islandGroup.remove(m);
    m.traverse(o=>{o.geometry?.dispose();if(o.material) [o.material].flat().forEach(mat=>mat.dispose())})
  }
  showPreviewGift(config) {
    if (this.previewGift) {
      this.releaseGift(this.previewGift);
      this.previewGift = null;
    }
    if (!config) return;
    const mesh = buildGiftMesh(config);
    mesh.scale.setScalar(1.12);
    mesh.position.set(2.35, 0, 5.25);
    this.islandGroup.add(mesh);
    const size=new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
    mesh.scale.multiplyScalar(1.78 / Math.max(size.x,size.y,size.z));
    mesh.position.set(3.3,0.23,7.6);
    this.previewGift = mesh;
  }

  hidePreviewGift() {
    if (this.previewGift) {
      this.releaseGift(this.previewGift);
      this.previewGift = null;
    }
  }

  setMode(mode, giftId = null) {
    this.mode = mode;
    const r=Math.max(22.5,21.3/this.camera.aspect);
    for(const mesh of this.giftMeshes)mesh.visible=mode!=="wrap";
    if (mode === 'landing') {
      this.defaultOrbit = { theta: 0.56, phi: 1.08, radius: 21 };
      this.targetOrbit = { ...this.defaultOrbit };
      this.targetLookAt.set(0, 1.4, 0);
      this.targetOrbit.radius=this.defaultOrbit.radius=r;
    } else if (mode === 'owner') {
      this.defaultOrbit = { theta: 0.54, phi: 1.18, radius: 18.6 };
      this.targetOrbit = { ...this.defaultOrbit };
      this.targetLookAt.set(-2.0, 1.65, 0.15);
    } else if (mode === 'wrap') {
      this.defaultOrbit = { theta: 0.48, phi: 0.97, radius: 4.7 };
      this.targetOrbit = { ...this.defaultOrbit };
      this.targetLookAt.set(3.3, 0.99, 7.6);
    } else if (mode === 'giftFocus' && giftId) {
      const mesh = this.giftMeshes.find((m) => m.userData.giftId === giftId);
      if (mesh) {
        const p = mesh.position;
        this.defaultOrbit = { theta: 0.36, phi: 1.16, radius: 7.4 };
        this.targetOrbit = { ...this.defaultOrbit };
        this.targetLookAt.set(p.x + 0.35, p.y + 0.72, p.z - 0.15);
      }
    }
  }

  triggerBurstAtLatestGift() {
    if (this.reduceMotion||this.giftMeshes.length === 0) return;
    const latest = this.giftMeshes[this.giftMeshes.length - 1];
    this.spawnCelebrationBurst(latest.position);
  }

  /**
   * Generate a crisp 9:16 vertical Instagram Story PNG postcard straight from the 3D scene
   */
  captureStoryPng(title, subtitle, countText) {
    const outW = 1080;
    const outH = 1920;
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');

    // Match twilight sky backdrop fill closely for seamless postcard edges
    const bg = ctx.createLinearGradient(0, 0, 0, outH);
    bg.addColorStop(0, '#141838');
    bg.addColorStop(0.32, '#24234a');
    bg.addColorStop(0.68, '#1a2040');
    bg.addColorStop(1, '#121632');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, outW, outH);

    // Draw the WebGL frame center-cropped vertically
    const src = this.renderer.domElement;
    const srcAspect = src.width / src.height;
    const targetH = 1160;
    const drawW = targetH * srcAspect;
    ctx.drawImage(src, (outW - drawW) / 2, 340, drawW, targetH);

    // Soft feather scrims matching bg gradient so edges dissolve smoothly
    const topFade = ctx.createLinearGradient(0, 320, 0, 620);
    topFade.addColorStop(0, '#191d40');
    topFade.addColorStop(1, 'rgba(25,29,64,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 320, outW, 300);

    const botFade = ctx.createLinearGradient(0, 1220, 0, 1540);
    botFade.addColorStop(0, 'rgba(22,26,56,0)');
    botFade.addColorStop(1, '#161a38');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, 1260, outW, 260);

    // Subtle woven tibeb border bar at top and bottom
    const stripImg = new Image();
    stripImg.src = createTibebStripDataUrl('tibeb', 'ivory');

    // Typography
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5bc5b';
    ctx.font = '600 34px "Inter", sans-serif';
    ctx.fillText('MELKAM GENA · መልካም ገና', outW / 2, 180);

    ctx.fillStyle = '#f6f1e6';
    ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(title, outW / 2, 275);

    ctx.fillStyle = '#f6f1e6';
    ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(subtitle, outW / 2, 1610);

    ctx.fillStyle = '#d8b45c';
    ctx.font = '500 32px "Inter", sans-serif';
    ctx.fillText(countText, outW / 2, 1680);

    ctx.fillStyle = 'rgba(246,241,230,0.68)';
    ctx.font = '400 28px "Inter", sans-serif';
    ctx.fillText('January 7 · Tahsas 29', outW / 2, 1780);

    // Draw clean geometric top & bottom gold accents synchronously
    ctx.fillStyle = '#a21f2d';
    ctx.fillRect(0, 0, outW, 18);
    ctx.fillStyle = '#e3b23c';
    ctx.fillRect(0, 18, outW, 10);
    ctx.fillStyle = '#246f43';
    ctx.fillRect(0, 28, outW, 10);

    ctx.fillStyle = '#246f43';
    ctx.fillRect(0, outH - 38, outW, 10);
    ctx.fillStyle = '#e3b23c';
    ctx.fillRect(0, outH - 28, outW, 10);
    ctx.fillStyle = '#a21f2d';
    ctx.fillRect(0, outH - 18, outW, 18);

    return new Promise((resolve) => {
      out.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  bindEvents() {
    const onResize = () => {
      const w = this.canvas.parentElement.clientWidth;
      const h = this.canvas.parentElement.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if(this.mode==="landing")this.setMode("landing");
    };
    window.addEventListener('resize', onResize);
    new ResizeObserver(onResize).observe(this.canvas.parentElement);

    const onPointerDown = (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      onPointerMove(e);
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
    };

    const onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        if (Math.hypot(dx, dy) > 2) this.dragMoved = true;
        this.targetOrbit.theta -= dx * 0.0068;
        this.targetOrbit.phi = Math.max(0.45, Math.min(1.42, this.targetOrbit.phi - dy * 0.0052));
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;
        return;
      }

      // Hover cursor check on clickable gifts
      if (this.giftMeshes.length > 0 && this.mode !== 'wrap') {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.giftMeshes, true);
        this.canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      } else {
        this.canvas.style.cursor = 'grab';
      }
    };

    const onPointerUp = () => {
      const wasClick = this.isDragging && !this.dragMoved;
      this.isDragging = false;

      if (wasClick && this.giftMeshes.length > 0 && this.mode !== 'wrap') {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.giftMeshes, true);
        if (hits.length > 0) {
          const giftId = hits[0].object.userData.giftId;
          if (giftId) {
            this.onGiftClick(giftId);
            return;
          }
        }
      }
    };

    this.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointercancel',()=>{this.isDragging=false});
    this.canvas.style.cursor = 'grab';

    this._cleanup = () => {
      window.removeEventListener('resize', onResize);
      this.canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }

  animate() {
    this._raf = requestAnimationFrame(() => this.animate());
    const now=performance.now();
    if(document.hidden||now-(this.prevTime||0)<31)return;
    this.prevTime=now;
    const dt = Math.min(this.clock.getDelta(), 0.14);
    const easeCam=this.reduceMotion?1:1-Math.exp(-dt*6);
    const t = this.reduceMotion?0:this.clock.elapsedTime;

    // Gentle ease-back toward default framing after releasing drag
    if (!this.isDragging) {
      const ease = 0.025;
      this.targetOrbit.theta += (this.defaultOrbit.theta - this.targetOrbit.theta) * ease;
      this.targetOrbit.phi += (this.defaultOrbit.phi - this.targetOrbit.phi) * ease;
      this.targetOrbit.radius += (this.defaultOrbit.radius - this.targetOrbit.radius) * ease;
    }

    // Apply subtle breathing float to the entire island
    this.islandGroup.position.y = Math.sin(t * 0.65) * 0.08;

    // Smooth camera spherical lerp
    this.currentOrbit.theta += (this.targetOrbit.theta - this.currentOrbit.theta) * easeCam;
    this.currentOrbit.phi += (this.targetOrbit.phi - this.currentOrbit.phi) * easeCam;
    this.currentOrbit.radius += (this.targetOrbit.radius - this.currentOrbit.radius) * easeCam;
    this.currentLookAt.lerp(this.targetLookAt, easeCam);

    const r = this.currentOrbit.radius;
    const sp = Math.sin(this.currentOrbit.phi);
    this.camera.position.set(
      this.currentLookAt.x + r * sp * Math.sin(this.currentOrbit.theta),
      this.currentLookAt.y + r * Math.cos(this.currentOrbit.phi),
      this.currentLookAt.z + r * sp * Math.cos(this.currentOrbit.theta)
    );
    this.camera.lookAt(this.currentLookAt);

    // Candle flame flicker sprites & warm point lights
    this.flames.forEach((sprite) => {
      const { baseScale, phase } = sprite.userData;
      const flick = 1 + Math.sin(t * 9.5 + phase) * 0.1 + Math.sin(t * 17 + phase * 1.7) * 0.06;
      sprite.scale.set(baseScale * flick, baseScale * 1.15 * flick, 1);
    });
    this.flickerLights.forEach((fl) => {
      fl.light.intensity = fl.base * (1 + Math.sin(t * fl.speed + fl.phase) * 0.08);
    });

    // Star of Bethlehem gentle shimmer
    if (this.starHalo) {
      const hs = 7.2 + Math.sin(t * 2.1) * 0.7;
      this.starHalo.scale.set(hs, hs, 1);
    }

    // Rotate preview gift gently during customization
    if (this.previewGift) {
      if(!this.reduceMotion)this.previewGift.rotation.y += dt * 0.44;
      this.previewGift.position.y = Math.sin(t * 2.4) * 0.055 + 0.23;
    }

    // Animate showcase gifts gently floating down & settling on landing screen
    this.showcaseGifts.forEach((g) => {
      g.userData.elapsed += this.reduceMotion?10:dt;
      const progress = Math.max(0, Math.min(1, (g.userData.elapsed - g.userData.delay) / 2.2));
      const eased = 1 - Math.pow(1 - progress, 3);
      g.position.y = g.userData.startY + (g.userData.targetY - g.userData.startY) * eased;
      if (progress < 1) {
        g.rotation.y += dt * 0.45;
      }
      g.visible = this.mode!=="wrap" && g.userData.elapsed > g.userData.delay - 0.1;
    });

    // Celebration falling leaf / gold confetti particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.userData.life += dt;
      if (p.userData.life >= p.userData.maxLife) {
        this.islandGroup.remove(p);
        p.material.dispose();
        if(!this.particles.some(q=>q!==p&&q.geometry===p.geometry))p.geometry.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.userData.vy -= 1.65 * dt;
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
      p.rotation.x += p.userData.rotSpeed * dt;
      p.rotation.z += p.userData.rotSpeed * 0.7 * dt;
      p.material.opacity = 1 - p.userData.life / p.userData.maxLife;
    }

    this.sparks.rotation.y=t*.017;
    this.sparks.visible=this.mode!=="wrap";
    this.sparks.position.y=.34*Math.sin(t*.5);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    if (this._cleanup) this._cleanup();
    this.renderer.dispose();
  }
}
