# Active Context

## 🎯 Current Focus

- **Goal**: Fix the "black screen" issue in the Gacha animation (`UpgradeModal.tsx`).
- **Status**: applied `mix-blend-mode: screen` to the video element to filter out the black background. Restored the full UI after a sanity check.

## 🧱 Architecture Decisions

- **Rendering**: 3-Layer System
  1. **Static Background**: `opacity-0` -> `opacity-100` (Always present, base layer).
  2. **Video Layer**: `mix-blend-screen` (Only visible during animation, filters black pixels).
  3. **UI Layer**: Cards and Text (Appears after animation).
- **State Management**: Using `video.currentTime` and `onEnded` to drive phase transitions ('DRAWING' -> 'REVEAL').
- **Autoplay Handling**: Robust `Promise`-based play attempt with muted fallback.

## 📝 Key Constants

- **Assets**:
  - Video: `/aaapick/picking.mp4`
  - Static BG: `/aaapick/static.png`
- **Timing**:
  - Phase Switch: `video.currentTime > 2.5s`
  - Timeout Fallback: `3500ms`

## 🚧 Next Steps

- [ ] User to verify if `mix-blend-mode: screen` resolves the black screen issue.
- [ ] If issue persists, investigate video encoding (H.264 vs H.265) or hardware acceleration.
- [ ] Fine-tune animation timing if needed.
