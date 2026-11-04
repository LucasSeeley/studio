# Henderson — 2D test v2

Goal: prove the 2D bar (drawn art, natural motion, real shots) before building the app.

## Shots
| # | Lines | Shot | Action |
|---|-------|------|--------|
| 1 | Ryze: "Where the hell's Henderson?" | Wide, both by Knack bunker, big rock far right | Ryze scans the horizon, rifle on shoulder |
| 2 | Pip: "Found him, Sarge!" | Med on Pip, 3/4 | Pip jogs in, thumbs back at the rock |
| 3 | Ryze: "Doin' what?" | Close on Ryze, 3/4 | Head tilt, slow turn to Pip |
| 4 | Pip: "...Decomposing, mostly." | Close on Pip | Thinks (head tilt, finger to helmet), shrugs |
| 5 | (beat) | Wide, rock in background, flies over it | Hold 1s. Nobody moves. |
| 6 | Ryze: "owed me forty bucks" | Over-shoulder from Pip onto Ryze | Rifle butt drops to the dirt, he leans on it |
| 7 | Pip: "He had eleven." | Med two-shot | Pip holds out crumpled bills |
| 8 | Ryze: "liar AND a cheapskate" | Close on Ryze | Snatches the bills, pockets them |
| 9 | Pip: "say a few words?" | Med on Pip | Helmet lowered, hands clasped |
| 10 | Ryze: "go get his boots." | Wide from behind the rock | Ryze removes helmet-tip salute, then points. Pip trots off. Cut to black |

## Motion
- Body acting from real mocap clips (idle weight shifts, shrug, point, lean, head tilts), retargeted to the 2D rig. Springs only for follow-through (antenna, pouches).
- Head bobs follow voice loudness (already working).
- Every shot pre-checked as stills before the full render.

## Art (ChatGPT, prompts below)
1. Character sheet: front, 3/4, side for Ryze and Pip.
2. Rig parts per character per view, on flat background: helmet, chest, pelvis, upper/lower arm, gloved hand (open, fist, point), thigh, shin, boot, backpack.
3. Props: rifle, crumpled bills.
4. Backgrounds: wide desert valley with Knack bunker, big rock, broken tank (fixed landmarks); reverse angle from behind the rock.

### Prompt: character sheet
Character design turnaround sheet for an adult animated comedy series. Two original armored soldiers (inspired by sci-fi power-armor super-soldiers but NOT any existing franchise), same height, each in front view, 3/4 view and exact side profile facing right, neutral standing pose, arms relaxed. Heroic chunky proportions: broad armored shoulders with big pauldrons, thick layered chest plate, armored forearms and shins, heavy boots, compact torso, full helmet with a large wraparound dark visor (no face ever visible). Detailed armor: panel lines, vents, bolts, scuffs, worn paint edges, small faction chevron on the shoulder. "Ryze": weathered burnt-orange armor, gunmetal undersuit, short crest ridge on top of helmet, grizzled veteran. "Pip": golden-yellow armor, gunmetal undersuit, rounder helmet with a thin antenna, slightly softer silhouette. Style: high-end 2D animation, clean bold ink linework, crisp cel shading with 2-3 tones, warm rim light. Flat plain light-gray background, no text, no logos.

### Prompt: rig parts (one per character, after the sheet)
Using the exact design of [Ryze/Pip] from the previous image, draw a cut-out animation parts sheet, side view facing right: helmet, chest+pauldron, pelvis, upper arm, forearm, gloved hand open, fist, pointing hand, thigh, shin with knee pad, boot, backpack. Every part separated with generous space, no overlap, joints drawn as rounded overlapping ends. Same linework and cel shading. Flat plain light-gray background, no text.
