# Hostile Terms: new soldier models (job for the msi PC)

Lucas approved Halo-style armored soldiers from the concept sheets in `concepts/` (one sheet per pair: front, 3/4, side, back + helmet close-up).

| Soldier | Team | Concept sheet | Colours |
|---|---|---|---|
| Ryze | Knack | Ryze (Knack) and Zane (Bolt).png, top row | rust red + cream, gold visor |
| Zane | Bolt | same sheet, bottom row | hazard yellow + black, blue visor, crest fin |
| Fitz | Knack | Fitz (Knack) and Jett (Bolt).png, top row | olive green + cream, gold visor |
| Jett | Bolt | same sheet, bottom row | white + orange, blue visor |
| Pip | Knack | Pip (Knack) and Brick (Bolt).png, top row | navy blue + cream, gold visor |
| Brick | Bolt | same sheet, bottom row | black + lime, blue visor, bulky |

## Pipeline (Lucas's own, see memory /areas/3d-character-pipeline.md)
1. Crop each soldier's front view from its sheet (full body, plain background).
2. Hunyuan3D-2.1 on the msi (16 GB GPU): image -> textured mesh.
3. Blender: clean up / decimate to ~20-40k tris, stand in A/T-pose, feet at origin, height ~1.85 m, facing +Y (glTF +Z forward after export).
4. Mixamo auto-rig (Lucas logs in), download FBX with skin; also download Idle, Walk and a Talking (gestures) animation.
5. Export one `.glb` per soldier (`Ryze.glb` ...) with Mixamo bone names, glossy paint materials, visor as its own material named `visor`.
6. Commit the six .glb files to this branch at `hostile_terms/machinima/web/chars/` (no keys or credentials anywhere).

The cloud renderer (`web/film.html`, look v3) will then load these instead of `Soldier.glb`; staging, cameras and voices stay as they are.
