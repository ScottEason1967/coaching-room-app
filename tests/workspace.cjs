const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
 try {
  const pg=await browser.newPage({viewport:{width:1366,height:850},serviceWorkers:'block'});
  const errors=[];
  pg.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  pg.setDefaultTimeout(4500);
  await pg.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!=='http://127.0.0.1:8765')return r.abort();
    if(url.pathname==='/js/config.js')return r.fulfill({contentType:'text/javascript',body:"export default {url:'',anonKey:''}"});
    const file=path.join(__dirname,'..',url.pathname);
    return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
  });
  await pg.goto('http://127.0.0.1:8765/index.html');
  const go=async route=>{
    await pg.evaluate(route=>{location.hash='#/'+route},route);
    await pg.waitForFunction(route=>document.body.dataset.page===route.split('/')[0],route);
    await pg.waitForTimeout(80);
    assert.doesNotMatch(await pg.innerText('#view'),/Something went wrong/);
  };
  const click=s=>pg.locator(s).first().click();
  await pg.waitForSelector('#weekPlanner');
  await pg.keyboard.press('Control+k');
  await pg.fill('#lookup','player 12');await click('.hits .pin');
  await pg.keyboard.press('Escape');
  assert.match(await pg.innerText('#favourites'),/Player 12/);
  await click('#favourites a');await pg.waitForURL('**#/player/*');
  await go('squad');
  await pg.fill('.rosterSearch input','Player 12');
  assert.equal(await pg.locator('#squadList>.item:visible').count(),1);
  await pg.selectOption('.rosterSearch select','active');
  assert.equal(await pg.locator('#squadList>.item:visible').count(),0);
  console.log('Search, pins and roster passed');
  await go('home');await click('[data-week="1"]');
  const day=await pg.getAttribute('[data-date]','data-date');
  await click('[data-date]');await click('[data-new=session]');await pg.waitForURL('**#/session/*');
  const sid=await pg.evaluate(async day=>{
    const S=await import('./js/store.js');
    const rec=S.sessions(S.team().id)[0];if(rec.date!==day)throw Error('session date');
    const d=S.create('drill',null,{name:'Wide combinations',items:[],arrows:[],type:'Warm-up'});
    rec.theme='Build wide'; rec.time='19:15';rec.length=45;
    rec.blocks=[{id:'first',drillId:d.id,minutes:20,talk:3},{id:'last',drillId:d.id,minutes:30,talk:2}];
    S.put(rec);return rec.id;
  },day);
  await go('home');await go('session/'+sid);
  assert.match(await pg.innerText('#sessionClock'),/20:05/);
  assert.match(await pg.innerText('#sessionClock'),/5 min over/);
  await click('#sessionClock button');
  await pg.fill('[data-f="blocks.0.minutes"]','15');
  assert.match(await pg.innerText('#sessionClock'),/On time/);
  await go('home');await click('[data-week="1"]');await click('[data-date]');await click('[data-new=match]');
  await pg.waitForURL('**#/match/*');
  const mid=await pg.evaluate(async day=>{
    const S=await import('./js/store.js');
    const m=S.matches(S.team().id)[0];if(m.date!==day)throw Error('fixture date');
    m.opponent='City';m.plan.keys='Press the first pass';S.put(m);return m.id;
  },day);
  await go('home');await click('[data-week="1"]');assert.equal(await pg.locator('.agenda a').count(),2);
  await go('match/'+mid);await click('#briefing');assert.match(await pg.innerText('.brief'),/Press the first pass/);await pg.keyboard.press('Escape');
  console.log('Calendar, live schedule and match briefing passed');
  await go('home');
  const drill=await pg.evaluate(async()=> (await import('./js/views/drill.js')).newDrill().id);
  await go('drill/'+drill);
  await click('[data-tool="arrow:run"]');
  const canvas=pg.locator('#dc');
  await canvas.scrollIntoViewIfNeeded();
  await canvas.click({position:{x:50,y:50}});
  await canvas.click({position:{x:120,y:130}});
  await click('#undoB');await click('#redoB');
  await go('home');
  assert.equal(await pg.evaluate(async id=>(await import('./js/store.js')).get(id).arrows.length,drill),1);
  console.log('Drill drawing, undo and redo passed');
  const safety=await pg.evaluate(async()=>{
    const S=await import('./js/store.js');
    const original=S.exportAll(), file=JSON.parse(original);
    const test={...file.recs.find(r=>r.kind==='player'),id:'test-only',name:'Test'};
    const backup=recs=>JSON.stringify({...file,recs});
    S.previewImport(original);
    let rejected=false,full=false;
    try{S.importAll(backup([test,null]))}catch{rejected=!S.get(test.id)}
    const setter=Storage.prototype.setItem;
    Storage.prototype.setItem=()=>{throw Error('full')};
    try{S.importAll(backup([test]))}catch{full=!S.get(test.id)}
    S.flush(); Storage.prototype.setItem=setter;
    const warned=!!document.querySelector('#saveAlert');
    S.flush();
    const imported=S.importAll(backup([test]));
    return [rejected,full,warned,!document.querySelector('#saveAlert'),imported,S.importAll(backup([test]))];
  });
  assert.deepEqual(safety,[true,true,true,true,1,0]);
  await pg.reload();await pg.waitForSelector('#weekPlanner');
  assert.match(await pg.innerText('#favourites'),/Player 12/);
  await pg.addInitScript(()=>localStorage.setItem('coachingroom.v1','{bad'));
  await pg.reload();await pg.waitForSelector('#recover');
  assert.equal(await pg.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return localStorage.getItem('coachingroom.v1')}),'{bad');
  await pg.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"export default {url:'https://example.invalid',anonKey:'test'}"}));
  await pg.route('**/vendor/supabase.js',r=>r.fulfill({contentType:'text/javascript',body:`
    window.supabase={createClient:()=>({rpc:async()=>{
      await new Promise(resolve=>setTimeout(resolve,200));
      return {data:{ok:true,kind:'match',data:{match:{opponent:'Test team'}},updated_at:new Date().toISOString()}};
    }})};`}));
  await pg.goto('http://127.0.0.1:8765/view.html#local-test-share-000001');
  assert.equal(await pg.isChecked('#rem'),false);
  await pg.fill('[data-i="0"]','1234');
  await click('#rf');
  await pg.waitForTimeout(350);
  const remembered=()=>pg.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('cr.pin.')));
  assert.equal(await remembered(),false);
  await click('#rf'); await click('#lo');await pg.waitForTimeout(400);
  assert.equal(await pg.isVisible('#pf'),true);
  await pg.check('#rem');
  await pg.fill('[data-i="0"]','1234');
  await pg.waitForSelector('#lo');
  assert.equal(await remembered(),true);
  await click('#lo');
  assert.equal(await remembered(),false);
  console.log('Shared page PIN preference and lock during refresh passed');
  assert.deepEqual(errors,[]);
  console.log('Backup validation, quota failure and corrupt data protection passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
