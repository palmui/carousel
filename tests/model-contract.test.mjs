import test from 'node:test'
import assert from 'node:assert/strict'
import { carouselOptions, numberOr } from '../dist/index.js'

const items = Object.freeze(['a', 'b', 'c'].map(id => Object.freeze({ id, src: `${id}.jpg`, alt: id })))

test('carousel numeric options preserve finite boundary values and reject invalid numbers', () => {
  assert.equal(numberOr(0, 12, 0), 0)
  assert.equal(numberOr(2.5, 1, 1), 2.5)
  for (const invalid of [undefined, NaN, Infinity, -Infinity, -1]) assert.equal(numberOr(invalid, 12, 0), 12)
  const result = carouselOptions({ items, gap: 0, transitionDuration: 0, expandPeek: 0, expandVisible: 1, expandRatio: 1 })
  assert.equal(result.engine.gap, 0)
  assert.equal(result.engine.transitionDuration, 0)
  assert.equal(result.engine.expandPeek, 0)
  assert.equal(result.engine.expandVisible, 1)
  assert.equal(result.engine.expandRatio, 1)
})

test('carousel limits visible slides to available items and applies peek only to integer layouts with spare items', () => {
  assert.equal(carouselOptions({ items: [], slidesPerView: 5, peek: true }).engine.slidesPerView, 1)
  assert.equal(carouselOptions({ items, slidesPerView: 2, peek: true }).engine.slidesPerView, 2.12)
  assert.equal(carouselOptions({ items, slidesPerView: 2.5, peek: true }).engine.slidesPerView, 2.5)
  assert.equal(carouselOptions({ items, slidesPerView: 5, peek: true }).engine.slidesPerView, 3)
  assert.equal(carouselOptions({ items, slidesPerScroll: 'auto' }).engine.slidesPerScroll, 'auto')
  assert.equal(carouselOptions({ items, slidesPerScroll: 2.9 }).engine.slidesPerScroll, 2)
})

test('carousel maps orientation, viewport size, accessible label and transition to the engine', () => {
  const result = carouselOptions({ items, orientation: 'vertical', viewportHeight: 320, label: '  Photos  ', transition: 'fade', loop: true })
  assert.equal(result.engine.orientation, 'vertical')
  assert.equal(result.engine.viewportHeight, 320)
  assert.equal(result.engine.ariaLabel, 'Photos')
  assert.equal(result.engine.transition, 'fade')
  assert.equal(result.engine.loop, true)
  assert.equal(carouselOptions({ items, orientation: 'vertical', viewportHeight: 0 }).engine.viewportHeight, 400)
  assert.equal(Object.hasOwn(carouselOptions({ items, orientation: 'horizontal', viewportHeight: 320 }).engine, 'viewportHeight'), false)
  assert.equal(carouselOptions({ items, label: '   ' }).engine.ariaLabel, 'Carousel')
})

test('carousel normalizes indicator, progress, arrow and thumbnail options without conflating them', () => {
  const disabled = carouselOptions({ items, indicator: 'none', counter: true, arrows: 'never', progress: 'none', thumbnailPosition: 'left' })
  assert.equal(disabled.navigation, 'none')
  assert.equal(disabled.controls.counter, true)
  assert.equal(disabled.controls.progress, false)
  assert.equal(disabled.showArrows, false)
  assert.equal(disabled.thumbnailPosition, 'bottom')
  const enabled = carouselOptions({ items, indicator: true, progress: 'circle', arrows: 'always' })
  assert.equal(enabled.indicator, 'dots')
  assert.equal(enabled.navigation, 'dots')
  assert.equal(enabled.controls.progress, 'circle')
  assert.equal(enabled.showArrows, true)
  assert.equal(carouselOptions({ items, indicator: 'thumbnails' }).navigation, 'thumbnails')
  assert.equal(carouselOptions({ items, indicator: 'thumbnails' }).thumbnailPosition, 'bottom')
})

test('carousel preserves valid continuous speed and direction and normalizes interval timer boundaries', () => {
  const continuous = carouselOptions({ items, scrollSpeed: 12.5, scrollDirection: 'backward', interval: 0.1 })
  assert.deepEqual(continuous.continuous, { speed: 12.5, direction: 'backward' })
  assert.equal(continuous.interval, 1)
  assert.equal(carouselOptions({ items, interval: 100.6 }).interval, 101)
  assert.equal(carouselOptions({ items, interval: 3_000_000_000 }).interval, 2_147_483_647)
  assert.equal(carouselOptions({ items, interval: NaN }).interval, 7000)
  assert.deepEqual(carouselOptions({ items, scrollSpeed: 0 }).continuous, { speed: 40, direction: 'forward' })
})

test('visible-slide normalization respects each available count and every layout boundary',()=>{
  const sizes=[0,1,2,3,7]
  for(const size of sizes){
    const available=Object.freeze(Array.from({length:size},(_,i)=>Object.freeze({id:String(i),src:'photo.jpg',alt:String(i)})))
    for(const [requested,base] of [[undefined,1],[NaN,1],[0,1],[1,1],[1.5,1.5],[2,2],[6,6],[100,100]]){
      const limit=Math.max(1,size)
      const normal=Math.min(base,limit)
      const withPeek=Number.isInteger(normal)&&normal<limit?normal+.12:normal
      assert.equal(carouselOptions({items:available,slidesPerView:requested,peek:false}).engine.slidesPerView,normal)
      assert.equal(carouselOptions({items:available,slidesPerView:requested,peek:true}).engine.slidesPerView,withPeek)
      assert.equal(carouselOptions({items:available,slidesPerView:requested,peek:true,layout:'expand'}).engine.slidesPerView,1)
    }
  }
})
test('numeric properties use their own defaults and independent inclusive minima',()=>{
  const inputs=[
    ['gap',12,0],['transitionDuration',400,0],['expandPeek',32,0],
    ['expandVisible',2.5,1],['expandRatio',2.5,1],['viewportHeight',400,1],
  ]
  for(const [key,fallback,min] of inputs){
    for(const invalid of [NaN,Infinity,-Infinity,min-.25]){
      const normalized=carouselOptions({items,orientation:'vertical',[key]:invalid})
      assert.equal(normalized.engine[key],fallback,key+' '+invalid)
    }
    for(const value of [min,min+.5,42]){
      assert.equal(carouselOptions({items,orientation:'vertical',[key]:value}).engine[key],value,key)
    }
  }
  for(const value of [NaN,Infinity,-Infinity,-1,0])assert.equal(carouselOptions({items,interval:value}).interval,7000)
  for(const [value,expected] of [[.49,1],[.5,1],[1.49,1],[1.5,2],[2147483646.6,2147483647],[Number.MAX_VALUE,2147483647]]){
    assert.equal(carouselOptions({items,interval:value}).interval,expected)
  }
})
