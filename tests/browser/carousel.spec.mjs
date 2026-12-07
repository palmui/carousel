import {test,expect} from '@playwright/test'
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
