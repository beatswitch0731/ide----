# Spec: Mechanics

## MODIFIED Requirements

### Requirement: Character Class System

The Mage class SHALL be replaced by the Xuanmen (Taoist) class.

#### Scenario: Character Selection

- **WHEN** user selects the third character slot
- **THEN** the name "Xuanmen" and Taoist description are displayed

## ADDED Requirements

### Requirement: Xuanmen Skills

The Xuanmen class SHALL have 4 unique skills: Spirit Talisman, Heavenly Repulsion, Universal Pull, and Chibaku Tensei.

#### Scenario: Spirit Talisman (Skill 1)

- **WHEN** player presses Skill 1 key
- **THEN** a tracking talisman is fired at the nearest enemy

#### Scenario: Chibaku Tensei (Ultimate)

- **WHEN** player casts Skill 4
- **THEN** enemies are pulled to a central point, sealed in rocks, and exploded

### Requirement: Xuanmen Upgrades

The Xuanmen class SHALL have a unique pool of upgrades including Talisman Multiplier and Star Shatterer.

#### Scenario: Upgrade Pool

- **WHEN** a Xuanmen character levels up
- **THEN** Taoist-themed upgrades appear in the selection
