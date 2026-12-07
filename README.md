# @palmui/carousel

Independent presentation and DOM binding for the pinned upstream Carousel engine. Install its peer `@shelamkoff/carousel` 1.0.0 (the tested archive is in `vendor/`), tokens and styles. Import `@palmui/carousel/styles.css`. `mountCarousel(host, props)` returns a binding with `update`, `select`, `next`, `previous`, `selectedId`, and `destroy`. Updates recreate the engine and preserve the selected item by ID when possible. Vue can reuse the same options and slide factory. Continuous scrolling controls are subject to visual parity verification.
