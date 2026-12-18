import {
    W, H, ROAD_LEFT, ROAD_RIGHT, ROAD_W, CAR_W, CAR_H, CAR_Y,
} from "./constants";
import type { Engine } from "./engine";

const SHOPS = [
    { name: "BUTT KARAHI", color: "#c0392b" },
    { name: "CHAI DHABA", color: "#27ae60" },
    { name: "PUNCTURE SHOP", color: "#2980b9" },
    { name: "SAMOSA CORNER", color: "#e67e22" },
];
const BLOCK = 140;

function mod(n: number, m: number) {
    return ((n % m) + m) % m;
}

function drawShop(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, idx: number
) {
    const shop = SHOPS[mod(idx, SHOPS.length)];
    ctx.fillStyle = "#3b2f2f";
    ctx.fillRect(x, y + 4, w, BLOCK - 8);
    ctx.fillStyle = shop.color;
    ctx.fillRect(x, y + 4, w, 26);
    ctx.fillStyle = "#fff8e1";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(shop.name, x + w / 2, y + 21);
    ctx.fillStyle = "#ffd54f";
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x + 8 + i * ((w - 16) / 4), y + 36, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(x + 8, y + 50, w - 16, 60);
}

function drawMehran(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const w = CAR_W, h = CAR_H;

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(3, 6, w / 2 + 3, h / 2 + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f5f0e1";
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = "#b8b098";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#37474f";
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 5, -h / 2 + 18, w - 10, 14, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 6, h / 2 - 26, w - 12, 10, 3);
    ctx.fill();

    ctx.fillStyle = "#e8e2cf";
    ctx.fillRect(-w / 2 + 6, -h / 2 + 34, w - 12, 20);

    ctx.fillStyle = "#fff176";
    ctx.fillRect(-w / 2 + 3, -h / 2 + 2, 9, 6);
    ctx.fillRect(w / 2 - 12, -h / 2 + 2, 9, 6);
    ctx.fillStyle = "#e53935";
    ctx.fillRect(-w / 2 + 3, h / 2 - 7, 9, 5);
    ctx.fillRect(w / 2 - 12, h / 2 - 7, 9, 5);
    ctx.restore();
}

export function draw(ctx: CanvasRenderingContext2D, e: Engine) {
    ctx.clearRect(0, 0, W, H);

    // Sidewalks
    ctx.fillStyle = "#8d7b68";
    ctx.fillRect(0, 0, W, H);

    // Shops scroll with the road
    const offset = mod(e.scroll, BLOCK);
    const first = Math.floor(e.scroll / BLOCK);
    for (let k = -1; k < H / BLOCK + 1; k++) {
        const y = k * BLOCK + offset;
        drawShop(ctx, 4, y, ROAD_LEFT - 14, k - first);
        drawShop(ctx, ROAD_RIGHT + 10, y, W - ROAD_RIGHT - 14, k - first + 2);
    }

    // Road
    ctx.fillStyle = "#33363b";
    ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);
    ctx.fillStyle = "#f5f5f5";
    ctx.fillRect(ROAD_LEFT, 0, 4, H);
    ctx.fillRect(ROAD_RIGHT - 4, 0, 4, H);

    // Lane dashes
    ctx.fillStyle = "#ffd54f";
    const dashOffset = mod(e.scroll, 80);
    for (let i = 1; i <= 2; i++) {
        const lx = ROAD_LEFT + (ROAD_W / 3) * i - 2;
        for (let y = -80; y < H; y += 80) {
            ctx.fillRect(lx, y + dashOffset, 4, 40);
        }
    }

    drawMehran(ctx, e.carX, CAR_Y, e.tilt);
}