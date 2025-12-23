# Spec: Cursed Shogun Shrine

## ADDED Requirements

#### Scenario: Visual Appearance

- **Given** the player enters a map with the Rotting Shogun boss,
- **When** the boss trigger spawns,
- **Then** it should render as a `SHOGUN_SHRINE`: a dilapidated Torii gate draped in tattered spirit seals (Ofuda) and surrounded by ghostly blue fire.

#### Scenario: Interaction Mechanic

- **Given** the shrine is `ACTIVE` (50+ kills),
- **When** the player holds the interact key 'E' near the shrine,
- **Then** a progress bar should appear ("Channeling...").
- **And** if the player completes the channel (e.g., 2 seconds), the Shogun is summoned.
- **And** moving or taking damage should interrupt the channel.
