"use client";

interface Props {
    bp: number; // 0..100
    line: { text: string; key: number } | null;
}

const FACE = ["#c08a5a", "#cf7a52", "#e0452e"]; // calm, sweating, furious

export default function UstadHUD({ bp, line }: Props) {
    const mood = bp >= 75 ? 2 : bp >= 40 ? 1 : 0; // calm 0-39, annoyed 40-74, furious 75-100
    const sys = Math.round(120 + bp);
    const dia = Math.round(80 + bp * 0.6);
    const barColor = mood === 2 ? "#e53935" : mood === 1 ? "#ffb300" : "#4caf50";
    const browTilt = [0, 8, 18][mood];

    return (
        <div className="pointer-events-none flex max-w-[92vw] items-start gap-2">
            <style>{`
        @keyframes ustad-shake { 0%,100%{transform:translate(0,0)} 25%{transform:translate(-2px,1px)} 50%{transform:translate(2px,-1px)} 75%{transform:translate(-1px,-1px)} }
        @keyframes ustad-steam { 0%{opacity:0;transform:translateY(6px)} 40%{opacity:.9} 100%{opacity:0;transform:translateY(-10px)} }
        @keyframes ustad-pop { 0%{transform:scale(.6);opacity:0} 70%{transform:scale(1.06);opacity:1} 100%{transform:scale(1)} }
      `}</style>

            <div className="w-[88px] shrink-0">
                <div
                    className="overflow-hidden rounded-2xl border-2 border-[#ffd54f] bg-[#2a211c] shadow-lg"
                    style={mood === 2 ? { animation: "ustad-shake .25s infinite" } : undefined}
                >
                    <svg viewBox="0 0 100 100" className="block h-[84px] w-full">
                        {/* kameez collar */}
                        <path d="M18 100 L28 80 Q50 92 72 80 L82 100 Z" fill="#f3f1ea" />
                        <path d="M42 84 L50 100 L58 84 Z" fill="#d9d5c8" />
                        {/* ears + head */}
                        <circle cx="24" cy="54" r="5" fill={FACE[mood]} />
                        <circle cx="76" cy="54" r="5" fill={FACE[mood]} />
                        <ellipse cx="50" cy="52" rx="26" ry="30" fill={FACE[mood]} />
                        {/* cap */}
                        <path d="M25 40 Q50 4 75 40 L75 44 Q50 31 25 44 Z" fill="#f7f5ee" stroke="#cfcab8" strokeWidth="1.5" />
                        {/* eyes */}
                        <ellipse cx="40" cy="50" rx="6" ry={mood === 2 ? 5 : 6} fill="#fff" />
                        <ellipse cx="60" cy="50" rx="6" ry={mood === 2 ? 5 : 6} fill="#fff" />
                        <circle cx="41" cy="51" r={mood === 2 ? 2 : 2.8} fill="#111" />
                        <circle cx="59" cy="51" r={mood === 2 ? 2 : 2.8} fill="#111" />
                        {/* eyebrows: tilt more as BP rises */}
                        <rect x="32" y="40" width="16" height="3.5" rx="1.5" fill="#111" transform={`rotate(${browTilt} 40 42)`} />
                        <rect x="52" y="40" width="16" height="3.5" rx="1.5" fill="#111" transform={`rotate(${-browTilt} 60 42)`} />
                        {/* nose */}
                        <path d="M50 52 Q55 62 49 64" fill="none" stroke="#00000040" strokeWidth="2" strokeLinecap="round" />
                        {/* mouth */}
                        {mood === 0 && <path d="M42 74 Q50 77 58 74" fill="none" stroke="#3b1f14" strokeWidth="2.5" strokeLinecap="round" />}
                        {mood === 1 && <path d="M41 75 Q46 71 50 75 Q54 79 59 75" fill="none" stroke="#3b1f14" strokeWidth="2.5" strokeLinecap="round" />}
                        {mood === 2 && (
                            <>
                                <ellipse cx="50" cy="76" rx="10" ry="7" fill="#4a0d0d" />
                                <rect x="43" y="70" width="14" height="3.5" rx="1" fill="#fff" />
                            </>
                        )}
                        {/* mustache */}
                        <path d="M28 66 Q40 56 50 63 Q60 56 72 66 Q62 72 50 68 Q38 72 28 66 Z" fill="#111" />
                        {/* sweat */}
                        {mood >= 1 && (
                            <>
                                <path d="M20 36 Q24 44 20 47 Q16 44 20 36 Z" fill="#7ec8ff" />
                                <path d="M80 44 Q84 52 80 55 Q76 52 80 44 Z" fill="#7ec8ff" />
                            </>
                        )}
                        {/* steam */}
                        {mood === 2 && (
                            <g stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none">
                                <path d="M30 14 q-4 -5 0 -9" style={{ animation: "ustad-steam 0.9s infinite" }} />
                                <path d="M50 10 q-4 -5 0 -9" style={{ animation: "ustad-steam 0.9s .3s infinite" }} />
                                <path d="M70 14 q-4 -5 0 -9" style={{ animation: "ustad-steam 0.9s .6s infinite" }} />
                            </g>
                        )}
                    </svg>
                </div>

                <div className="mt-1 rounded-lg bg-black/60 px-2 py-1 text-center text-white">
                    <div className="text-[9px] font-bold tracking-wider text-[#ffd54f]">USTAD JI BP</div>
                    <div className="text-sm font-black leading-none">{sys}/{dia}</div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/20">
                        <div className="h-full rounded" style={{ width: `${Math.min(100, bp)}%`, background: barColor }} />
                    </div>
                </div>
            </div>

            {line && (
                <div
                    key={line.key}
                    className="relative mt-3 max-w-[58vw] rounded-2xl border-2 border-black bg-white px-3 py-2 text-[13px] font-extrabold leading-tight text-black shadow-lg sm:max-w-xs"
                    style={{ animation: "ustad-pop .25s ease-out" }}
                >
                    <span className="absolute -left-[7px] top-4 h-3 w-3 rotate-45 border-b-2 border-l-2 border-black bg-white" />
                    {line.text}
                </div>
            )}
        </div>
    );
}