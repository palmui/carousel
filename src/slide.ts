import type { CarouselItem } from './types.js'

export function createCarouselSlide(document: Document, item: CarouselItem, eager: boolean, expand: boolean) {
  const frame = document.createElement('div')
  frame.className = 'palm-ui-carousel__media'
  const image = document.createElement('img')
  image.src = item.src
  image.alt = item.alt
  image.loading = eager ? 'eager' : 'lazy'
  image.decoding = 'async'
  image.draggable = false
  if (expand) {
    frame.classList.add('carousel__expand-card')
    image.classList.add('carousel__expand-image')
  }
  frame.append(image)
  if (expand && (item.title || item.description)) {
    const caption = document.createElement('div')
    caption.className = 'carousel__expand-caption'
    caption.setAttribute('aria-hidden', 'true')
    for (const [part, text] of [['title', item.title], ['meta', item.description]] as const) {
      if (!text) continue
      const line = document.createElement('p')
      line.className = `carousel__expand-${part}`
      line.textContent = text
      caption.append(line)
    }
    frame.append(caption)
  }
  for (const [kind, text] of [['tag', item.tag], ['badge', item.badge]] as const) {
    if (!text) continue
    const badge = document.createElement('span')
    badge.className = `palm-ui-carousel__badge palm-ui-carousel__badge--${kind}`
    badge.textContent = text
    frame.append(badge)
  }
  return frame
}
