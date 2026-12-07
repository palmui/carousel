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
  title?: string
  description?: string
  tag?: string
  badge?: string
  thumbnail?: string
}

export interface CarouselProps {
  items: readonly CarouselItem[]
  label?: string
  arrows?: 'auto' | 'always' | 'never'
  arrowPosition?: CarouselArrowPosition
  indicator?: CarouselIndicator | boolean
  thumbnailPosition?: 'bottom' | 'left' | 'right'
  progress?: 'none' | 'bar' | 'circle'
  counter?: boolean
  orientation?: 'horizontal' | 'vertical'
  layout?: 'standard' | 'expand'
  expandVisible?: number
  expandRatio?: number
  expandPeek?: number
  viewportHeight?: number
  slidesPerView?: number
  slidesPerScroll?: number | 'auto'
  gap?: number
  peek?: boolean
  transition?: CarouselTransition
  transitionDuration?: number
  parallax?: boolean
  mouseDrag?: boolean
  loop?: boolean
  autoplay?: boolean
  autoplayMode?: CarouselAutoplayMode
  interval?: number
  scrollSpeed?: number
  scrollDirection?: 'forward' | 'backward'
  pauseOnHover?: boolean
  pauseOnFocus?: boolean
  pauseOnInteraction?: boolean
  labels?: ControlsOptions['labels']
}
