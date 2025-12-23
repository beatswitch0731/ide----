# Devil Boy (火焰恶童) - Boss Design

## Overview

**Codename**: `DEVIL_BOY`
**Type**: High-Mobility / Agile / Fire
**Visuals**: A muscular, small-stature red demon with large bat wings and a glowing fire core. Wields a "Hellfire Blade" (or Bone Trident).

## Visual Reference (v3.5 Final Spec)

**Reference**: Pixel Art (Image 1 & 3).
**Goal**: Authentic recreation of the "Red Demon" sprite using 2.5D vector shapes.

### 1. Palette (Exact Match)

- **Skin**: Deep Scarlet.
  - Shadow: `#7f0000`
  - Base: `#cc0000`
  - Highlight: `#ff4444`
- **Horns/Claws**: Dark Grey/Black (`#1a1a1a`).
- **Eyes**: Piercing Yellow (`#ffff00`).
- **Weapon**: **Bone Trident** (White/Ivory `#e5e5e5` with Dark Grey grip).

### 2. Anatomy (Continuous Mesh)

- **Torso Integrity**: DO NOT use separated spheres. Use `ctx.bezierCurveTo` to draw a continuous muscular upper body (Trapezoids + Pectorals flowing into Abdomen).
- **Legs**: Squat/Crouched stance (Digitigrade-like). Thighs flow into calves.
- **Wings**: **Dual Wings**. Originating from scapula. Large span.
  - Membrane: Dark Red (`#550000`).
  - Bones: Red (`#990000`).

### 3. Equipment

- **Weapon**: **Bone Trident** (Short handle, 3 white prongs). Held in **Left Hand** (or Right depending on flip).
- **Shield**: (Optional based on Sprite) Sprite has a shield in some frames? We will focus on Trident first.

### 4. Technical Implementation

- **Gradient Mapping**: Use `RadialGradient` offset towards top-left to simulate light source.
- **Outline**: Subtle dark stroke (`rgba(0,0,0,0.5)`) to define muscle boundaries without breaking continuity.

## Phases

### Phase 1: Grounded

- Moves quickly on the ground.
- Uses Sword Swings and Dashes.

### Phase 2: Ascended (50% HP)

- **Visual**: Wings fully unfurl and flap rapidly. Hovers above ground (`z-index` / shadow offset).
- **Buff**: Speed +30%, Evasion (Flight).
- **Skill**: **Meteor Dive**.

## Skills

### 1. Inferno Dash (Rapid repositioning)

- **Trigger**: Distance > 200px.
- **Action**: Dashes towards player, leaving a trail of `BURNING_GROUND` particles.
- **Damage**: Contact damage + Burn.

### 2. Hellfire Slash (Melee)

- **Trigger**: Melee range.
- **Action**: 3-Hit Combo.
    1. Horizontal Slash.
    2. Upward Slash.
    3. **Blade Wave** (sends a projectile).

### 3. Meteor Dive (Phase 2 Only)

- **Trigger**: Every 8 seconds.
- **Action**:
    1. **Fly Up**: Disappears off-screen (Scale up/Fade out).
    2. **Target**: Red warning circle follows player.
    3. **Impact**: Crashes down, creating a **Ring of Fire**.

### 4. Hellfire Totems (Map Control)

- **Trigger**: HP 75% and 25%.
- **Action**: Spawns 3 `HELLFIRE_TOTEM` props.
- **Effect**: Totems periodically shoot fireballs at player. Must be destroyed.

## File Structure

- `systems/bosses/DevilBoy.ts`: Contains `drawDevilBoy` and `updateDevilBoy`.
- `data/bosses/devil_boy.json`: Config (HP, Speed, Cooldowns).
