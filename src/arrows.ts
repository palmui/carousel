import type { CarouselPlugin } from '@shelamkoff/carousel'

/** Keep the library buttons while placing their layout outside the clipped slide viewport. */
export function withCarouselArrowLayout(arrows: CarouselPlugin): CarouselPlugin {
  let viewport: HTMLElement | null = null
  let stage: HTMLDivElement | undefined

  return {
    name: arrows.name,
    install(context) {
      arrows.install(context)
      viewport = context.getViewport()
      if (!viewport) return

      const document = viewport.ownerDocument
      stage = document.createElement('div')
      stage.className = 'palm-ui-carousel__stage'
      const group = document.createElement('div')
      group.className = 'palm-ui-carousel__arrows'
      group.append(...viewport.querySelectorAll(':scope > .carousel__arrow'))
      viewport.before(stage)
      stage.append(viewport, group)
    },
    destroy() {
      arrows.destroy?.()
      if (stage && viewport) stage.replaceWith(viewport)
      stage = undefined
      viewport = null
    },
  }
}
