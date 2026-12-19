# Hostile Terms – Writing Style Instructions

Lucas's standing rules for every Hostile Terms script (sent Dec 15, 2026). Every new or rewritten script follows them unless he overrides them for that scene.

Write all scripts for Hostile Terms in the style of early Red vs Blue.

## Tone & Comedy
- Deadpan, character-driven banter. The comedy comes from attitude, stubbornness, and people talking past each other — not from clean punchlines or witty one-liners.
- Characters should interrupt, double down on bad ideas, deflect, and argue about irrelevant details even when something serious is happening.
- Do not make characters sound clever for the sake of it. Most lines should feel slightly dumb, petty, or needlessly technical.
- Swearing is natural and frequent when it fits the characters. Do not sanitize language.

## Heartfelt Moments
- Genuine emotion is rare and must be earned. It should only appear after the characters have been shitty to each other.
- Never have characters clearly state how they feel. Imply it through what they refuse to say, what they focus on instead, or a short awkward line that gets immediately undercut.
- After any sincere moment, one of the characters should quickly return to being an asshole or change the subject.

## Dialogue Rules
- Match the rhythm of early Red vs Blue: short lines, people not really listening to each other, lots of repetition and correction.
- Avoid on-the-nose exposition. If a character needs to explain something, have another character mock or interrupt them.
- Keep most scenes 60–70% useless arguing. Plot or emotional progress should feel accidental.
- Do not resolve tension cleanly. Leave things slightly unresolved or immediately undermined.

## Character Voice Priority
Prioritize distinct voices and long-running dynamics over joke density. If a line is funny but makes a character sound out of character, rewrite it.

## What to Avoid
- Characters openly admitting they care about each other
- Clean, well-structured comedic exchanges
- Dialogue that sounds too polished or articulate
- Heartfelt speeches
- Everyone being equally quippy

When writing a new scene, default to the above rules unless I specifically override them.

## Humor bar and story arc (Lucas, Dec 16, 2026, on a call)
- The bar is Red vs Blue at its best: Caboose and Tucker arguing over Caboose's "girlfriend" who is really an email, and the "I demand cookies" grudge. Don't copy those bits. Hit that level.
- Jokes come from who the guys are, not from setups and punchlines. Two kinds to lean on:
  1. A dumb, very specific misunderstanding that a character takes completely seriously and keeps building on (Pip decides "Neutral" is the rock's name and that they're friends).
  2. A petty grudge about something tiny that keeps escalating, even while something huge is happening (Zane still sure Ryze blinked in a staring contest three years ago, through two visors).
- Don't use the same joke shape over and over. Mix it up from scene to scene.
- Every episode belongs to one long story that builds slowly over 36 episodes. Most of each episode is new dumb stuff between enemies; the story moves in one quiet scene at a time. Don't rush it, and no outsider shows up early. The season plan is in scripts/"Season 2 Plan - 36 Episodes.md".
- Bolt and Knack are real enemies who hate each other and talk shit. The rock is neutral ground.
- No pee jokes. No copying Red vs Blue bits.
- Seasons are 36 episodes of about 5 minutes. A season also gets cut together as one long landscape video for YouTube.

## Pace (Lucas, Dec 16)
- No dead air. No long quiet or static stretches that don't have a reason. Walks, waits and reaction shots stay short and are covered by talk where possible.
- Faster, more natural speaking pace: lines come right on top of each other, people griping and one-upping each other constantly. Short gaps between lines.
- Animation and camera still need work: no stretching on the soldiers, deliberate camera work. Episodes will be rendered both vertical (TikTok) and landscape (YouTube).

## Camera (Lucas, Dec 16, on a call)
Every shot is planned with the script, line by line, around who is talking and who is reacting. Nothing is left to an automatic camera.
- The speaker is always in frame, facing the camera enough to read, and placed on purpose: centered, or on a third line in the vertical frame. Never cut off at the frame edge, never seen from behind.
- If a line is said to someone, the shot either shows both of them (two-shot), or is a proper over-the-shoulder: the listener's shoulder and helmet in the near corner, the speaker clear and facing us. Never a back of a head with the other person missing (the S2 Ep 1 bathroom shot is the example of what not to do).
- Reaction shots are half the joke: after a dumb line, cut to the dead stare of whoever heard it and hold it for a beat. Plan at least one per scene.
- Keep the 180-degree line in every scene, so the two sides always face the same way on screen.
- Open each scene on a wide that shows where everyone is, then mediums for groups of two or three, and close-ups only for lines that matter.
- Red vs Blue style: mostly still, locked shots of people standing and talking; the comedy is in the cutting, not in camera moves.
- Every shot gets checked in a still before the full render: speaker in frame and readable, the person they're talking to placed, nobody blocking, nothing stretched.
- Landscape (YouTube) versions get their own framing pass, not a crop of the vertical one.

## Voices (Lucas, Dec 16, on a call)
- The voices must sound like people, not AI. Natural pacing, natural emphasis, real pauses. Nobody performs, announces or sings a line.
- Every voice prompt ends with a plain conversational direction (cfg "delivery" in the voice job): talking to a guy standing right there, mid-conversation, stress on the word a person would stress, no over-acting.
- Pauses inside a line are kept short: the cutter caps any silence inside a take at about 0.6 seconds (was 1.1), so lines don't drag.
- Interruptions are not required. Use one only where a real person would cut in. When a line is cut off, the next speaker starts on the cut word with a short overlap (beat "cut" in seconds), and the cut line is trimmed and faded so it stops like a person stopped, not like audio was chopped (beat "trim").
- Never swap the TTS model a character uses (model lock).

## Animation and camera pass (Dec 16)
- No stretching: bodies, armor and helmets keep their shape in every frame. Limbs never lengthen to reach a pose; if a pose doesn't fit, change the pose.
- What reads as stretching in S2 so far is the lens: cameras 2 m from a soldier, wide and below him, blow up the near shoulder and helmet (S2 Ep 3 Zane "You're the oldest", S2 Ep 1 Brick close-up). Singles are shot from about 5 m on a long lens (vertical field about 12 to 16 degrees), close-ups from about 4.5 m (about 9 degrees), camera at chest to eye height, never looking up at a helmet.
- Locked shots that fail the framing check (behind the speaker, someone blocking, someone sliced by the frame edge) are rebuilt, never shipped.
- Every scene is planned shot by shot before rendering: establishing wide, then two-shots and over-the-shoulders, with reaction shots on the jokes. The 180-degree line holds within a scene.
- Stills of every shot are checked before the full render.
- Over-the-shoulder shots scale with how close the two stand. When they are closer than about 2 m (a huddle, a staring contest), the camera goes further back and further out to the side, or the listener's shoulder fills the frame (S2 Ep 2 Bolt huddle and contest, fixed Dec 16).
- A single is placed against the way the body faces, not only where the head looks: a head can't turn far enough to show the visor to a camera behind the shoulder. If a character turns to deliver a line (Fitz's last line in S2 Ep 2), turn his body in the stage.
- Group shots must fit in front of the set: check the camera isn't inside a bunker, wall or the tank. Swing round toward the open side and go wider rather than back through a wall.
- Shots of someone lying on the ground are framed from above and to the side, centred between boots and helmet; from along the body the camera sees only legs (stealth short, Dec 16).
- Armor look (Dec 16): soldiers use smoothed shading and cleaned paint (median-filtered textures) so close-ups have no jagged paint edges or blotchy facets.
- Big poses (the cartoon sneak) stay short of the extreme: past about 70 degrees at the hip or shoulder the armor tears. Sneak = knees bent, leaning in, high tiptoe steps, elbows tucked, forearms level at the chest, wrists limp.

## Checklist before voicing a script
1. Read every line in each character's voice (Ryze: bored Southern drill sergeant; Pip: sweet, weird, Caboose-like; Fitz: exhausted, flat; Zane: cocky, dry; Brick: slow and literal; Jett: swagger and snitching). Rewrite any line that doesn't sound like them.
2. Count: roughly two thirds of each scene is arguing about something that doesn't matter.
3. No one says what they feel. Every sincere line is short, a bit awkward, and gets undercut within a line or two.
4. Nothing important is explained straight; someone interrupts or mocks it.
5. The ending leaves something a little unresolved.
6. Swearing where the character would swear, not sanded off.
7. Every line follows from the one before and fits what's on screen.
8. At least one "dumb and specific" misunderstanding and one tiny grudge that escalates; the jokes don't all have the same shape.
9. The season story moves only as much as the plan says for this episode: slow, subtle, easy to miss.
10. No quiet stretch without a reason; lines come quickly.
11. Shot list planned next to the script: who's framed on every line, where the reaction cuts go.

## Production pace and the mystery (Lucas, Dec 16 call, 3 PM ET)
- Episodes render back to back with no gaps. While one renders, prep the next (voices within the day's limit, staging, cameras), and start its render the moment the last one finishes. If the voice limit would leave the queue empty, tell Lucas; never skip checks to fill it.
- Small things change because the old system is outdated and glitching. Never said on screen early.
- Seven watches them from early in the season: a rare quick shadow only (first in Ep 3), never his face, never explained until late.

## Surprise him (Lucas, Dec 16 call, 4 PM ET)
- "I want to really laugh whenever I watch the episode. So make sure I don't expect it." Write jokes he won't see coming, and keep the best ones out of anything he reads before he watches (replies, status, summaries, docs). Say only that the bit is in.
- The rock has a name now, picked as one of those surprises. Only Pip and Brick hear it in Ep 2 ("The Rock", renamed from "Neutral"); Ryze and Fitz hear it for the first time in Ep 3, where Pip names it and Fitz reacts. "Neutral" stays only as a plain word (Fitz: "The rock is neutral."). Never put the name in a title or caption he'll see first.

## Daily companion clips (Lucas, Dec 16 call, ~4:15 PM ET)
- Once he has seen the stealth short, every episode gets a short funny clip (about 30 s) written and rendered alongside it.
- They cover off days and give extra clips to post. Funny first, shorter than an episode.
- Don't start one until he has watched the stealth short.

## S2 model limits at close range (Dec 17)
- The S2 soldier models have small stretched flaps where the arms join the chest; they show most in tight close-ups and when arms are raised.
- Keep singles at medium shot or wider (about 3.3 m, fov 36 for a held-prop shot); avoid tight shots with arms up near the chest.
- Check close-ups for things in the background lining up with a head (poles, edges); swing the angle until they clear.
- Two-shots for a sneak or chase: both characters full body, feet in frame.

## Falls, get-ups and waves (Dec 17, after Lucas rejected the first stealth short)
- Nobody walks through set pieces. Start a character already where the scene needs him; check his path against walls, sandbags and posts before rendering.
- A fall is a real fall, never the body rotating flat: stumble, a lurching catch step, arms thrown out, land on the front, legs settle flat. A get-up is real too: hands under the shoulders, push up, a knee under him, rise on one foot. (Hand-keyed in film_s2.html, the S2POSE block: poses 'trip' and 'getup'.)
- A wave bends at the elbow with the forearm swinging from it and the body swaying a little with it. Never swing a straight arm.
- When an arm moves far (fall, get-up, wave), render with rigid armour plates (filmQ '&rigid=1'): each plate follows one bone, so no part of an arm stretches into a fan or goes missing, and a dark undersuit fills the armpit gap.

## Keeping cameras clear of the set (Dec 18, S2 Ep 3 stills review)
- Before any render, print every camera's spot and check it is clear: above the ground, not inside the tank, a bunker or the ledge, and not just under the rock's surface (a camera near a surface shows a tan blur).
- Check each shot's framing by numbers too: everyone meant to be in it sits inside the frame edges with room to spare, and nobody meant to be out of it creeps in.
- Over-the-shoulder spacing in S2: about 2 m behind the listener and 1.35 m out to the side; for a tight pair (closer than 2 m) 1.6 m back, 1.5 m out, on a 20 degree lens. If that still puts the camera in a set piece, use a single instead.
- A camera can't sit in a crowd: a shot that ends up inside a character becomes a shoulder close-up. Check it against everyone standing in the scene, not just the two in the shot.
- Wide shots across the sand must clear dunes and boulders between the camera and the people; look for them along the line of sight.

## Brick's voice (Lucas, Dec 18, after Ep 2)
- Brick talks naturally in a deep, low voice, in a normal steady flow. Never word by word: no pauses between words, no "slow" in his line notes. (Ep 2's first take had him chopping every line into single words; re-voiced.)

## Arms, feet and rolls (Lucas, Dec 18, after the posted stealth short)
- Check every frame of every render for two flaws Lucas saw: part of an arm disappearing (it happened on Pip's wave) and feet sliding instead of stepping (the end of the tiptoe). Neither ships.
- Why the arm vanished: an upper arm swung forward exposes the chest plate's armhole, which shows as a dark gap. Keep upper arms near the rest pose in big body moves (rolls keep the arms hanging), and look for the gap from both sides.
- Elbows never bend backward: the forearm must not point further down than the upper arm on a forward reach.
- Hips and waist: render big body moves with filmQ '&rigid=1&legrigid=1' so the belt and waist plates follow the trunk and the thigh plates follow the legs (no slivers stretching between them).
- Rolls are real rolls (S2POSE 'roll' 1.7 s, 3.52 m forward; 'rollBack' 3.3 s, 2.69 m back): the body travels along his facing with the feet planted, so the root never slides. Every stage after a roll puts his root exactly where the roll left him.
- Any move that travels: the feet must stay planted while weight is on them. Never glide a root under a standing pose; tie the travel to the steps.

## Arm raises and shoulders (Lucas, Dec 18 call)
- Arms are what still look off, not robotic stiffness: when Pip raised his arm to wave at Bolt, the raise and the shoulder looked unnatural. The wave itself was okay.
- An arm raise leads from the shoulder: the shoulder lifts a little and rolls forward with the upper arm, the elbow leads, and the hand follows last. Never pivot a straight arm up from a fixed shoulder.
- Check the shoulder on every arm raise in every render: no pinching, no plate poking through, no collapse under the arm.
- New work only. Don't go back and change episodes or shorts already posted.

## Shorts humor bar (Lucas, Dec 18 call)
- Shorts must make him lose his breath laughing. "Cute funny" (Combat Roll) isn't enough: each short needs a big physical gag and a hard punchline.
- Every wave, point or raise ramps in over about half a second (never a stage that starts at wave 1). The posted stealth short's wave started fully up, so the arm popped.
- Render arm raises with filmQ '&natarm=1': the shoulder leads, the forearm follows a beat behind, the collarbone lifts with the arm and the elbow keeps a soft bend.
- Shorts humor bar (Lucas, Dec 18 call): "fucking dirty", "young adult, late teen type of humor". Not "little child's play humor", not boring adult humor. "Don't tone it down."
- But no "group chat energy": gossipy he-said relays are cringe.
- One simple setup with few props. No hit-for-hit back-and-forth loop. Never reuse the same insult twice in one short. No soft "clever word" endings like "Diplomacy".

## HARD CHECKS on every render, before Lucas sees anything (Lucas, Dec 19, after the opening credits)
He flagged both of these more than once, and a render with either one went to him anyway. Nothing goes to him until both pass.
- **No gliding feet.** Every walk's stride clock runs on distance covered divided by 1.702 m/s (the stock walk's real stride, measured off the clip's planted foot; the old 1.35 was wrong and made every walk skate). A walk eases in and out of speed; the walk weight stays full while he moves and only blends to standing once he has stopped. Corners are rounded, so he turns over a few steps.
  Run the foot check on the episode before pushing a render: `S2=1 node render_ep.js episodes/X.js --vertical --walkdump /tmp/wd.json`, then `node tools/footcheck.mjs /tmp/wd.json` from the poser folder. It must say PASS. Then scrub every walking shot of the finished render frame by frame at full size, watching the planted boot against the sand.
- **No clipping or vanishing arms.** No crossed arms (the forearms pass through each other and the chest) and no arm raised above the shoulder (the shoulder plate lifts off; Pip's wave). Character moments come from heads, posture, leans and boots: a boot tap with the arms hanging, a lean into the lens, a slow look, looking away. Check every frame where any arm moves, at full size, for armour passing through armour, plates lifting off, or a limb thinning or vanishing. Pip, Ryze and Zane were the ones he caught.
- **No armour slivers under the arms.** Every episode's filmQ carries `&rigid=1&armbits=1&hipfix=1&reaw=1` (plus legrigid where there's rolling). Without armbits/hipfix/reaw a long dark sliver hangs under Pip's, Ryze's, Brick's and Zane's arms in plain standing shots (found Dec 19 at full size in the opening). Check standing close-ups at full size, not just contact sheets.
- **Legs must actually step.** A walk with a stride clock (walkClock) sets the clip's time by hand; three.js does not loop a time set that way, so before Dec 19 every soldier but the first froze on the walk's last frame and slid (the opening's "glide"). film_s2 now wraps the time into the clip's length. Check: legs in two frames 6 apart of any walk must differ (look at full size), and a DBG=5 bone dump of a walker must change frame to frame.
- **Upper arms stay below about 55 degrees from straight down.** Past ~60 the generated armour's shoulder pads crumple. Captured moves are retargeted with MAXEL=55 (tools/retarget.mjs); the forearm and hand are free, so a wave still reaches head height.
- **Close-ups at or below chin height.** A camera above a soldier's collar looking down at him shows the generated mesh's neck-hole fill as a fan of jagged shards beside the helmet (Fitz in Message Boy, Dec 19). Keep close and medium close-ups at or a little below chin height; check every close-up at full size for it.
- **Armour that bends without tearing (Dec 19).** Every episode's filmQ carries `&wsmooth=12&nofan=1&nospike=1&armcap=55` with the sliver flags (`&cull=1&armbits=1&hipfix=1&reaw=1`). wsmooth blends each point's bone weights with its neighbours (the rigid=1 winner-take-all cut zig-zag shards); nofan drops the generated mesh's caps (a star of thin faces at the neck and forearm ends); nospike drops needle faces round the collar; armcap stops a pointing, raised or waving upper arm at 55 degrees and lets the forearm do the rest. Keep rigid=1/legrigid=1 only for shots that fold the hip right up (kicks, rolls, crawls).
