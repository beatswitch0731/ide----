# Audio System Enhancements

## ADDED Requirements

### Procedural Sound Synthesis

The `AudioManager` MUST support generating complex sounds procedurally using the Web Audio API to avoid external asset dependencies and allow for dynamic tuning.

#### Scenario: Synthesizing a Sound

Given the game is running
When `AudioManager.playSynthesizedSound` is called with params `{ type: 'sine', freq: 440, ... }`
Then an oscillator should be created and connected to the SFX gain node
And the sound should play with the specified envelope
And the resources (oscillator, gain) should be cleaned up after the duration.

### Xuanmen Skill Audio

The `AudioManager` MUST provide specific methods for playing the phased audio effects of Xuanmen skills (S1-S4).

#### Scenario: Skill 1 Charge

Given the player is charging Skill 1
When `playXuanmenS1Charge` is called
Then a looping, ethereal "fluttering" sound should play
And it should stop when the charge ends.

#### Scenario: Skill 3 Impact

Given the Void Rift is collapsing
When `playXuanmenS3Collapse` is called
Then a deep, non-piercing "gong-like" impact sound should play
And it should harmonize with the D Minor BGM scale.
