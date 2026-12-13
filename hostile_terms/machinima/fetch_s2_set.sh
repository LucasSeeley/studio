#!/bin/bash
# Downloads the Poly Haven (CC0) textures and models the Season 2 canyon set (web/film_s2.html) uses on top of the season 1 assets.
set -e; cd "$(dirname "$0")/web/assets"
for id in aerial_sand sand_01 cliff_side sandstone_cracks green_metal_rust red_sand; do mkdir -p tex/$id
  for m in diff nor_gl rough; do curl -sf -o tex/$id/$m.jpg "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$id/${id}_${m}_2k.jpg"; done; done
for id in metal_jerrycan Lantern_01 wooden_ladder metal_tool_chest binoculars propane_tank wooden_table_02; do mkdir -p models/$id/textures
  b="https://dl.polyhaven.org/file/ph-assets/Models"; curl -sf -o models/$id/$id.gltf "$b/gltf/1k/$id/${id}_1k.gltf"
  for u in $(python3 -c "import json;d=json.load(open('models/$id/$id.gltf'));print(' '.join([x['uri'] for x in d.get('buffers',[])]))"); do curl -sf -o "models/$id/$u" "$b/gltf/1k/$id/$u"; done
  for u in $(python3 -c "import json;d=json.load(open('models/$id/$id.gltf'));print(' '.join([x['uri'] for x in d.get('images',[])]))"); do curl -sf -o "models/$id/$u" "$b/jpg/1k/$id/$(basename $u)"; done; done
echo done
