import { newControls } from "./types";
import type { Controls, EventType, FlashKind, ObstacleKind } from "./types";

export type GameState = "playing" | "crashed" | "handbrake" | "timeout" | "finished";
export const GOAL_M = 1500;
export const TIME_LIMIT = 120;

const BP_COOL_AFTER = 5; // clean seconds before Ustad starts to calm down
const BP_COOL_RATE = 2; // % per second
const FREEZE_TIME = 2; // seconds the car is stuck after hitting a Corolla
const INVULN = 0.2; // seconds of grace after a hit

const KERB = 3.75; // car centre beyond this = on the kerb
const SHOP_LIM = 5.05; // car centre beyond this = in the shops
const MOUNT_SPEED = 13; // need this speed to climb the kerb

// bp = Ustad's BP in %, pts = score penalty, slow = speed multiplier after the hit
const HITS: Record<ObstacleKind, { bp: number; pts: number; slow: number; flash: FlashKind }> = {
    pothole: { bp: 8, pts: 25, slow: 0.8, flash: "dark" },
    breaker: { bp: 12, pts: 40, slow: 0.7, flash: "white" },
    thela: { bp: 20, pts: 80, slow: 0.5, flash: "red" },
    biker: { bp: 25, pts: 100, slow: 0.6, flash: "amber" },
    corolla: { bp: 35, pts: 150, slow: 0, flash: "red" },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Engine {
    // car
    carX = 0;
    carVX = 0;
    steer = 0;
    speed = 11;
    distance = 0;
    timeLeft = TIME_LIMIT;
    state: GameState = "playing";
    reason = "";
    mounted = false;
    shake = 0;
    yaw = 0;
    pitch = 0;
    controls: Controls = newControls();

    // Ustad Ji's blood pressure, in % (0 = 120/80, 100 = 220/140)
    bp = 0;
    peakBp = 0;
    penalty = 0;
    cleanSeconds = 0;
    stats = { potholes: 0, breakers: 0, thelas: 0, bikers: 0, uncles: 0 };

    // timers and effects
    freeze = 0; // > 0: car is stuck (angry uncle)
    invuln = 0;
    bumpY = 0; // cockpit bounce, in metres
    flash = 0;
    flashKind: FlashKind = "red";
    splat = 0; // tomato on the windshield
    events: EventType[] = [];

    private bumpV = 0;
    private sinceHit = 0;
    private highTimer = 0;

    get elapsed() {
        return TIME_LIMIT - this.timeLeft;
    }
    get score() {
        const bonus = Math.floor(this.distance * 0.2) + Math.floor(this.cleanSeconds * 2);
        return Math.max(0, Math.round(1000 + bonus - this.penalty));
    }
    get bpText() {
        return `${Math.round(120 + this.bp)}/${Math.round(80 + this.bp * 0.6)}`;
    }

    /** Cockpit hop. 1 = small pothole jolt, 2 = speed breaker hop. */
    kick(v: number) {
        this.bumpV += v;
    }

    /** A hard crash: shop, street light, pole or sidewalk thela ends the test at once. */
    crash(reason: string) {
        if (this.state !== "playing") return;
        this.state = "crashed";
        this.reason = reason;
        this.shake = 1;
        this.flash = 1;
        this.flashKind = "red";
        if (reason === "thela") {
            this.stats.thelas++;
            this.splat = 1;
        }
        this.events.push(`crash_${reason}` as EventType);
    }

    /** A speed breaker taken slowly: a harmless bump. */
    bump() {
        this.kick(0.7);
        this.events.push("bump");
    }

    /** A soft hit: raises Ustad's BP and costs points. Returns false if ignored (grace time). */
    hit(kind: ObstacleKind): boolean {
        if (this.state !== "playing" || this.invuln > 0) return false;
        const h = HITS[kind];
        this.invuln = INVULN;
        this.sinceHit = 0;
        this.penalty += h.pts;
        this.bp = Math.min(100, this.bp + h.bp);
        this.peakBp = Math.max(this.peakBp, this.bp);
        this.speed *= h.slow;
        this.flash = 1;
        this.flashKind = h.flash;
        this.shake = Math.max(this.shake, kind === "pothole" ? 0.45 : 0.9);

        if (kind === "pothole") this.stats.potholes++;
        if (kind === "breaker") this.stats.breakers++;
        if (kind === "thela") {
            this.stats.thelas++;
            this.splat = 1;
        }
        if (kind === "biker") this.stats.bikers++;
        if (kind === "corolla") {
            this.stats.uncles++;
            this.freeze = FREEZE_TIME;
            this.speed = 0;
            this.carVX = 0;
        }
        this.events.push(kind === "corolla" ? "uncle" : kind);

        if (this.bp >= 100) {
            this.state = "handbrake";
            this.reason = "bp";
            this.events.push("fail");
        }
        return true;
    }

    update(dtRaw: number) {
        const dt = Math.min(dtRaw, 0.05);
        const c = this.controls;
        const live = this.state === "playing";
        const frozen = live && this.freeze > 0;
        const driving = live && !frozen;

        // Steering: slippery on purpose
        const s = driving ? (c.right ? 1 : 0) - (c.left ? 1 : 0) : 0;
        this.steer += (s - this.steer) * Math.min(1, dt * 5);
        this.carVX += s * 16 * dt;
        this.carVX *= Math.pow(0.06, dt);
        this.carX += this.carVX * dt;

        // Kerb and sidewalk
        const ax = Math.abs(this.carX);
        const side = Math.sign(this.carX);
        if (ax > KERB) {
            if (!this.mounted) {
                if (this.speed >= MOUNT_SPEED) {
                    this.mounted = true;
                    this.shake = Math.max(this.shake, 0.5);
                } else {
                    this.carX = side * KERB;
                    this.carVX = -this.carVX * 0.5 - side * 1.0;
                    this.shake = Math.max(this.shake, 0.3);
                }
            }
        } else if (ax < KERB - 0.15) {
            this.mounted = false;
        }
        if (this.mounted) {
            this.shake = Math.max(this.shake, 0.18);
            if (ax > SHOP_LIM) this.crash("shop");
        }

        // Speed
        let target = 0;
        if (driving) target = c.brake ? 4 : c.gas ? 18 : 11;
        this.speed += (target - this.speed) * Math.min(1, dt * (live ? 2.5 : 3.5));

        if (live) {
            this.distance += this.speed * dt;
            this.timeLeft -= dt;
            this.invuln = Math.max(0, this.invuln - dt);
            if (frozen) this.freeze = Math.max(0, this.freeze - dt);

            // Ustad calms down after 5 clean seconds
            if (driving) {
                this.sinceHit += dt;
                if (this.sinceHit >= BP_COOL_AFTER) {
                    this.bp = Math.max(0, this.bp - BP_COOL_RATE * dt);
                    this.cleanSeconds += dt;
                }
            }

            // He nags while his BP is above 80%
            if (this.bp > 80) {
                this.highTimer -= dt;
                if (this.highTimer <= 0 && this.sinceHit > 2.6) {
                    this.events.push("bp_high");
                    this.highTimer = 9;
                }
            } else {
                this.highTimer = 0;
            }

            if (this.state === "playing") {
                if (this.distance >= GOAL_M) {
                    this.state = "finished";
                    this.events.push("pass");
                } else if (this.timeLeft <= 0) {
                    this.timeLeft = 0;
                    this.state = "timeout";
                    this.events.push("timeout");
                }
            }
        }

        // Effects
        this.shake *= Math.exp(-4 * dt);
        this.flash *= Math.exp(-5 * dt);
        this.splat *= Math.exp(-0.45 * dt);
        this.bumpV += (-90 * this.bumpY - 7 * this.bumpV) * dt;
        this.bumpY += this.bumpV * dt;

        // Head look
        const lx = clamp(c.lookX + c.dragX, -1, 1);
        const ly = clamp(c.lookY + c.dragY, -1, 1);
        const targetPitch = ly < 0 ? ly * 1.15 : ly * 0.25;
        this.yaw += (lx * 1.5 - this.yaw) * Math.min(1, dt * 9);
        this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 9);
    }
}