# Spec: Toxic Bio-Reactor

## ADDED Requirements

#### Scenario: Visual Appearance

- **Given** the player enters a map with the Toxic Titan boss,
- **When** the boss trigger prop spawns,
- **Then** it should render as a `TOXIC_REACTOR`: a cylindrical metal tank filled with bubbling green liquid, connected to rusted pipes and warning signs.
- **And** it should emit bubbling particle effects.

#### Scenario: Activation

- **Given** the player has killed less than 50 enemies,
- **When** the player approaches the reactor,
- **Then** it should be in a `DORMANT` state (invulnerable, grayed out text "Kill more...").
- **When** the player kills the 50th enemy,
- **Then** the reactor should transition to `ACTIVE` state (glowing neon green, text "Breach Containment!").

#### Scenario: Triggering

- **Given** the reactor is `ACTIVE`,
- **When** the player attacks the reactor and reduces its trigger HP to 0,
- **Then** it should explode with sludge particles.
- **And** the Toxic Titan boss should spawn at the location.
