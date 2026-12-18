"use client";

import { useEffect, useRef, useState } from "react";
import { Engine, GOAL_M, TIME_LIMIT } from "@/game/engine";
import { GameScene } from "@/game/scene";

type BoolKey = "left" | "right" | "gas" | "brake" | "horn";

export default function GameCanvas() {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<Engine | null>(null);
    const dragRef = useRef<{ x: number; y: number } | null>(null);
    const [hud, setHud] = useState({ time: TIME_LIMIT, dist: 0, state: "playing", reason: "" });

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
        let frame = 0;
        const loop = (now: number) => {
            const dt = (now - last) / 1000;
            last = now;
            engine.update(dt);
            scene.update(dt);
            frame++;
            if (frame % 6 === 0) {
                setHud({
                    time: Math.ceil(engine.timeLeft),
                    dist: Math.floor(engine.distance),
                    state: engine.state,
                    reason: engine.reason,
                });
            }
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

            <div className="pointer-events-none absolute left-3 top-14 rounded-xl bg-black/50 px-3 py-2 text-sm font-bold text-white">
                ⏱ {hud.time}s
            </div>
            <div className="pointer-events-none absolute right-3 top-14 rounded-xl bg-black/50 px-3 py-2 text-sm font-bold text-white">
                📍 {hud.dist} / {GOAL_M} m
            </div>

            {hud.state !== "playing" && (
                <div
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/70 p-6 text-center text-white"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className={`text-5xl font-black ${hud.state === "finished" ? "text-green-400" : "text-red-500"}`}>
                        {hud.state === "finished" ? "PASS" : "FAIL"}
                    </div>
                    <div className="text-xl font-bold">
                        {{
                            thela: "THELA WALA AA GAYA! 🍅",
                            lamp: "STREET LIGHT SE TAKKAR! 💡",
                            pole: "BIJLI KE KHAMBAY SE TAKKAR! ⚡",
                            shop: "DUKAAN MEIN GARI GHUSA DI! 🏪",
                            timeout: "WAQT KHATAM! ⏱",
                            finished: "SHABASH! LICENCE PAKKA 🎉",
                        }[hud.state === "crashed" ? hud.reason : hud.state] ?? "GAME OVER"}
                    </div>
                    <div className="text-sm opacity-80">{hud.dist} m driven</div>
                    <button
                        className="rounded-2xl bg-white px-6 py-3 font-bold text-black"
                        onClick={() => window.location.reload()}
                    >
                        TRY AGAIN
                    </button>
                </div>
            )}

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