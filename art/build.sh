set -e
blender -b -t 2 -P art/model.py
node_modules/.bin/gltf-transform meshopt art/source.glb public/studio.glb --level medium
