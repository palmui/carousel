import test from 'node:test'
import assert from 'node:assert/strict'
import { carouselOptions } from '../dist/index.js'

const items = Object.freeze(['a', 'b', 'c'].map(id => Object.freeze({ id, src: `${id}.jpg`, alt: id })))

test('documented carousel defaults leave optional controls disabled and use the standard layout', () => {
  const options = carouselOptions({ items })
  assert.equal(options.expanding, false)
  assert.equal(options.engine.orientation, 'horizontal')
  assert.equal(options.engine.layout, 'standard')
  assert.equal(options.engine.expandVisible, 2.5)
  assert.equal(options.engine.expandRatio, 2.5)
  assert.equal(options.engine.expandPeek, 32)
  assert.equal(options.engine.transitionDuration, 400)
  assert.equal(options.engine.loop, false)
  assert.equal(options.controls.counter, false)
  assert.equal(options.controls.progress, false)
  assert.equal(options.showArrows, true)
})

test('expand layout uses its own visible-card configuration and leaves unspecified viewport height to the engine', () => {
  const options = carouselOptions({ items, layout: 'expand', slidesPerView: 2, peek: true, expandVisible: 3, expandRatio: 4, expandPeek: 24 })
  assert.equal(options.expanding, true)
  assert.equal(options.engine.layout, 'expand')
  assert.equal(options.engine.slidesPerView, 1)
  assert.equal(options.engine.expandVisible, 3)
  assert.equal(options.engine.expandRatio, 4)
  assert.equal(options.engine.expandPeek, 24)
  assert.equal(Object.hasOwn(carouselOptions({ items, orientation: 'vertical' }).engine, 'viewportHeight'), false)
})

test('every indicator mode maps independently of progress, counter and localized controls', () => {
  for (const [indicator, navigation, counter] of [
    ['dots', 'dots', false], ['bars', 'dots', false], ['progress', 'dots', false],
    ['counter', 'none', true], ['thumbnails', 'thumbnails', false], ['none', 'none', false],
  ]) {
    const options = carouselOptions({ items, indicator })
    assert.equal(options.indicator, indicator)
    assert.equal(options.navigation, navigation, indicator)
    assert.equal(options.controls.counter, counter, indicator)
    assert.equal(options.controls.progress, false, indicator)
  }
  const labels = Object.freeze({ play: 'Start', pause: 'Stop', counter: 'Photo', controls: 'Photo navigation' })
  const options = carouselOptions({ items, indicator: 'none', progress: 'bar', counter: true, labels })
  assert.equal(options.navigation, 'none')
  assert.equal(options.controls.progress, 'bar')
  assert.equal(options.controls.counter, true)
  assert.deepEqual(options.controls.labels, labels)
})
