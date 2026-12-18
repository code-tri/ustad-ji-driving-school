"use client";

import { useEffect, useRef } from "react";
import { Engine } from "@/game/engine";
import { draw } from "@/game/renderer";
import { W, H } from "@/game/constants";
import type { Controls } from "@/game/types";

const KEYS: Record<string, keyof Controls> = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "gas", w: "gas", W: "gas",
    ArrowDown: "brake", s: "brake", S: "brake",
    " ": "horn",
};

export default function GameCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<Engine | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        const engine = new Engine();
        engineRef.current = engine;

        const onKey = (down: boolean) => (ev: KeyboardEvent) => {
            const k = KEYS[ev.key];
            if (k) {
                engine.controls[k] = down;
                ev.preventDefault();
            }
        };
        const kd = onKey(true);
        const ku = onKey(false);
        window.addEventListener("keydown", kd);
        window.addEventListener("keyup", ku);

        let last = performance.now();
        let raf = 0;
        const loop = (now: number) => {
            engine.update((now - last) / 1000);
            last = now;
            draw(ctx, engine);
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("keydown", kd);
            window.removeEventListener("keyup", ku);
        };
    }, []);

    const hold = (k: keyof Controls) => ({
        onPointerDown: (e: React.PointerEvent) => {
            e.preventDefault();
            if (engineRef.current) engineRef.current.controls[k] = true;
        },
        onPointerUp: () => {
            if (engineRef.current) engineRef.current.controls[k] = false;
        },
        onPointerLeave: () => {
            if (engineRef.current) engineRef.current.controls[k] = false;
        },
        onPointerCancel: () => {
            if (engineRef.current) engineRef.current.controls[k] = false;
        },
    });

    const btn =
        "select-none touch-none rounded-2xl bg-white/25 text-white font-bold " +
        "backdrop-blur px-5 py-4 text-lg active:bg-white/50";

    return (
        <div
            className="relative"
            style={{
                width: "min(100vw, calc(100dvh * 480 / 760))",
                aspectRatio: "480 / 760",
            }}
        >
            <canvas ref={canvasRef} className="h-full w-full" />
            <div className="absolute bottom-4 left-4 flex gap-3">
                <button className={btn} {...hold("left")}>◀</button>
                <button className={btn} {...hold("right")}>▶</button>
            </div>
            <div className="absolute bottom-4 right-4 flex gap-3">
                <button className={btn} {...hold("brake")}>BRAKE</button>
                <button className={btn} {...hold("horn")}>HORN</button>
            </div>
        </div>
    );
}