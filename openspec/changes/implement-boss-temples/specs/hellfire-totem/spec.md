# Spec: Hellfire Totem

## ADDED Requirements

#### Scenario: Visual Appearance

- **Given** the player enters a map with the Devil Boy boss,
- **When** the boss trigger spawns,
- **Then** it should render as a `HELLFIRE_TOTEM`: an obsidian pillar erupting with lava, adorned with skulls and chains.

#### Scenario: Interaction Mechanic

- **Given** the totem is `ACTIVE` (50+ kills),
- **And** the player has sufficient HP (>20%),
- **When** the player presses the interact key 'E',
- **Then** the player instantly loses 20% of their Max HP as a "Blood Sacrifice".
- **And** the Devil Boy boss is summoned immediately with a fire explosion effect.
