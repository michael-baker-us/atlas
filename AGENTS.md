# Working on Atlas

- Read [the roadmap](docs/ROADMAP.md) and the relevant [product](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN.md) or [data](docs/DATA_SOURCES.md) guidance before changing behavior. Keep work within the requested milestone. Update the owning document when decisions change.
- Keep the map central. Ship functional controls, preserve camera context and support touch, keyboard, reduced motion and a usable directory without WebGL.
- Keep the core static, local-first and free of paid keys or runtime geographic APIs. Use strict TypeScript. Keep map lifecycle and high-frequency events outside React state.
- Use immutable Atlas place IDs. Keep public geography separate from private visits and wishes. Derive totals from records. Preserve data through migrations and failed imports.
- Never commit personal exports, secrets or unlicensed assets. Record sources, versions, attribution and rights for data and media. Verify facts before display.
- Test changed behavior and relevant failure paths. For map or layout changes, check desktop and mobile. Report what ran, what remains unverified and any performance changes.
