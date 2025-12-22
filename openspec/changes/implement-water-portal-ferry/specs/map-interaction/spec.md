## ADDED Requirements

### Requirement: Water Portal Transition

The system SHALL spawn a distinctive Water Portal upon Boss defeat, which allows travel to the Snow Map.

#### Scenario: Portal prevents entry without Realm Ferry

- **WHEN** user interacts with Water Portal
- **AND** user is NOT on the Realm Ferry (Ghost Ship)
- **THEN** key interaction fails or shows "Only the Ghost Ship can enter" message

#### Scenario: Portal allows entry with Realm Ferry

- **WHEN** user interacts with Water Portal
- **AND** user IS on the Realm Ferry (Ghost Ship)
- **THEN** system transitions to `ICE_WORLD` (Snow Map)
- **AND** plays "traversing worlds" animation
