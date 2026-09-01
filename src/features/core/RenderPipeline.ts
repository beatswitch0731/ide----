
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, INTERNAL_WIDTH, INTERNAL_HEIGHT, CAMERA_ZOOM, IAIDO_CHARGE_FRAMES, MAP_PALETTES } from '@/constants';
import {
    Vector2, TileType, Entity, CharacterClass, GameState, WeatherType, FloatingText, ItemType, MapType,
    Upgrade, Decoration, DecorationType, ShrineType, BossType, PropType, BuildingType, ElementalType,
    BossTriggerState, GameMode
} from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { GameAssets } from '@/hooks/useAssetLoader';
import { LandingState, DepartureState } from '@/src/features/ascension/AscensionLogic';
import { BossManagerState } from '@/src/features/bosses/core/BossManager';

// Renderers
import * as RenderSystem from '@/systems/renderSystem';
import { drawDetailedTree } from '@/src/features/environment/TreeRenderer';
import { renderNewEnemy } from '@/src/features/enemies/EnemyRenderer';
import { drawTileDetail } from '@/src/features/environment/TileRenderer';
import { drawDragonPlatform } from '@/src/features/environment/DragonRenderer';
import { renderCampfire } from '@/src/features/props/CampfireRenderer';
import { drawDock } from '@/src/features/props/DockRenderer';
import { renderBossIntro } from '@/src/features/bosses/core/BossManager';


import { renderLanding } from '@/src/features/ascension/AscensionRenderer';
import { renderMageWanfuUltimate } from '@/src/features/characters/mage/MageVfxRenderer';
import { renderMageElementFormation } from '@/src/features/characters/mage/MageElementFormationRenderer';
import { renderMageTaijiDomainPhysical } from '@/src/features/characters/mage/MageS4BranchVfxRenderer';
import { renderMageUpgradeEntities } from '@/src/features/characters/mage/MageUpgradeVfxRenderer';
import { renderLevelAltar, renderBossAltar } from '@/src/features/props/AltarRenderer';
import { drawEastSea } from '@/src/features/environment/WaterRenderer';
import { drawGridBackground } from '@/src/features/debug/GridRenderer';
import { renderHeavenlySword, renderSpiritBlades, renderInkLandscape } from '@/src/features/characters/swordsman/SwordsmanSkillRenderer';
import { renderSmokeSprite } from '@/src/features/projectiles/ProjectilesRenderer';
import {
    renderStarfallGroundLandmarks,
    tryRenderStarfallObjectLandmark,
} from '@/src/features/maps/starfall-valley/StarfallLandmarkRenderer';
import { renderStarfallFoundation } from '@/src/features/maps/starfall-valley/StarfallFoundationRenderer';
import { tryRenderStarfallTree } from '@/src/features/maps/starfall-valley/StarfallTreeRenderer';
import { shouldSkipStarfallProceduralTile } from '@/src/features/maps/starfall-valley/chunks';
import { renderStarfallCliffEdges } from '@/src/features/maps/starfall-valley/StarfallCliffRenderer';
import { MapSceneId } from '@/src/features/maps/types';

// Local Type Definitions
export type Player = Entity;
export type Enemy = Entity;
export type Projectile = Entity;
export type Particle = Entity;
export type Item = Entity;
export type Shrine = Entity;
export type Prop = Entity;
export type Boat = Entity;
export type Palette = any; // MAP_PALETTES uses 'any' for the leaf object
export type AssetMap = GameAssets;

export interface WaterRegion { minX: number; maxX: number; minY: number; maxY: number; }
export interface WeatherParticle { x: number; y: number; speed: number; len: number; offset: number; }
export interface Ripple { x: number; y: number; r: number; maxR: number; life: number; }
export interface Puddle { x: number; y: number; w: number; h: number; }

export interface RenderState {
    time: number;
    camera: Vector2;
    stats: GameState;

    // Entities
    player: Player;
    enemies: Enemy[];
    projectiles: Projectile[];
    particles: Particle[];
    items: Item[];
    shrines: Shrine[];
    props: Prop[];
    boats: Boat[];
    portal: Entity | null;

    // Map Data
    map: TileType[][];
    mapSeeds: number[][];
    groundDecorations: (Decoration | null)[][];
    decorations: Decoration[];
    waterRegions: WaterRegion[];
    ripples: Ripple[];
    puddles: Puddle[];

    // Environment
    weatherParticles: WeatherParticle[];
    floatingTexts: FloatingText[];

    // Config/Context
    gameMode: GameMode;
    sceneId?: MapSceneId;
    characterClass: CharacterClass;
    currentPalette: Palette;
    assets: AssetMap;
    inkDomain: boolean;
    isDragonStage: boolean;

    // Dynamic State
    ascensionTimer: number;
    departureState: DepartureState;
    landingState: LandingState;
    bossState: BossManagerState;
    shatterProgress: number;
    flashIntensity: number;
    shakeX: number;
    shakeY: number;
}

export class RenderPipeline {
    static renderFrame(ctx: CanvasRenderingContext2D, state: RenderState) {
        const {
            time, camera, stats, map, mapSeeds, groundDecorations, player, enemies,
            projectiles, particles, items, shrines, props, boats, decorations,
            ripples, puddles, waterRegions, weatherParticles, floatingTexts,
            assets, characterClass, gameMode, sceneId, currentPalette, inkDomain, isDragonStage,
            ascensionTimer, departureState, landingState, bossState, shatterProgress,
            flashIntensity, shakeX, shakeY, portal
        } = state;

        // Camera Logic Reuse (Calculation of View)
        const dynamicZoom = isDragonStage ? CAMERA_ZOOM : CAMERA_ZOOM;
        const zoomViewW = INTERNAL_WIDTH / dynamicZoom;
        const zoomViewH = INTERNAL_HEIGHT / dynamicZoom;
        // Scene id is authoritative. The guarded fallback prevents a transient
        // scene-ref miss from exposing legacy brown GRASSLAND mountain fills
        // during Rogue rendering.
        const isStarfallValley =
            sceneId === MapSceneId.STARFALL_VALLEY ||
            (
                sceneId === undefined &&
                gameMode === GameMode.ROGUE &&
                stats.currentMapType === MapType.GRASSLAND
            );

        ctx.fillStyle = currentPalette.BG;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        // --- START WORLD RENDER ---

        // 1. INK DOMAIN OVERLAY
        if (inkDomain) {
            RenderSystem.drawInkDomain(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, time);
        }

        if (stats.currentMapType === MapType.ICE_WORLD && stats.weather === WeatherType.NEON_NIGHT) {
            RenderSystem.drawAurora(ctx, time);
        }

        ctx.save();
        ctx.scale(dynamicZoom, dynamicZoom);
        ctx.translate(-camera.x + shakeX / dynamicZoom, -camera.y + shakeY / dynamicZoom);

        const startCol = Math.floor(camera.x / TILE_SIZE);
        const endCol = startCol + Math.ceil(zoomViewW / TILE_SIZE) + 2;
        const startRow = Math.floor(camera.y / TILE_SIZE);
        const endRow = startRow + Math.ceil(zoomViewH / TILE_SIZE) + 2;

        if (gameMode === GameMode.TRAINING) {
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            drawGridBackground(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, camera, time);
            ctx.restore();
        } else if (stats.currentMapType === MapType.DRAGON_PLATFORM) {
            const ASCENSION_DURATION = 300;
            const ascensionProgress = Math.min(1.0, ascensionTimer / ASCENSION_DURATION);
            drawDragonPlatform(ctx, time, ascensionProgress);

            if (Math.hypot(player.pos.x - 2016, player.pos.y - 2016) < 100) {
                const pct = Math.floor((ascensionTimer / ASCENSION_DURATION) * 100);
                const isCharging = ascensionTimer > 0;

                ctx.save();
                ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
                ctx.beginPath();
                ctx.roundRect(2016 - 70, 2016 - 105, 140, 35, 5);
                ctx.fill();

                ctx.fillStyle = isCharging ? "#fbbf24" : "#ffffff";
                ctx.font = "bold 16px sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";

                if (isCharging) {
                    ctx.fillText(`飞升 ${Math.min(99, pct)}%`, 2016, 2016 - 88);
                } else {
                    ctx.fillText("按住 [F] 飞升", 2016, 2016 - 88);
                }
                ctx.restore();
            }
        } else {
            // STANDARD RENDER
            const camMinX = camera.x - 100;
            const camMaxX = camera.x + INTERNAL_WIDTH + 100;
            const camMinY = camera.y - 100;
            const camMaxY = camera.y + INTERNAL_HEIGHT + 100;

            if (isStarfallValley) {
                renderStarfallFoundation(ctx, camera, zoomViewW, zoomViewH);
            }

            for (let i = 0; i < waterRegions.length; i++) {
                const region = waterRegions[i];
                if (region.maxX < camMinX || region.minX > camMaxX || region.maxY < camMinY || region.minY > camMaxY) continue;

                const regionW = region.maxX - region.minX;
                const regionH = region.maxY - region.minY;
                if (regionW > 10000 || regionH > 10000) continue;

                drawEastSea(ctx, region.minX, region.minY, regionW, regionH, time, stats.weather);
            }

            // Ground Tiles
            for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                    const tile = map[y][x];
                    if (tile === TileType.WATER) continue;
                    if (isStarfallValley && shouldSkipStarfallProceduralTile(x, y, tile)) continue;
                    const seed = mapSeeds[y][x];
                    const decoration = groundDecorations[y][x];

                    let northSeed = undefined;
                    if (y > 0 && map[y - 1][x] === TileType.MOUNTAIN && tile !== TileType.MOUNTAIN) {
                        northSeed = mapSeeds[y - 1][x];
                    }

                    // [PERF] Use TileCache for static tiles
                    drawTileDetail(ctx, x, y, tile, seed, decoration, currentPalette, time, puddles, stats.weather, true, undefined, assets, false, northSeed);
                }
            }
        }

        // Decor Render (Layer 2)
        if (gameMode !== GameMode.TRAINING) {
            for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                    const tile = map[y][x];
                    if (tile === TileType.WATER) continue;
                    if (isStarfallValley && shouldSkipStarfallProceduralTile(x, y, tile)) continue;
                    const seed = mapSeeds[y][x];
                    const decoration = groundDecorations[y][x];
                    RenderSystem.drawTileDetail(ctx, x, y, tile, seed, decoration, currentPalette, time, puddles, stats.weather, false, undefined, assets, true);
                }
            }
        }

        if (isStarfallValley) {
            renderStarfallCliffEdges(ctx, map, startCol, endCol, startRow, endRow);
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
        ripples.forEach(r => { ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); });
        renderStarfallGroundLandmarks(ctx, props);

        // [FIX] Background Projectiles (e.g. S1 Gathering to avoid occlusion)
        const bgProjectiles = projectiles.filter(p => p.projectileType === 'S1_GATHERING');
        if (bgProjectiles.length > 0) {
            RenderSystem.batchRenderProjectiles(ctx, bgProjectiles, time, camera, assets);
        }

        // Sprite Render List
        const viewBuffer = 150 / dynamicZoom;
        const minX = camera.x - viewBuffer;
        const maxX = camera.x + zoomViewW + viewBuffer;
        const minY = camera.y - viewBuffer;
        const maxY = camera.y + zoomViewH + viewBuffer;

        const renderList: Entity[] = [player];
        if (portal) renderList.push(portal);

        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            if (e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < decorations.length; i++) {
            const e = decorations[i] as any;
            if (e.pos && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < items.length; i++) {
            const e = items[i];
            if (e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < shrines.length; i++) {
            const e = shrines[i];
            if (!e.shrineUsed && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < props.length; i++) {
            const e = props[i];
            if (e.propActive && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < boats.length; i++) {
            const e = boats[i];
            if (e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY) renderList.push(e);
        }
        for (let i = 0; i < particles.length; i++) {
            if (particles[i].type === 'player') renderList.push(particles[i]);
        }

        const groundParticles = particles.filter(p =>
            (p.particleType === 'SCORCH' || p.particleType === 'CRATER') &&
            p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY
        );
        if (groundParticles.length > 0) {
            RenderSystem.batchRenderParticles(ctx, groundParticles, time);
        }

        if (characterClass === CharacterClass.MAGE) {
            RenderSystem.renderMageLiangyiTargetPreview(ctx, player, time);
            RenderSystem.renderMageWanfuTargetPreview(ctx, player, time);
        }

        // S4 is a layered world object: the altar and rear bodies belong under
        // actors, while the near talismans/incense are composited afterward.
        const s4Arrays = projectiles.filter(p => p.projectileType === 'TAOIST_S4_ARRAY');
        const s4RenderNowMs = Date.now();
        s4Arrays.forEach(p => renderMageWanfuUltimate(ctx, p, s4RenderNowMs, 'ground'));

        // Persistent formation floors belong below actors. Rendering S3/P4 in
        // the generic projectile pass put tall elemental pixels and the branch
        // rotor over the caster, which broke the 2.5D layer order around the
        // restored orbiting upgrade objects.
        projectiles.forEach((projectile) => {
            if (projectile.projectileType === 'MAGE_ELEMENT_FORMATION') {
                renderMageElementFormation(ctx, projectile, time);
            } else if (projectile.projectileType === 'TAIJI_DOMAIN') {
                renderMageTaijiDomainPhysical(ctx, projectile);
            }
        });

        renderList.sort((a, b) => {
            // [FIX] Z-Fighting Stability
            // If Y is very close (within 5px), use deterministic ID sorting to prevent flickering.
            // Also prioritize Player slightly to prevent Boss masking player in combat.
            const diff = (a.sortY ?? a.pos.y) - (b.sortY ?? b.pos.y);
            if (Math.abs(diff) < 5.0) {
                // Secondary: Player Priority? No, ID is safer.
                // Actually, let's keep Player ON TOP if tied, for gameplay clarity.
                if (a.type === 'player') return 1;
                if (b.type === 'player') return -1;
                return a.id.localeCompare(b.id);
            }
            return diff;
        });

        renderList.forEach(e => {
            const visualElevation = e.visualElevation ?? 0;
            if (visualElevation !== 0) {
                ctx.save();
                ctx.translate(0, -visualElevation);
            }

            if (e.type === 'player' && isDragonStage) {
                ctx.save();
                ctx.translate(e.pos.x, e.pos.y);
                ctx.scale(0.85, 0.85);
                ctx.translate(-e.pos.x, -e.pos.y);
            }

            if (e.type === 'enemy' && (e.talismanStacks || 0) > 0) {
                RenderSystem.renderMageTalismanStackMarks(ctx, e, time, 'behind');
            }

            if (tryRenderStarfallObjectLandmark(ctx, e, time, player)) {
                // Scene-specific layered landmark already rendered.
            }
            else if (e.type === 'tree' && isStarfallValley && tryRenderStarfallTree(ctx, e, time)) {
                // Scene-specific tree art uses a rooted anchor and authored scale.
            }
            else if (e.type === 'tree') drawDetailedTree(ctx, e, currentPalette, time, stats.currentMapType, assets);
            else if (e.type === 'shrine') RenderSystem.drawShrine(ctx, e, time);
            else if (e.type === 'player') {
                // [V5] Global Skill Renders (e.g. Heavenly Sword)
                renderHeavenlySword(ctx, e, time);
                renderInkLandscape(ctx, e, time); // [S4] Ink Landscape

                if (inkDomain) {
                    const p = e as Player;
                    if ((p.dashTimer && p.dashTimer > 0) || p.omnislash?.active) {
                        RenderSystem.drawVoidDash(ctx, p, time);
                    } else {
                        // [V5] Ink Rider Visuals
                        if (p.swordsmanState?.skill1?.active) {
                            RenderSystem.drawInkRider(ctx, p, time);
                        }
                        RenderSystem.drawVoidPresence(ctx, p, time);
                    }
                }
                else if (
                    (e as Player).modifiers?.hasFiveElements
                    && !(e as Player).mageS4Casting
                ) {
                    const p = e as Player;
                    RenderSystem.drawFiveElementsSpirit(ctx, e, time, p.fiveElementsPhase || 0);
                    // [V5] Ink Rider Visuals
                    if (p.swordsmanState?.skill1?.active) {
                        RenderSystem.drawInkRider(ctx, p, time);
                    }
                    RenderSystem.drawPixelSprite(ctx, e, currentPalette, time, characterClass);
                } else {
                    // Default Render Logic for Player
                    if ((e as Player).swordsmanState?.skill1?.active && ((e as Player).modifiers as any)?.inkRider) {
                        RenderSystem.drawInkRider(ctx, e, time);
                    }
                    RenderSystem.drawPixelSprite(ctx, e, currentPalette, time, characterClass);
                }

                // [V5] Render Spirit Blade orbiting ammo for SAMURAI
                if (characterClass === CharacterClass.SAMURAI) {
                    renderSpiritBlades(ctx, e, projectiles, camera, dynamicZoom);
                }
            }
            else if (e.type === 'prop' && (e.subtype === DecorationType.LANTERN_POLE || e.subtype === DecorationType.CAMPFIRE_SAFE)) {
                renderCampfire({ ctx, time, camera: { x: 0, y: 0 }, zoom: 1 }, e as any);
            }
            else if (e.type === 'prop' && e.subtype === DecorationType.DOCK) {
                drawDock(ctx, e.pos.x, e.pos.y);
            }
            else if (e.type === 'prop' && e.subtype === DecorationType.LEVEL_ALTAR) {
                RenderSystem.drawLevelAltar(ctx, e.pos.x, e.pos.y, time);
            }
            else if (e.type === 'prop' && e.subtype === DecorationType.RECEPTION_ALTAR) {
                RenderSystem.renderReceptionAltar({ ctx, time, camera, zoom: 1 }, e as any);
            }
            else if (e.type === 'prop' && e.subtype === DecorationType.ASCENSION_ALTAR) {
                RenderSystem.renderAscensionAltar({ ctx, time, camera, zoom: 1 }, e as any);
            }
            else if (e.subtype === DecorationType.BOSS_ALTAR ||
                e.subtype === DecorationType.TOXIC_REACTOR ||
                e.subtype === DecorationType.SHOGUN_SHRINE ||
                e.subtype === DecorationType.HELLFIRE_TOTEM ||
                e.subtype === DecorationType.GLACIAL_CORE) {
                // Active = Vulnerable
                const isVulnerable = bossState.propActivated && !bossState.bossSpawned && !bossState.introActive;
                const isBroken = bossState.bossSpawned || e.hp <= 0;
                renderBossAltar({ ctx, time, camera, zoom: 1 } as any, e as any, isVulnerable, isBroken);
            }
            else if (e.type === 'enemy' && (
                e.enemyType === 'MIST_STALKER' ||
                e.enemyType === 'THUNDER_DRUMMER' ||
                e.enemyType === 'TANK' ||
                e.enemyType === 'SHOOTER' ||
                e.enemyType === 'CHASER' ||
                e.enemyType === 'ICE_SLIME' ||
                e.enemyType === 'DUMMY'
            )) {
                renderNewEnemy(ctx, e as any);
            }
            else {
                RenderSystem.drawPixelSprite(ctx, e, currentPalette, time, characterClass);
            }

            // S4 天罡易伤是附着在敌人身上的纸符实体。放在统一实体渲染
            // 之后，保证自定义敌人、Boss 与普通敌人都使用同一计时标记。
            if (e.type === 'enemy' && (e.mageVulnerableTimer || 0) > 0) {
                RenderSystem.renderMageVulnerabilityDebuff(ctx, e, time);
            }
            if (e.type === 'enemy' && (e.talismanStacks || 0) > 0) {
                RenderSystem.renderMageTalismanStackMarks(ctx, e, time, 'front');
            }

            if (e.type === 'player' && isDragonStage) {
                ctx.restore();
            }
            if (visualElevation !== 0) {
                ctx.restore();
            }
        });

        // Cinematic Landing
        renderLanding(ctx, landingState, player, props, camera.y);

        // Projectiles
        const visibleProjectiles: Entity[] = [];
        for (let i = 0; i < projectiles.length; i++) {
            const p = projectiles[i];
            if (p.projectileType === 'S1_GATHERING') continue; // Rendered in background
            if (p.projectileType === 'TAOIST_S4_ARRAY') continue; // Custom Renderer bellow
            if (p.projectileType === 'MAGE_ELEMENT_FORMATION') continue; // Ground pass above
            if (p.projectileType === 'TAIJI_DOMAIN') continue; // Ground pass above

            if ((p.projectileType !== 'INK_DOMAIN' && p.projectileType !== 'FINALE_TRIGGER') && (p.projectileType === 'BEAM' || (p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY))) {
                visibleProjectiles.push(p);
            }
        }
        RenderSystem.batchRenderProjectiles(ctx, visibleProjectiles, time, camera, assets);

        // S4 near-side bodies and finale sit above actors without covering the
        // caster with the altar base itself.
        s4Arrays.forEach(p => renderMageWanfuUltimate(ctx, p, s4RenderNowMs, 'foreground'));

        // Particles
        const visibleParticles = particles.filter(p =>
            (p.particleType !== 'SCORCH' && p.particleType !== 'CRATER') &&
            p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY
        );

        // [V5] Split for Texture Rendering
        const smokeParticles = visibleParticles.filter(p => p.particleType === 'SMOKE_SPRITE');
        const standardParticles = visibleParticles.filter(p => p.particleType !== 'SMOKE_SPRITE');

        RenderSystem.batchRenderParticles(ctx, standardParticles, time);

        // Render Smoke Sprites (Texture)
        smokeParticles.forEach(p => {
            const anyAssets = assets as any;
            if (anyAssets.smoke1 && anyAssets.smoke1.complete) {
                renderSmokeSprite(ctx, p, anyAssets.smoke1);
            }
        });

        if (weatherParticles.length > 0) {
            ctx.fillStyle = stats.weather === WeatherType.NEON_NIGHT ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.4)';
            const windX = stats.weather === WeatherType.NEON_NIGHT ? 0.2 : -1.5;
            weatherParticles.forEach(wp => {

                if (stats.weather === WeatherType.NEON_NIGHT) {
                    const alpha = 0.5 + Math.sin(time * 0.05 + wp.offset) * 0.5;
                    ctx.globalAlpha = alpha;
                    ctx.fillRect(wp.x, wp.y, 2, 2);
                } else {
                    ctx.beginPath();
                    ctx.moveTo(wp.x, wp.y);
                    ctx.lineTo(wp.x + windX * 5, wp.y + wp.len);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1.0;
            });
        }

        // Dash Cooldown Indicator
        if (player.dashCooldownTimer && player.dashCooldownTimer > 0) {
            const w = 40; const h = 4; const pct = 1 - (player.dashCooldownTimer / 45);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(player.pos.x - w / 2, player.pos.y + 35, w, h);
            ctx.fillStyle = '#bae6fd'; ctx.fillRect(player.pos.x - w / 2, player.pos.y + 35, w * pct, h);
        }

        // Interaction Highlights
        const pTx = Math.floor(player.pos.x / TILE_SIZE);
        const pTy = Math.floor(player.pos.y / TILE_SIZE);
        for (let oy = -4; oy <= 4; oy++) {
            for (let ox = -4; ox <= 4; ox++) {
                const tx = pTx + ox; const ty = pTy + oy;
                if (tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT) {
                    const d = groundDecorations[ty][tx] as any;
                    if (d && (d.subtype === DecorationType.BUILDING || d.type === DecorationType.BOSS_ALTAR)) {
                        const dist = Math.hypot(player.pos.x - d.pos.x, player.pos.y - d.pos.y);
                        if (dist < 80) {
                            const bounce = Math.sin(time * 0.005) * 5;
                            ctx.save();
                            ctx.translate(d.pos.x, d.pos.y - 65 + bounce);
                            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
                            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, -12); ctx.lineTo(8, -12); ctx.closePath(); ctx.fill(); ctx.stroke();

                            ctx.textAlign = 'center'; ctx.font = '900 20px sans-serif';
                            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
                            ctx.strokeText("!", 0, -20); ctx.fillText("!", 0, -20);
                            ctx.restore();
                        }
                    }
                }
            }
        }

        // The near half of the Xuanshi companion orbit is composited after
        // spell foregrounds and particles; its rear half was already drawn in
        // the actor pass. This preserves a true around-the-body depth cycle.
        if (characterClass === CharacterClass.MAGE) {
            ctx.save();
            ctx.translate(Math.round(player.pos.x), Math.round(player.pos.y));
            renderMageUpgradeEntities(ctx, player, time, 'front');
            ctx.restore();
        }

        // Floating Text
        ctx.font = '900 24px "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        floatingTexts.forEach(t => {
            ctx.globalAlpha = Math.min(1.0, t.life / 20);
            ctx.fillStyle = 'black';
            ctx.fillText(t.text, t.x + 2, t.y + 2);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, t.x, t.y);
            ctx.globalAlpha = 1.0;
        });

        ctx.restore();

        // Screen Space Effects
        if (stats.currentMapType === MapType.DRAGON_PLATFORM) {
            RenderSystem.drawAtmosphere(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT);
        } else {
            if (RenderSystem.drawAtmosphericLight) {
                RenderSystem.drawAtmosphericLight(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, time, stats.weather);
            }
        }

        if (stats.bossHp > 0) {
            RenderSystem.drawCinematicOverlay(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, stats);
        }

        renderBossIntro(ctx, bossState, INTERNAL_WIDTH, INTERNAL_HEIGHT);

        if (shatterProgress > 0) {
            RenderSystem.drawScreenShatter(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, shatterProgress);
        }

        if (flashIntensity > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${flashIntensity})`;
            ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
        }

        ctx.fillStyle = currentPalette.TINT;
        ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

    }
}
