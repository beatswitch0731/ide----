let reducedMotionMediaQuery: MediaQueryList | null = null;

/**
 * The canvas VFX lane follows the operating-system reduced-motion preference.
 * It intentionally keeps state-signalling fades and contact nodes while
 * removing large travel, bounce, recall lift and camera shake.
 */
export const prefersReducedMageVfxMotion = (): boolean => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    reducedMotionMediaQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
    return reducedMotionMediaQuery.matches;
};
