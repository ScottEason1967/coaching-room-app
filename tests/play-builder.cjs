const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
 try {
 for (const [width,height,futsal] of [[390,844,false],[1280,800,false],[360,800,true]]) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(3500);
  // Serve this checkout directly. No live services or existing browser storage.
  await page.route('**/*', route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://127.0.0.1:8765') return route.abort();
    if(url.pathname==='/js/config.js') return route.fulfill({contentType:'text/javascript',body:"export default {url:'',anonKey:''}"});
    const file=require('path').join(__dirname,'..',url.pathname);
    return require('fs').existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  });
  await page.goto('http://127.0.0.1:8765/index.html');
  await page.waitForTimeout(700);
  await page.evaluate(async()=> (await import('./js/store.js')).setMeta('startHereDone',true));
  if(futsal){
    await page.evaluate(()=>location.hash='#/team/new');
    await page.click('#tSp [data-sp=futsal]'); await page.fill('#tN','Test'); await page.click('#tGo'); await page.waitForTimeout(600);
  }
  const id=await page.evaluate(async futsal=>{
    const S=await import('./js/store.js'), B=await import('./js/views/board.js'), t=S.team();
    const f=B.newBoardFrame(t.id,futsal?'3-1':'4-3-3','');
    const player=f.items.find(i=>i.kind==='us');
    player.x=futsal?5:15;player.y=futsal?24:65;
    return S.create('board',t.id,{name:'Build from the back',type:'sketch',frames:[f]}).id;
  },futsal);
  await page.evaluate(id=>location.hash='#/board/'+id,id);
  await page.waitForSelector('#pitch #cg');
  const click=s=>page.locator(s).first().click();
  const frames=()=>page.locator('.fchip').count();
  const hint=()=>page.innerText('#moveHint');
  const tap=async(x,y)=>{
    const p=await page.evaluate(([x,y])=>{
      const pt=new DOMPoint(x,y).matrixTransform(document.querySelector('#pitch #cg').getScreenCTM());
      return [pt.x,pt.y];
    },[x,y]);
    await page.touchscreen.tap(...p);
  };
  await page.waitForTimeout(200);
  if(process.env.SHOTS) await page.screenshot({path:'../board'+width+'.png'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const [x,y]=futsal?[5,24]:[15,65];
  await tap(x,y);await click('[data-bar=ball]');
  assert.match(await hint(),/target/);
  await tap(x,y-8);
  assert.match(await hint(),/moves the ball/);
  await click('[data-tool="arrow:run"]');await tap(x,y);await tap(x+4,y-5);
  assert.match(await hint(),/1 player and the ball/);
  await page.selectOption('#pace','2');await click('#playB');
  await page.waitForSelector('#playB[aria-label=Play]');
  assert.equal(await frames(),1);
  await click('#present');
  await page.waitForSelector('.stage svg');
  assert.equal(await page.innerText('.showCaption'),'');
  await click('#nextStep');assert.equal(await page.innerText('#progress'),'2 / 2');
  await click('#toggleNotes');assert.equal(await page.innerText('.showCaption'),'Preview');
  await click('#showPlay');await page.waitForTimeout(750);
  await click('#finishShow');assert.equal(await frames(),1);
  await click('#advance');assert.equal(await frames(),2);
  assert.equal(await page.locator('#scrim').count(),0);
  const stored=await page.evaluate(async id=>(await import('./js/store.js')).get(id).frames,id);
  assert.equal(stored[0].arrows.length,2);
  assert.equal(stored[1].arrows.length,0);
  assert.ok(Math.abs(stored[1].items.find(i=>i.kind==='us').x-x-4)<0.6);
  await click('#playB');await click('#playB');await click('[data-fc="0"]');await click('#undoB');assert.equal(await frames(),1);
  await click('#redoB');assert.equal(await frames(),2);
  // Drag drawing still works alongside two taps.
  await click('[data-tool="arrow:run"]');
  const point=await page.evaluate(()=>{
    const player=document.querySelector('#pitch [data-t=i]');
    const m=player.getScreenCTM();
    return [m.e,m.f];
  });
  await page.mouse.move(...point);await page.mouse.down();
  await page.mouse.move(point[0]+30,point[1]-30,{steps:5});await page.mouse.up();
  assert.match(await hint(),/moves 1 player/);
  await click('#nextB');await click('#nfBlank');assert.equal(await frames(),3);
  await page.fill('#fN','Running');await page.keyboard.press('n');assert.equal(await frames(),3);
  await page.locator('#fN').blur();
  for(let i=0;i<8;i++) await page.keyboard.press('n');
  assert.equal(await frames(),11);
  assert.ok(await page.evaluate(()=>document.querySelector('.fchip.on').getBoundingClientRect().right<=document.querySelector('#advance').getBoundingClientRect().left));
  await page.reload();await page.waitForSelector('#pitch');assert.equal(await frames(),11);
  assert.deepEqual(errors,[]);
  console.log('Passed',width,futsal?'futsal':'football');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
