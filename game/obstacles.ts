import * as THREE from "three";
import { CAR_HALF_W } from "./constants";
import { GOAL_M, TIME_LIMIT } from "./engine";
import type { Engine } from "./engine";
import type { ObstacleKind } from "./types";
import { box, cyl, glow, person, buildThela } from "./kit";
import type { Anim, Person } from "./kit";

/** What the scene lets the traffic do: particles and flying fruit. */
export interface FX {
    burst(
        x: number, y: number, z: number, color: number | THREE.Material,
        n: number, speed: number, up: number,
        o?: { size?: number; ttl?: number; g?: number }
    ): void;
    fruit(x: number, z: number): void;
}

interface Obs {
    kind: ObstacleKind;
    g: THREE.Group;
    x: number;
    z: number;
    hw: number; // hitbox half width
    hd: number; // hitbox half depth
    ox: number; // hitbox centre offset from x
    vz: number; // the obstacle's own forward speed (m/s)
    hit: boolean;
    gone: boolean;
    age: number;
    anims: Anim[];
    // biker
    baseX: number; amp: number; freq: number; phase: number;
    dodge: number; dodgeX: number; hornCd: number; vx: number; fallT: number; fallDir: number;
    // corolla
    uncle: Person | null;
}

const LANES = [-3, 0, 3];
const SPAWN_Z = -64; // far enough to be hidden by the fog
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- models ---------- */
function buildPothole(): THREE.Group {
    const g = new THREE.Group();
    g.add(cyl(0.85, 0.85, 0.012, 0x4b4b50, 0, 0.01, 0, 14));
    g.add(cyl(0.7, 0.7, 0.02, 0x0e0e10, 0, 0.012, 0, 14));
    g.scale.set(rnd(0.9, 1.35), 1, rnd(0.8, 1.2));
    return g;
}

function buildBreaker(): THREE.Group {
    const g = new THREE.Group();
    g.add(box(9, 0.14, 0.9, 0x3b3d42, 0, 0.07, 0));
    for (let i = -3; i <= 3; i++) g.add(box(0.5, 0.145, 0.9, 0x8f8f86, i * 1.2, 0.0725, 0));
    return g;
}

function buildBike(shirt: number): THREE.Group {
    // The bike faces -z. The rider is turned round to match.
    const g = new THREE.Group();
    for (const wz of [-0.62, 0.62]) {
        const w = cyl(0.28, 0.28, 0.09, 0x151515, 0, 0.28, wz);
        w.rotation.z = Math.PI / 2;
        g.add(w);
    }
    g.add(box(0.1, 0.1, 1.3, 0x555555, 0, 0.45, 0));
    g.add(box(0.28, 0.22, 0.5, 0xc62828, 0, 0.78, -0.15));
    g.add(box(0.3, 0.1, 0.55, 0x1b1b1b, 0, 0.78, 0.38));
    g.add(box(0.55, 0.04, 0.04, 0x222222, 0, 1.0, -0.5));
    g.add(box(0.06, 0.06, 0.5, 0x888888, 0.2, 0.3, 0.5));
    g.add(box(0.4, 0.04, 0.35, 0x333333, 0, 0.9, 0.85));
    g.add(box(0.34, 0.3, 0.3, [0xd7ccc8, 0x90a4ae, 0xa1887f][Math.floor(rnd(0, 3))], 0, 1.07, 0.85));
    g.add(box(0.16, 0.08, 0.04, glow(0xff2020), 0, 0.72, 0.99));
    const r = person({ shirt, pants: 0x263238, cap: 0xffffff, sit: true, mustache: true });
    r.g.rotation.y = Math.PI;
    r.g.position.set(0, 0.83, 0.3);
    r.armR.rotation.x = -1.2;
    r.armL.rotation.x = -1.2;
    g.add(r.g);
    return g;
}

function buildCorolla(color: number): THREE.Group {
    // Seen from behind: the rear of the car is at +z.
    const g = new THREE.Group();
    const glass = 0x1d2a33;
    g.add(box(1.8, 0.5, 4.3, color, 0, 0.55, 0));
    g.add(box(1.55, 0.5, 2.1, color, 0, 1.03, 0.25));
    g.add(box(1.57, 0.3, 1.8, glass, 0, 1.06, 0.25));
    g.add(box(1.3, 0.28, 0.02, glass, 0, 1.05, 1.31));
    g.add(box(1.55, 0.05, 2.1, color, 0, 1.3, 0.25));
    g.add(box(1.82, 0.18, 0.1, 0x2a2a2e, 0, 0.36, 2.17));
    for (const sx of [-1, 1]) {
        g.add(box(0.42, 0.14, 0.05, glow(0xff1e1e), sx * 0.65, 0.74, 2.16));
        for (const sz of [-1.35, 1.35]) {
            const w = cyl(0.32, 0.32, 0.22, 0x111111, sx * 0.9, 0.32, sz);
            w.rotation.z = Math.PI / 2;
            g.add(w);
        }
    }
    g.add(box(0.5, 0.14, 0.02, 0xf5f0d0, 0, 0.6, 2.16));
    return g;
}

/* ---------- the traffic manager ---------- */
export class Traffic {
    private list: Obs[] = [];
    private nextAt = 35; // distance (m) of the first spawn
    private t = 0;

    constructor(private scene: THREE.Scene, private e: Engine, private fx: FX) { }

    /** 0 = start, 1 = end: whichever is further, time or distance. */
    private phase() {
        return clamp(Math.max(1 - this.e.timeLeft / TIME_LIMIT, this.e.distance / GOAL_M), 0, 1);
    }

    private pick(p: number): ObstacleKind {
        const w: [ObstacleKind, number][] =
            p < 0.33
                ? [["pothole", 40], ["breaker", 25], ["thela", 35]]
                : p < 0.66
                    ? [["pothole", 25], ["breaker", 15], ["thela", 20], ["biker", 20], ["corolla", 20]]
                    : [["pothole", 20], ["breaker", 10], ["thela", 15], ["biker", 30], ["corolla", 25]];
        let r = Math.random() * w.reduce((a, b) => a + b[1], 0);
        for (const [k, n] of w) {
            r -= n;
            if (r <= 0) return k;
        }
        return "pothole";
    }

    private pickX(hd: number, z: number, lanes = LANES, avoid?: number): number {
        for (let tries = 0; tries < 6; tries++) {
            const x = lanes[Math.floor(Math.random() * lanes.length)] + rnd(-0.45, 0.45);
            if (avoid !== undefined && Math.abs(x - avoid) < 2.4) continue;
            if (this.list.every((o) => Math.abs(o.x - x) > 2 || Math.abs(o.z - z) > 12 + o.hd + hd)) return x;
        }
        return lanes[Math.floor(Math.random() * lanes.length)];
    }

    private blank(kind: ObstacleKind, g: THREE.Group, x: number, z: number, hw: number, hd: number): Obs {
        return {
            kind, g, x, z, hw, hd, ox: 0, vz: 0, hit: false, gone: false, age: 0, anims: [],
            baseX: x, amp: 0, freq: 1, phase: 0, dodge: 0, dodgeX: 0, hornCd: 0, vx: 0, fallT: 0, fallDir: 1,
            uncle: null,
        };
    }

    private spawn(kind: ObstacleKind, avoid?: number) {
        const p = this.phase();
        const z = SPAWN_Z - rnd(0, 6);
        let o: Obs;
        if (kind === "pothole") {
            const x = this.pickX(0.8, z, LANES, avoid);
            o = this.blank(kind, buildPothole(), x, z, 0.6, 0.6);
        } else if (kind === "breaker") {
            o = this.blank(kind, buildBreaker(), 0, z, 4.6, 0.45);
        } else if (kind === "thela") {
            const x = this.pickX(1, z, LANES, avoid);
            const t = buildThela(Math.floor(rnd(0, 3)));
            const mirror = Math.random() < 0.5;
            if (mirror) t.g.rotation.y = Math.PI;
            o = this.blank(kind, t.g, x, z, 0.875, 0.95);
            o.ox = mirror ? -0.325 : 0.325; // the hitbox also covers the vendor
            o.vz = Math.random() < 0.5 ? 0 : 1.4;
            o.anims = t.anims;
        } else if (kind === "biker") {
            const x = this.pickX(0.9, z, LANES, avoid);
            const colors = [0x1e88e5, 0x6d4c41, 0x388e3c, 0xfbc02d, 0x8e24aa];
            o = this.blank(kind, buildBike(colors[Math.floor(rnd(0, colors.length))]), x, z, 0.35, 0.9);
            o.vz = 6.5 + p * 1.5;
            o.baseX = clamp(x, -2.6, 2.6);
            o.amp = 0.9 + p * 1.0;
            o.freq = 1.0 + p * 0.8;
            o.phase = rnd(0, 6.28);
        } else {
            const x = this.pickX(2.1, z, [0, 0, 3], avoid);
            const colors = [0xf2f2f5, 0xc9ced6, 0x16181c, 0xf2f2f5, 0x8a1c1c];
            o = this.blank(kind, buildCorolla(colors[Math.floor(rnd(0, colors.length))]), x, z, 0.9, 2.1);
            o.vz = 7;
        }
        o.g.position.set(o.x, 0, o.z);
        this.scene.add(o.g);
        this.list.push(o);
    }

    private maybeSpawn() {
        const e = this.e;
        if (e.distance < this.nextAt) return;
        const p = this.phase();
        this.nextAt = e.distance + (p < 0.33 ? rnd(28, 42) : p < 0.66 ? rnd(20, 30) : rnd(14, 22));
        const first = this.pick(p);
        this.spawn(first);
        // Full Pindi chaos: sometimes two things at once, but always one lane left open
        if (p > 0.66 && Math.random() < 0.25) {
            const last = this.list[this.list.length - 1];
            const second = (["pothole", "biker", "thela"] as ObstacleKind[])[Math.floor(rnd(0, 3))];
            if (first !== "breaker") this.spawn(second, last.x);
        }
    }

    update(dt: number) {
        const e = this.e;
        this.t += dt;
        const live = e.state === "playing";
        if (live) this.maybeSpawn();

        for (const o of this.list) {
            o.age += dt;
            o.z += (e.speed - o.vz) * dt;
            for (const a of o.anims) a.o.rotation.x = a.base + Math.sin(this.t * a.speed + a.phase) * a.amp;
            if (o.kind === "biker") this.moveBiker(o, dt);
            if (o.kind === "corolla") this.moveCorolla(o);
            o.g.position.x = o.x;
            o.g.position.z = o.z;
            if (live && !o.hit && !o.gone) this.collide(o);
            if (o.z > 8 || o.z < -100) o.gone = true; // passed you, or drove off into the distance
        }
        for (let i = this.list.length - 1; i >= 0; i--) {
            if (this.list[i].gone) {
                this.scene.remove(this.list[i].g);
                this.list.splice(i, 1);
            }
        }
    }

    /* ---------- movement ---------- */
    private moveBiker(o: Obs, dt: number) {
        const e = this.e;
        if (o.fallT > 0) {
            // knocked over: slides sideways and falls
            o.fallT += dt;
            o.x += o.fallDir * 3.2 * dt;
            o.g.rotation.z = -o.fallDir * Math.min(1.5, o.fallT * 4);
            o.vz = 3;
            if (o.fallT > 1.8) o.gone = true;
            return;
        }
        // Honking makes him swerve away from you
        o.hornCd -= dt;
        o.dodge = Math.max(0, o.dodge - dt);
        if (e.controls.horn && o.hornCd <= 0 && o.z < -4 && o.z > -34) {
            let dir = o.x >= e.carX ? 1 : -1;
            if (Math.abs(o.x + dir * 2.2) > 3.7) dir = -dir;
            o.dodgeX = dir * 2.0;
            o.dodge = 1.2;
            o.hornCd = 2.5;
        }
        const wobble = Math.sin(o.age * o.freq + o.phase) * o.amp * (o.dodge > 0 ? 0.3 : 1);
        const target = clamp(o.baseX + wobble + (o.dodge > 0 ? o.dodgeX : 0), -3.7, 3.7);
        const nx = o.x + (target - o.x) * Math.min(1, dt * 3.5);
        o.vx = dt > 0 ? (nx - o.x) / dt : 0;
        o.x = nx;
        o.g.rotation.y = clamp(-o.vx * 0.12, -0.5, 0.5);
        o.g.rotation.z = clamp(-o.vx * 0.1, -0.35, 0.35);
    }

    private moveCorolla(o: Obs) {
        const e = this.e;
        if (!o.uncle) return;
        const u = o.uncle;
        if (e.freeze > 0) {
            o.vz = 0; // stands still while the uncle shouts
            u.armR.rotation.x = -2.6 + Math.sin(this.t * 16) * 0.6;
            u.armL.rotation.x = -1.4 + Math.sin(this.t * 11) * 0.3;
            u.g.position.y = Math.abs(Math.sin(this.t * 9)) * 0.08;
        } else {
            // test resumes: uncle gets back in and drives off
            o.g.remove(u.g);
            o.uncle = null;
            o.vz = 24;
        }
    }

    /* ---------- collisions ---------- */
    private collide(o: Obs) {
        const e = this.e;
        if (Math.abs(e.carX - (o.x + o.ox)) >= CAR_HALF_W + o.hw) return;
        if (!(o.z - o.hd < 0.6 && o.z + o.hd > -2.0)) return;
        o.hit = true;
        const fx = this.fx;

        if (o.kind === "pothole") {
            if (e.hit("pothole")) {
                e.kick(1.2);
                fx.burst(o.x, 0.1, o.z, 0xb59e7d, 16, 3.5, 2.8, { ttl: 1.1, g: 3 });
            }
        } else if (o.kind === "breaker") {
            if (e.speed > 8.5) {
                if (e.hit("breaker")) e.kick(2.2);
            } else {
                e.bump(); // you braked: safe
            }
        } else if (o.kind === "thela") {
            if (e.hit("thela")) {
                fx.fruit(o.x + o.ox, o.z);
                fx.burst(o.x, 0.7, o.z, 0x8d5a2b, 10, 5, 3, { size: 0.09, ttl: 2, g: 9 });
                o.gone = true;
            }
        } else if (o.kind === "biker") {
            if (e.hit("biker")) {
                fx.burst(o.x, 0.35, o.z + 0.5, glow(0xffd54f), 18, 5, 3, { size: 0.04, ttl: 0.7, g: 9 });
                o.fallT = 0.001;
                o.fallDir = o.x >= e.carX ? 1 : -1;
            }
        } else {
            if (e.hit("corolla")) {
                o.vz = 0;
                const u = person({ shirt: 0xf5f1e6, pants: 0x2f3b4a, cap: 0xffffff, mustache: true, brows: true });
                u.g.position.set(1.35, 0, 0.6);
                u.armR.add(box(0.1, 0.03, 0.26, 0x5d4037, 0, -0.64, 0.08));
                o.g.add(u.g);
                o.uncle = u;
                fx.burst(o.x, 0.8, o.z + 2.1, glow(0xffd54f), 10, 4, 2, { size: 0.04, ttl: 0.6, g: 9 });
            }
        }
    }

    dispose() {
        for (const o of this.list) this.scene.remove(o.g);
        this.list = [];
    }
}