import {test,expect} from './coverage-fixture.mjs'

for(const mode of ['document','open','closed']){
  for(const handoff of [false,true]){
    test('native carousel '+(handoff?'respects external focus':'restores visible focus')+' at the first slide in '+mode,async({page})=>{
      await page.goto('/tests/browser/fixture.html')
      await expect(page.locator('#host .palm-ui-carousel__title')).toHaveText('Alpha')
      const result=await page.evaluate(async({mode,handoff})=>{
        const {mountCarousel}=await import('/dist/index.js')
        const outer=document.createElement('div'),outside=document.createElement('button')
        outside.textContent='Other control';outer.style.width='600px'
        document.body.append(outer,outside)
        let tree=outer
        if(mode!=='document'){
          const inner=document.createElement('div')
          outer.attachShadow({mode:'closed'}).append(inner)
          tree=inner.attachShadow({mode})
          for(const style of document.head.querySelectorAll('style'))tree.append(style.cloneNode(true))
        }
        const host=document.createElement('div');tree.append(host)
        const props={items:window.items,arrows:'always',transitionDuration:0}
        const binding=mountCarousel(host,props)
        const old=host.querySelector('.carousel__arrow--next'),prev=host.querySelector('.carousel__arrow--prev')
        const active=()=>host.getRootNode().activeElement
        try{
          if(!old||!prev||prev.getClientRects().length||!old.getClientRects().length)throw Error('Expected only the next arrow to be visible')
          old.focus()
          if(active()!==old)throw Error('Initial focus was not established')
          let calls=0
          if(handoff)old.addEventListener('blur',()=>{calls++;outside.focus()},{once:true})
          binding.update({...props,items:props.items.map(item=>({...item,title:'Updated '+item.title}))})
          const focus=active()
          return {
            external:document.activeElement===outside,
            visibleInside:host.contains(focus)&&!!focus?.getClientRects().length,
            oldDetached:!old.isConnected,selection:binding.selectedId,
            caption:host.querySelector('.palm-ui-carousel__title').textContent,calls,
          }
        }finally{binding.destroy();outer.remove();outside.remove()}
      },{mode,handoff})
      expect(result).toEqual({external:handoff,visibleInside:!handoff,oldDetached:true,selection:'a',caption:'Updated Alpha',calls:handoff?1:0})
    })
  }
}
