import { useState, useRef, useEffect } from 'react';

// [CRITICAL FIX] Module-level singleton for God Mode state
// This bypasses React's closure issues in game loops
export let GLOBAL_GOD_MODE = false;

/**
 * useSandboxControls - Centralized hook for debug/sandbox mode controls
 * 
 * Extracts debug state from GameCanvas to reduce cognitive load and
 * prevent agent confusion when modifying gameplay logic.
 * 
 * @returns Debug state and setters for sandbox features
 */
export const useSandboxControls = () => {
    // --- God Mode (Infinite HP) ---
    const [infiniteHp, setInfiniteHpState] = useState<boolean>(false);
    const infiniteHpRef = useRef<boolean>(false);

    // Custom setter that updates BOTH React state AND global variable
    const setInfiniteHp = (value: boolean) => {
        GLOBAL_GOD_MODE = value;
        infiniteHpRef.current = value;
        setInfiniteHpState(value);
        console.log('[GOD MODE] State changed to:', value);
    };

    // Sync state to ref so game loop always has latest value (avoids React closure issues)
    useEffect(() => {
        infiniteHpRef.current = infiniteHp;
        GLOBAL_GOD_MODE = infiniteHp;
    }, [infiniteHp]);

    // --- Flying Mode ---
    const [flyingMode, setFlyingMode] = useState<boolean>(false);

    // --- No Cooldown Mode ---
    const [noCooldown, setNoCooldown] = useState<boolean>(false);
    const noCooldownRef = useRef<boolean>(false);
    useEffect(() => { noCooldownRef.current = noCooldown; }, [noCooldown]);

    return {
        // God Mode
        infiniteHp,
        setInfiniteHp,
        infiniteHpRef,

        // Flying Mode
        flyingMode,
        setFlyingMode,

        // No Cooldown
        noCooldown,
        setNoCooldown,
        noCooldownRef,
    };
};

export type SandboxControls = ReturnType<typeof useSandboxControls>;
