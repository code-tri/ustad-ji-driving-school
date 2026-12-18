import { newControls } from "./types";
import type { Controls } from "./types";

export type GameState = "playing" | "crashed" | "timeout" | "finished";
export const GOAL_M = 1500;
export const TIME_LIMIT = 120;

const KERB = 3.75; // car centre beyond this = on the kerb
const SHOP_LIM = 5.05; // car centre beyond this = in the shops
const MOUNT_SPEED = 13; // need this speed to climb the kerb

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Engine {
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

    crash(reason: string) {
        if (this.state !== "playing") return;
        this.state = "crashed";
        this.reason = reason;
        this.shake = 1;
    }

    update(dtRaw: number) {
        const dt = Math.min(dtRaw, 0.05);
        const c = this.controls;
        const live = this.state === "playing";

        // Steering: slippery on purpose
        const s = live ? (c.right ? 1 : 0) - (c.left ? 1 : 0) : 0;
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
        if (live) target = c.brake ? 4 : c.gas ? 18 : 11;
        this.speed += (target - this.speed) * Math.min(1, dt * (live ? 2.5 : 3.5));

        if (live) {
            this.distance += this.speed * dt;
            this.timeLeft -= dt;
            if (this.distance >= GOAL_M) this.state = "finished";
            else if (this.timeLeft <= 0) {
                this.timeLeft = 0;
                this.state = "timeout";
            }
        }
        this.shake *= Math.exp(-4 * dt);

        // Head look
        const lx = clamp(c.lookX + c.dragX, -1, 1);
        const ly = clamp(c.lookY + c.dragY, -1, 1);
        const targetPitch = ly < 0 ? ly * 1.15 : ly * 0.25;
        this.yaw += (lx * 1.5 - this.yaw) * Math.min(1, dt * 9);
        this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 9);
    }
}