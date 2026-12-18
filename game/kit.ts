import * as THREE from "three";

/* ---------- cached helpers ---------- */
const geos = new Map<string, THREE.BufferGeometry>();
const mats = new Map<string, THREE.Material>();
export type Col = number | THREE.Material;

export function geo(key: string, make: () => THREE.BufferGeometry) {
    let g = geos.get(key);
    if (!g) { g = make(); geos.set(key, g); }
    return g;
}
export function lam(color: number): THREE.Material {
    const k = "l" + color;
    let m = mats.get(k);
    if (!m) { m = new THREE.MeshLambertMaterial({ color }); mats.set(k, m); }
    return m;
}
export function glow(color: number): THREE.Material {
    const k = "g" + color;
    let m = mats.get(k);
    if (!m) { m = new THREE.MeshBasicMaterial({ color }); mats.set(k, m); }
    return m;
}
export function glass(): THREE.Material {
    let m = mats.get("glass");
    if (!m) {
        m = new THREE.MeshLambertMaterial({ color: 0xbfe3f0, transparent: true, opacity: 0.35 });
        mats.set("glass", m);
    }
    return m;
}
const toMat = (c: Col): THREE.Material => (typeof c === "number" ? lam(c) : c);

export function put<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
    o.position.set(x, y, z);
    return o;
}
export function box(w: number, h: number, d: number, c: Col, x = 0, y = 0, z = 0) {
    return put(new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), toMat(c)), x, y, z);
}
export function cyl(rt: number, rb: number, h: number, c: Col, x = 0, y = 0, z = 0, seg = 16) {
    return put(new THREE.Mesh(geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), toMat(c)), x, y, z);
}
export function ball(r: number, c: Col, x = 0, y = 0, z = 0) {
    return put(new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 14, 10)), toMat(c)), x, y, z);
}
export function ring(r: number, tube: number, c: Col, x = 0, y = 0, z = 0) {
    return put(new THREE.Mesh(geo(`t${r},${tube}`, () => new THREE.TorusGeometry(r, tube, 8, 24)), toMat(c)), x, y, z);
}

/* ---------- textures ---------- */
const signs = new Map<string, THREE.Texture>();
export function signTex(text: string, bg: string): THREE.Texture {
    let t = signs.get(text);
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 96;
    const x = c.getContext("2d")!;
    x.fillStyle = bg; x.fillRect(0, 0, 512, 96);
    x.strokeStyle = "#ffd54f"; x.lineWidth = 6; x.strokeRect(6, 6, 500, 84);
    x.fillStyle = "#fff7e0"; x.font = "bold 52px sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(text, 256, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signs.set(text, tex);
    return tex;
}
export function truckTex(): THREE.Texture {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 96;
    const x = c.getContext("2d")!;
    x.fillStyle = "#b3141c"; x.fillRect(0, 0, 256, 96);
    const cols = ["#ffd54f", "#1e88e5", "#43a047", "#ffffff"];
    for (let i = 0; i < 8; i++) {
        const cx = 16 + i * 32;
        x.fillStyle = cols[i % 4];
        x.beginPath();
        x.moveTo(cx, 10); x.lineTo(cx + 14, 48); x.lineTo(cx, 86); x.lineTo(cx - 14, 48);
        x.closePath(); x.fill();
        x.fillStyle = "#b3141c";
        x.beginPath(); x.arc(cx, 48, 5, 0, 6.28); x.fill();
    }
    x.strokeStyle = "#ffd54f"; x.lineWidth = 4; x.strokeRect(2, 2, 252, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/* ---------- people ---------- */
export interface PersonOpts {
    shirt: number; pants?: number; skin?: number; skinMat?: THREE.Material;
    cap?: number; sit?: boolean; mustache?: boolean; brows?: boolean; tape?: boolean;
}
export interface Person { g: THREE.Group; head: THREE.Group; armR: THREE.Group; armL: THREE.Group }

// Person faces local +z. Standing: origin at feet. Sitting: origin at seat surface.
export function person(o: PersonOpts): Person {
    const g = new THREE.Group();
    const pants = o.pants ?? 0x2b2f3a;
    const skin: Col = o.skinMat ?? o.skin ?? 0xc08a5a;
    const sit = !!o.sit;
    const torsoY = sit ? 0.34 : 1.1;
    const headY = sit ? 0.88 : 1.6;
    const shoulderY = sit ? 0.58 : 1.36;

    for (const sx of [-0.1, 0.1]) {
        if (sit) {
            g.add(box(0.15, 0.14, 0.42, pants, sx, 0.07, 0.21));
            g.add(box(0.14, 0.45, 0.14, pants, sx, -0.2, 0.42));
            g.add(box(0.14, 0.07, 0.26, 0x3b2a1e, sx, -0.45, 0.5));
        } else {
            g.add(box(0.15, 0.8, 0.15, pants, sx, 0.4, 0));
            g.add(box(0.15, 0.07, 0.26, 0x3b2a1e, sx, 0.035, 0.05));
        }
    }
    g.add(box(0.42, 0.6, 0.22, o.shirt, 0, torsoY, 0));

    const head = new THREE.Group();
    head.position.set(0, headY, 0);
    head.add(ball(0.13, skin));
    for (const sx of [-0.05, 0.05]) {
        head.add(ball(0.018, 0xffffff, sx, 0.02, 0.115));
        head.add(ball(0.01, 0x000000, sx, 0.02, 0.128));
    }
    if (o.mustache) head.add(box(0.14, 0.025, 0.04, 0x111111, 0, -0.04, 0.12));
    if (o.brows) {
        const b1 = box(0.07, 0.015, 0.02, 0x111111, 0.05, 0.06, 0.12); b1.rotation.z = 0.35;
        const b2 = box(0.07, 0.015, 0.02, 0x111111, -0.05, 0.06, 0.12); b2.rotation.z = -0.35;
        head.add(b1, b2);
    }
    if (o.cap !== undefined) head.add(cyl(0.135, 0.14, 0.07, o.cap, 0, 0.11, 0));
    g.add(head);

    if (o.tape) {
        const t = ring(0.11, 0.012, 0xffd54f, 0, torsoY + 0.31, 0);
        t.rotation.x = Math.PI / 2;
        g.add(t);
        g.add(box(0.03, 0.35, 0.01, 0xffd54f, -0.05, torsoY + 0.12, 0.115));
        g.add(box(0.03, 0.35, 0.01, 0xffd54f, 0.05, torsoY + 0.12, 0.115));
    }

    const mkArm = (sx: number) => {
        const p = new THREE.Group();
        p.position.set(sx * 0.27, shoulderY, 0);
        p.add(box(0.1, 0.5, 0.1, o.shirt, 0, -0.25, 0));
        p.add(ball(0.05, skin, 0, -0.54, 0));
        g.add(p);
        return p;
    };
    return { g, head, armR: mkArm(1), armL: mkArm(-1) };
}

/* ---------- shared types ---------- */
export interface Anim { o: THREE.Object3D; base: number; amp: number; speed: number; phase: number }
export interface Shop { g: THREE.Group; anims: Anim[] }

/* ---------- street props ---------- */
export function buildThela(seed: number): Shop {
    const g = new THREE.Group();
    const anims: Anim[] = [];
    const wood = 0x8d5a2b, dark = 0x6d4524;
    g.add(box(0.9, 0.1, 1.8, wood, 0, 0.6, 0));
    for (const sz of [-0.87, 0.87]) g.add(box(0.9, 0.25, 0.06, dark, 0, 0.75, sz));
    for (const sx of [-0.42, 0.42]) g.add(box(0.06, 0.25, 1.8, dark, sx, 0.75, 0));
    for (const sx of [-0.5, 0.5]) {
        const w = cyl(0.3, 0.3, 0.06, 0x222222, sx, 0.3, 0.2);
        w.rotation.z = Math.PI / 2;
        g.add(w);
    }
    g.add(box(0.06, 0.06, 0.9, dark, 0, 0.55, 1.3));
    const fruit = [[0xd32f2f, 0xf57c00], [0xf57c00, 0xfdd835], [0x7cb342, 0xd32f2f]][seed % 3];
    for (let i = 0; i < 3; i++) {
        g.add(ball(0.2, fruit[i % 2], 0, 0.88, -0.55 + i * 0.55));
        g.add(ball(0.13, fruit[(i + 1) % 2], 0.1, 1.05, -0.55 + i * 0.55));
    }
    g.add(cyl(0.03, 0.03, 1.5, 0x444444, 0.38, 1.4, -0.8));
    g.add(cyl(0, 0.95, 0.3, [0xe53935, 0x1e88e5, 0x43a047][seed % 3], 0.38, 2.2, -0.8, 8));
    const v = person({ shirt: [0x7e57c2, 0x26a69a, 0xef6c00][seed % 3], pants: 0x37474f, cap: 0xffffff, mustache: true });
    v.g.position.set(0.95, 0, 0.2);
    v.g.rotation.y = -Math.PI / 2;
    anims.push({ o: v.armR, base: -1.0, amp: 0.35, speed: 3, phase: Math.random() * 6 });
    v.armL.rotation.x = -0.5;
    g.add(v.g);
    return { g, anims };
}

export function buildLamp(side: number): THREE.Group {
    const g = new THREE.Group();
    g.add(cyl(0.07, 0.09, 5, 0x3d3d3d, 0, 2.5, 0));
    g.add(box(1.1, 0.06, 0.06, 0x3d3d3d, -side * 0.5, 5.0, 0));
    g.add(box(0.4, 0.1, 0.22, 0x555555, -side * 1.0, 4.97, 0));
    g.add(box(0.34, 0.04, 0.18, glow(0xffe9a6), -side * 1.0, 4.9, 0));
    return g;
}