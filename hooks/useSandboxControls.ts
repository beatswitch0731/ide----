import { useState, useRef, useEffect } from 'react';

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
    const [infiniteHp, setInfiniteHp] = useState<boolean>(false);
    const infiniteHpRef = useRef<boolean>(false);

    // Sync state to ref so game loop always has latest value (avoids React closure issues)
    useEffect(() => { infiniteHpRef.current = infiniteHp; }, [infiniteHp]);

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
