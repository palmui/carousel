import {test,expect} from './coverage-fixture.mjs'
test('mount, selection, update and destroy',async({page})=>{
 await page.goto('/tests/browser/fixture.html')
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Alpha')
 await page.evaluate(()=>window.binding.select('b'))
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Beta')
 await page.evaluate(()=>window.binding.update({items:[...window.items].reverse(),transitionDuration:0}))
 await expect(page.locator('.palm-ui-carousel__title')).toHaveText('Beta')
 await page.evaluate(()=>window.binding.destroy())
 await expect(page.locator('.palm-ui-carousel')).toHaveCount(0)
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
 await button.evaluate(node=>node.dataset.identity='retained')
 await page.evaluate(()=>window.binding.update({items:window.items.map(item=>({...item})),autoplay:true,autoplayMode:'continuous',counter:true,transitionDuration:0,arrowPosition:'outside',scrollSpeed:65}))
 await expect(root).toHaveAttribute('data-arrow-position','outside')
 await expect(button).toHaveAttribute('data-identity','retained')
 await expect(button).toHaveAttribute('aria-label','Play continuous scrolling')
 await expect(button).toBeFocused()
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
 await title.evaluate(node=>node.dataset.identity='retained')
 await button.click()
 await expect(caption).toHaveAttribute('aria-live','polite')
 await expect(title).toHaveAttribute('data-identity','retained')
 await button.click()
 await expect(caption).toHaveAttribute('aria-live','off')
 await expect(title).toHaveAttribute('data-identity','retained')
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
