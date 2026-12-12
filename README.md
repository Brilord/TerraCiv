# TerraCiv — Block World Generator
React / Vite / Three.js procedural voxel preview. npm install && npm run dev. Generate applies settings, Randomize creates a new seed, Export JSON saves the generated preview geometry and metadata. This is not an Anvil/NBT Minecraft world exporter. World size is a target setting, preview resolution is capped for mobile performance. Unofficial fan project.

## Streaming world (0.6)
Travel with WASD, arrow keys, two-finger pan or adjacent city buttons. Deterministic terrain is generated in 32×32 preview chunks by a Web Worker. Render distance controls the active chunk budget (9–81); distant meshes are disposed. JSON export stores seed, settings and position rather than a full map. The export target size does not bound the streaming preview. No native Minecraft save exporter.

## Industry and graphics (0.7)
Factories, warehouses and industrial utility buildings generate near highways. Most downtown buildings are low-rise; taller towers are rare. Four graphics presets control render radius, pixel ratio, antialiasing, frame target, clouds and window/light geometry. Graphics changes restart the preview. Factory density, tall-building frequency and window density apply when generating a world.

## Simulator prototype (1.0)
Adds local animated traffic, train and metro meshes, weather particles, auto day/night, camera modes, terrain biomes, civic landmark prototypes, animated factory smoke and wind turbines, and a local estimated electricity/population dashboard. Window/light distance culling, merged ground runs and adaptive pixel ratio reduce rendering work. Traffic uses short local path segments rather than complete journeys; power and economic quantities are illustrative, not a physical network or persistent economy. Airport and port structures are visual placeholders.

## Mobile interface (1.1)
Map-first Explore tab, World generation tab, Sky controls and Stats dashboard. Touch D-pad, zoom and stop controls, immersive view, safe-area layout, mobile low graphics default and paused rendering on hidden screens. Graphics changes preserve travel location. Android performance still needs device testing.

## Connected transit (1.2)
Intercity rail edges share a common 3D station node at each city. Metro routes are closed loops. Track meshes and animated trains use the same path data; mesh segments have unique chunk ownership. Intercity shuttles reverse at stations and metro services stop at four points. This is a simplified transit model, without signaling or collision avoidance.

## Navigation and mobile transit (1.5)
City map with road/rail/metro layers, coordinate search, saved destinations, and up to 40-link road/rail journey planning. Route rides follow shared paths and pause at intermediate cities. Adaptive chunk radius and movement-prioritized loading complement adaptive resolution; battery saver caps radius at 1 and targets 24 FPS. Scheduled intercity services alternate direction, axis and edge parity to reduce station conflicts; metro services remain continuous loops. Route rides are a separate camera simulation, not boarding a scheduled vehicle. Full signaling, junction switches, physical collision detection, underground tunnels, floating origin and terrain mesh LOD remain future work.

## Architecture refactor (1.5.1)
The entry point delegates to src/app; UI lives in components, imperative Three.js runtime in rendering, pure world generation in generation, route and schedule logic in navigation, chunk scheduling in streaming, electricity calculation in simulation, and terrain worker in workers. Shared configuration and initial TypeScript contracts live in config and core. Run npm test, npm run typecheck, npm run build; npm run format applies Prettier. CI runs regression tests, contract type checking and production compilation. This is an incremental refactor: the renderer and generator still contain large functions, application state remains React-based, and full TypeScript migration, linting, persistent storage and browser E2E tests remain future work.
