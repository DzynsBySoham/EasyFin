const {test,expect}=require('@playwright/test');
test('expanded local dictionary, phrase boundaries, contexts and learned overrides',async({page})=>{
 await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();
 const cases={"McDonald's":'food','Wow! Momo':'food','Wada Pav':'food','Cutting Chai':'food','Magicpin Food':'food','Zudio':'clothes',"Levi’s":'clothes','H&M':'clothes','U.S. Polo Assn.':'clothes','local':'travel','Mumbai Local':'travel','Dadar train ticket':'travel','local bus fare':'travel','Dadar cafe':'food','local vegetables':'groceries','Dadar':'travel','Local':'travel','BEST':'travel','More':'groceries','PT':'fitness','W':'clothes','more coffee':'food','PT gym session':'fitness','W kurti':'clothes','more supermarket groceries':'groceries','DMart':'groceries','D-Mart':'groceries','Tea Powder':'groceries','Poha':'food','Poha 1kg packet':'groceries','JioHotstar':'subscriptions','Apple Music':'subscriptions','Apple Store':'electronics','Gym Membership':'fitness','PVR':'entertainment','Tata 1mg':'healthcare','Lakme Salon':'personal-care','Nykaa sunscreen':'personal-care','Nykaa lipstick':'beauty','Nykaa':'beauty','Physics Wallah':'education','Cult.fit':'fitness','Power Bank':'electronics','BEST Electricity':'utilities','JioFiber':'utilities','Home Repair':'home','Birthday Gift':'gifts','Amazon':'shopping','Amazon Electronics':'electronics','MakeMyTrip hotel':'travel-stay','MakeMyTrip flight ticket':'travel','Booking.com':'travel-stay','Credit Card Bill':'finance','Pet Shampoo':'pets','Camera Rental':'hobbies','musical keyboard':'hobbies','keyboard':'electronics','Starbucks':'food','Starbucks friends meetup':'socialising','Temple Donation':'donations','pooja flowers':'donations','flowers':'gifts','Engine Oil':'vehicle','Vehicle Servicing':'vehicle','Convenience Fee':'miscellaneous','unknown random merchant':null,'cabinet':null,'steamroller':null,'olive':null,'trainers':null,'sbi bank charges':'finance'};
 for(const [text,category] of Object.entries(cases))expect(await page.evaluate(t=>categorize(t),text),text).toBe(category);
 await page.evaluate(()=>rememberKeyword('Starbucks','socialising'));expect(await page.evaluate(()=>categorize('Starbucks coffee'))).toBe('socialising');
 // Every listed phrase is recognized; overlaps may intentionally resolve to one category.
 const missing=await page.evaluate(async()=>{const missing=[];for(const words of Object.values(BUILTIN_KEYWORDS))for(const w of words)if(!await categorize(w))missing.push(w);return missing;});expect(missing).toEqual([]);
});
test('new category save, filter, editor, backup validation and reload retain legacy records',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('easyfin-onboarded','1'));await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('90');await page.locator('#qaDesc').fill('DMart');await expect(page.locator('#qaCategoryText')).toHaveText('Groceries');await page.locator('#qaSlide').focus();for(let i=0;i<10;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await expect(page.locator('#qaAmount')).toHaveValue('');await page.locator('#quickClose').click();
 await page.evaluate(async()=>{await DB.add('expenses',{id:'legacy-movie',description:'Legacy movie',amount:10,category:'movies',date:new Date().toISOString(),month:monthKey(new Date())});await refresh();});await page.locator('.dock-btn[data-view="expenses"]').click();await page.locator('#catChips [data-c="groceries"]').click();await expect(page.locator('#expenseList .txn')).toHaveCount(1);await page.locator('#expenseList .txn-edit').click();await expect(page.locator('#editCategory')).toHaveValue('groceries');await page.locator('#editCategory').selectOption('healthcare');await page.locator('#saveRecord').click();await expect(page.locator('#overlay')).toBeHidden();await page.locator('#catChips [data-c="healthcare"]').click();await expect(page.locator('#expenseList .txn')).toHaveCount(1);
 expect(await page.evaluate(async()=>{const d={app:'EasyFin',schemaVersion:1};for(const store of ['expenses','income','clients','subscriptions','subscriptionPayments','categoryKeywords','settings'])d[store]=await DB.all(store);validateBackup(d);return true;})).toBe(true);await page.reload();expect(await page.evaluate(()=>DB.get('expenses','legacy-movie').then(x=>x.category))).toBe('movies');
});
test('typing every listed shorthand auto-selects and enables save without opening a picker',async({page})=>{
 await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('50');
 for(const [description,label] of [['local','Travel'],['Local','Travel'],['BEST','Travel'],['Dadar','Travel'],['More','Groceries'],['W','Clothes'],['PT','Fitness'],['Dadar cafe','Food'],['local vegetables','Groceries'],['Wow! Momo','Food'],['Tea Powder','Groceries'],['Movie Ticket','Entertainment'],['H&M','Clothes'],['Pet Food','Pets']]){
  await page.locator('#qaDesc').fill(description);await expect(page.locator('#qaCategoryText'),description).toHaveText(label);await expect(page.locator('#qaSlide'),description).toHaveAttribute('aria-disabled','false');await expect(page.locator('#overlay')).toBeHidden();
 }
 await page.locator('#qaDesc').fill('local');await expect(page.locator('#qaCategoryText')).toHaveText('Travel');await page.locator('#qaSlide').focus();for(let i=0;i<10;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await expect(page.locator('#qaAmount')).toHaveValue('');
 const saved=await page.evaluate(()=>DB.all('expenses'));expect(saved).toHaveLength(1);expect(saved[0]).toMatchObject({description:'local',category:'travel',amount:50});await page.reload();await expect(page.locator('#quickTitle')).toBeVisible();expect(await page.evaluate(()=>DB.all('expenses').then(x=>x[0].category))).toBe('travel');
});
test('all built-in descriptions reach the real input auto-detection path, no manual selection',async({page})=>{
 test.setTimeout(60000);await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();
 const failures=await page.evaluate(async()=>{
  const input=document.querySelector('#qaDesc'),amount=document.querySelector('#qaAmount');amount.value='25';amount.dispatchEvent(new Event('input',{bubbles:true}));const failures=[];
  for(const phrase of [...new Set(Object.values(BUILTIN_KEYWORDS).flat())]){
   input.value=phrase;await detectQACategory();
   if(!qaCategory||document.querySelector('#qaSlide').getAttribute('aria-disabled')!=='false'||!document.querySelector('#overlay').hidden)failures.push(phrase);
  }
  return failures;
 });expect(failures).toEqual([]);
});
test('case and internal spacing variants auto-select without substring false positives',async({page})=>{
 await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();await page.locator('#qaAmount').fill('35');
 for(const text of ['vadapav','vada pav','VADAPAV','VaDa PaV','  VADA   PAV  ','vada-pav','vada_pav','va da pav']){
  await page.locator('#qaDesc').fill(text);await expect(page.locator('#qaCategoryText')).toHaveText('Food');await expect(page.locator('#qaSlide')).toHaveAttribute('aria-disabled','false');await expect(page.locator('#overlay')).toBeHidden();
 }
 const cases={'BURGERKING':'food','burger king':'food','PA NIPURI':'food','COLDCOFFEE':'food','railwayticket':'travel','LOCALTRAIN':'travel','GYMMEMBERSHIP':'fitness','PETSHAMPOO':'pets','creditcardbill':'finance','amazonprime':'subscriptions','AMAZON ELECTRONICS':'electronics','c a b':'travel','cabinet':null,'steamroller':null,'moreso':null,'ptosis':null,'vada pavlova':'food'};
 for(const [text,category] of Object.entries(cases))expect(await page.evaluate(t=>categorize(t),text),text).toBe(category);
 await page.locator('#qaDesc').fill('VADAPAV');await expect(page.locator('#qaCategoryText')).toHaveText('Food');await page.locator('#qaSlide').focus();for(let i=0;i<10;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await expect(page.locator('#qaAmount')).toHaveValue('');expect(await page.evaluate(()=>DB.all('expenses').then(x=>x[0]))).toMatchObject({description:'VADAPAV',category:'food',amount:35});
 await page.evaluate(()=>rememberKeyword('Vada Pav','socialising'));expect(await page.evaluate(()=>categorize('VADAPAV'))).toBe('socialising');
});
test('every built-in phrase supports lowercase uppercase joined and repeated-space spelling',async({page})=>{
 test.setTimeout(60000);await page.goto('/?action=quick-add');await expect(page.locator('#quickTitle')).toBeVisible();
 const failures=await page.evaluate(async()=>{const failures=[];for(const word of new Set(Object.values(BUILTIN_KEYWORDS).flat())){
  const standard=categoryText(word),expected=await categorize(standard);
  for(const variant of [standard.toUpperCase(),standard.replace(/ /g,''),standard.replace(/ /g,'   ')]){
   const actual=await categorize(variant);if(actual!==expected)failures.push({word,variant,expected,actual});
  }
 }return failures;});expect(failures).toEqual([]);
});
