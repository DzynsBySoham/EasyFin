const {test,expect}=require('@playwright/test');
async function ready(page){await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();}
test('screenshot examples auto-detect through real typing and save independently',async({page})=>{
 await ready(page);for(const description of ['Burger','Vadapav','Vada pav','VADAPAV','burgers','Pizza','fries','noodles','icecream','wada paav']){
 await page.locator('#qaAmount').fill('16');await page.locator('#qaDesc').fill(description);await expect(page.locator('#qaCategoryText'),description).toHaveText('Food');await expect(page.locator('#qaSlide')).toHaveAttribute('aria-disabled','false');await expect(page.locator('#overlay')).toBeHidden();
 await page.locator('#qaSlide').focus();for(let i=0;i<10;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await expect(page.locator('#qaAmount')).toHaveValue('');
 }
 expect(await page.evaluate(()=>DB.all('expenses').then(x=>x.length))).toBe(10);await page.reload();expect(await page.evaluate(()=>DB.all('expenses').then(x=>x.every(e=>e.category==='food')))).toBe(true);
});
test('known terms are not blocked by a pending learned-keyword read; latest typed description wins',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{const original=DB.all;let complete;DB.all=s=>s==='categoryKeywords'?new Promise(r=>complete=r):original(s);document.querySelector('#qaAmount').value='16';document.querySelector('#qaDesc').value='Burger';const pending=detectQACategory();const instant={category:qaCategory,disabled:document.querySelector('#qaSlide').getAttribute('aria-disabled')};complete([]);await pending;DB.all=original;return instant;});expect(result).toEqual({category:'food',disabled:'false'});
 await page.locator('#qaDesc').fill('Metro');await expect(page.locator('#qaCategoryText')).toHaveText('Travel');await page.locator('#qaDesc').fill('Vadapav');await expect(page.locator('#qaCategoryText')).toHaveText('Food');
});
test('release identifiers agree and update action protects draft and saved records',async({page})=>{
 await ready(page);await page.evaluate(()=>DB.add('expenses',{id:'kept',amount:10,description:'coffee',category:'food',date:new Date().toISOString(),month:monthKey(new Date())}));
 const build=await page.evaluate(()=>APP_BUILD);expect(await (await page.request.get('/version.json')).json()).toEqual({build});expect(await page.locator('script[src]').evaluateAll(s=>s.every(x=>new URL(x.src).searchParams.get('v')==='11'))).toBe(true);
 await page.locator('#qaAmount').fill('16');await page.locator('#qaDesc').fill('Vadapav');await page.evaluate(()=>checkAppUpdate());await expect(page.locator('#reloadApp')).toBeVisible();await page.locator('#reloadApp').click();await expect(page.locator('#updateStatus')).toContainText('Save or discard');await page.locator('#sheet .close-x').click();await expect(page.locator('#qaDesc')).toHaveValue('Vadapav');expect(await page.evaluate(()=>DB.get('expenses','kept').then(e=>e.amount))).toBe(10);
 await page.route('**/version.json',r=>r.fulfill({contentType:'application/json',body:'{"build":"999"}'}));await page.evaluate(()=>checkAppUpdate());await expect(page.locator('#updateStatus')).toContainText('999');await page.locator('#sheet .close-x').click();
 await page.route('**/version.json',r=>r.abort());await page.evaluate(()=>checkAppUpdate());await expect(page.locator('#updateStatus')).toContainText('Cannot check');await expect(page.locator('#reloadApp')).toBeHidden();
});
test('versioned dictionary survives offline reload with automatic matching',async({page,context})=>{
 await ready(page);await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await expect(page.locator('#quickTitle')).toBeVisible();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);await context.setOffline(true);await page.reload();await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('16');await page.locator('#qaDesc').fill('Vadapav');await expect(page.locator('#qaCategoryText')).toHaveText('Food');await page.locator('#qaDesc').fill('Burger');await expect(page.locator('#qaCategoryText')).toHaveText('Food');await expect(page.locator('#qaSlide')).toHaveAttribute('aria-disabled','false');await context.setOffline(false);
});
test('stale unversioned dictionary cache cannot replace versioned files or erase records',async({page,context})=>{
 await ready(page);await page.evaluate(async()=>{await navigator.serviceWorker.ready;const cache=await caches.open('easyfin-v9');await cache.put('/js/categorize.js',new Response('throw new Error("stale dictionary");',{headers:{'Content-Type':'application/javascript'}}));await DB.add('expenses',{id:'old-data',amount:123,description:'Existing',category:'food',date:new Date().toISOString(),month:monthKey(new Date())});});
 await page.reload();await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('16');await page.locator('#qaDesc').fill('Vadapav');await expect(page.locator('#qaCategoryText')).toHaveText('Food');expect(await page.evaluate(()=>DB.get('expenses','old-data').then(x=>x.amount))).toBe(123);
 await context.setOffline(true);await page.reload();await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('16');await page.locator('#qaDesc').fill('Burger');await expect(page.locator('#qaCategoryText')).toHaveText('Food');expect(await page.evaluate(()=>DB.get('expenses','old-data').then(x=>x.amount))).toBe(123);await context.setOffline(false);
});
