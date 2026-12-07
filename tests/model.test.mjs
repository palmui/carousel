import test from 'node:test'
import assert from 'node:assert/strict'
import { carouselOptions } from '../dist/index.js'
const items = [{id:'a',src:'a.jpg',alt:'A'},{id:'b',src:'b.jpg',alt:'B'}]
test('default options are stable', () => { const o=carouselOptions({items}); assert.equal(o.engine.slidesPerView,1); assert.equal(o.indicator,'dots'); assert.equal(o.interval,7000) })
test('expand and invalid numbers are normalized', () => { const o=carouselOptions({items,layout:'expand',transition:'fade',gap:-1,slidesPerView:Infinity,interval:0}); assert.equal(o.engine.transition,'slide'); assert.equal(o.engine.gap,12); assert.equal(o.engine.slidesPerView,1); assert.equal(o.interval,7000) })
test('indicators, thumbnails and counters are normalized', () => { assert.equal(carouselOptions({items,indicator:false}).navigation,'none'); assert.equal(carouselOptions({items,indicator:'counter'}).controls.counter,true); assert.equal(carouselOptions({items,indicator:'thumbnails',thumbnailPosition:'right'}).thumbnailPosition,'right'); assert.equal(carouselOptions({items,peek:true}).engine.slidesPerView,1.12) })
