import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import type { DigitalMarketBoothWithBrand } from '../../types/digitalMarket';
import { resolveBoothAccent } from './MarketBooth';

export interface Market3DHandle {
  flyTo: (boothId: string) => void;
  deselect: () => void;
}

interface Props {
  booths: DigitalMarketBoothWithBrand[];
  onSelect: (booth: DigitalMarketBoothWithBrand) => void;
  onDeselect: () => void;
}

/* ─── cel-shade ramp ─── */
function makeRamp() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1;
  const x = c.getContext('2d')!;
  ['#7f7f7f', '#b8b8b8', '#e0e0e0', '#ffffff'].forEach((s, i) => {
    x.fillStyle = s; x.fillRect(i, 0, 1, 1);
  });
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}

function stripeV(a: string, b: string, n: number) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 320;
  const x = c.getContext('2d')!; const w = c.width / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * w, 0, w + 1, c.height); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function stripeH(a: string, b: string, n: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d')!; const h = c.height / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(0, i * h, c.width, h + 1); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function roundRect(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r);
  x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
}
function labelTex(text: string, bg: string, fg: string) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 148;
  const x = c.getContext('2d')!; const p = 10, r = 22;
  roundRect(x, p, p, c.width - 2 * p, c.height - 2 * p, r); x.fillStyle = bg; x.fill();
  x.lineWidth = 12; x.strokeStyle = fg; roundRect(x, p + 6, p + 6, c.width - 2 * p - 12, c.height - 2 * p - 12, r); x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = text.length > 11 ? '900 50px system-ui,sans-serif' : '900 64px system-ui,sans-serif';
  x.fillText(text.toUpperCase(), c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* ─── A DAY banner texture ─── */
function bannerTex() {
  const W = 2048, H = 280;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;

  // cream bg
  x.fillStyle = '#faf6f0';
  x.fillRect(0, 0, W, H);

  // outer border
  x.strokeStyle = '#141414'; x.lineWidth = 18;
  x.strokeRect(9, 9, W - 18, H - 18);

  // blue left block for "A DAY" logo
  const LOGO_W = 340;
  x.fillStyle = '#2342e8';
  x.fillRect(9, 9, LOGO_W, H - 18);

  // divider
  x.strokeStyle = '#141414'; x.lineWidth = 16;
  x.beginPath(); x.moveTo(LOGO_W + 9, 9); x.lineTo(LOGO_W + 9, H - 9); x.stroke();

  // "A" — bold red
  x.fillStyle = '#ee3124';
  x.font = '900 140px "Arial Black", system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillText('A', LOGO_W / 2 + 9, 160);

  // "DAY" — white
  x.fillStyle = '#ffffff';
  x.font = '900 96px "Arial Black", system-ui, sans-serif';
  x.fillText('DAY', LOGO_W / 2 + 9, 248);

  // "POP UP MARKET" — bold black
  x.fillStyle = '#141414';
  x.font = '900 118px "Arial Black", system-ui, sans-serif';
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText('POP UP MARKET', LOGO_W + 48, H / 2 + 6);

  // accent dot between A DAY and POP UP MARKET
  x.fillStyle = '#ee3124';
  x.beginPath(); x.arc(LOGO_W + 28, H / 2, 10, 0, Math.PI * 2); x.fill();

  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

function stallPositions(n: number) {
  const out: { x: number; z: number }[] = [];
  const rings = [{ r: 0, count: 1 }, { r: 6.5, count: 6 }, { r: 12, count: 10 }];
  let idx = 0;
  for (const ring of rings) {
    if (idx >= n) break;
    for (let i = 0; i < ring.count && idx < n; i++, idx++) {
      if (ring.r === 0) { out.push({ x: 0, z: 0 }); continue; }
      const a = (i / ring.count) * Math.PI * 2;
      out.push({ x: Math.sin(a) * ring.r, z: Math.cos(a) * ring.r });
    }
  }
  return out;
}

interface CharSpec {
  skin: string; top: string; top2?: string; stripe?: boolean;
  bottom: string; hair?: string; glasses?: boolean; glassC?: string;
  acc?: 'bag' | 'coffee';
}

const SKINS = ['#f1c8a0', '#e0ab7d', '#c08a5a', '#9c6b43', '#f6dcc0'];
const HAIRS = ['#1a1a1a', '#3a2417', '#6b4423', '#e8c14a', '#ec1e8e', '#2342e8'];
function rnd<T>(a: T[]): T { return a[Math.floor(Math.random() * a.length)]; }

/* ─── lerp helper ─── */
function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const Market3DView = forwardRef<Market3DHandle, Props>(({ booths, onSelect, onDeselect }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onSelectRef = useRef(onSelect);
  const onDeselectRef = useRef(onDeselect);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { onDeselectRef.current = onDeselect; }, [onDeselect]);

  // mutable scene state exposed to imperative handle
  const sceneRef = useRef<{
    stalls: THREE.Group[];
    boothMap: Map<THREE.Group, DigitalMarketBoothWithBrand>;
    idMap: Map<string, THREE.Group>;
    flyTarget: { theta: number; phi: number; radius: number } | null;
    orbitState: { theta: number; phi: number; radius: number };
    selectGroup: (g: THREE.Group | null) => void;
    focusCamera: (g: THREE.Group | null) => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    flyTo(boothId: string) {
      const s = sceneRef.current; if (!s) return;
      const g = s.idMap.get(boothId); if (!g) return;
      s.selectGroup(g);
      s.focusCamera(g);
    },
    deselect() {
      const s = sceneRef.current; if (!s) return;
      s.selectGroup(null);
      s.focusCamera(null);
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfaf6f0);
    scene.fog = new THREE.Fog(0xfaf6f0, 38, 66);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0xe7dccb, 0.35));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(12, 21, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
    const sc = sun.shadow.camera;
    sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
    scene.add(sun);

    const RAMP = makeRamp();
    const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.BackSide });
    function toon(color: string | number, map?: THREE.Texture) {
      return new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: RAMP, map: map ?? null });
    }
    function part(parent: THREE.Object3D, mesh: THREE.Mesh, outline: boolean, k = 1.07) {
      mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
      if (outline) {
        const o = new THREE.Mesh(mesh.geometry, OUTLINE);
        o.position.copy(mesh.position); o.rotation.copy(mesh.rotation);
        o.scale.copy(mesh.scale).multiplyScalar(k); parent.add(o);
      }
      return mesh;
    }
    function meshAt(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m;
    }
    function triMesh(color: string) {
      const s = new THREE.Shape();
      s.moveTo(0, 0); s.lineTo(0.45, -0.1); s.lineTo(0, -0.2); s.lineTo(0, 0);
      return new THREE.Mesh(new THREE.ShapeGeometry(s),
        new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: RAMP, side: THREE.DoubleSide }));
    }
    function isLight(c: string) { return c === '#faf6f0' || c === '#ffffff'; }

    /* ─── ground ─── */
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48),
      new THREE.MeshStandardMaterial({ color: 0xefe7d8, roughness: 1, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const plazaRim = new THREE.Mesh(new THREE.CircleGeometry(11.5, 48), new THREE.MeshBasicMaterial({ color: 0x141414 }));
    plazaRim.rotation.x = -Math.PI / 2; plazaRim.position.y = 0.012; scene.add(plazaRim);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(11, 48),
      new THREE.MeshStandardMaterial({ color: 0x6a3d9a, roughness: 1, metalness: 0 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; scene.add(plaza);
    const plaza2 = new THREE.Mesh(new THREE.CircleGeometry(8, 48),
      new THREE.MeshStandardMaterial({ color: 0x7a4bb0, roughness: 1, metalness: 0 }));
    plaza2.rotation.x = -Math.PI / 2; plaza2.position.y = 0.03; plaza2.receiveShadow = true; scene.add(plaza2);

    /* ─── stalls ─── */
    const flags: THREE.Mesh[] = [];
    const stalls: THREE.Group[] = [];
    const boothMap = new Map<THREE.Group, DigitalMarketBoothWithBrand>();
    const idMap = new Map<string, THREE.Group>();

    function addGoods(g: THREE.Group) {
      const pal = ['#ee3124', '#2342e8', '#ffd21e', '#ec1e8e', '#faf6f0'];
      for (let i = 0; i < 4; i++) {
        const s = 0.22 + Math.random() * 0.16;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), toon(rnd(pal)));
        cube.position.set((Math.random() - 0.5) * 1.6, 1.12 + s / 2, 0.3 + (Math.random() - 0.5) * 0.8);
        cube.rotation.y = Math.random() * Math.PI; part(g, cube, true, 1.1);
      }
    }
    function addSign(g: THREE.Group, c1: string, c2: string, name: string, y: number, z: number) {
      const fg = isLight(c2) ? '#141414' : '#ffffff';
      const m = new THREE.MeshToonMaterial({ map: labelTex(name, c1, fg), gradientMap: RAMP, side: THREE.DoubleSide });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.58), m);
      s.position.set(0, y, z + 0.42); part(g, s, true, 1.06);
    }
    function addFlag(g: THREE.Group, c1: string, y: number) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), toon('#3a2c20'));
      pole.position.set(0, y + 0.25, 0); part(g, pole, false);
      const f = triMesh(c1); f.position.set(0.01, y + 0.5, 0); part(g, f, false); flags.push(f);
    }
    function buildTent(c1: string, c2: string, name: string) {
      const g = new THREE.Group();
      part(g, meshAt(new THREE.CylinderGeometry(1.35, 1.45, 0.95, 24), toon('#f2ead9'), 0, 0.47, 0), true);
      part(g, meshAt(new THREE.CylinderGeometry(1.45, 1.45, 0.12, 24), toon('#6b4f3a'), 0, 0.98, 0), true);
      const ph = 1.9;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, ph, 8), toon('#3a2c20'));
        post.position.set(px * 1.05, ph / 2, pz * 1.05); part(g, post, false);
      });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.35, 12),
        new THREE.MeshToonMaterial({ map: stripeV(c1, c2, 12), gradientMap: RAMP }));
      roof.position.y = ph + 0.675; part(g, roof, true, 1.05);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.18, 12), toon(c1));
      skirt.position.y = ph + 0.02; part(g, skirt, true, 1.04);
      addGoods(g); addSign(g, c1, c2, name, 1.05, 1.06); addFlag(g, c1, ph + 1.35);
      return g;
    }
    function buildBooth(c1: string, c2: string, name: string) {
      const g = new THREE.Group();
      part(g, meshAt(new THREE.BoxGeometry(2.7, 0.95, 1.4), toon('#6b4f3a'), 0, 0.475, 0.55), true);
      part(g, meshAt(new THREE.BoxGeometry(2.8, 0.12, 1.5), toon('#f2ead9'), 0, 1.0, 0.55), true);
      part(g, meshAt(new THREE.BoxGeometry(2.7, 1.9, 0.16), toon(isLight(c2) ? '#eeeeee' : '#f2ead9'), 0, 0.95, -0.2), true);
      [-1.3, 1.3].forEach(px => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 8), toon('#3a2c20'));
        post.position.set(px, 1.0, -0.2); part(g, post, false);
      });
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.5),
        new THREE.MeshToonMaterial({ map: stripeH(c1, c2, 7), gradientMap: RAMP, side: THREE.DoubleSide }));
      awn.position.set(0, 1.95, 0.45); awn.rotation.x = -0.32; part(g, awn, true, 1.05);
      addGoods(g); addSign(g, c1, c2, name, 1.78, 0.5); addFlag(g, c1, 2.3);
      return g;
    }

    const positions = stallPositions(booths.length);
    booths.forEach((booth, i) => {
      const accentCss = resolveBoothAccent(booth);
      const c2 = booth.brand.category === 'el-sanatlari' ? '#ffd21e' : '#faf6f0';
      const isBooth = booth.brand.category === 'hizmet' || i % 3 === 0;
      const g = isBooth ? buildBooth(accentCss, c2, booth.brand.name)
                        : buildTent(accentCss, c2, booth.brand.name);
      const pos = positions[i] ?? { x: 0, z: 0 };
      g.position.set(pos.x, 0, pos.z);
      if (pos.x !== 0 || pos.z !== 0) {
        g.rotation.y = Math.atan2(-pos.x, -pos.z);
      } else {
        // merkez standı: varsayılan kameraya (+Z yönünden) bakacak şekilde
        g.rotation.y = Math.PI;
      }
      g.userData.baseY = 0;
      scene.add(g); stalls.push(g); boothMap.set(g, booth); idMap.set(booth.id, g);
    });

    /* ─── characters ─── */
    const people = new THREE.Group(); scene.add(people);

    function buildPerson(ch: CharSpec): THREE.Group {
      const g = new THREE.Group();
      const topMat = ch.stripe
        ? new THREE.MeshToonMaterial({ map: stripeH(ch.top, ch.top2!, 6), gradientMap: RAMP })
        : toon(ch.top);
      const botMat = toon(ch.bottom), skinMat = toon(ch.skin);

      function legPivot(side: number) {
        const piv = new THREE.Group(); piv.position.set(side * 0.1, 0.74, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.72, 10), botMat);
        leg.position.y = -0.36; part(piv, leg, true, 1.06);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.22), toon('#141414'));
        shoe.position.set(0, -0.72, 0.04); part(piv, shoe, true, 1.08);
        g.add(piv); return piv;
      }
      const lLeg = legPivot(-1), rLeg = legPivot(1);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.62, 14), topMat);
      torso.position.y = 1.04; part(g, torso, true, 1.05);

      function armPivot(side: number) {
        const piv = new THREE.Group(); piv.position.set(side * 0.22, 1.3, 0);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.52, 8), topMat);
        arm.position.y = -0.26; part(piv, arm, true, 1.07);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
        hand.position.y = -0.52; part(piv, hand, true, 1.12);
        g.add(piv); return piv;
      }
      const lArm = armPivot(-1), rArm = armPivot(1);

      part(g, meshAt(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skinMat, 0, 1.4, 0), false);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), skinMat);
      head.position.y = 1.57; part(g, head, true, 1.06);

      if (ch.hair) {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), toon(ch.hair));
        hair.position.y = 1.6; part(g, hair, true, 1.05);
      }
      if (ch.glasses) {
        const gl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.075, 0.06), toon(ch.glassC ?? '#141414'));
        gl.position.set(0, 1.58, 0.15); part(g, gl, true, 1.06);
      }
      if (ch.acc === 'bag') {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.12), toon('#2342e8'));
        bag.position.set(0, -0.66, 0.04); part(rArm, bag, true, 1.06);
        part(rArm, meshAt(new THREE.BoxGeometry(0.31, 0.1, 0.13), toon('#ffd21e'), 0, -0.58, 0.04), false);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16, Math.PI), toon('#141414'));
        handle.position.set(0, -0.5, 0.04); part(rArm, handle, false);
      } else if (ch.acc === 'coffee') {
        part(rArm, meshAt(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 12), toon('#ffffff'), 0, -0.55, 0.07), true, 1.08);
        part(rArm, meshAt(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), toon(ch.top), 0, -0.48, 0.07), false);
      }
      g.userData.limbs = { lLeg, rLeg, lArm, rArm };
      return g;
    }

    const walkerSpecs: CharSpec[] = [
      { stripe: true, top: '#141414', top2: '#faf6f0', bottom: '#ee3124', skin: rnd(SKINS), glasses: true, glassC: '#ee3124', acc: 'bag' },
      { top: '#2342e8', bottom: '#ffd21e', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'coffee' },
      { stripe: true, top: '#ec1e8e', top2: '#ffffff', bottom: '#2342e8', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'bag' },
      { top: '#ffd21e', bottom: '#141414', skin: rnd(SKINS), glasses: true, glassC: '#141414' },
      { stripe: true, top: '#2342e8', top2: '#ffffff', bottom: '#ee3124', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'bag' },
      { top: '#ee3124', bottom: '#2342e8', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'coffee' },
      { top: '#faf6f0', bottom: '#ec1e8e', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'bag' },
      { top: '#2bb673', bottom: '#ffd21e', skin: rnd(SKINS), glasses: true, glassC: '#141414' },
    ];
    walkerSpecs.forEach(ch => {
      const p = buildPerson(ch);
      const r = 4.6 + Math.random() * 3.4, a = Math.random() * Math.PI * 2;
      const w = (Math.random() < 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.16);
      p.userData.walk = { r, a, w, phase: Math.random() * Math.PI * 2, armAmp: ch.acc ? 0.12 : 0.45, freq: 5 + Math.random() * 1.5 };
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); people.add(p);
    });
    const browsePositions = [
      { at: [-4.2, -2.1], face: [-6, -3] }, { at: [0.7, -4.3], face: [0, -6.5] },
      { at: [4.1, -2.0], face: [6, -3] },   { at: [4.2, 2.0], face: [6, 3] },
      { at: [-0.6, 4.4], face: [0, 6.5] },  { at: [-4.1, 2.1], face: [-6, 3] },
    ];
    const browseSpecs: CharSpec[] = [
      { stripe: true, top: '#ee3124', top2: '#ffffff', bottom: '#141414', skin: rnd(SKINS), hair: rnd(HAIRS) },
      { top: '#ec1e8e', bottom: '#2342e8', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'bag' },
      { top: '#2342e8', bottom: '#ffd21e', skin: rnd(SKINS), glasses: true, glassC: '#ee3124' },
      { stripe: true, top: '#2342e8', top2: '#faf6f0', bottom: '#ee3124', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'coffee' },
      { top: '#ffd21e', bottom: '#ec1e8e', skin: rnd(SKINS), hair: rnd(HAIRS), acc: 'bag' },
      { stripe: true, top: '#141414', top2: '#ffd21e', bottom: '#2342e8', skin: rnd(SKINS), glasses: true },
    ];
    browsePositions.forEach((o, i) => {
      const p = buildPerson(browseSpecs[i % browseSpecs.length]);
      p.position.set(o.at[0], 0, o.at[1]);
      const fy = Math.atan2(o.face[0] - o.at[0], o.face[1] - o.at[1]);
      p.rotation.y = fy; p.userData.browse = { phase: Math.random() * Math.PI * 2, base: fy };
      people.add(p);
    });

    /* ─── bunting + A DAY banner ─── */
    (function () {
      const A = new THREE.Vector3(-8, 4.2, -7.5), B = new THREE.Vector3(8, 4.2, -7.5);
      const SAG = 1.6, N = 18;

      // direkler
      [A, B].forEach(P => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.8, 8), toon('#3a2c20'));
        pole.position.set(P.x, 2.4, P.z); part(scene as unknown as THREE.Group, pole, true, 1.05);
      });

      // ip noktaları (catenary)
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= N; i++) {
        const tt = i / N;
        pts.push(new THREE.Vector3(
          A.x + (B.x - A.x) * tt,
          A.y - SAG * 4 * tt * (1 - tt),
          A.z,
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 60, 0.022, 6, false),
        toon('#141414'),
      );
      scene.add(tube);

      // üçgen flamalar (ipin sol ve sağ bölümleri)
      const cols = ['#ee3124', '#2342e8', '#ffd21e', '#ec1e8e'];
      // sol yarı: 0..6, sağ yarı: 12..18  (orta 7-11 afişe ayrıldı)
      [0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18].forEach(i => {
        if (i >= pts.length) return;
        const f = triMesh(cols[i % 4]);
        f.rotation.z = -Math.PI / 2;
        f.position.set(pts[i].x, pts[i].y - 0.02, pts[i].z);
        f.scale.setScalar(1.1); scene.add(f);
      });

      // ── A DAY afişi — ipin ortasından sarkan yatay levha ──
      // ipteki orta nokta (tt=0.5): y = A.y - SAG (en çukur nokta)
      const midY = A.y - SAG;
      const bannerH = 1.1, bannerW = 10.5;
      const bannerY = midY - bannerH / 2 - 0.15; // ipten biraz aşağıda

      // afiş arka zemini (siyah kenarlık / gölge efekti)
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(bannerW + 0.18, bannerH + 0.18),
        new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.DoubleSide }),
      );
      shadow.position.set(0, bannerY, A.z + 0.01); scene.add(shadow);

      // afiş yüzeyi
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(bannerW, bannerH),
        new THREE.MeshToonMaterial({
          map: bannerTex(),
          gradientMap: RAMP,
          side: THREE.DoubleSide,
        }),
      );
      banner.position.set(0, bannerY, A.z + 0.03); scene.add(banner);

      // iki ince ip — afişin üst köşelerinden ipin karşılık noktalarına
      const leftAnchor = curve.getPoint(7 / N);   // sol bağlantı noktası
      const rightAnchor = curve.getPoint(11 / N); // sağ bağlantı noktası
      const bannerLeft  = new THREE.Vector3(-bannerW / 2, bannerY + bannerH / 2, A.z + 0.02);
      const bannerRight = new THREE.Vector3( bannerW / 2, bannerY + bannerH / 2, A.z + 0.02);

      [[leftAnchor, bannerLeft], [rightAnchor, bannerRight]].forEach(([from, to]) => {
        const ropeGeo = new THREE.BufferGeometry().setFromPoints([from, to]);
        const ropeMat = new THREE.LineBasicMaterial({ color: 0x141414, linewidth: 2 });
        scene.add(new THREE.Line(ropeGeo, ropeMat));
      });
    })();

    /* ─── plants ─── */
    [[-9, 0], [9, 0.5], [0, 9.4], [0, -9.4]].forEach(([px, pz]) => {
      const g = new THREE.Group();
      part(g, meshAt(new THREE.CylinderGeometry(0.2, 0.16, 0.32, 12), toon('#c4633a'), 0, 0.16, 0), true);
      [[0, 0.5, 0.22], [0.14, 0.62, 0.2], [-0.13, 0.6, 0.19]].forEach(([lx, ly, lr]) => {
        part(g, meshAt(new THREE.SphereGeometry(lr, 12, 12), toon('#3b8c5a'), lx, ly, 0), true, 1.05);
      });
      g.position.set(px, 0, pz); scene.add(g);
    });

    /* ─── selection ring ─── */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.35, 40),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.visible = false; scene.add(ring);

    /* ─── camera state ─── */
    const orbitState = { theta: Math.PI * 0.25, phi: 0.95, radius: 23 };
    const camTarget = new THREE.Vector3(0, 0.8, 0);
    const camTargetGoal = new THREE.Vector3(0, 0.8, 0);
    let flyTarget: { theta: number; phi: number; radius: number } | null = null;

    function updateCamera() {
      const { theta, phi, radius } = orbitState;
      camera.position.set(
        camTarget.x + radius * Math.sin(phi) * Math.sin(theta),
        camTarget.y + radius * Math.cos(phi),
        camTarget.z + radius * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(camTarget);
    }

    /* ─── selected stall ─── */
    let selected: THREE.Group | null = null;
    function selectGroup(g: THREE.Group | null) {
      if (selected) selected.userData.baseY = 0;
      selected = g;
      if (g) {
        g.userData.baseY = 0.35;
        const booth = boothMap.get(g)!;
        ring.material.color.set(resolveBoothAccent(booth));
        ring.position.set(g.position.x, 0.06, g.position.z);
        ring.visible = true;
        onSelectRef.current(booth);
      } else {
        ring.visible = false;
        onDeselectRef.current();
      }
    }

    /* ─── kamerayı standın ÖNÜNE götür (orbit merkezi = stand) ─── */
    /** Standın dünya uzayındaki müşteri yüzü (+Z lokal) → orbit theta */
    function stallFrontTheta(g: THREE.Group): number {
      const front = new THREE.Vector3(0, 0, 1);
      front.applyQuaternion(g.quaternion);
      front.y = 0;
      if (front.lengthSq() < 1e-6) return Math.PI * 0.25;
      return Math.atan2(front.x, front.z);
    }

    function focusCamera(g: THREE.Group | null) {
      if (g) {
        const px = g.position.x, pz = g.position.z;
        // orbit merkezini anında standa kilitle (lerp sırasında yanlış açı oluşmasın)
        camTarget.set(px, 1.0, pz);
        camTargetGoal.set(px, 1.0, pz);
        // kamera, standın baktığı yönde (meydan / müşteri tarafı) konumlanır
        flyTarget = { theta: stallFrontTheta(g), phi: 0.9, radius: 15 };
      } else {
        camTargetGoal.set(0, 0.8, 0);
        flyTarget = { theta: orbitState.theta, phi: 0.95, radius: 23 };
      }
    }

    /* ─── store in sceneRef for imperative handle ─── */
    sceneRef.current = { stalls, boothMap, idMap, flyTarget: null, orbitState, selectGroup, focusCamera };
    // proxy flyTarget reads/writes through sceneRef
    Object.defineProperty(sceneRef.current, 'flyTarget', {
      get: () => flyTarget,
      set: (v) => { flyTarget = v; },
    });

    /* ─── pointer events ─── */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let dragging = false, moved = false, lpx = 0, lpy = 0;

    function pt(e: MouseEvent | TouchEvent) {
      if ('touches' in e && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if ('changedTouches' in e && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
    }
    function findStall(t: { x: number; y: number }) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((t.x - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((t.y - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(stalls, true);
      if (hits.length) {
        let o: THREE.Object3D | null = hits[0].object;
        while (o && !boothMap.has(o as THREE.Group)) o = o.parent;
        return o as THREE.Group | null;
      }
      return null;
    }

    function onDown(e: MouseEvent | TouchEvent) {
      dragging = true; moved = false; const t = pt(e); lpx = t.x; lpy = t.y;
      canvas.style.cursor = 'grabbing';
    }
    function onMove(e: MouseEvent | TouchEvent) {
      const t = pt(e);
      if (dragging) {
        const dx = t.x - lpx, dy = t.y - lpy; lpx = t.x; lpy = t.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        orbitState.theta -= dx * 0.005;
        orbitState.phi = Math.max(0.55, Math.min(1.15, orbitState.phi - dy * 0.005));
        flyTarget = null; // manual drag cancels fly
        updateCamera();
      } else {
        canvas.style.cursor = findStall(t) ? 'pointer' : 'grab';
      }
    }
    function onUp() { dragging = false; canvas.style.cursor = 'grab'; }
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      orbitState.radius = Math.max(8, Math.min(38, orbitState.radius + e.deltaY * 0.02));
      flyTarget = null; updateCamera();
    }
    function onClick(e: MouseEvent) {
      if (!moved) {
        const h = findStall(pt(e));
        if (h) { selectGroup(h); focusCamera(h); }
        else { selectGroup(null); focusCamera(null); }
      }
    }
    function onTouchEnd(e: TouchEvent) {
      onUp();
      if (!moved) {
        const h = findStall(pt(e));
        if (h) { selectGroup(h); focusCamera(h); }
        else { selectGroup(null); focusCamera(null); }
      }
    }

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove as EventListener);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('touchstart', onDown as EventListener, { passive: true });
    canvas.addEventListener('touchmove', e => { if (dragging) { e.preventDefault(); onMove(e); } }, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd as EventListener, { passive: true });

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);

    /* ─── animation loop ─── */
    let last = performance.now(), animId = 0;
    function animate(now: number) {
      animId = requestAnimationFrame(animate);
      const t = now * 0.001;
      let dt = (now - last) / 1000; if (dt > 0.05) dt = 0.05; last = now;

      // smooth fly-to
      if (flyTarget) {
        const speed = Math.min(4 * dt, 1);
        orbitState.theta = lerpAngle(orbitState.theta, flyTarget.theta, speed);
        orbitState.phi += (flyTarget.phi - orbitState.phi) * speed;
        orbitState.radius += (flyTarget.radius - orbitState.radius) * speed;
        const dTheta = Math.abs(lerpAngle(orbitState.theta, flyTarget.theta, 0));
        if (
          Math.abs(orbitState.radius - flyTarget.radius) < 0.08 &&
          Math.abs(orbitState.phi - flyTarget.phi) < 0.02 &&
          dTheta < 0.04
        ) {
          flyTarget = null;
        }
      }
      // deselect: merkeze yumuşak dönüş; focus: merkez anında kilitlendi
      if (!selected) {
        camTarget.lerp(camTargetGoal, Math.min(6 * dt, 1));
      }
      updateCamera();

      stalls.forEach(g => {
        g.position.y += (g.userData.baseY - g.position.y) * 0.15;
        const ts = g === selected ? 1.05 : 1.0;
        g.scale.x += (ts - g.scale.x) * 0.15; g.scale.y = g.scale.x; g.scale.z = g.scale.x;
      });
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2 + i) * 0.4; });
      people.children.forEach(p => {
        const u = p.userData;
        const { lLeg, rLeg, lArm, rArm } = u.limbs ?? {};
        if (u.walk && lLeg) {
          const wd = u.walk; wd.a += wd.w * dt;
          p.position.x = Math.cos(wd.a) * wd.r; p.position.z = Math.sin(wd.a) * wd.r;
          const sgn = Math.sign(wd.w);
          p.rotation.y = Math.atan2(-Math.sin(wd.a) * sgn, Math.cos(wd.a) * sgn);
          const sw = Math.sin(t * wd.freq + wd.phase);
          lLeg.rotation.x = sw * 0.5; rLeg.rotation.x = -sw * 0.5;
          lArm.rotation.x = -sw * wd.armAmp; rArm.rotation.x = sw * wd.armAmp;
          p.position.y = Math.abs(sw) * 0.03;
        } else if (u.browse && lArm) {
          const b = u.browse; const sw = Math.sin(t * 2 + b.phase);
          lArm.rotation.x = sw * 0.08; rArm.rotation.x = -sw * 0.08;
          p.rotation.y = b.base + Math.sin(t * 0.6 + b.phase) * 0.18;
          p.position.y = Math.sin(t * 1.5 + b.phase) * 0.012;
        }
      });
      if (ring.visible) {
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 4) * 0.25;
        ring.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      }
      renderer.render(scene, camera);
    }

    resize(); updateCamera();
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove as EventListener);
      window.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      renderer.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booths]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
      style={{ cursor: 'grab', touchAction: 'none' }}
    />
  );
});

Market3DView.displayName = 'Market3DView';
export default Market3DView;
