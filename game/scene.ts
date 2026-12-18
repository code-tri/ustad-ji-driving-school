import * as THREE from "three";
import { ROAD_HALF, SLOT_LEN, SLOT_COUNT, CAR_HALF_W } from "./constants";
import type { Engine } from "./engine";
import { Traffic } from "./obstacles";
import type { FX } from "./obstacles";
import {
    geo, glow, glass, put, box, cyl, ball, ring, signTex, truckTex, person,
    buildThela, buildLamp,
} from "./kit";
import type { Anim, Shop } from "./kit";

/* ---------- shops ---------- */

// Shop front is at local x = 0 and faces -x. The shop extends toward +x.
function shell(label: string, wall: number, trim: number, bg: string) {
    const g = new THREE.Group();
    g.add(box(5.2, 0.12, 8, 0x7a7268, 2.6, 0.06, 0));
    g.add(box(0.2, 3.6, 8, wall, 5.1, 1.8, 0));
    g.add(box(5.2, 3.6, 0.2, wall, 2.6, 1.8, -3.9));
    g.add(box(5.2, 3.6, 0.2, wall, 2.6, 1.8, 3.9));
    g.add(box(5.6, 0.15, 8.4, trim, 2.6, 3.65, 0));
    g.add(box(0.3, 1.0, 8, trim, 0.15, 3.1, 0));
    const sign = new THREE.Mesh(
        geo("sign", () => new THREE.PlaneGeometry(7, 0.8)),
        new THREE.MeshBasicMaterial({ map: signTex(label, bg) })
    );
    sign.position.set(-0.02, 3.1, 0);
    sign.rotation.y = -Math.PI / 2;
    g.add(sign);
    for (let i = -3; i <= 3; i++) {
        g.add(put(new THREE.Mesh(geo("bulb", () => new THREE.SphereGeometry(0.06, 6, 6)), glow(0xffe08a)), -0.1, 2.55, i * 1.05));
    }
    return g;
}

function buildShop(kind: number): Shop {
    const anims: Anim[] = [];
    const swing = (o: THREE.Object3D, base: number, amp: number, speed: number) =>
        anims.push({ o, base, amp, speed, phase: Math.random() * 6 });
    const stool = (g: THREE.Group, x: number, z: number, color: number) =>
        g.add(cyl(0.2, 0.2, 0.49, color, x, 0.365, z));
    let g: THREE.Group;

    if (kind === 0) {
        // PUNCTURE SHOP: car on the floor, mechanic fixing a tyre
        g = shell("PUNCTURE SHOP", 0xb9c4cf, 0x1f5f99, "#1f5f99");
        g.add(box(1.7, 0.6, 3.6, 0xb3322d, 3.3, 0.8, 1.3));
        g.add(box(1.5, 0.5, 1.9, 0x9fc4d6, 3.3, 1.35, 1.1));
        g.add(box(1.5, 0.06, 1.9, 0xb3322d, 3.3, 1.63, 1.1));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            if (sx === -1 && sz === -1) continue; // that wheel is off the car
            const w = cyl(0.32, 0.32, 0.22, 0x111111, 3.3 + sx * 0.9, 0.44, 1.3 + sz * 1.2);
            w.rotation.z = Math.PI / 2;
            g.add(w);
        }
        const tyre = ring(0.3, 0.1, 0x151515, 1.6, 0.22, -0.7);
        tyre.rotation.x = Math.PI / 2;
        g.add(tyre, cyl(0.2, 0.2, 0.08, 0x888888, 1.6, 0.22, -0.7));
        stool(g, 1.6, -1.5, 0x884422);
        const m = person({ shirt: 0x3a4a5a, pants: 0x222222, cap: 0xb03030, sit: true, mustache: true });
        m.g.position.set(1.6, 0.61, -1.5);
        swing(m.armR, -1.0, 0.5, 8);
        m.armL.rotation.x = -0.9;
        g.add(m.g);
        for (let i = 0; i < 4; i++) {
            const t = ring(0.3, 0.1, 0x151515, -0.9, 0.22 + i * 0.2, 2.8);
            t.rotation.x = Math.PI / 2;
            g.add(t);
        }
    } else if (kind === 1) {
        // DARZI: tailor with tape around his neck at a sewing machine
        g = shell("DARZI TAILORS", 0xd9c3a5, 0x7b2d3b, "#7b2d3b");
        g.add(box(0.7, 0.75, 1.3, 0x5b3a29, 1.0, 0.5, 0.4));
        g.add(box(0.35, 0.3, 0.5, 0x1b1b1b, 1.0, 1.03, 0.4));
        stool(g, 1.9, 0.4, 0x6b4b2b);
        const d = person({ shirt: 0xf1ece0, pants: 0xf1ece0, cap: 0xffffff, sit: true, mustache: true, tape: true });
        d.g.position.set(1.9, 0.61, 0.4);
        d.g.rotation.y = -Math.PI / 2;
        swing(d.armR, -1.2, 0.12, 12);
        d.armL.rotation.x = -1.2;
        g.add(d.g);
        const suits = [0x2c3e50, 0x7b2d3b, 0x1b5e20, 0x4e342e, 0x37474f, 0x8d6e63, 0x283593];
        g.add(box(0.05, 0.05, 7, 0x333333, 4.85, 3.0, 0));
        for (let i = -3; i <= 3; i++) g.add(box(0.08, 1.3, 0.5, suits[i + 3], 4.85, 2.3, i * 1.0));
        g.add(cyl(0.03, 0.03, 0.7, 0x333333, 2.8, 0.47, -2.4));
        g.add(cyl(0.2, 0.26, 0.9, 0xd81b60, 2.8, 1.35, -2.4));
        g.add(ball(0.1, 0xe8d5c0, 2.8, 1.95, -2.4));
    } else if (kind === 2) {
        // CHAI DHABA: chai wala pouring tea, cups lined up
        g = shell("CHAI DHABA", 0xd9c6a0, 0x2d6a4f, "#2d6a4f");
        g.add(box(0.9, 1.0, 6.4, 0x7a4b2a, 1.0, 0.62, 0));
        for (let i = 0; i < 10; i++) g.add(cyl(0.045, 0.035, 0.08, 0xf5f5f5, 0.8, 1.16, -2.5 + i * 0.55));
        const c = person({ shirt: 0xe0d6c0, pants: 0x3a3a3a, cap: 0xe8e0d0, mustache: true });
        c.g.position.set(2.1, 0.12, 0.8);
        c.g.rotation.y = -Math.PI / 2;
        c.armR.add(cyl(0.1, 0.12, 0.2, 0xc0c0c0, 0, -0.62, 0.08));
        swing(c.armR, -1.5, 0.15, 3);
        c.armL.rotation.x = -0.9;
        g.add(c.g);
        g.add(box(0.6, 0.6, 0.6, 0x333333, 2.6, 0.42, -1.6));
        g.add(cyl(0.25, 0.22, 0.35, 0xb0b0b0, 2.6, 0.9, -1.6));
        g.add(box(0.1, 0.1, 0.4, glow(0xff8a00), 2.3, 0.62, -1.6));
        const pk = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xfb8c00];
        for (let r = 0; r < 3; r++) for (let col = -3; col <= 3; col++)
            g.add(box(0.3, 0.25, 0.4, pk[(r + col + 6) % 5], 4.8, 1.2 + r * 0.45, col));
        stool(g, -0.8, 1.6, 0xd32f2f);
        const cu = person({ shirt: 0x5c6bc0, pants: 0x263238, sit: true });
        cu.g.position.set(-0.8, 0.61, 1.6);
        cu.g.rotation.y = -Math.PI / 2;
        cu.armR.rotation.x = -1.4;
        g.add(cu.g);
    } else if (kind === 3) {
        // KARAHI: giant karahi on fire, cook stirring
        g = shell("BUTT KARAHI", 0xc9a58a, 0xa4161a, "#a4161a");
        g.add(box(1.0, 0.95, 4.5, 0x4a3a30, 1.0, 0.6, 0.6));
        g.add(cyl(0.55, 0.4, 0.28, 0x0d0d0d, 1.0, 1.2, 0.6));
        g.add(cyl(0.5, 0.5, 0.02, glow(0xd35400), 1.0, 1.33, 0.6));
        g.add(box(0.12, 0.2, 0.8, glow(0xff6d00), 0.5, 0.85, 0.6));
        const ck = person({ shirt: 0xffffff, pants: 0x3a3a3a, cap: 0xffffff, mustache: true });
        ck.g.position.set(2.0, 0.12, 0.6);
        ck.g.rotation.y = -Math.PI / 2;
        ck.armR.add(box(0.04, 0.04, 0.55, 0x888888, 0, -0.55, 0.2));
        swing(ck.armR, -1.3, 0.35, 5);
        ck.armL.rotation.x = -0.6;
        g.add(ck.g);
        for (let i = 0; i < 5; i++) g.add(cyl(0.35, 0.35, 0.05, 0xe8c07a, 1.0, 1.15 + i * 0.05, -1.8));
    } else {
        // SAMOSA CORNER: glass case of samosas, vendor frying
        g = shell("SAMOSA CORNER", 0xe9d8a6, 0xe08e0b, "#c97a00");
        g.add(box(0.9, 1.0, 6.0, 0x8d5a2b, 1.0, 0.62, 0));
        g.add(box(0.9, 0.55, 2.4, glass(), 1.0, 1.4, -1.8));
        for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++)
            g.add(cyl(0, 0.1, 0.14, 0xd9962b, 0.7 + r * 0.25, 1.2, -2.8 + i * 0.28, 4));
        g.add(cyl(0.5, 0.35, 0.22, 0x1a1a1a, 1.0, 1.2, 1.3));
        g.add(cyl(0.47, 0.47, 0.02, glow(0xf2b01e), 1.0, 1.32, 1.3));
        const v = person({ shirt: 0xf2e6d0, pants: 0x4a4a4a, cap: 0xffffff, mustache: true });
        v.g.position.set(2.0, 0.12, 1.3);
        v.g.rotation.y = -Math.PI / 2;
        swing(v.armR, -1.3, 0.3, 4);
        v.armL.rotation.x = -0.8;
        g.add(v.g);
    }
    return { g, anims };
}

/* ---------- cockpit ---------- */
interface Cockpit {
    g: THREE.Group; wheel: THREE.Group; needle: THREE.Group; head: THREE.Group;
    skin: THREE.MeshLambertMaterial;
}
const CALM = new THREE.Color(0xb77b55);
const ANGRY = new THREE.Color(0xd8402a);

function buildCockpit(): Cockpit {
    const g = new THREE.Group();
    const dark = 0x2b2522, beige = 0xd8cfb8, body = 0xf2efe6;

    g.add(box(1.7, 0.05, 3.2, 0x2a2522, 0, 0.12, 0));
    for (const sx of [-0.4, 0.4]) {
        g.add(box(0.5, 0.12, 0.5, 0x4a4036, sx, 0.45, 0.3));
        g.add(box(0.5, 0.65, 0.12, 0x4a4036, sx, 0.85, 0.62));
    }

    // Driver's legs, shoes and pedals (visible when you look down)
    for (const sx of [0.3, 0.5]) {
        g.add(box(0.16, 0.14, 0.55, 0x2b3a55, sx, 0.58, 0.03));
        const shin = box(0.13, 0.13, 0.55, 0x2b3a55, sx, 0.39, -0.45);
        shin.rotation.x = -0.76;
        g.add(shin);
        g.add(box(0.12, 0.08, 0.28, 0x3b2a1e, sx, 0.2, -0.72));
    }
    for (const px of [0.22, 0.4, 0.58]) g.add(box(0.08, 0.02, 0.14, 0x666666, px, 0.17, -0.8));

    // Dashboard, truck-art cover, hood
    g.add(box(1.5, 0.28, 0.55, dark, 0, 0.88, -0.7));
    g.add(box(0.5, 0.1, 0.25, dark, 0.4, 1.07, -0.6));
    const cover = new THREE.Mesh(
        geo("cover", () => new THREE.PlaneGeometry(1.4, 0.5)),
        new THREE.MeshBasicMaterial({ map: truckTex() })
    );
    cover.rotation.x = -Math.PI / 2;
    cover.position.set(0, 1.025, -0.7);
    g.add(cover);
    g.add(box(1.5, 0.1, 1.0, body, 0, 0.97, -1.5));

    // Gauges
    const face = new THREE.Mesh(geo("face", () => new THREE.CircleGeometry(0.09, 24)), glow(0x0b1a10));
    face.position.set(0.4, 0.95, -0.423);
    g.add(face);
    g.add(ring(0.09, 0.008, 0x888888, 0.4, 0.95, -0.42));
    const needle = new THREE.Group();
    needle.position.set(0.4, 0.95, -0.418);
    needle.add(box(0.008, 0.07, 0.004, glow(0xff3b30), 0, 0.035, 0));
    g.add(needle);

    // Steering wheel + hands
    const pivot = new THREE.Group();
    pivot.position.set(0.4, 0.82, -0.2);
    pivot.rotation.x = -0.7;
    const wheel = new THREE.Group();
    wheel.add(ring(0.19, 0.022, 0x151515));
    const hub = cyl(0.05, 0.05, 0.04, 0x151515);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub, box(0.36, 0.03, 0.02, 0x151515), box(0.03, 0.17, 0.02, 0x151515, 0, -0.09, 0));
    for (const sx of [-1, 1]) {
        wheel.add(ball(0.045, 0xc08a5a, sx * 0.19, 0, 0.01));
        wheel.add(box(0.075, 0.075, 0.5, 0x8fb4d9, sx * 0.19, -0.04, 0.27));
    }
    pivot.add(wheel);
    g.add(pivot);

    // Roof, pillars, doors, mirrors
    g.add(box(1.7, 0.06, 1.9, beige, 0, 1.62, 0.3));
    for (const sx of [-1, 1]) {
        const p = box(0.08, 0.72, 0.1, 0x2a2522, sx * 0.78, 1.3, -0.75);
        p.rotation.x = 0.59;
        g.add(p);
        g.add(box(0.06, 0.55, 1.6, 0x3a3430, sx * 0.82, 0.72, 0.1));
        g.add(box(0.08, 0.04, 1.6, beige, sx * 0.82, 1.02, 0.1));
        g.add(box(0.08, 0.6, 0.12, 0x2a2522, sx * 0.8, 1.3, 0.7));
        g.add(box(0.04, 0.12, 0.2, 0x222222, sx * 0.95, 1.05, -0.55));
    }
    g.add(box(1.7, 1.2, 0.05, 0x2a2522, 0, 1.0, 1.25));

    // Mirror with nazar hanging from it
    g.add(box(0.3, 0.08, 0.04, 0x111111, 0, 1.45, -0.58));
    g.add(box(0.005, 0.15, 0.005, 0xdddddd, 0.08, 1.35, -0.58));
    g.add(ball(0.035, 0x1565c0, 0.08, 1.26, -0.58));
    g.add(ball(0.018, 0xffffff, 0.08, 1.26, -0.552));

    // Gear lever
    g.add(cyl(0.015, 0.015, 0.25, 0x222222, 0, 0.3, 0));
    g.add(ball(0.035, 0x111111, 0, 0.45, 0));

    // Ustad Ji in the passenger seat (on the left)
    const skin = new THREE.MeshLambertMaterial({ color: 0xb77b55 });
    const u = person({
        shirt: 0xeeeeee, pants: 0xdddddd, skinMat: skin, sit: true, mustache: true, brows: true,
    });
    u.g.position.set(-0.4, 0.51, 0.3);
    u.g.rotation.y = Math.PI;
    u.head.rotation.y = -0.9;
    u.armR.rotation.x = -0.4;
    u.armL.rotation.x = -0.4;
    g.add(u.g);

    return { g, wheel, needle, head: u.head, skin };
}

/* ---------- the scene ---------- */
interface Hazard {
    kind: "thela" | "lamp" | "pole";
    x: number; z: number; hw: number; hd: number;
}
interface Walker { g: THREE.Group; dir: number; arms: THREE.Group[]; phase: number }
interface Slot {
    root: THREE.Group;
    items: THREE.Object3D[];
    anims: Anim[];
    hazards: Hazard[]; // change every time the slot is refilled
    fixed: Hazard[]; // poles and street lights
    walkers: Walker[];
}
interface Bit { m: THREE.Mesh; v: THREE.Vector3; life: number; ttl: number; g: number }

export class GameScene {
    private renderer: THREE.WebGLRenderer;
    private scene = new THREE.Scene();
    private camera = new THREE.PerspectiveCamera(70, 1, 0.05, 160);
    private car = new THREE.Group();
    private cockpit: Cockpit;
    private slots: Slot[] = [];
    private dashes: THREE.Mesh[] = [];
    private bits: Bit[] = [];
    private traffic: Traffic;
    private engine: Engine;
    private t = 0;
    mood = 0; // 0 calm to 1 furious, follows Ustad's BP

    constructor(canvas: HTMLCanvasElement, engine: Engine) {
        this.engine = engine;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const sky = 0xe9a46b;
        this.scene.background = new THREE.Color(sky);
        this.scene.fog = new THREE.FogExp2(sky, 0.03);
        this.scene.add(new THREE.HemisphereLight(0xffe0b5, 0x6b5a4a, 1.5));
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.45));
        const sun = new THREE.DirectionalLight(0xffc58a, 1.2);
        sun.position.set(-5, 8, 3);
        this.scene.add(sun);

        this.scene.add(box(9, 0.1, 200, 0x34363a, 0, -0.05, -90));
        this.scene.add(box(60, 0.1, 200, 0x6b5a48, 0, -0.06, -90));
        for (const s of [-1, 1]) {
            this.scene.add(box(2.5, 0.12, 200, 0x9c9285, s * 5.75, 0.06, -90));
            this.scene.add(box(0.2, 0.14, 200, 0xd8d2c4, s * 4.6, 0.07, -90));
        }
        for (let i = 0; i < 16; i++) {
            for (const lx of [-1.5, 1.5]) {
                const d = box(0.14, 0.02, 2.5, 0xf3e7b0, lx, 0.01, 12 - i * 6);
                this.dashes.push(d);
                this.scene.add(d);
            }
        }

        for (let i = 0; i < SLOT_COUNT; i++) {
            const slot: Slot = { root: new THREE.Group(), items: [], anims: [], hazards: [], fixed: [], walkers: [] };
            slot.root.position.z = 4 - i * SLOT_LEN;
            for (const s of [-1, 1]) {
                if (i % 2 === 0) {
                    slot.root.add(box(0.18, 6, 0.18, 0x5a4a3a, s * 4.8, 3, 0));
                    slot.root.add(box(1.6, 0.08, 0.08, 0x5a4a3a, s * 4.8, 5.9, 0));
                    slot.fixed.push({ kind: "pole", x: s * 4.8, z: 0, hw: 0.12, hd: 0.12 });
                } else {
                    slot.root.add(put(buildLamp(s), s * 4.85, 0.12, 0));
                    slot.fixed.push({ kind: "lamp", x: s * 4.85, z: 0, hw: 0.12, hd: 0.12 });
                }
            }
            if (i % 2 === 0) {
                slot.root.add(box(10, 0.04, 0.04, 0x111111, 0, 5.6, 0));
                slot.root.add(box(10, 0.04, 0.04, 0x111111, 0, 5.4, 0.3));
            }
            this.fill(slot);
            this.slots.push(slot);
            this.scene.add(slot.root);
        }

        this.cockpit = buildCockpit();
        this.car.add(this.cockpit.g);
        this.camera.rotation.order = "YXZ";
        this.camera.position.set(0.4, 1.25, 0.2);
        this.car.add(this.camera);
        this.scene.add(this.car);

        const fx: FX = {
            burst: (x, y, z, color, n, speed, up, o) => this.burst(x, y, z, color, n, speed, up, o),
            fruit: (x, z) => this.spawnFruit(x, z),
        };
        this.traffic = new Traffic(this.scene, engine, fx);
    }

    private fill(slot: Slot) {
        for (const o of slot.items) slot.root.remove(o);
        slot.items = [];
        slot.anims = [];
        slot.hazards = [];
        slot.walkers = [];
        const add = (o: THREE.Object3D) => { slot.root.add(o); slot.items.push(o); };
        const cols = [0x5c6bc0, 0x26a69a, 0xef6c00, 0x8d6e63, 0xad1457, 0x455a64];
        const pick = () => cols[Math.floor(Math.random() * cols.length)];

        for (const side of [-1, 1]) {
            const shop = buildShop(Math.floor(Math.random() * 5));
            shop.g.position.x = side * (ROAD_HALF + 2.5);
            if (side === -1) shop.g.rotation.y = Math.PI;
            add(shop.g);
            slot.anims.push(...shop.anims);

            let hasThela = false;
            if (Math.random() < 0.65) {
                hasThela = true;
                const z = -3.2 + Math.random() * 2.4;
                const t = buildThela(Math.floor(Math.random() * 3));
                t.g.position.set(side * 5.55, 0.12, z);
                if (side === -1) t.g.rotation.y = Math.PI;
                add(t.g);
                slot.anims.push(...t.anims);
                slot.hazards.push({ kind: "thela", x: side * 5.55, z, hw: 0.55, hd: 0.95 });
            }

            // Shopper standing in front of the shop
            const sh = person({ shirt: pick(), pants: 0x2b2f3a, skin: 0xb98a62 });
            sh.g.position.set(side * 6.55, 0.12, 0.8 + Math.random() * 2.6);
            sh.g.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
            sh.armR.rotation.x = -0.7;
            add(sh.g);

            // Someone walking along the sidewalk
            if (!hasThela && Math.random() < 0.7) {
                const w = person({ shirt: pick(), pants: 0x37474f, skin: 0xc08a5a });
                w.g.position.set(side * 6.2, 0.12, -3 + Math.random() * 6);
                add(w.g);
                slot.walkers.push({ g: w.g, dir: Math.random() < 0.5 ? 1 : -1, arms: [w.armR, w.armL], phase: Math.random() * 6 });
            }
        }
    }

    /** Particles (dust, sparks, planks). They stay where they were thrown, so they scroll past. */
    private burst(
        x: number, y: number, z: number, color: number | THREE.Material,
        n: number, speed: number, up: number,
        o: { size?: number; ttl?: number; g?: number } = {}
    ) {
        const base = o.size ?? 0.06;
        const mult = [0.7, 1, 1.3]; // only three sizes, so geometries stay cached
        for (let i = 0; i < n; i++) {
            const m = ball(base * mult[i % 3], color, x, y, z);
            const v = new THREE.Vector3((Math.random() - 0.5) * speed, 0.3 + Math.random() * up, (Math.random() - 0.5) * speed);
            this.scene.add(m);
            this.bits.push({ m, v, life: 0, ttl: o.ttl ?? 1.2, g: o.g ?? 9 });
        }
    }

    private spawnFruit(x: number, z: number) {
        const cols = [0xd32f2f, 0xf57c00, 0x7cb342, 0xfdd835];
        const sizes = [0.07, 0.09, 0.11];
        for (let i = 0; i < 28; i++) {
            const m = ball(sizes[i % 3], cols[i % 4], x, 1.0, z);
            const dir = new THREE.Vector3(this.engine.carX + 0.4 - x, 0.4 + Math.random() * 1.5, 0.2 - z).normalize();
            const v = dir.multiplyScalar(5 + Math.random() * 9);
            v.x += (Math.random() - 0.5) * 4;
            v.y += Math.random() * 3;
            v.z += (Math.random() - 0.5) * 3;
            this.scene.add(m);
            this.bits.push({ m, v, life: 0, ttl: 6, g: 9 });
        }
    }

    resize(w: number, h: number) {
        this.renderer.setSize(w, h, false);
        const a = w / h;
        this.camera.aspect = a;
        let fov = 68;
        if (a < 1.4) {
            const hf = THREE.MathUtils.degToRad(92);
            fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / a));
            fov = Math.max(68, Math.min(105, fov));
        }
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
    }

    update(dt: number) {
        const e = this.engine;
        this.t += dt;
        const v = e.speed * dt;
        this.mood = e.bp / 100;

        for (const d of this.dashes) {
            d.position.z += v;
            if (d.position.z > 14) d.position.z -= 96;
        }
        for (const s of this.slots) {
            s.root.position.z += v;
            if (s.root.position.z > 14) {
                s.root.position.z -= SLOT_COUNT * SLOT_LEN;
                this.fill(s);
            }
            for (const a of s.anims) a.o.rotation.x = a.base + Math.sin(this.t * a.speed + a.phase) * a.amp;
            for (const w of s.walkers) {
                w.g.position.z += w.dir * 0.9 * dt;
                if (w.g.position.z > 3.6) w.dir = -1;
                if (w.g.position.z < -3.6) w.dir = 1;
                w.g.rotation.y = w.dir > 0 ? 0 : Math.PI;
                w.g.position.y = 0.12 + Math.abs(Math.sin(this.t * 6 + w.phase)) * 0.03;
                w.arms[0].rotation.x = Math.sin(this.t * 6 + w.phase) * 0.6;
                w.arms[1].rotation.x = -Math.sin(this.t * 6 + w.phase) * 0.6;
            }
        }

        // Collisions: poles, street lights and sidewalk thelas end the test at once
        if (e.state === "playing") {
            for (const s of this.slots) {
                const z0 = s.root.position.z;
                if (z0 < -8 || z0 > 8) continue;
                for (const list of [s.fixed, s.hazards]) {
                    for (const h of list) {
                        const hz = z0 + h.z;
                        if (Math.abs(e.carX - h.x) < CAR_HALF_W + h.hw && hz - h.hd < 0.6 && hz + h.hd > -2.0) {
                            e.crash(h.kind);
                            if (h.kind === "thela") this.spawnFruit(h.x, hz);
                        }
                    }
                }
            }
        }

        // Road traffic: potholes, speed breakers, thelas, CD-70 bikers, Corollas
        this.traffic.update(dt);

        // Flying fruit, dust and sparks
        for (let i = this.bits.length - 1; i >= 0; i--) {
            const b = this.bits[i];
            b.life += dt;
            b.v.y -= b.g * dt;
            b.m.position.addScaledVector(b.v, dt);
            b.m.position.z += v;
            if (b.m.position.y < 0.05) {
                b.m.position.y = 0.05;
                b.v.set(0, 0, 0);
            }
            if (b.life > b.ttl) {
                this.scene.remove(b.m);
                this.bits.splice(i, 1);
            }
        }

        this.car.position.x = e.carX;
        this.car.position.y = e.bumpY; // potholes and speed breakers bounce the whole cockpit
        this.car.rotation.z = -e.carVX * 0.012;
        const ck = this.cockpit;
        ck.wheel.rotation.z = -e.steer * 0.8;
        ck.needle.rotation.z = Math.max(-1.3, 1.2 - (e.speed / 22) * 2.4);
        ck.head.rotation.y = -0.9 + Math.sin(this.t * 28) * 0.06 * this.mood;
        ck.skin.color.lerpColors(CALM, ANGRY, this.mood);

        const sh = e.shake;
        const bump = Math.sin(e.distance * 7) * 0.004 + Math.sin(e.distance * 2.3) * 0.003;
        this.camera.position.set(
            0.4 + (Math.random() - 0.5) * 0.1 * sh,
            1.25 + bump + (Math.random() - 0.5) * 0.1 * sh,
            0.2
        );
        this.camera.rotation.set(e.pitch, e.yaw, 0);
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        this.traffic.dispose();
        this.renderer.dispose();
    }
}