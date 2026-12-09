import { Carousel as Engine, createArrows, createAutoplay, createAutoScroll, createControls, createDots, createKeyboard, createParallax, createSwipe, createThumbnails } from '@shelamkoff/carousel'
import type { CarouselPlugin, SlideData } from '@shelamkoff/carousel'
import { carouselOptions } from './model.js'
import { createCarouselSlide } from './slide.js'
import { withCarouselArrowLayout } from './arrows.js'
import type { CarouselProps } from './types.js'

// Filled play/pause geometry from Tabler Icons v3.51.0 (MIT).
function playbackGlyph(document: Document, kind: 'play' | 'pause'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns, 'svg')
  for (const [name,value] of Object.entries({width:'24',height:'24',viewBox:'0 0 24 24',fill:'currentColor',class:'carousel__play-pause-icon','aria-hidden':'true',focusable:'false'})) icon.setAttribute(name,value)
  const paths = kind === 'pause'
    ? ['M9 4h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2z','M17 4h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2z']
    : ['M6 4v16a1 1 0 0 0 1.524 .852l13 -8a1 1 0 0 0 0 -1.704l-13 -8a1 1 0 0 0 -1.524 .852z']
  for (const d of paths) {
    const path = document.createElementNS(ns,'path')
    path.setAttribute('d',d); icon.append(path)
  }
  return icon
}

export interface CarouselBinding {
  readonly selectedId: string | undefined
  update(props: CarouselProps): void
  next(): void
  previous(): void
  select(id: string): void
  destroy(): void
}

function sameRecord<T extends object>(left:T,right:T):boolean {
  const keys=Object.keys(left) as (keyof T)[]
  return keys.length===Object.keys(right).length&&keys.every(key=>Object.hasOwn(right,key)&&Object.is(left[key],right[key]))
}
function snapshotProps(props:CarouselProps):CarouselProps {
  return {...props,items:props.items.map(item=>({...item})),...(props.labels?{labels:{...props.labels}}:{})}
}

export function mountCarousel(host: HTMLElement, initial: CarouselProps): CarouselBinding {
  const doc = host.ownerDocument
  const root = doc.createElement('div')
  root.className = 'palm-ui-carousel'
  const viewport = doc.createElement('div')
  const caption = doc.createElement('div')
  caption.setAttribute('aria-atomic', 'true')
  root.append(viewport, caption)
  host.append(root)
  let props = snapshotProps(initial)
  let engine: Engine | undefined
  let selectedId: string | undefined
  let disposed = false
  let playing = false
  let lifecycleRevision = 0
  let updateContinuous:((options:ReturnType<typeof carouselOptions>['continuous'])=>void)|undefined

  const clear = () => {
    const ticket = ++lifecycleRevision
    const previous = engine
    engine = undefined
    updateContinuous = undefined
    playing = false
    // Removing a focused control can synchronously trigger application code.
    // Do not clear the subtree owned by a newer update in that callback.
    try { previous?.destroy() }
    finally { if (ticket === lifecycleRevision) viewport.replaceChildren() }
    return ticket
  }
  const captionLines = new Map<'title'|'description', HTMLParagraphElement>()
  function renderCaption() {
    const item = props.items.find(i => i.id === selectedId)
    const hidden = !item?.title && !item?.description
    if (caption.hidden !== hidden) caption.hidden = hidden
    const className = 'palm-ui-carousel__caption' + (props.layout === 'expand' ? ' palm-ui-carousel__caption--visually-hidden' : '')
    if (caption.className !== className) caption.className = className
    const live = playing ? 'off' : 'polite'
    if (caption.getAttribute('aria-live') !== live) caption.setAttribute('aria-live', live)
    // Resize and playback events often leave the caption unchanged. Keep its
    // nodes and avoid unnecessary live-region announcements.
    let cursor = caption.firstElementChild
    for (const [part, value] of [['title', item?.title], ['description', item?.description]] as const) {
      let line = captionLines.get(part)
      if (!value) {
        if (line) {
          if (cursor === line) cursor = line.nextElementSibling
          line.remove(); captionLines.delete(part)
        }
        continue
      }
      if (!line) {
        line = doc.createElement('p'); line.className = 'palm-ui-carousel__' + part
        captionLines.set(part, line)
      }
      if (line.textContent !== value) line.textContent = value
      if (cursor !== line) caption.insertBefore(line, cursor)
      cursor = line.nextElementSibling
    }
  }

  function renderRoot(o:ReturnType<typeof carouselOptions>) {
    root.dataset.indicator = o.indicator
    root.dataset.arrows = props.arrows ?? 'auto'
    root.dataset.arrowPosition = props.arrowPosition ?? 'inside'
    root.hidden = !props.items.length
  }
  function build() {
    const ticket = clear()
    if (disposed || ticket !== lifecycleRevision) return
    const o = carouselOptions(props)
    renderRoot(o)
    if (!props.items.length) { selectedId = undefined; renderCaption(); return }
    const startIndex = Math.max(0, props.items.findIndex(i => i.id === selectedId))
    const slides: SlideData[] = props.items.map((item, index) => ({
      id: item.id, content: () => createCarouselSlide(doc, item, index === startIndex, o.expanding),
      ...(o.navigation === 'thumbnails' ? { thumb: item.thumbnail ?? item.src } : {}),
    }))
    const reduced = Boolean(doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const plugins: CarouselPlugin[] = [createKeyboard(), createSwipe({ mouse: props.mouseDrag ?? true })]
    const many = slides.length > 1
    if (many && o.showArrows) plugins.push(withCarouselArrowLayout(createArrows()))
    if (many && o.navigation === 'dots') plugins.push(createDots())
    if (many && o.navigation === 'thumbnails') plugins.push(createThumbnails({ position: o.thumbnailPosition }))
    if (props.parallax && !reduced) plugins.push(createParallax({ factor: 0.08 }))
    const pause = { pauseOnHover: props.pauseOnHover ?? true, pauseOnFocus: props.pauseOnFocus ?? true, pauseOnInteraction: props.pauseOnInteraction ?? false }
    const continuous = props.autoplay && many && props.autoplayMode === 'continuous' ? createAutoScroll({ ...o.continuous, ...pause }) : undefined
    const player = props.autoplay && many && !continuous ? createAutoplay({ interval: o.interval, ...pause }) : undefined
    if (continuous) plugins.push(continuous)
    if (player) plugins.push(player)
    if (!continuous) plugins.push(createControls(o.controls))
    const instance = new Engine(viewport, slides, { ...o.engine, startIndex, plugins })
    if (disposed || ticket !== lifecycleRevision) { instance.destroy(); return }
    engine = instance
    updateContinuous = continuous ? options=>continuous.update(options) : undefined
    if (player && reduced) player.stop()
    let playButton: HTMLButtonElement | undefined
    let counter: HTMLSpanElement | undefined
    function syncControls() {
      if (disposed || engine !== instance) return
      if (playButton && continuous) {
        const state = continuous.getState()
        playButton.disabled = state.reducedMotion
        const glyph = state.active ? 'pause' : 'play'
        if (playButton.dataset.glyph !== glyph) {
          playButton.replaceChildren(playbackGlyph(doc, glyph))
          playButton.dataset.glyph = glyph
        }
        playButton.setAttribute('aria-label', state.active ? props.labels?.pause ?? 'Pause continuous scrolling' : props.labels?.play ?? 'Play continuous scrolling')
      }
      if (counter) {
        counter.textContent = (instance.getRealIndex()+1) + ' / ' + slides.length
        counter.setAttribute('aria-label', (props.labels?.counter ?? 'Slide') + ' ' + counter.textContent)
      }
    }
    function syncSelection() { if (disposed || engine !== instance) return; selectedId = props.items[instance.getRealIndex()]?.id; renderCaption(); syncControls() }
    playing = continuous?.getState().active ?? player?.isActive() ?? false
    if (continuous) {
      const group = doc.createElement('div'); group.className = 'carousel__controls'; group.setAttribute('role','group'); group.setAttribute('aria-label', props.labels?.controls ?? 'Carousel controls')
      playButton = doc.createElement('button'); playButton.type = 'button'; playButton.className = 'carousel__play-pause'; playButton.addEventListener('click', () => continuous.toggle()); group.append(playButton)
      if (o.controls.counter) { counter = doc.createElement('span'); counter.className = 'carousel__counter'; group.append(counter) }
      viewport.querySelector(':scope > .carousel')?.append(group)
    }
    instance.on('slide:change', syncSelection); instance.on('resize', syncSelection)
    instance.on('autoplay:state', state => { if (!disposed && engine === instance) { playing = state.active; renderCaption() } })
    instance.on('autoscroll:state', state => { if (!disposed && engine === instance) { playing = state.active; renderCaption(); syncControls() } })
    syncSelection()
  }

  function validate(next: CarouselProps) {
    const ids = new Set<string>()
    for (const item of next.items) { if (ids.has(item.id)) throw new Error('Duplicate carousel item ID: ' + item.id); ids.add(item.id) }
  }
  try { validate(props); build() } catch (error) { clear(); root.remove(); throw error }
  return {
    get selectedId() { return selectedId },
    update(next) {
      if (disposed) return
      validate(next)
      const previous=props,old=carouselOptions(previous),current=snapshotProps(next),o=carouselOptions(current)
      const sameItems=previous.items.length===current.items.length&&previous.items.every((item,i)=>sameRecord(item,current.items[i]!))
      const sameLabels=sameRecord(previous.labels??{},current.labels??{})
      const samePlugins=old.expanding===o.expanding&&old.showArrows===o.showArrows&&old.navigation===o.navigation&&
        old.thumbnailPosition===o.thumbnailPosition&&old.interval===o.interval&&
        Boolean(previous.autoplay)===Boolean(current.autoplay)&&(previous.autoplayMode??'interval')===(current.autoplayMode??'interval')&&
        (previous.mouseDrag??true)===(current.mouseDrag??true)&&Boolean(previous.parallax)===Boolean(current.parallax)&&
        (previous.pauseOnHover??true)===(current.pauseOnHover??true)&&(previous.pauseOnFocus??true)===(current.pauseOnFocus??true)&&
        Boolean(previous.pauseOnInteraction)===Boolean(current.pauseOnInteraction)
      const sameControls=old.controls.progress===o.controls.progress&&old.controls.counter===o.controls.counter&&sameLabels
      // The upstream update API retains the plugin lifetime. Keep constructor-only
      // changes on the rebuild path; an omitted viewportHeight cannot clear a merge.
      const sameEngine=sameRecord(old.engine,o.engine)
      const canUpdateEngine=!updateContinuous&&old.engine.viewportHeight===o.engine.viewportHeight
      if(engine&&sameItems&&samePlugins&&sameControls&&(sameEngine||canUpdateEngine)&&
        typeof current.transition!=='object'&&typeof previous.transition!=='object'){
        props=current
        try{
          if(!sameEngine)engine.update(o.engine)
          if(!sameRecord(old.continuous,o.continuous))updateContinuous?.(o.continuous)
          renderRoot(o)
        }catch(error){props=previous;throw error}
        return
      }
      // Document.activeElement is retargeted to the enclosing shadow host.
      const tree = root.getRootNode() as Document | ShadowRoot
      const focused = root.contains(tree.activeElement)
      props = current
      build()
      const currentFocus = doc.activeElement
      const lost = !currentFocus || currentFocus === doc.body || currentFocus === doc.documentElement
      if (focused && lost && root.isConnected && !root.hidden) {
        const focusable = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]')]
          .find(candidate => candidate.getClientRects().length && !candidate.closest('[inert]') &&
            candidate.ownerDocument.defaultView?.getComputedStyle(candidate).visibility === 'visible')
        focusable?.focus({ preventScroll: true })
      }
    },
    next() { engine?.next() },
    previous() { engine?.prev() },
    select(id) { const i = props.items.findIndex(item => item.id === id); if (i >= 0) engine?.goTo(i) },
    destroy() { if (disposed) return; disposed = true; try { clear() } finally { root.remove() } },
  }
}
