export interface Controls {
    left: boolean;
    right: boolean;
    gas: boolean;
    brake: boolean;
    horn: boolean;
    lookX: number; // keyboard: -1 right, +1 left
    lookY: number; // keyboard: -1 down
    dragX: number; // mouse/touch drag or look buttons
    dragY: number;
}

export function newControls(): Controls {
    return {
        left: false, right: false, gas: false, brake: false, horn: false,
        lookX: 0, lookY: 0, dragX: 0, dragY: 0,
    };
}

/* ---------- obstacles, events, effects ---------- */
export type ObstacleKind = "pothole" | "breaker" | "thela" | "biker" | "corolla";

// Things the engine tells the UI about (voice line + subtitle + sound effect)
export type EventType =
    | "pothole" | "breaker" | "bump" | "thela" | "biker" | "uncle"
    | "bp_high" | "fail" | "pass" | "timeout"
    | "crash_thela" | "crash_lamp" | "crash_pole" | "crash_shop";

export type FlashKind = "dark" | "white" | "red" | "amber";