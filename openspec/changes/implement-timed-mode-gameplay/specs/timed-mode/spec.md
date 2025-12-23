# Specification: Timed Mode Gameplay

## ADDED Requirements

### Game Mode Selection

The game MUST provide a mechanism for players to distinctively choose between "Endless" and "Timed" modes from the Main Menu, ensuring clear user feedback.

#### Scenario: Selecting Timed Mode

Given the player is on the Main Menu
When they click the "Rogue" (战) stamp
Then a sub-menu should appear offering "Endless" (无尽) and "Timed" (限时)
And selecting "Timed" starts the game in `GameMode.TIMED`.

### Wave Structure

The game logic MUST support a defined wave progression system that updates enemy stats (HP, Damage) and spawn rules based on the elapsed game time, independently of the player's level.

#### Scenario: Wave Progression

Given the game is in `TIMED` mode
When the game timer reaches 3:00, 6:00, 9:00, 12:00
Then the Wave Counter should increment
And enemy stats (HP/Damage) should increase according to the scaling formula.

#### Scenario: Wave 6 Boss

Given the game time reaches 15:00 (Wave 6)
Then a "Toxic Titan" boss should spawn
And the BGM should potentially shift to a boss theme (if supported).

#### Scenario: Wave 7 Finale

Given the game time reaches 18:00 (Wave 7)
Then **TWO** "Toxic Titan" bosses should spawn simultaneously
And enemy density should maximize.

### Victory Condition

The game MUST recognize a specific time limit as a victory condition, ending the session gracefully and awarding victory status.

#### Scenario: Surviving the limit

Given the player is alive
When the game timer reaches 20:00
Then the game should end with a "Victory" state
And a summary screen should appear.

## MODIFIED Requirements

### UI Display

The in-game UI MUST adapt its display to the current game mode, showing relevant progress indicators (countdown vs count-up).

#### Scenario: Timer Display

In `TIMED` mode, the top bar clock should ideally count down from 20:00 (or visually indicate the limit).
In `ENDLESS` mode, it counts up indefinitely.

### Performance

The game engine MUST maintain frame stability during high-intensity waves by optimizing entity management.

#### Scenario: High Density

Given Wave 5 (High Density) is active
The game frame rate should remain stable (>30 FPS minimum, target 60)
By utilizing object pooling or optimized update loops.
