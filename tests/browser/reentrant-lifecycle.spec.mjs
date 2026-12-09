import {test,expect} from './coverage-fixture.mjs'

test.beforeEach(async({page})=>{
  await page.goto('/tests/browser/fixture.html')
  await expect(page.locator('#host .palm-ui-carousel__title')).toHaveText('Alpha')
})

for(const mode of ['document','open','closed']){
  for(const scenario of ['destroy','replace','empty']){
    test('carousel respects reentrant '+scenario+' during rebuild in '+mode,async({page})=>{
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      const result=await page.evaluate(async({mode,scenario})=>{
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
        const host=document.createElement('div')
        tree.append(host)
        const props={items:window.items,arrows:'always',transitionDuration:0}
        const binding=mountCarousel(host,props)
        const root=host.querySelector('.palm-ui-carousel')
        const oldEngine=root.querySelector('.carousel')
        const oldControl=root.querySelector('.carousel__arrow--next')
        let calls=0,latest
        try{
          if(!oldControl||oldControl.matches(':disabled')||!oldControl.getClientRects().length)throw Error('Expected visible, enabled next arrow')
          oldControl.focus()
          const focused=host.getRootNode().activeElement===oldControl
          if(!focused)throw Error('Initial carousel focus was not established')
          // The browser dispatches blur while the old engine's focused
          // control is being removed. Application code may reenter the API.
          oldControl.addEventListener('blur',()=>{
            calls++
            if(scenario==='destroy')binding.destroy()
            else if(scenario==='empty')binding.update({...props,items:[]})
            else{
              binding.update({...props,items:props.items.map(item=>({...item,title:'Latest '+item.title}))})
              latest=root.querySelector('.carousel')
              binding.select('b')
            }
          },{once:true})
          binding.update({...props,items:props.items.map(item=>({...item,title:'Older '+item.title}))})
          const state={
            focused,calls,oldDetached:!oldEngine.isConnected&&!oldControl.isConnected,
            mounted:host.contains(root),
            hidden:root.hidden,
            engineCount:root.querySelectorAll('.carousel').length,
            latestRetained:scenario==='replace'?!!latest&&latest===root.querySelector('.carousel')&&latest.isConnected:null,
            selection:binding.selectedId??null,
            caption:root.querySelector('.palm-ui-carousel__title')?.textContent??null,
          }
          binding.destroy();binding.destroy()
          state.clean=host.childElementCount===0&&root.querySelectorAll('.carousel').length===0
          // A disposed binding must stay disposed, even after later commands.
          binding.update(props);binding.next()
          state.inactive=host.childElementCount===0&&root.querySelectorAll('.carousel').length===0
          return state
        }finally{binding.destroy();outer.remove()}
      },{mode,scenario})
      expect(result).toMatchObject({
        focused:true,calls:1,oldDetached:true,clean:true,inactive:true,
        mounted:scenario!=='destroy',engineCount:scenario==='replace'?1:0,
        latestRetained:scenario==='replace'?true:null,
      })
      if(scenario==='replace')expect(result).toMatchObject({hidden:false,selection:'b',caption:'Latest Beta'})
      if(scenario==='empty')expect(result).toMatchObject({hidden:true,selection:null,caption:null})
      expect(errors).toEqual([])
    })
  }
}
