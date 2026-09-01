import {
    validateXuanshiSharedRigV1,
    XUANSHI_RIG_ID,
    XUANSHI_RIG_PROFILE,
    XUANSHI_SHARED_RIG_V1,
    XuanshiCutoutSlot,
    XuanshiDirectionSetup,
    XuanshiRigDirection,
    XuanshiRigPoint
} from './XuanshiHumanoidRig';
import { XUANSHI_CANONICAL_WALK } from '../locomotion/CharacterLocomotionManifest';
import {
    CanvasRigTransform
} from './skelform/SkelFormAdapter';
import {
    drawCanvasRigRegions,
    sampleCanvasRigUrl
} from './skelform/CanvasRigRuntime';

export const XUANSHI_CANVAS_RIG_URL =
    '/assets/art/sunny-paper/characters/xuanshi/rig/xuanshi-humanoid-v1/rig.json';

export interface XuanshiCutoutSkin {
    readonly rigUrl?: string;
    readonly activeSkinIds?: readonly string[];
    readonly useCanonicalWalkFrames?: boolean;
    /**
     * Optional class-authored wardrobe sheets. They replace pixels only; the
     * canonical Xuanshi frame order, phase, direction and foot origin remain
     * authoritative.
     */
    readonly walkSheetSources?: Readonly<Record<XuanshiRigDirection, string>>;
    readonly outerRobeTint?: string;
    readonly weaponAttachment?: XuanshiCutoutWeaponAttachment | null;
}

export interface XuanshiCutoutWeaponPlacement {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly mirrorX?: boolean;
    readonly drawOrder: 'behind' | 'front';
}

export interface XuanshiCutoutWeaponAttachment {
    readonly source: string;
    readonly placements: Readonly<Record<XuanshiRigDirection, XuanshiCutoutWeaponPlacement>>;
}

interface DirectionLayers {
    status: 'loading' | 'ready' | 'error';
    image: HTMLImageElement;
    body?: HTMLCanvasElement;
    hem?: HTMLCanvasElement;
    tintMask?: HTMLCanvasElement;
    tintLayers?: Map<string, HTMLCanvasElement>;
    slots?: Partial<Record<XuanshiCutoutSlot['slot'], HTMLCanvasElement>>;
}

interface CanonicalWalkFrameLayers {
    frame: HTMLCanvasElement;
    tintMask: HTMLCanvasElement;
    tintLayers: Map<string, HTMLCanvasElement>;
}

interface CanonicalWalkSheet {
    status: 'loading' | 'ready' | 'error';
    image: HTMLImageElement;
    frames: Map<number, CanonicalWalkFrameLayers>;
}

interface TintLayerSource {
    tintMask?: HTMLCanvasElement;
    tintLayers?: Map<string, HTMLCanvasElement>;
}

const directionLayers = new Map<XuanshiRigDirection, DirectionLayers>();
const canonicalWalkSheets = new Map<string, CanonicalWalkSheet>();
const weaponImages = new Map<string, HTMLImageElement>();
const manifestErrors = [
    ...validateXuanshiSharedRigV1()
];
let loggedManifestError = false;

const createLayerCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = XUANSHI_SHARED_RIG_V1.cell.width;
    canvas.height = XUANSHI_SHARED_RIG_V1.cell.height;
    return canvas;
};

const traceMask = (ctx: CanvasRenderingContext2D, mask: readonly XuanshiRigPoint[]) => {
    ctx.beginPath();
    ctx.moveTo(mask[0].x, mask[0].y);
    for (let index = 1; index < mask.length; index += 1) {
        ctx.lineTo(mask[index].x, mask[index].y);
    }
    ctx.closePath();
};

const isolateMask = (
    image: CanvasImageSource,
    mask: readonly XuanshiRigPoint[]
): HTMLCanvasElement => {
    const canvas = createLayerCanvas();
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D is unavailable');
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    traceMask(ctx, mask);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    return canvas;
};

const buildLayers = (image: HTMLImageElement, setup: XuanshiDirectionSetup): Omit<DirectionLayers, 'image'> => {
    const body = createLayerCanvas();
    const bodyCtx = body.getContext('2d');
    if (!bodyCtx) throw new Error('Canvas2D is unavailable');
    bodyCtx.drawImage(image, 0, 0);
    bodyCtx.globalCompositeOperation = 'destination-out';
    for (const cutout of setup.cutouts) {
        traceMask(bodyCtx, cutout.mask);
        bodyCtx.fill();
    }
    bodyCtx.globalCompositeOperation = 'source-over';

    const slots: Partial<Record<XuanshiCutoutSlot['slot'], HTMLCanvasElement>> = {};
    for (const cutout of setup.cutouts) {
        slots[cutout.slot] = isolateMask(image, cutout.mask);
    }

    const tintMask = isolateMask(image, setup.outerRobeTintMask);
    const tintCtx = tintMask.getContext('2d');
    if (!tintCtx) throw new Error('Canvas2D is unavailable');
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = '#ffffff';
    tintCtx.fillRect(0, 0, tintMask.width, tintMask.height);
    tintCtx.globalCompositeOperation = 'source-over';

    return {
        status: 'ready',
        body,
        hem: isolateMask(image, setup.hemOccluderMask),
        tintMask,
        tintLayers: new Map<string, HTMLCanvasElement>(),
        slots
    };
};

const getTintLayer = (layers: TintLayerSource, color: string): HTMLCanvasElement | undefined => {
    if (!layers.tintMask || !layers.tintLayers) return undefined;
    const cached = layers.tintLayers.get(color);
    if (cached) return cached;
    const tinted = createLayerCanvas();
    const ctx = tinted.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(layers.tintMask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, tinted.width, tinted.height);
    ctx.globalCompositeOperation = 'source-over';
    layers.tintLayers.set(color, tinted);
    return tinted;
};

const ensureCanonicalWalkSheet = (
    direction: XuanshiRigDirection,
    source: string = XUANSHI_CANONICAL_WALK[direction].source
): CanonicalWalkSheet => {
    const cacheKey = `${direction}:${source}`;
    const cached = canonicalWalkSheets.get(cacheKey);
    if (cached) return cached;

    const image = new Image();
    const entry: CanonicalWalkSheet = {
        status: 'loading',
        image,
        frames: new Map<number, CanonicalWalkFrameLayers>()
    };
    canonicalWalkSheets.set(cacheKey, entry);
    image.onload = () => { entry.status = 'ready'; };
    image.onerror = () => { entry.status = 'error'; };
    image.src = source;
    if (image.complete && image.naturalWidth > 0) entry.status = 'ready';
    return entry;
};

const getCanonicalWalkFrame = (
    direction: XuanshiRigDirection,
    walkFrame: number,
    source?: string
): CanonicalWalkFrameLayers | undefined => {
    const sheet = ensureCanonicalWalkSheet(direction, source);
    if (sheet.status !== 'ready') return undefined;

    const reference = XUANSHI_CANONICAL_WALK[direction];
    const normalizedFrame = (
        (walkFrame % reference.frameOrder.length) + reference.frameOrder.length
    ) % reference.frameOrder.length;
    const sourceFrame = reference.frameOrder[normalizedFrame];
    const cached = sheet.frames.get(sourceFrame);
    if (cached) return cached;

    const frame = createLayerCanvas();
    const frameCtx = frame.getContext('2d');
    if (!frameCtx) return undefined;
    const cell = XUANSHI_SHARED_RIG_V1.cell;
    const column = sourceFrame % 4;
    const row = Math.floor(sourceFrame / 4);
    frameCtx.drawImage(
        sheet.image,
        column * cell.width,
        row * cell.height,
        cell.width,
        cell.height,
        0,
        0,
        cell.width,
        cell.height
    );

    const setup = XUANSHI_SHARED_RIG_V1.directions[direction];
    const tintMask = isolateMask(frame, setup.outerRobeTintMask);
    const tintCtx = tintMask.getContext('2d');
    if (!tintCtx) return undefined;
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = '#ffffff';
    tintCtx.fillRect(0, 0, tintMask.width, tintMask.height);
    tintCtx.globalCompositeOperation = 'source-over';

    const layers: CanonicalWalkFrameLayers = {
        frame,
        tintMask,
        tintLayers: new Map<string, HTMLCanvasElement>()
    };
    sheet.frames.set(sourceFrame, layers);
    return layers;
};

const preloadClassWalkSheets = (skin: XuanshiCutoutSkin) => {
    if (!skin.walkSheetSources) return;
    for (const direction of ['down', 'right', 'up'] as const) {
        ensureCanonicalWalkSheet(direction, skin.walkSheetSources[direction]);
    }
};

const ensureDirection = (direction: XuanshiRigDirection): DirectionLayers | undefined => {
    const existing = directionLayers.get(direction);
    if (existing) return existing;
    if (manifestErrors.length > 0) {
        if (!loggedManifestError) {
            console.error('[XuanshiSharedRig] Invalid manifest:', manifestErrors);
            loggedManifestError = true;
        }
        return undefined;
    }

    const setup = XUANSHI_SHARED_RIG_V1.directions[direction];
    const image = new Image();
    const entry: DirectionLayers = { status: 'loading', image };
    directionLayers.set(direction, entry);

    const complete = () => {
        try {
            Object.assign(entry, buildLayers(image, setup));
        } catch (error) {
            entry.status = 'error';
            console.error(`[XuanshiSharedRig] Failed to split ${direction} master`, error);
        }
    };
    image.onload = complete;
    image.onerror = () => { entry.status = 'error'; };
    image.src = setup.source;
    if (image.complete && image.naturalWidth > 0) complete();
    return entry;
};

const IDENTITY_TRANSFORM: CanvasRigTransform = {
    x: 0,
    y: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1
};

const applyTransform = (
    ctx: CanvasRenderingContext2D,
    transform: CanvasRigTransform,
    pivot: XuanshiRigPoint
) => {
    ctx.translate(pivot.x + transform.x, pivot.y + transform.y);
    ctx.rotate(transform.rotation);
    ctx.scale(transform.scaleX, transform.scaleY);
    ctx.translate(-pivot.x, -pivot.y);
};

const drawLayer = (
    ctx: CanvasRenderingContext2D,
    layer: HTMLCanvasElement | undefined,
    transform: CanvasRigTransform = IDENTITY_TRANSFORM,
    pivot: XuanshiRigPoint = { x: 0, y: 0 }
) => {
    if (!layer) return;
    ctx.save();
    applyTransform(ctx, transform, pivot);
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
};

const ensureWeaponImage = (source: string): HTMLImageElement => {
    const cached = weaponImages.get(source);
    if (cached) return cached;
    const image = new Image();
    image.src = source;
    weaponImages.set(source, image);
    return image;
};

const drawWeaponAttachment = (
    ctx: CanvasRenderingContext2D,
    attachment: XuanshiCutoutWeaponAttachment | null | undefined,
    direction: XuanshiRigDirection,
    drawOrder: XuanshiCutoutWeaponPlacement['drawOrder'],
    transform: CanvasRigTransform,
    pivot: XuanshiRigPoint
) => {
    if (!attachment) return;
    const placement = attachment.placements[direction];
    if (placement.drawOrder !== drawOrder) return;
    const image = ensureWeaponImage(attachment.source);
    if (!image.complete || image.naturalWidth === 0) return;

    ctx.save();
    applyTransform(ctx, transform, pivot);
    if (placement.mirrorX) {
        ctx.translate(placement.x + placement.width, placement.y);
        ctx.scale(-1, 1);
        ctx.drawImage(image, 0, 0, placement.width, placement.height);
    } else {
        ctx.drawImage(
            image,
            placement.x,
            placement.y,
            placement.width,
            placement.height
        );
    }
    ctx.restore();
};

const drawCanonicalWalkPose = (
    ctx: CanvasRenderingContext2D,
    direction: XuanshiRigDirection | 'left',
    authoredDirection: XuanshiRigDirection,
    walkFrame: number,
    skin: XuanshiCutoutSkin
): boolean => {
    const layers = getCanonicalWalkFrame(
        authoredDirection,
        walkFrame,
        skin.walkSheetSources?.[authoredDirection]
    );
    if (!layers) return false;

    const setup = XUANSHI_SHARED_RIG_V1.directions[authoredDirection];
    ctx.save();
    ctx.scale(
        direction === 'left'
            ? -XUANSHI_SHARED_RIG_V1.runtimeScale
            : XUANSHI_SHARED_RIG_V1.runtimeScale,
        XUANSHI_SHARED_RIG_V1.runtimeScale
    );
    ctx.translate(-setup.root.x, -setup.root.y);

    drawWeaponAttachment(
        ctx,
        skin.weaponAttachment,
        authoredDirection,
        'behind',
        IDENTITY_TRANSFORM,
        setup.root
    );
    ctx.drawImage(layers.frame, 0, 0);

    if (skin.outerRobeTint) {
        const tintLayer = getTintLayer(layers, skin.outerRobeTint);
        if (tintLayer) {
            ctx.save();
            ctx.globalAlpha = 0.16;
            ctx.drawImage(tintLayer, 0, 0);
            ctx.restore();
        }
    }

    drawWeaponAttachment(
        ctx,
        skin.weaponAttachment,
        authoredDirection,
        'front',
        IDENTITY_TRANSFORM,
        setup.root
    );
    ctx.restore();
    return true;
};

/**
 * Draws at local foot origin (0,0). Returns false while loading or on error,
 * allowing the caller to keep its existing sprite-sheet fallback.
 */
export const drawXuanshiSharedCutoutRig = (
    ctx: CanvasRenderingContext2D,
    direction: XuanshiRigDirection | 'left',
    walkPhase: number,
    isMoving: boolean,
    skin: XuanshiCutoutSkin = {}
): boolean => {
    const authoredDirection: XuanshiRigDirection = direction === 'left' ? 'right' : direction;
    // Start all authored directions together so the first cardinal turn never
    // flashes the legacy fallback while its class wardrobe sheet is decoding.
    preloadClassWalkSheets(skin);
    const layers = ensureDirection(authoredDirection);
    if (!layers || layers.status !== 'ready' || !layers.body || !layers.slots) return false;

    const setup = XUANSHI_SHARED_RIG_V1.directions[authoredDirection];
    if (skin.weaponAttachment) {
        const weaponImage = ensureWeaponImage(skin.weaponAttachment.source);
        if (!weaponImage.complete || weaponImage.naturalWidth === 0) return false;
    }
    const phase = isMoving ? walkPhase : 0;
    const rigUrl = skin.rigUrl ?? XUANSHI_CANVAS_RIG_URL;
    const sample = sampleCanvasRigUrl(rigUrl, `walk_${authoredDirection}`, phase);
    if (!sample) return false;
    if (
        sample.asset.ir.rigId !== XUANSHI_RIG_ID ||
        sample.asset.ir.rigProfile !== XUANSHI_RIG_PROFILE
    ) return false;
    if (
        skin.useCanonicalWalkFrames &&
        (isMoving || Boolean(skin.walkSheetSources?.[authoredDirection]))
    ) {
        const frameCount = XUANSHI_CANONICAL_WALK[authoredDirection].frameOrder.length;
        const normalizedPhase = ((phase % 1) + 1) % 1;
        const walkFrame = Math.floor(normalizedPhase * frameCount) % frameCount;
        return drawCanonicalWalkPose(
            ctx,
            direction,
            authoredDirection,
            walkFrame,
            skin
        );
    }
    if (sample.asset.sortedSlots.length > 0) {
        return drawCanvasRigRegions(
            ctx,
            rigUrl,
            sample,
            skin.activeSkinIds ?? [],
            direction === 'left'
        );
    }
    const getPose = (name: string): CanvasRigTransform => {
        const bone = sample.asset.bonesByName.get(name);
        return bone ? sample.pose.get(bone.id) ?? IDENTITY_TRANSFORM : IDENTITY_TRANSFORM;
    };
    const bodyTransform = getPose('body');
    const phaseIndex = Math.floor((((phase % 1) + 1) % 1) * 8) % 8;
    const rightIsFront = phaseIndex < 4;

    const drawLeg = (side: 'l' | 'r') => {
        const shinSlot = `body/shin_${side}` as const;
        const footSlot = `body/foot_${side}` as const;
        const shinPivot = setup.cutouts.find(cutout => cutout.slot === shinSlot)?.pivot;
        const footPivot = setup.cutouts.find(cutout => cutout.slot === footSlot)?.pivot;
        drawLayer(
            ctx,
            layers.slots?.[shinSlot],
            getPose(`shin_${side}`),
            shinPivot
        );
        drawLayer(
            ctx,
            layers.slots?.[footSlot],
            getPose(`foot_${side}`),
            footPivot
        );
    };

    ctx.save();
    const scaleX = direction === 'left'
        ? -XUANSHI_SHARED_RIG_V1.runtimeScale
        : XUANSHI_SHARED_RIG_V1.runtimeScale;
    ctx.scale(scaleX, XUANSHI_SHARED_RIG_V1.runtimeScale);
    ctx.translate(-setup.root.x, -setup.root.y);

    drawWeaponAttachment(
        ctx,
        skin.weaponAttachment,
        authoredDirection,
        'behind',
        bodyTransform,
        setup.root
    );

    if (rightIsFront) {
        drawLeg('l');
        drawLeg('r');
    } else {
        drawLeg('r');
        drawLeg('l');
    }
    drawLayer(ctx, layers.body, bodyTransform, setup.root);
    drawLayer(ctx, layers.hem, bodyTransform, setup.root);

    if (skin.outerRobeTint) {
        const tintLayer = getTintLayer(layers, skin.outerRobeTint);
        ctx.save();
        ctx.globalAlpha = 0.16;
        // The cached alpha is restricted to the authored outer-robe polygon;
        // head, face, hair and protected body pixels are never tinted.
        drawLayer(ctx, tintLayer, bodyTransform, setup.root);
        ctx.restore();
    }
    drawWeaponAttachment(
        ctx,
        skin.weaponAttachment,
        authoredDirection,
        'front',
        bodyTransform,
        setup.root
    );
    ctx.restore();
    return true;
};
