import type { EventType } from "./types";

export type LineKey =
    | "start" | "pothole" | "breaker" | "thela" | "biker" | "uncle"
    | "bp_high" | "fail" | "pass" | "timeout" | "crash";

export interface Line {
    text: string;
    file: string; // put the recorded clip in public/audio/
}

export const LINES: Record<LineKey, Line> = {
    start: { text: "Bismillah parh puttar, clutch aaram naal chhorna!", file: "start.mp3" },
    pothole: { text: "Oye! Thawdy baap di gari hai?! Shocker tor ditta!", file: "pothole.mp3" },
    breaker: { text: "Jahaz urana si te airport chalay janday!", file: "breaker.mp3" },
    thela: { text: "Wey khoteya thook de gari! Tamatar pehlay hi mehngay ne!", file: "thela.mp3" },
    biker: { text: "Main kendiya si seedhi chala, seedhi chala!", file: "biker.mp3" },
    uncle: { text: "Lo ji, hun utar ke maar kha — main nahi janda tenu!", file: "uncle.mp3" },
    bp_high: { text: "Mera BP 200 tapp gaya ae, gari side te laa!", file: "bp_high.mp3" },
    fail: { text: "Bas kar puttar, tu qainchi chala — gari rehn de!", file: "fail.mp3" },
    pass: { text: "Shabash puttar! Aaj Pindi da licence pakka!", file: "pass.mp3" },
    // Not in the blueprint, added for the hard-crash and time-out endings:
    timeout: { text: "Waqt khatam, puttar! Pindi mein itni der nahi lagti!", file: "timeout.mp3" },
    crash: { text: "Oye hoye! Gari hai ya tank, puttar?!", file: "crash.mp3" },
};

export const EVENT_LINE: Partial<Record<EventType, LineKey>> = {
    pothole: "pothole",
    breaker: "breaker",
    thela: "thela",
    biker: "biker",
    uncle: "uncle",
    bp_high: "bp_high",
    fail: "fail",
    pass: "pass",
    timeout: "timeout",
    crash_thela: "thela",
    crash_lamp: "crash",
    crash_pole: "crash",
    crash_shop: "crash",
};

const COOLDOWN_MS = 2500;

export class AudioManager {
    private ctx: AudioContext | null = null;
    private muted = false;
    private lastVoice = -1e9;
    private voice: HTMLAudioElement | null = null;
    private clips = new Map<string, HTMLAudioElement>();
    private missing = new Set<string>();
    private noiseBuf: AudioBuffer | null = null;
    private horn: { stop: () => void } | null = null;

    /** Call from the first tap / key press (needed on mobile Safari and Chrome). */
    unlock() {
        if (!this.ctx) {
            const w = window as unknown as { webkitAudioContext?: typeof AudioContext };
            const AC = window.AudioContext || w.webkitAudioContext;
            if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
    }

    get isMuted() {
        return this.muted;
    }

    setMuted(m: boolean) {
        this.muted = m;
        if (m) {
            this.voice?.pause();
            this.hornOff();
        }
    }

    /** Returns the line to show as a subtitle, or null while Ustad is still on cooldown. */
    say(key: LineKey, force = false): Line | null {
        const now = performance.now();
        if (!force && now - this.lastVoice < COOLDOWN_MS) return null;
        this.lastVoice = now;
        const line = LINES[key];
        if (!this.muted && this.ctx) this.playClip(line.file);
        return line;
    }

    private playClip(file: string) {
        if (this.missing.has(file)) return;
        this.voice?.pause();
        let a = this.clips.get(file);
        if (!a) {
            a = new Audio(`/audio/${file}`);
            a.onerror = () => this.missing.add(file);
            this.clips.set(file, a);
        }
        a.currentTime = 0;
        this.voice = a;
        a.play().catch(() => { });
    }

    /* ---------- synthesized horn and effects (no files needed) ---------- */
    hornOn() {
        const ctx = this.ctx;
        if (!ctx || this.muted || this.horn) return;
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        g.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.03);
        g.connect(ctx.destination);
        const oscs = [415, 520].map((f) => {
            const o = ctx.createOscillator();
            o.type = "sawtooth";
            o.frequency.value = f;
            o.connect(g);
            o.start();
            return o;
        });
        this.horn = {
            stop: () => {
                const t = ctx.currentTime;
                g.gain.cancelScheduledValues(t);
                g.gain.setTargetAtTime(0.0001, t, 0.02);
                oscs.forEach((o) => o.stop(t + 0.1));
            },
        };
    }

    hornOff() {
        this.horn?.stop();
        this.horn = null;
    }

    private noise(dur: number, type: BiquadFilterType, freq: number, vol: number, sweepTo?: number) {
        const ctx = this.ctx;
        if (!ctx) return;
        if (!this.noiseBuf) {
            this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, ctx.currentTime + dur);
        const g = ctx.createGain();
        g.gain.value = vol;
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start();
        src.stop(ctx.currentTime + dur);
    }

    private tone(type: OscillatorType, from: number, to: number, dur: number, vol: number) {
        const ctx = this.ctx;
        if (!ctx) return;
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(from, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + dur);
    }

    sfx(ev: EventType) {
        if (this.muted || !this.ctx) return;
        switch (ev) {
            case "pothole":
                this.tone("sine", 130, 45, 0.18, 0.5);
                this.noise(0.15, "lowpass", 700, 0.25);
                break;
            case "bump":
                this.tone("sine", 100, 55, 0.12, 0.3);
                break;
            case "breaker":
                this.tone("square", 150, 60, 0.14, 0.25);
                this.tone("triangle", 900, 400, 0.14, 0.15);
                break;
            case "thela":
            case "crash_thela":
                this.noise(0.3, "lowpass", 1400, 0.5);
                this.tone("sine", 160, 50, 0.2, 0.4);
                break;
            case "biker":
                this.noise(0.45, "bandpass", 3000, 0.3, 900);
                this.tone("square", 220, 90, 0.2, 0.15);
                break;
            case "uncle":
                this.tone("sine", 120, 40, 0.25, 0.5);
                this.noise(0.2, "lowpass", 600, 0.3);
                break;
            case "crash_lamp":
            case "crash_pole":
            case "crash_shop":
                this.noise(0.6, "lowpass", 900, 0.6, 200);
                this.tone("sine", 110, 30, 0.4, 0.6);
                break;
            default:
                break;
        }
    }
}