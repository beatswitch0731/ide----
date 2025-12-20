# Design: Xuanmen Class Architecture

## 1. Character Concept

* **Name:** 玄门 (Xuanmen / Taoist)
* **Archetype:** Cosmic/Gravity Mage.
* **Visual Theme:** Purple (Cosmic), Gold (Talismans), Black/Ink (Gravity).
* **Playstyle:** Control the battlefield with gravity, then detonate for massive damage.

## 2. Skill Mechanics (`combatSystem.ts`)

| Slot | Name | Description | Mechanics |
|------|------|-------------|-----------|
| **S1** | **玄天·定魂咒 (Soul-Fixing Curse)** | **Dynamic Charging**. Aim to mark, release to detonate. | 1. **Hold**: Enter aiming mode (Golden Crosshair). <br> 2. **Hover**: Rapidly fire talismans at cursor target. Apply "Fix" mark. <br> 3. **Release**: Chain lightning detonates all marks (AOE Damage). |
| **S2** | **神罗天征 (Heavenly Subjugation)** | **Targeted AOE**. Gravity vortex & self-defense. | 1. **Charge**: Select target area with purple reticle. <br> 2. **Cast**: Unleash massive Purple Gravity Vortex at target (Damage + Pull). <br> 3. **Passive**: Simultaneously emit a ring shockwave from self to knock back nearby enemies. |
| **S3** | **星落虚空印 (Starfall Void Seal)** | **Crowd Control Nuke**. Rift summoning. | 1. **Summon**: Open Cosmic Rift. <br> 2. **Grasp**: 4 Astral Hands reach out and pull enemies into center. <br> 3. **Annihilation**: Rift collapses and explodes (Golden/Purple Starburst). |
| **S4** | **地爆天星 (Chibaku Tensei)** | **ULTIMATE**. Planetary Sealing. | 1. **Singularity**: Summon black hole core. Spawn Red Gravity Lines pulling ALL enemies. <br> 2. **Sealing**: Enemies trapped in forming Rock Sphere (Entity). <br> 3. **Devastation**: Sphere glows red and detonates with Mushroom Cloud effect. |

## 3. Visual Effects (`renderSystem.ts`)

### **S1: Soul-Fixing Curse**

* **Charging**: Golden aura, UI counter (Talismans).
* **Projectile**: Rectangular yellow talismans, curved trajectory.
* **Mark**: Glowing "定" (Fix) character on enemy head.
* **Detonation**: Golden Chain Lightning connecting all marked enemies.

### **S2: Heavenly Subjugation**

* **Indicator**: Purple circular reticle.
* **Attack**: Spiral Purple Energy Vortex with flying debris.
* **Defense**: Annular (Ring) Shockwave expanding from player.

### **S3: Starfall Void Seal**

* **Rift**: Vertical oval portal (Purple/Gold Nebula) with runes.
* **Hands**: Translucent Purple/Blue giant hands reaching from screen edges.
* **Explosion**: Massive "Starburst" shockwave (Gold/White center).

### **S4: Chibaku Tensei**

* **Phase 1 (Gravity)**: Red radial lines converging to center. Dark core with "Event Horizon" glow.
* **Phase 2 (Planet)**: Massive rocky sphere with glowing red ancient runes.
* **Phase 3 (Explosion)**: Pixel-art Mushroom Cloud (Red/Black) + Debris scattering.

## 4. Upgrades System (`constants.ts`)

### General Pool (`MAGE_UPGRADES`)

1. **Talisman Overflow:** S1 Counter +2.
2. **Gravity Expansion:** S2 Vortex size +30%.
3. **Astral Grasp:** S3 Hands pull speed +50%.

### Evolutions (`MAGE_EVOLUTIONS`) - Legendary

1. **Star Shatterer (碎星):** Chibaku Tensei explosion leaves permanent "Scorched Earth" (DoT zone).
2. **Talisman Storm (符箓风暴):** S1 Talismans behave like "Funnel" drones when not aiming.
3. **Event Horizon (视界):** S2 Vortex creates a secondary "Black Hole" that persists for 3s.
