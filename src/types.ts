import type { CarouselTransition, CarouselTransitionName, ControlsOptions } from '@shelamkoff/carousel'

export const CAROUSEL_TRANSITIONS = [
  'slide', 'fade', 'stairs', 'stairs-horizontal', 'pixel', 'curtain',
  'diamond-wipe', 'directional-wipe', 'clock-wipe', 'aperture-wipe',
  'polka-dots', 'grid-flip', 'doorway', 'water-drop',
] as const satisfies readonly CarouselTransitionName[]

export type CarouselIndicator = 'dots' | 'bars' | 'progress' | 'counter' | 'thumbnails' | 'none'
export type CarouselArrowPosition = 'inside' | 'outside' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
export type CarouselAutoplayMode = 'interval' | 'continuous'

export interface CarouselItem {
  id: string
  src: string
  alt: string
  title?: string | undefined
  description?: string | undefined
  tag?: string | undefined
  badge?: string | undefined
  thumbnail?: string | undefined
}

export interface CarouselProps {
  items: readonly CarouselItem[]
  label?: string | undefined
  arrows?: 'auto' | 'always' | 'never' | undefined
  arrowPosition?: CarouselArrowPosition | undefined
  indicator?: CarouselIndicator | boolean | undefined
  thumbnailPosition?: 'bottom' | 'left' | 'right' | undefined
  progress?: 'none' | 'bar' | 'circle' | undefined
  counter?: boolean | undefined
  orientation?: 'horizontal' | 'vertical' | undefined
  layout?: 'standard' | 'expand' | undefined
  expandVisible?: number | undefined
  expandRatio?: number | undefined
  expandPeek?: number | undefined
  viewportHeight?: number | undefined
  slidesPerView?: number | undefined
  slidesPerScroll?: number | 'auto' | undefined
  gap?: number | undefined
  peek?: boolean | undefined
  transition?: CarouselTransition | undefined
  transitionDuration?: number | undefined
  parallax?: boolean | undefined
  mouseDrag?: boolean | undefined
  loop?: boolean | undefined
  autoplay?: boolean | undefined
  autoplayMode?: CarouselAutoplayMode | undefined
  interval?: number | undefined
  scrollSpeed?: number | undefined
  scrollDirection?: 'forward' | 'backward' | undefined
  pauseOnHover?: boolean | undefined
  pauseOnFocus?: boolean | undefined
  pauseOnInteraction?: boolean | undefined
  labels?: ControlsOptions['labels'] | undefined
}
