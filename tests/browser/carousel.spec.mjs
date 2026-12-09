import {test,expect} from './coverage-fixture.mjs'
test('mount, selection, update and destroy',async({page})=>{
 await page.goto('/tests/browser/fixture.html')
 const root=page.locator('.palm-ui-carousel'),title=root.locator('.palm-ui-carousel__title')
 const selected=()=>page.evaluate(()=>window.binding.selectedId??null)
 await expect(title).toHaveText('Alpha')
 expect(await selected()).toBe('a')
 const original=await root.elementHandle()
 try{
  const image=root.getByRole('img',{name:'A',exact:true})
  expect(await image.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]})).toEqual([100,100])
  await page.evaluate(()=>window.binding.select('missing'))
  expect(await selected()).toBe('a')
  await page.evaluate(()=>window.binding.select('b'))
  await expect(title).toHaveText('Beta');expect(await selected()).toBe('b')
  await page.evaluate(()=>window.binding.update({items:[...window.items].reverse(),transitionDuration:0}))
  await expect(title).toHaveText('Beta');expect(await selected()).toBe('b')
  expect(await root.evaluate((el,node)=>el===node,original)).toBe(true)
  await page.evaluate(()=>window.binding.next())
  await expect(title).toHaveText('Alpha');expect(await selected()).toBe('a')
  await page.evaluate(()=>window.binding.previous())
  await expect(title).toHaveText('Beta');expect(await selected()).toBe('b')
  await page.evaluate(()=>window.binding.update({items:[window.items[0]],transitionDuration:0}))
  await expect(title).toHaveText('Alpha');expect(await selected()).toBe('a')
  await page.evaluate(()=>window.binding.update({items:[],transitionDuration:0}))
  await expect(root).toBeHidden();expect(await selected()).toBeNull()
  await page.evaluate(()=>window.binding.update({items:window.items,transitionDuration:0}))
  await expect(title).toHaveText('Alpha');expect(await selected()).toBe('a')
  await page.evaluate(()=>{window.binding.destroy();window.binding.destroy()})
  await expect(root).toHaveCount(0)
  expect(await original.evaluate(node=>node.isConnected)).toBe(false)
 }finally{await original.dispose()}
})

test('continuous playback uses accessible SVG controls and cleans old engine on updates',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/tests/browser/fixture.html')
 await page.evaluate(()=>window.binding.update({items:window.items,autoplay:true,autoplayMode:'continuous',counter:true,transitionDuration:0}))
 const root=page.locator('.palm-ui-carousel'),button=root.locator('.carousel__play-pause')
 await expect(button).toBeDisabled()
 await expect(button.locator('svg.carousel__play-pause-icon')).toHaveAttribute('aria-hidden','true')
 // Reduced motion suspends running motion without clearing the enabled autoplay intent.
 await expect(button).toHaveAttribute('aria-label','Pause continuous scrolling')
 await expect(button.locator('svg path')).toHaveCount(2)
 await expect(button).toHaveText('')
 await page.evaluate(()=>window.binding.update({items:[],autoplay:true,autoplayMode:'continuous'}))
 await expect(root).toBeHidden()
 await expect(button).toHaveCount(0)
 await page.evaluate(()=>window.binding.update({items:window.items,autoplay:true,autoplayMode:'continuous',counter:true,transitionDuration:0}))
 await expect(root).toBeVisible()
 await expect(button).toHaveCount(1)
 await expect(button.locator('svg path')).toHaveCount(2)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await expect(button).toBeEnabled()
 await button.click()
 await expect(button).toHaveAttribute('aria-label','Play continuous scrolling')
 await expect(button.locator('svg path')).toHaveCount(1)
 await button.click()
 await expect(button).toHaveAttribute('aria-label','Pause continuous scrolling')
 await expect(button.locator('svg path')).toHaveCount(2)
 await page.evaluate(()=>window.binding.destroy())
 await expect(root).toHaveCount(0)
})

test('decorative and identical updates retain the live continuous engine and playback intent',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/tests/browser/fixture.html')
 const root=page.locator('.palm-ui-carousel')
 await expect(root).toBeVisible()
 await page.evaluate(()=>window.binding.update({items:window.items,autoplay:true,autoplayMode:'continuous',counter:true,transitionDuration:0}))
 const button=root.locator('.carousel__play-pause')
 await expect(button).toBeEnabled()
 await button.click()
 await expect(button).toHaveAttribute('aria-label','Play continuous scrolling')
 const original=await button.elementHandle()
 try{
  await page.evaluate(()=>window.binding.update({items:window.items.map(item=>({...item})),autoplay:true,autoplayMode:'continuous',counter:true,transitionDuration:0,arrowPosition:'outside',scrollSpeed:65}))
  await expect(root).toHaveAttribute('data-arrow-position','outside')
  expect(await button.evaluate((node,initial)=>node===initial,original)).toBe(true)
  await expect(button).toHaveAttribute('aria-label','Play continuous scrolling')
  await expect(button).toBeFocused()
  await button.click()
  await expect(button).toHaveAttribute('aria-label','Pause continuous scrolling')
  expect(await button.evaluate((node,initial)=>node===initial,original)).toBe(true)
 }finally{await original.dispose()}
})

test('playback changes preserve caption nodes and update live-region mode',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/tests/browser/fixture.html')
 await page.evaluate(()=>window.binding.update({items:window.items,autoplay:true,autoplayMode:'continuous',transitionDuration:0}))
 const root=page.locator('.palm-ui-carousel')
 const caption=root.locator('.palm-ui-carousel__caption'),title=caption.locator('.palm-ui-carousel__title')
 const button=root.locator('.carousel__play-pause')
 await expect(button).toBeEnabled()
 await expect(caption).toHaveAttribute('aria-live','off')
 const original=await title.elementHandle()
 try{
  await button.click()
  await expect(caption).toHaveAttribute('aria-live','polite')
  expect(await title.evaluate((node,initial)=>node===initial,original)).toBe(true)
  await button.click()
  await expect(caption).toHaveAttribute('aria-live','off')
  expect(await title.evaluate((node,initial)=>node===initial,original)).toBe(true)
 }finally{await original.dispose()}
 await page.evaluate(()=>window.binding.update({items:[{...window.items[0],title:undefined,description:'Description only'}],transitionDuration:0}))
 await expect(caption.locator('.palm-ui-carousel__title')).toHaveCount(0)
 await expect(caption.locator('.palm-ui-carousel__description')).toHaveText('Description only')
 await page.evaluate(()=>window.binding.update({items:[{...window.items[0],description:'Description only'}],transitionDuration:0}))
 expect(await caption.locator('p').allTextContents()).toEqual(['Alpha','Description only'])
})

for(const mode of ['document','open','closed']){
 test('rebuilding carousel restores only lost owned focus in '+mode,async({page})=>{
  await page.goto('/tests/browser/fixture.html')
  await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Alpha')
  const result=await page.evaluate(async mode=>{
   const {mountCarousel}=await import('/dist/index.js')
   const outer=document.createElement('div')
   outer.style.cssText='display:block;width:600px'
   document.body.append(outer)
   let tree=outer
   if(mode!=='document'){
    const inner=document.createElement('div')
    outer.attachShadow({mode:'closed'}).append(inner)
    tree=inner.attachShadow({mode})
    for(const style of document.head.querySelectorAll('style'))tree.append(style.cloneNode(true))
   }
   const host=document.createElement('div'),sibling=document.createElement('button')
   sibling.textContent='Other control';tree.append(host,sibling)
   const items=window.items
   const props={items,arrows:'always',transitionDuration:0}
   const binding=mountCarousel(host,props)
   const active=()=>host.getRootNode().activeElement
   try{
    binding.select('b')
    const oldControl=host.querySelector('button:not(:disabled),[tabindex="0"]')
    if(!oldControl)throw Error('Missing carousel focus target')
    oldControl.focus()
    const before=active()===oldControl
    binding.update({...props,items:items.map(item=>({...item,title:item.title+' changed'}))})
    const recovered=host.contains(active())&&active()!==oldControl&&!oldControl.isConnected
    const selected=binding.selectedId
    sibling.focus()
    binding.update(props)
    const untouched=active()===sibling
    binding.destroy()
    return {before,recovered,selected,untouched,clean:host.childElementCount===0}
   }finally{binding.destroy();outer.remove()}
  },mode)
  expect(result).toEqual({before:true,recovered:true,selected:'b',untouched:true,clean:true})
 })
}


test('slide factory preserves literal metadata, image accessibility and loading hints',async({page})=>{
 await page.goto('/tests/browser/fixture.html')
 const result=await page.evaluate(async()=>{
  const {createCarouselSlide}=await import('/dist/index.js')
  const item=Object.freeze({...window.items[0],alt:'Accessible image',title:'<b>Title</b>',description:'<i>Description</i>',tag:'<em>Tag</em>',badge:'<strong>Badge</strong>'})
  const read=(eager,expand)=>{
   const frame=createCarouselSlide(document,item,eager,expand)
   const image=frame.querySelector('img')
   const caption=frame.querySelector('.carousel__expand-caption')
   return {
    alt:image.alt,source:image.getAttribute('src'),loading:image.loading,decoding:image.decoding,draggable:image.draggable,
    expandCard:frame.classList.contains('carousel__expand-card'),expandImage:image.classList.contains('carousel__expand-image'),
    caption:caption&&{hidden:caption.getAttribute('aria-hidden'),text:[...caption.children].map(node=>node.textContent)},
    badges:[...frame.querySelectorAll('.palm-ui-carousel__badge')].map(node=>node.textContent),
    nestedMarkup:frame.querySelectorAll('b,i,em,strong').length,
   }
  }
  const expanded=read(true,true),standard=read(false,false)
  const bare=createCarouselSlide(document,{id:'bare',src:item.src,alt:''},false,true)
  const partial=createCarouselSlide(document,{id:'partial',src:item.src,alt:'',description:'Only description'},false,true)
  return {expanded,standard,source:item.src,bare:bare.children.length,partial:[...partial.querySelectorAll('.carousel__expand-caption p')].map(node=>node.textContent)}
 })
 const common={alt:'Accessible image',source:result.source,decoding:'async',draggable:false,badges:['<em>Tag</em>','<strong>Badge</strong>'],nestedMarkup:0}
 expect(result.expanded).toEqual({...common,loading:'eager',expandCard:true,expandImage:true,caption:{hidden:'true',text:['<b>Title</b>','<i>Description</i>']}})
 expect(result.standard).toEqual({...common,loading:'lazy',expandCard:false,expandImage:false,caption:null})
 expect(result.bare).toBe(1)
 expect(result.partial).toEqual(['Only description'])
})

test('expanded carousel updates its accessible caption and retains the selected item when switching layouts',async({page})=>{
 await page.goto('/tests/browser/fixture.html')
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Alpha')
 await page.evaluate(()=>{
  window.expandedItems=window.items.map((item,index)=>({...item,description:'Description '+index,tag:'Tag '+index,badge:'Badge '+index}))
  window.binding.update({items:window.expandedItems,layout:'expand',transitionDuration:0})
 })
 const root=page.locator('.palm-ui-carousel'),caption=root.locator('.palm-ui-carousel__caption')
 await expect(caption).toHaveClass(/palm-ui-carousel__caption--visually-hidden/)
 await expect(caption).toHaveAttribute('aria-live','polite')
 const slide=root.locator('.carousel__expand-card').filter({has:page.getByRole('img',{name:'A',exact:true})})
 await expect(slide.locator('.carousel__expand-caption')).toHaveAttribute('aria-hidden','true')
 await expect(slide.locator('.carousel__expand-title')).toHaveText('Alpha')
 await expect(slide.locator('.carousel__expand-meta')).toHaveText('Description 0')
 await expect(slide.locator('.palm-ui-carousel__badge--tag')).toHaveText('Tag 0')
 await expect(slide.locator('.palm-ui-carousel__badge--badge')).toHaveText('Badge 0')
 await page.evaluate(()=>window.binding.select('b'))
 await expect(caption.locator('.palm-ui-carousel__title')).toHaveText('Beta')
 await expect(caption.locator('.palm-ui-carousel__description')).toHaveText('Description 1')
 await page.evaluate(()=>window.binding.update({items:[...window.expandedItems].reverse(),layout:'standard',transitionDuration:0}))
 await expect(caption).not.toHaveClass(/palm-ui-carousel__caption--visually-hidden/)
 await expect(caption.locator('.palm-ui-carousel__title')).toHaveText('Beta')
 await expect(root.locator('.carousel__expand-caption')).toHaveCount(0)
 expect(await page.evaluate(()=>window.binding.selectedId)).toBe('b')
})

test('duplicate item updates are rejected before replacing the current carousel or changing its selection',async({page})=>{
 await page.goto('/tests/browser/fixture.html')
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Alpha')
 const result=await page.evaluate(()=>{
  const {binding,items}=window
  binding.select('b')
  const root=document.querySelector('.palm-ui-carousel'),markup=root.outerHTML,nodes=[...root.querySelectorAll('img,button')]
  let error
  try{binding.update({items:[items[0],{...items[0],title:'Duplicate'}],indicator:'none'})}catch(cause){error=cause.message}
  const current=[...root.querySelectorAll('img,button')]
  return {error,selected:binding.selectedId,sameRoot:document.querySelector('.palm-ui-carousel')===root,sameMarkup:root.outerHTML===markup,
   retained:current.length===nodes.length&&current.every((node,i)=>node===nodes[i])}
 })
 expect(result).toEqual({error:'Duplicate carousel item ID: a',selected:'b',sameRoot:true,sameMarkup:true,retained:true})
 await page.evaluate(()=>window.binding.select('a'))
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Alpha')
 expect(await page.evaluate(()=>window.binding.selectedId)).toBe('a')
})
