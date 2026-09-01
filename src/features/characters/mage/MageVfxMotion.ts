import type { MageVfxAssetDefinition } from './MageVfxManifest';
import { drawMageVfxFrame } from './MageVfxPhasePlayer';

export interface MageVfxVector {
    x: number;
    y: number;
}

export interface MageVfxMotionBody {
    id: number | string;
    position: MageVfxVector;
    velocity: MageVfxVector;
    acceleration: MageVfxVector;
    radius: number;
    depth: number;
    frame: number;
    scale: number;
    scaleX?: number;
    scaleY?: number;
    opacity: number;
    rotation?: number;
}

export interface MageVfxEllipseSample {
    position: MageVfxVector;
    tangent: MageVfxVector;
    velocity: MageVfxVector;
    depth: number;
}

export interface MageVfxEllipseOptions {
    angle: number;
    radiusX: number;
    radiusY: number;
    radialScale?: number;
    angularVelocity?: number;
}

export interface MageVfxEllipseFlowOptions extends MageVfxEllipseOptions {
    elapsedSeconds: number;
    radialVelocity?: number;
    radialAcceleration?: number;
    angularAcceleration?: number;
}

export interface MageVfxEllipseFlowSample extends MageVfxEllipseSample {
    angle: number;
    radialScale: number;
    acceleration: MageVfxVector;
}

export const clampMageVfxUnit = (value: number): number =>
    Math.max(0, Math.min(1, value));

export const easeMageVfxInCubic = (value: number): number => {
    const progress = clampMageVfxUnit(value);
    return progress * progress * progress;
};

export const easeMageVfxOutCubic = (value: number): number => {
    const progress = 1 - clampMageVfxUnit(value);
    return 1 - progress * progress * progress;
};

export const sampleMageVfxEllipse = (
    options: MageVfxEllipseOptions,
): MageVfxEllipseSample => {
    const radialScale = options.radialScale ?? 1;
    const radiusX = options.radiusX * radialScale;
    const radiusY = options.radiusY * radialScale;
    const sin = Math.sin(options.angle);
    const cos = Math.cos(options.angle);
    const derivative = {
        x: -sin * radiusX,
        y: cos * radiusY,
    };
    const derivativeLength = Math.max(0.0001, Math.hypot(derivative.x, derivative.y));
    const angularVelocity = options.angularVelocity ?? 0;
    const position = {
        x: cos * radiusX,
        y: sin * radiusY,
    };

    return {
        position,
        tangent: {
            x: derivative.x / derivativeLength,
            y: derivative.y / derivativeLength,
        },
        velocity: {
            x: derivative.x * angularVelocity,
            y: derivative.y * angularVelocity,
        },
        depth: position.y,
    };
};

/**
 * Analytically samples a body moving through an elliptical flow field.
 *
 * The ellipse constrains the ground-plane projection while the returned
 * velocity and acceleration retain tangential, radial and centripetal terms.
 * Callers can therefore rebuild deterministic particles from elapsed time
 * without retaining mutable renderer state or introducing per-frame jitter.
 */
export const sampleMageVfxEllipseFlow = (
    options: MageVfxEllipseFlowOptions,
): MageVfxEllipseFlowSample => {
    const elapsedSeconds = Math.max(0, options.elapsedSeconds);
    const initialRadialScale = options.radialScale ?? 1;
    const initialAngularVelocity = options.angularVelocity ?? 0;
    const radialVelocity = options.radialVelocity ?? 0;
    const radialAcceleration = options.radialAcceleration ?? 0;
    const angularAcceleration = options.angularAcceleration ?? 0;
    const radialScale = Math.max(
        0,
        initialRadialScale
            + radialVelocity * elapsedSeconds
            + radialAcceleration * elapsedSeconds * elapsedSeconds * 0.5,
    );
    const angularVelocity = initialAngularVelocity
        + angularAcceleration * elapsedSeconds;
    const angle = options.angle
        + initialAngularVelocity * elapsedSeconds
        + angularAcceleration * elapsedSeconds * elapsedSeconds * 0.5;
    const radialSpeed = radialVelocity + radialAcceleration * elapsedSeconds;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const radiusX = options.radiusX;
    const radiusY = options.radiusY;
    const position = {
        x: radiusX * radialScale * cos,
        y: radiusY * radialScale * sin,
    };
    const velocity = {
        x: radiusX * (radialSpeed * cos - radialScale * angularVelocity * sin),
        y: radiusY * (radialSpeed * sin + radialScale * angularVelocity * cos),
    };
    const acceleration = {
        x: radiusX * (
            radialAcceleration * cos
            - 2 * radialSpeed * angularVelocity * sin
            - radialScale * angularAcceleration * sin
            - radialScale * angularVelocity * angularVelocity * cos
        ),
        y: radiusY * (
            radialAcceleration * sin
            + 2 * radialSpeed * angularVelocity * cos
            + radialScale * angularAcceleration * cos
            - radialScale * angularVelocity * angularVelocity * sin
        ),
    };
    const derivative = {
        x: -sin * radiusX * radialScale,
        y: cos * radiusY * radialScale,
    };
    const derivativeLength = Math.max(0.0001, Math.hypot(derivative.x, derivative.y));

    return {
        angle,
        radialScale,
        position,
        velocity,
        acceleration,
        tangent: {
            x: derivative.x / derivativeLength,
            y: derivative.y / derivativeLength,
        },
        depth: position.y,
    };
};

export const getMageVfxDirectionFrame = (
    definition: MageVfxAssetDefinition,
    direction: MageVfxVector,
): number => {
    const directional = definition.directional;
    if (!directional || directional.frames.length === 0) return 0;
    if (Math.abs(direction.x) + Math.abs(direction.y) < 0.0001) {
        return directional.frames[0];
    }

    const fullTurn = Math.PI * 2;
    const normalizedAngle = (Math.atan2(direction.y, direction.x) + fullTurn) % fullTurn;
    const sectorSize = fullTurn / directional.frames.length;
    const sector = Math.round(normalizedAngle / sectorSize) % directional.frames.length;
    return directional.frames[sector];
};

export const steerMageVfxToward = (
    body: MageVfxMotionBody,
    target: MageVfxVector,
    maxAcceleration: number,
): MageVfxMotionBody => {
    const deltaX = target.x - body.position.x;
    const deltaY = target.y - body.position.y;
    const distance = Math.max(0.0001, Math.hypot(deltaX, deltaY));
    return {
        ...body,
        acceleration: {
            x: (deltaX / distance) * maxAcceleration,
            y: (deltaY / distance) * maxAcceleration,
        },
    };
};

export const advanceMageVfxMotion = (
    body: MageVfxMotionBody,
    deltaMs: number,
    dampingPerFrame: number = 1,
): MageVfxMotionBody => {
    const deltaSeconds = Math.max(0, deltaMs) / 1000;
    const damping = Math.pow(Math.max(0, dampingPerFrame), deltaSeconds * 60);
    const velocity = {
        x: (body.velocity.x + body.acceleration.x * deltaSeconds) * damping,
        y: (body.velocity.y + body.acceleration.y * deltaSeconds) * damping,
    };
    const position = {
        x: body.position.x + velocity.x * deltaSeconds,
        y: body.position.y + velocity.y * deltaSeconds,
    };
    return {
        ...body,
        position,
        velocity,
        depth: position.y,
    };
};

export const doMageVfxBodiesOverlap = (
    first: Pick<MageVfxMotionBody, 'position' | 'radius'>,
    second: Pick<MageVfxMotionBody, 'position' | 'radius'>,
): boolean => Math.hypot(
    first.position.x - second.position.x,
    first.position.y - second.position.y,
) <= first.radius + second.radius;

export const sortMageVfxBodiesByDepth = <T extends Pick<MageVfxMotionBody, 'id' | 'depth'>>(
    bodies: readonly T[],
): T[] => [...bodies].sort((first, second) => {
    const depthDifference = first.depth - second.depth;
    if (Math.abs(depthDifference) > 0.001) return depthDifference;
    return String(first.id).localeCompare(String(second.id));
});

export const drawMageVfxMotionBodies = (
    ctx: CanvasRenderingContext2D,
    image: HTMLCanvasElement | HTMLImageElement,
    definition: MageVfxAssetDefinition,
    bodies: readonly MageVfxMotionBody[],
): void => {
    for (const body of sortMageVfxBodiesByDepth(bodies)) {
        if (body.opacity <= 0 || body.scale <= 0) continue;
        ctx.save();
        ctx.translate(Math.round(body.position.x), Math.round(body.position.y));
        if (body.rotation) ctx.rotate(body.rotation);
        if (body.scaleX !== undefined || body.scaleY !== undefined) {
            ctx.scale(body.scaleX ?? 1, body.scaleY ?? 1);
        }
        ctx.globalAlpha *= clampMageVfxUnit(body.opacity);
        ctx.globalCompositeOperation = definition.blend;
        drawMageVfxFrame(
            ctx,
            image,
            definition,
            body.frame,
            definition.worldBounds.width * body.scale,
            definition.worldBounds.height * body.scale,
        );
        ctx.restore();
    }
};
