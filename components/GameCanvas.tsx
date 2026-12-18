"use client";

import { useEffect, useRef, useState } from "react";
import { Engine, GOAL_M, TIME_LIMIT } from "@/game/engine";
import { GameScene } from "@/game/scene";
import { AudioManager, EVENT_LINE } from "@/game/audio";
import type { Line } from "@/game/audio";
import type { FlashKind } from "@/game/types";
import UstadHUD from "@/components/UstadHUD";

type BoolKey = "left" | "right" | "gas" | "brake" | "horn";

interface Hud {
    time: number;
    dist: number;
    state: string;
    reason: string;
    bp: number;
    peak: number;
    score: number;
    frozen: boolean;
    elapsed: number;
    stats: { potholes: number; breakers: number; thelas: number; bikers: number; uncles: number };
}

const FLASH: Record<FlashKind, string> = {
    dark: "0,0,0",
    white: "255,255,255",
    red: "255,30,30",
    amber: "255,170,0",
};

const SPLAT =
    "radial-gradient(circle at 22% 30%, #d32f2f 0 7%, transparent 7.5%)," +
    "radial-gradient(circle at 68% 24%, #e64a19 0 9%, transparent 9.5%)," +
    "radial-gradient(circle at 45% 55%, #c62828 0 12%, transparent 12.5%)," +
    "radial-gradient(circle at 80% 62%, #f57c00 0 8%, transparent 8.5%)," +
    "radial-gradient(circle at 30% 72%, #e53935 0 10%, transparent 10.5%)," +
    "radial-gradient(circle at 56% 82%, #fdd835 0 5%, transparent 5.5%)";

const END_TEXT: Record<string, string> = {
    thela: "THELA WALA AA GAYA! 🍅",
    lamp: "STREET LIGHT SE TAKKAR! 💡",
    pole: "BIJLI KE KHAMBAY SE TAKKAR! ⚡",
    shop: "DUKAAN MEIN GARI GHUSA DI! 🏪",
    bp: "USTAD NE HANDBRAKE KHEENCH DI! 🛑",
    timeout: "WAQT KHATAM! ⏱",
    finished: "SHABASH! LICENCE PAKKA 🎉",
};

export default function GameCanvas() {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const flashRef = useRef<HTMLDivElement>(null);
    const splatRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<Engine | null>(null);
    const audioRef = useRef<AudioManager | null>(null);
    const dragRef = useRef<{ x: number; y: number } | null>(null);

    const [hud, setHud] = useState<Hud>({
        time: TIME_LIMIT, dist: 0, state: "playing", reason: "", bp: 0, peak: 0, score: 1000,
        frozen: false, elapsed: 0,
        stats: { potholes: 0, breakers: 0, thelas: 0, bikers: 0, uncles: 0 },
    });
    const [line, setLine] = useState<{ text: string; key: number } | null>(null);
    const [muted, setMuted] = useState(false);

    useEffect(() => {
        const wrap = wrapRef.current!;
        const canvas = canvasRef.current!;
        const engine = new Engine();
        engineRef.current = engine;
        const audio = new AudioManager();
        audioRef.current = audio;
        const scene = new GameScene(canvas, engine);

        const resize = () => {
            const r = wrap.getBoundingClientRect();
            scene.resize(r.width, r.height);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);

        // Ustad's subtitle bubble
        let lineId = 0;
        let lineTimer = 0;
        const show = (l: Line | null) => {
            if (!l) return;
            setLine({ text: l.text, key: ++lineId });
            window.clearTimeout(lineTimer);
            lineTimer = window.setTimeout(() => setLine(null), 3800);
        };
        const startTimer = window.setTimeout(() => show(audio.say("start", true)), 400);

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
            audio.unlock();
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
        let hornOn = false;
        const loop = (now: number) => {
            const dt = (now - last) / 1000;
            last = now;
            engine.update(dt);
            scene.update(dt);

            // Horn
            const wantHorn = engine.controls.horn && engine.state === "playing" && engine.freeze <= 0;
            if (wantHorn !== hornOn) {
                hornOn = wantHorn;
                if (hornOn) audio.hornOn();
                else audio.hornOff();
            }

            // Things that happened this frame: sound effect + Ustad's line + subtitle
            while (engine.events.length) {
                const ev = engine.events.shift()!;
                audio.sfx(ev);
                const key = EVENT_LINE[ev];
                if (key) {
                    const force = ev === "fail" || ev === "pass" || ev === "timeout" || ev.startsWith("crash_");
                    show(audio.say(key, force));
                }
            }

            // Screen flash and tomato on the windshield
            if (flashRef.current) {
                const col = FLASH[engine.flashKind];
                flashRef.current.style.opacity = String(Math.min(1, engine.flash));
                flashRef.current.style.background = `radial-gradient(ellipse at center, rgba(${col},0) 30%, rgba(${col},0.85) 100%)`;
            }
            if (splatRef.current) splatRef.current.style.opacity = String(Math.min(1, engine.splat));

            frame++;
            if (frame % 6 === 0) {
                setHud({
                    time: Math.ceil(engine.timeLeft),
                    dist: Math.floor(engine.distance),
                    state: engine.state,
                    reason: engine.reason,
                    bp: engine.bp,
                    peak: engine.peakBp,
                    score: engine.score,
                    frozen: engine.freeze > 0,
                    elapsed: engine.elapsed,
                    stats: { ...engine.stats },
                });
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            window.clearTimeout(startTimer);
            window.clearTimeout(lineTimer);
            ro.disconnect();
            window.removeEventListener("keydown", kd);
            window.removeEventListener("keyup", ku);
            audio.hornOff();
            scene.dispose();
        };
    }, []);

    const unlock = () => audioRef.current?.unlock();

    // Drag anywhere to look around
    const onDown = (e: React.PointerEvent) => {
        unlock();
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
            unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (engineRef.current) engineRef.current.controls[k] = true;
        },
        onPointerUp: () => { if (engineRef.current) engineRef.current.controls[k] = false; },
        onPointerCancel: () => { if (engineRef.current) engineRef.current.controls[k] = false; },
    });
    const holdLook = (axis: "dragX" | "dragY", val: number) => ({
        onPointerDown: (e: React.PointerEvent) => {
            e.stopPropagation();
            unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (engineRef.current) engineRef.current.controls[axis] = val;
        },
        onPointerUp: () => { if (engineRef.current) engineRef.current.controls[axis] = 0; },
        onPointerCancel: () => { if (engineRef.current) engineRef.current.controls[axis] = 0; },
    });

    const toggleMute = (e: React.PointerEvent) => {
        e.stopPropagation();
        unlock();
        const next = !muted;
        audioRef.current?.setMuted(next);
        setMuted(next);
    };

    const big =
        "select-none touch-none rounded-2xl bg-white/25 px-5 py-4 text-lg font-bold text-white backdrop-blur active:bg-white/50";
    const small =
        "select-none touch-none rounded-full bg-black/40 px-3 py-2 text-xs font-bold text-white backdrop-blur active:bg-black/70";
    const box = "rounded-xl bg-black/50 px-3 py-2 text-sm font-bold text-white";

    const over = hud.state !== "playing";
    const endKey = hud.state === "crashed" ? hud.reason : hud.state === "handbrake" ? "bp" : hud.state;
    const peakText = `${Math.round(120 + hud.peak)}/${Math.round(80 + hud.peak * 0.6)}`;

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

            {/* hit flash + tomato splat */}
            <div ref={flashRef} className="pointer-events-none absolute inset-0 opacity-0" />
            <div ref={splatRef} className="pointer-events-none absolute inset-0 opacity-0" style={{ background: SPLAT }} />

            <div className="absolute left-0 right-0 top-3 flex justify-center gap-2">
                <button className={small} {...holdLook("dragX", 1)}>👈 USTAD</button>
                <button className={small} {...holdLook("dragY", -1)}>👇 LOOK DOWN</button>
                <button className={small} {...holdLook("dragX", -1)}>WINDOW 👉</button>
            </div>

            {/* left: timer + Ustad Ji (portrait, BP meter, speech bubble) */}
            <div className="pointer-events-none absolute left-3 top-14 flex flex-col items-start gap-2">
                <div className={`${box} ${hud.time <= 15 ? "text-red-400" : ""}`}>⏱ {hud.time}s</div>
                <UstadHUD bp={hud.bp} line={line} />
            </div>

            {/* right: distance, score, mute */}
            <div className="absolute right-3 top-14 flex flex-col items-end gap-2">
                <div className={`pointer-events-none ${box}`}>📍 {hud.dist} / {GOAL_M} m</div>
                <div className={`pointer-events-none ${box}`}>⭐ {hud.score}</div>
                <button className={small} onPointerDown={toggleMute}>{muted ? "🔇 MUTED" : "🔊 SOUND"}</button>
            </div>

            {hud.frozen && !over && (
                <div className="pointer-events-none absolute left-0 right-0 top-1/3 animate-pulse text-center text-3xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    ANGRY UNCLE! 🩴
                </div>
            )}

            <div className="absolute bottom-4 left-4 flex gap-3">
                <button className={big} {...holdBool("left")}>◀</button>
                <button className={big} {...holdBool("right")}>▶</button>
            </div>
            <div className="absolute bottom-4 right-4 flex gap-3">
                <button className={big} {...holdBool("brake")}>BRAKE</button>
                <button className={big} {...holdBool("horn")}>HORN</button>
            </div>

            <p className="pointer-events-none absolute bottom-24 left-0 right-0 hidden text-center text-xs text-white/70 md:block">
                A/D steer · W/S gas/brake · Space horn · Q/E look left/right · C look down · or drag the mouse
            </p>

            {over && (
                <div
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 text-center text-white"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className={`text-5xl font-black ${hud.state === "finished" ? "text-green-400" : "text-red-500"}`}>
                        {hud.state === "finished" ? "PASS" : "FAIL"}
                    </div>
                    <div className="text-xl font-bold">{END_TEXT[endKey] ?? "GAME OVER"}</div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm opacity-90">
                        <span className="text-right opacity-70">Score</span><span className="text-left font-bold">{hud.score}</span>
                        <span className="text-right opacity-70">Distance</span><span className="text-left font-bold">{hud.dist} m</span>
                        <span className="text-right opacity-70">Time survived</span><span className="text-left font-bold">{Math.round(hud.elapsed)}s</span>
                        <span className="text-right opacity-70">Ustad peak BP</span><span className="text-left font-bold">{peakText}</span>
                        <span className="text-right opacity-70">Thelas destroyed</span><span className="text-left font-bold">{hud.stats.thelas}</span>
                        <span className="text-right opacity-70">Angry uncles</span><span className="text-left font-bold">{hud.stats.uncles}</span>
                    </div>
                    <div className="text-xs opacity-60">The real report card comes in the next step.</div>
                    <button
                        className="rounded-2xl bg-white px-6 py-3 font-bold text-black"
                        onClick={() => window.location.reload()}
                    >
                        TRY AGAIN
                    </button>
                </div>
            )}
        </div>
    );
}