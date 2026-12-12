# TerraCiv — Block World Generator
React / Vite / Three.js procedural voxel preview. npm install && npm run dev. Generate applies settings, Randomize creates a new seed, Export JSON saves the generated preview geometry and metadata. This is not an Anvil/NBT Minecraft world exporter. World size is a target setting, preview resolution is capped for mobile performance. Unofficial fan project.

## Streaming world (0.6)
Travel with WASD, arrow keys, two-finger pan or adjacent city buttons. Deterministic terrain is generated in 32×32 preview chunks by a Web Worker. Render distance controls the active chunk budget (9–81); distant meshes are disposed. JSON export stores seed, settings and position rather than a full map. The export target size does not bound the streaming preview. No native Minecraft save exporter.
