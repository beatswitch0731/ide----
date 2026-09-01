import { Entity } from '@/types';

type StarfallTreeVariant = 'YOUNG' | 'MEDIUM' | 'CHERRY';

const TREE_ASSETS: Record<StarfallTreeVariant, string> = {
    YOUNG: '/assets/art/sunny-paper/props/starfall-pines/young/processed-v2/clean.png',
    MEDIUM: '/assets/art/sunny-paper/props/starfall-pines/medium/processed-v2/clean.png',
    CHERRY: '/assets/mapplants/CherryBlossom1_processed.png',
};

const TARGET_HEIGHT: Record<StarfallTreeVariant, number> = {
    YOUNG: 142,
    MEDIUM: 172,
    CHERRY: 176,
};

const images = new Map<StarfallTreeVariant, HTMLImageElement>();

const getImage = (variant: StarfallTreeVariant): HTMLImageElement | null => {
    if (typeof Image === 'undefined') return null;
    const existing = images.get(variant);
    if (existing) return existing;
    const image = new Image();
    image.src = TREE_ASSETS[variant];
    images.set(variant, image);
    return image;
};

const getVariant = (entity: Entity): StarfallTreeVariant => {
    if (
        entity.customState === 'STARFALL_CHERRY' ||
        entity.customState === 'STARFALL_PINE_ANCIENT'
    ) return 'CHERRY';
    if (entity.customState === 'STARFALL_PINE_YOUNG') return 'YOUNG';
    return 'MEDIUM';
};

export const tryRenderStarfallTree = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
): boolean => {
    if (!entity.id.startsWith('starfall_tree_')) return false;

    const variant = getVariant(entity);
    const image = getImage(variant);
    if (!image || !image.complete || image.naturalWidth === 0) return true;

    const entityScale = Math.max(0.88, Math.min(1.08, entity.scale ?? 1));
    const height = TARGET_HEIGHT[variant] * entityScale;
    const width = height * (image.naturalWidth / image.naturalHeight);
    const seed = entity.pos.x * 0.017 + entity.pos.y * 0.031;
    const flip = Math.sin(seed * 2.71) > 0;
    const sway = variant === 'CHERRY'
        ? Math.sin(time * 0.0014 + seed) * 0.002
        : Math.sin(time * 0.0018 + seed) * 0.004;

    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);

    // Contact shadow is a tight root shadow, never a detached floating oval.
    ctx.fillStyle = 'rgba(38, 58, 35, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 1, width * 0.15, Math.max(3, height * 0.025), 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotate around the root anchor so the trunk never leaves the ground.
    ctx.rotate(sway);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, -width / 2, -height * 0.94, width, height);
    ctx.restore();
    return true;
};
