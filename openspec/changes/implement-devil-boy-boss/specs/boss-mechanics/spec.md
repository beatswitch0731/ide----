# Specification: Elite Boss Devil Boy

## ADDED Requirements

### Boss Entity Definition

The game engine MUST support a new elite boss entity "Devil Boy" to enhance gameplay variety and provide a challenging late-game encounter.

#### Scenario: Spawning the Devil Boy

Given the wave management system triggers an elite encounter
When the entity type `DEVIL_BOY` is requested
Then a boss entity with high HP and specific assets should be spawned at the designated coordinates.

### Composite Rendering Model

The visual system MUST support "Composite Models" where separate parts (wings, weapons) are rendered with independent animation offsets relative to the base body.

#### Scenario: Wing Flapping Animation

Given the Devil Boy boss is rendered on screen
Then its wings should execute a rhythmic vertical oscillation
And this animation should persist regardless of whether the boss is moving or attacking.

### Inferno Surge Skill

The boss MUST possess a high-speed dash ability "Inferno Surge" that combines movement with trailing visual effects.

#### Scenario: Executing Inferno Surge

Given the boss AI decides to use the dash ability
When the dash is performed
Then the boss should move at 3x base speed
And a trail of light and scorched Earth decals should be left in its wake.

### Hellfire Rain Skill

The boss MUST be able to summon projectiles from the sky that impact around the player with area-of-effect damage.

#### Scenario: Summoning Hellfire Rain

Given the boss is in a stationary state
When it summons the Hellfire tridents
Then 3-5 circular warning markers should appear under the player
And following a 1s delay, tridents should impact those markers with fire pillar VFX.

### Void Shriek Skill

The boss MUST possess a defensive AOE ability "Void Shriek" that repels nearby entities.

#### Scenario: Releasing Void Shriek

Given the boss is surrounded by the player or enemies
When it unleashes the shriek
Then all nearby entities should be pushed back with significant force
And a red circular shockwave/ripple VFX should pulsate from the boss's center.
