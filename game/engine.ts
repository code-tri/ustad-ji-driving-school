import { ROAD_LEFT, ROAD_RIGHT, CAR_W } from "./constants";
import type { Controls } from "./types";

export class Engine {
    carX = (ROAD_LEFT + ROAD_RIGHT) / 2;
    carVX = 0;
    tilt = 0;
    scroll = 0;
    speed = 260;
    controls: Controls = {
        left: false,
        right: false,
        gas: false,
        brake: false,
        horn: false,
    };

    update(dtRaw: number) {
        const dt = Math.min(dtRaw, 0.05);
        const c = this.controls;

        // Steering with inertia, so the Mehran feels a bit slippery
        const steer = (c.right ? 1 : 0) - (c.left ? 1 : 0);
        this.carVX += steer * 1400 * dt;
        this.carVX *= Math.pow(0.002, dt);
        this.carX += this.carVX * dt;

        const minX = ROAD_LEFT + CAR_W / 2 + 4;
        const maxX = ROAD_RIGHT - CAR_W / 2 - 4;
        if (this.carX < minX) {
            this.carX = minX;
            this.carVX = 0;
        }
        if (this.carX > maxX) {
            this.carX = maxX;
            this.carVX = 0;
        }

        // Tilt follows steering
        const targetTilt = (this.carVX / 233) * 0.18;
        this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);

        // Speed
        let target = 260;
        if (c.gas) target += 120;
        if (c.brake) target -= 150;
        this.speed += (target - this.speed) * Math.min(1, dt * 3);

        this.scroll += this.speed * dt;
    }
}