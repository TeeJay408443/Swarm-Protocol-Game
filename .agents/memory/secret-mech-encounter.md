---
name: Secret coordinated mech encounter
description: Scope and inspiration of the dev-panel-only Exo Mechs encounter.
---

The user requested a developer-panel-only boss inspired by the Terraria Calamity Exo Mechs encounter, using https://www.youtube.com/watch?v=7ofxyz-0gL4 as the reference.

**Why:** This is an optional developer encounter, not a new normal-progression boss or area.

**How to apply:** Keep the coordinated mech encounter available only through the existing authorized dev controls. Do not add its members to normal waves, unlock requirements, the boss-drop journal, or crafting rewards unless the user explicitly asks.

When extending the encounter, use the Calamity wiki's documented mech roles and signature attack names as a cross-check if the linked video cannot be inspected. Keep the game's sprites and sound effects original and procedural; do not copy video assets or recordings.

**Why:** Role-specific silhouettes and weapon identities make the reference recognizable while keeping the game's media original.

**How to apply:** Check https://calamitymod.wiki.gg/wiki/Exo_Mechs for the four mechs' documented roles, then implement original visuals, warning patterns, and synthesized audio.

For Ares's circular spinning laser attack, time original synthesized cues to the wiki's `AresCircleLaserStart.wav`, `AresCircleLaserLoop.wav`, and `AresCircleLaserEnd.wav` names; do not embed those downloaded files.

**Why:** The user wants the sound cues to match the reference encounter, while source-site media must remain unbundled.

**How to apply:** Keep the source cue names and start/loop/end timing recognizable, but generate the actual browser audio with the project's Web Audio synthesis.

The Ares circle laser should use uninterrupted full-length spokes, rotate slowly enough to dodge, and keep its dense particles uncapped.

**Why:** The user explicitly requested continuous beams, slower rotation, and no particle cap for this attack.

**How to apply:** Preserve those visual and timing constraints when adjusting the Ares entrance rotor; keep safe lanes between the spokes.
