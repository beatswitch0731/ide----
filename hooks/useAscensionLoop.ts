import { useRef, useCallback } from 'react';

export const useAscensionLoop = () => {
    const departureRef = useRef<{
        active: boolean;
        timer: number;
        phase: 'CHANNEL' | 'LAUNCH' | 'WHITEOUT';
    }>({ active: false, timer: 0, phase: 'CHANNEL' });

    const landingRef = useRef<{
        active: boolean;
        timer: number;
        targetY: number;
    }>({ active: false, timer: 0, targetY: 0 });

    const startLandingSequence = useCallback((targetY: number) => {
        landingRef.current = { active: true, timer: 0, targetY };
    }, []);

    const startDepartureSequence = useCallback(() => {
        departureRef.current = { active: true, timer: 0, phase: 'CHANNEL' };
    }, []);

    return {
        departureRef,
        landingRef,
        startLandingSequence,
        startDepartureSequence
    };
};
