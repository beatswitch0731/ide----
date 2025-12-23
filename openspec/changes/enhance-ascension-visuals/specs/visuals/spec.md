# Spec: Ascension Visuals

## ADDED Requirements

#### Requirement: Dynamic Platform Rotation

The Taiji platform MUST rotate at a base speed when idle, and accelerate exponentially (up to 10x base speed) when the player is charging ascension.

- **Scenario**: Player stands on platform (Idle). Platform spins at `0.0003` speed.
- **Scenario**: Player holds [F]. Platform angular velocity increases over 2 seconds.

#### Requirement: Ascension Atmosphere

The visual sequence MUST include rising light elements and gathering energy.

- **Scenario**: As charge reaches 50%, vertical light beams appear around the platform.
- **Scenario**: As charge approaches 100%, particle density increases, creating a "Swirl" effect.
- **Scenario**: Upon completion, a flash effect occurs.
