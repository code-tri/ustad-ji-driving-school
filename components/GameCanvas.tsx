"use client";

import { useEffect, useRef } from "react";
import { Engine } from "@/game/engine";
import { GameScene } from "@/game/scene";

type BoolKey = "left" | "right" | "gas" | "brake" | "horn";

export default function GameCanvas() {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<Engine | null>(null);
    const dragRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        const wrap = wrapRef.current!;
        const canvas = canvasRef.current!;
        const engine = new Engine();
        engineRef.current = engine;
        const scene = new GameScene(canvas, engine);

        const resize = () => {
            const r = wrap.getBoundingClientRect();
            scene.resize(r.width, r.height);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);

        const pressed = new Set<string>();
        const has = (...k: string[]) => k.some((x) => pressed.has(x));
        const sync = () => {
            const c = engine.controls;
            c.left = has("arrowleft", "a");
            c.right = has("arrowright", "d");
            c.gas = has("arrowup", "w");
            c.brake = has("arrowdown", "s");
            c.horn = has(" ");
            c.lookX = (has("q") ? 1 : 0) - (has("e") ? 1 : 0);
            c.lookY = has("c") ? -1 : 0;
        };
        const kd = (ev: KeyboardEvent) => {
            const k = ev.key.toLowerCase();
            if (k.startsWith("arrow") || k === " ") ev.preventDefault();
            pressed.add(k);
            sync();
        };
        const ku = (ev: KeyboardEvent) => {
            pressed.delete(ev.key.toLowerCase());
            sync();
        };
        window.addEventListener("keydown", kd);
        window.addEventListener("keyup", ku);

        let last = performance.now();
        let raf = 0;
        const loop = (now: number) => {
            const dt = (now - last) / 1000;
            last = now;
            engine.update(dt);
            scene.update(dt);
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener("keydown", kd);
            window.removeEventListener("keyup", ku);
            scene.dispose();
        };
    }, []);

    // Drag anywhere to look around
    const onDown = (e: React.PointerEvent) => {
        dragRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: React.PointerEvent) => {
        const d = dragRef.current;
        const eng = engineRef.current;
        const wrap = wrapRef.current;
        if (!d || !eng || !wrap) return;
        const r = wrap.getBoundingClientRect();
        eng.controls.dragX = Math.max(-1, Math.min(1, (e.clientX - d.x) / (r.width * 0.2)));
        eng.controls.dragY = Math.max(-1, Math.min(1, (e.clientY - d.y) / (r.height * 0.2)));
    };
    const onUp = () => {
        dragRef.current = null;
        const eng = engineRef.current;
        if (eng) { eng.controls.dragX = 0; eng.controls.dragY = 0; }
    };

    const holdBool = (k: BoolKey) => ({
        onPointerDown: (e: React.PointerEvent) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (engineRef.current) engineRef.current.controls[k] = true;
        },
        onPointerUp: () => { if (engineRef.current) engineRef.current.controls[k] = false; },
        onPointerCancel: () => { if (engineRef.current) engineRef.current.controls[k] = false; },
    });
    const holdLook = (axis: "dragX" | "dragY", val: number) => ({
        onPointerDown: (e: React.PointerEvent) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (engineRef.current) engineRef.current.controls[axis] = val;
        },
        onPointerUp: () => { if (engineRef.current) engineRef.current.controls[axis] = 0; },
        onPointerCancel: () => { if (engineRef.current) engineRef.current.controls[axis] = 0; },
    });

    const big =
        "select-none touch-none rounded-2xl bg-white/25 px-5 py-4 text-lg font-bold text-white backdrop-blur active:bg-white/50";
    const small =
        "select-none touch-none rounded-full bg-black/40 px-3 py-2 text-xs font-bold text-white backdrop-blur active:bg-black/70";

    return (
        <div
            ref={wrapRef}
            className="relative h-dvh w-full touch-none select-none overflow-hidden bg-black"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
        >
            <canvas ref={canvasRef} className="block h-full w-full" />

            <div className="absolute left-0 right-0 top-3 flex justify-center gap-2">
                <button className={small} {...holdLook("dragX", 1)}>👈 USTAD</button>
                <button className={small} {...holdLook("dragY", -1)}>👇 LOOK DOWN</button>
                <button className={small} {...holdLook("dragX", -1)}>WINDOW 👉</button>
            </div>

            <div className="absolute bottom-4 left-4 flex gap-3">
                <button className={big} {...holdBool("left")}>◀</button>
                <button className={big} {...holdBool("right")}>▶</button>
            </div>
            <div className="absolute bottom-4 right-4 flex gap-3">
                <button className={big} {...holdBool("brake")}>BRAKE</button>
                <button className={big} {...holdBool("horn")}>HORN</button>
            </div>

            <p className="pointer-events-none absolute bottom-24 left-0 right-0 hidden text-center text-xs text-white/70 md:block">
                A/D steer · W/S gas/brake · Q/E look left/right · C look down · or drag the mouse
            </p>
        </div>
    );
}