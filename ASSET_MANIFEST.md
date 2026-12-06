# ZN ARENA — Asset manifest

All models, textures and audio listed below are included in this build and referenced by `js/main.js`.

| Asset | Included content | Source format |
|---|---|---|
| Protagonist | Original articulated character, 67 mesh parts, named arm/elbow/leg/knee pivots, UVs | `assets/models/protagonist.glb` |
| Assault rifle | Receiver, handguard, barrel, magazine, stock, grip, top rail, optic and rails | `assets/models/assault_rifle.glb` |
| Supply crate | Body, corner guards and bands; instantiated at loot positions | `assets/models/supply_crate.glb` |
| Grass | 4096×4096 albedo, 2048×2048 normal, 2048×2048 roughness | `assets/textures/grass_*` |
| Concrete | 2048×2048 albedo, normal and roughness | `assets/textures/concrete_*` |
| Asphalt | 2048×2048 albedo, normal and roughness | `assets/textures/asphalt_*` |
| Linen | 2048×2048 albedo, normal and roughness | `assets/textures/linen_*` |
| Skin | 2048×2048 albedo, normal and roughness | `assets/textures/skin_*` |
| SFX | Rifle shot, reload, footsteps, pickup and island ambience | `assets/audio/*.wav` |

Textures are generated procedurally and tileable. They are not photo scans or purchased AAA art assets. Character locomotion, idle, recoil and reload poses are animated by code against the GLB pivots; they are not motion-capture clips.
