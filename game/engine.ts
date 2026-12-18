import { ROAD_HALF, CAR_HALF_W } from "./constants";
import { newControls } from "./types";
import type { Controls } from "./types";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Engine {
    carX = 0;
    carVX = 0;
    steer = 0;
    speed = 8; // metres per second
    distance = 0;
    yaw = 0; // head turn, + is left
    pitch = 0; // head tilt, - is down
    controls: Controls = newControls();

    update(dtRaw: number) {
        const dt = Math.min(dtRaw, 0.05);
        const c = this.controls;

        const s = (c.right ? 1 : 0) - (c.left ? 1 : 0);
        this.steer += (s - this.steer) * Math.min(1, dt * 8);
        this.carVX += s * 14 * dt;
        this.carVX *= Math.pow(0.01, dt);
        this.carX += this.carVX * dt;

        const lim = ROAD_HALF - CAR_HALF_W;
        if (this.carX > lim) { this.carX = lim; this.carVX = 0; }
        if (this.carX < -lim) { this.carX = -lim; this.carVX = 0; }

        let target = 8;
        if (c.gas) target = 12;
        if (c.brake) target = 3;
        this.speed += (target - this.speed) * Math.min(1, dt * 2.5);
        this.distance += this.speed * dt;

        const lx = clamp(c.lookX + c.dragX, -1, 1);
        const ly = clamp(c.lookY + c.dragY, -1, 1);
        const targetPitch = ly < 0 ? ly * 1.15 : ly * 0.25;
        this.yaw += (lx * 1.5 - this.yaw) * Math.min(1, dt * 9);
        this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 9);
    }
}