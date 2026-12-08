# Palm UI Carousel

Image carousel for native DOM applications, with responsive slide layouts, transitions, navigation indicators, drag, looping and autoplay. Uses the independent Carousel engine.

## Setup

Source-package documentation for 0.1.0; registry availability is not assumed. Obtain compatible source-built archives of tokens, styles and carousel; the [gallery bootstrap](https://github.com/palmui/palmui.github.io/blob/main/scripts/bootstrap.mjs) records the pinned dependency set and packaging order. Install the matching archives in the consumer application.

Install `@shelamkoff/carousel` 1.0.0; the retained compatible engine archive is `vendor/carousel-ee56680-expand-loop.tgz`.

```ts
import '@palmui/tokens/palm.css';
import '@palmui/styles/index.css';
import '@palmui/carousel/styles.css';
```

## Usage

Given a connected `<div id="photos"></div>` and the referenced image files:

```ts
import { mountCarousel } from '@palmui/carousel';

const photos = mountCarousel(document.querySelector<HTMLElement>('#photos')!, {
  items: [
    { id: 'one', src: '/one.jpg', alt: 'First photo' },
    { id: 'two', src: '/two.jpg', alt: 'Second photo' },
  ],
  loop: true, indicator: 'dots',
});
photos.next();
// On teardown: photos.destroy();
```

## Public API

`mountCarousel(host: HTMLElement, props: CarouselProps): CarouselBinding`

The required `items` array contains `CarouselItem` records with string id, src and alt; optional title, description, tag, badge and thumbnail. Use distinct IDs to preserve selection across updates.

| Option group | Options |
| --- | --- |
| Navigation | label; arrows (auto/always/never); arrowPosition (inside/outside/top-left/top-right/bottom-left/bottom-right); indicator (dots/bars/progress/counter/thumbnails/none or boolean); thumbnailPosition (bottom/left/right); progress (none/bar/circle); counter; localized labels |
| Layout | orientation (horizontal/vertical), layout (standard/expand), expandVisible (2.5), expandRatio (2.5), expandPeek (32 px), viewportHeight, slidesPerView (1), slidesPerScroll (1 or auto), gap (12 px), peek |
| Motion | transition (slide by default), transitionDuration (400 ms), parallax, mouseDrag, loop (false) |
| Autoplay | autoplay, autoplayMode (interval/continuous), interval (7000 ms), scrollSpeed (40), scrollDirection (forward/backward), pauseOnHover, pauseOnFocus, pauseOnInteraction |

Transitions are exposed by `CAROUSEL_TRANSITIONS`: slide, fade, stairs, stairs-horizontal, pixel, curtain, diamond-wipe, directional-wipe, clock-wipe, aperture-wipe, polka-dots, grid-flip, doorway, water-drop. Expand layout substitutes slide for fade.

The binding exposes readonly `selectedId: string | undefined`, `update(props)` (full replacement, preserving the selected ID where possible), `select(id)`, `next()`, `previous()` and `destroy()`. Destroy releases the engine and owned DOM.

For custom renderers, `carouselOptions(props)` returns normalized engine/control options, `numberOr(value, fallback, min)` normalizes numeric inputs, `createCarouselSlide(document, item, eager, expand)` creates a slide, and `withCarouselArrowLayout(arrows)` wraps an engine arrow plugin. The package exports the corresponding props, item and option types.

## Component guides

[carousel](https://github.com/palmui/palmui.github.io/blob/main/docs/components/carousel.md). [Vue adapter](https://github.com/palmui/vue/tree/main/packages/carousel). The gallery uses pinned dependencies; its examples are not a complete reference for every source revision.

MIT — [license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md).
