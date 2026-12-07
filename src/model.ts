import type { CarouselUpdateOptions, ControlsOptions } from '@shelamkoff/carousel'
import type { CarouselProps } from './types.js'

export function numberOr(value: number | undefined, fallback: number, min: number): number {
  return value !== undefined && Number.isFinite(value) && value >= min ? value : fallback
}

export function carouselOptions(props: CarouselProps) {
  const count = Math.max(1, props.items.length)
  const expanding = props.layout === 'expand'
  const perView = Math.min(count, numberOr(props.slidesPerView, 1, 1))
  const peek = props.peek && Number.isInteger(perView) ? 0.12 : 0
  const indicator = props.indicator === false ? 'none' : props.indicator === true ? 'dots' : props.indicator ?? 'dots'
  const navigation = indicator === 'thumbnails' ? 'thumbnails' : indicator === 'none' || indicator === 'counter' ? 'none' : 'dots'
  const interval = props.interval !== undefined && Number.isFinite(props.interval) && props.interval > 0
    ? Math.min(Math.round(props.interval) || 1, 2_147_483_647) : 7000
  const engine: CarouselUpdateOptions = {
    ariaLabel: props.label?.trim() || 'Carousel',
    orientation: props.orientation ?? 'horizontal',
    layout: props.layout ?? 'standard',
    expandVisible: numberOr(props.expandVisible, 2.5, 1),
    expandRatio: numberOr(props.expandRatio, 2.5, 1),
    expandPeek: numberOr(props.expandPeek, 32, 0),
    ...(props.orientation === 'vertical' && props.viewportHeight !== undefined ? { viewportHeight: numberOr(props.viewportHeight, 400, 1) } : {}),
    slidesPerView: expanding ? 1 : Math.min(count, perView + peek),
    slidesPerScroll: props.slidesPerScroll === 'auto' ? 'auto' : Math.floor(numberOr(props.slidesPerScroll, 1, 1)),
    gap: numberOr(props.gap, 12, 0),
    transition: expanding && props.transition === 'fade' ? 'slide' : props.transition ?? 'slide',
    transitionDuration: numberOr(props.transitionDuration, 400, 0),
    loop: props.loop ?? false,
  }
  const controls: ControlsOptions = {
    position: 'below',
    progress: props.progress === undefined || props.progress === 'none' ? false : props.progress,
    counter: Boolean(props.counter || indicator === 'counter'),
    ...(props.labels ? { labels: props.labels } : {}),
  }
  return { engine, controls, expanding, indicator, navigation, interval,
    showArrows: props.arrows !== 'never', thumbnailPosition: navigation === 'thumbnails' ? props.thumbnailPosition ?? 'bottom' : 'bottom',
    continuous: { speed: numberOr(props.scrollSpeed, 40, Number.MIN_VALUE), direction: props.scrollDirection ?? 'forward' },
  } as const
}
