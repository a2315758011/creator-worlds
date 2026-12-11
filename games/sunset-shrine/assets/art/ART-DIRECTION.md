# Sunset Shrine — Art Pack 001

## Direction
**Sunset Reliquary**: cinematic warm sandstone architecture, antique gold/brass inlays, violet dusk atmosphere and restrained cyan celestial energy. Keep the silhouette readable from the third-person gameplay camera.

## Included runtime assets
- `sandstone-albedo.svg`: seamless stylized sandstone block albedo, 1024².
- `sandstone-bump.svg`: grayscale relief map paired with sandstone albedo.
- `bronze-albedo.svg`: antique bronze/gold engraved repeat map.
- `orrery-sigil.svg`: transparent cyan celestial floor sigil, intended for a horizontal decal.

All assets are original project-specific vector artwork. SVG source is editable and scales without raster blur. No third-party textures or external fonts are embedded.

## Material use
- `Mat_Sandstone`: sandstone albedo + relief, roughness ~0.78.
- `Mat_Sand`: sandstone albedo at a denser repeat + subtle relief, roughness ~0.86.
- `Mat_Bronze`: engraved bronze map, metalness ~0.88, roughness ~0.28.
- Orrery floor decal: transparent SVG with additive/normal blended cyan emissive treatment.

## Acceptance notes
Textures must be reviewed in the live scene at native camera distance. If the GLB UVs are not suitable for tiling, reduce repeat count rather than stretching the map. SVG textures are loaded from same-origin project paths.
