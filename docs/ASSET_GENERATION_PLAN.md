# LUNARA asset generation plan

## Design source
LUNARA’s editorial direction combines `#FFF3F7`, `#FFF9FB`, `#F7B9D4`, `#DF6E9F`, `#98345E`, `#381A31`, `#674A5E`, and `#EFDFF5` with warm directional light, translucent fabric, ceramic surfaces, restrained botanicals, and generous clean breathing room. All branding and artwork use **LUNARA** exclusively (`RITMA` exists only as the workspace folder name).

## Production sequence
1. Audit existing catalog (`public/assets/catalog.json`, 46 baseline entries across brand marks, onboarding, cycle phases, mood faces, empty states, wellness editorials, and Lumi AI Care mascot).
2. Identify duplicated assets across entry screens (`editorial/hero-fabric.webp` shared on Login, Register, and Recovery) and missing motion-ambient/confirmation visuals.
3. Generate bespoke photography/editorial compositions (`editorial/register-portrait.webp` for Registration, `editorial/ambient-petals.webp` for subtle Welcome ambient depth) and vector-author `editorial/log-success.svg` for confirmation feedback.
4. Inspect every generated asset directly before optimization and convert raster outputs to lean `.webp` under `public/assets/editorial/`.
5. Register every new file in `public/assets/catalog.json` with accurate dimensions, alt text, focal points, and usage metadata, and publish updated manifest and QA reports.

## Handoff
- [ASSET_MANIFEST.md](ASSET_MANIFEST.md)
- [ASSET_QA_REPORT.md](ASSET_QA_REPORT.md)
- [public/assets/catalog.json](../public/assets/catalog.json)
