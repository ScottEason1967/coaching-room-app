const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const file=process.argv[2] || 'CoachingRoom.html';
const routes=['home','teamhome','training','training/drills','training/programme','matches','analysis','squad','model','more','setpieces','sketch','board/example-play','cloud','pathway','logbook','roles','staff','ideas/drills','mtemplates'];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
 try {
  for(const width of [1366,390,900,320]){
   const p=await browser.newPage({viewport:{width,height:850}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{ if(m.type()==='error')errors.push(m.text().slice(0,150)); });
   p.setDefaultTimeout(5000);
   await p.goto(require('node:url').pathToFileURL(path.resolve(file)).href);
   await p.waitForSelector('#weekPlanner');
   const editors=await p.evaluate(()=>['#nextSession','#nextMatch'].map(q=>document.querySelector(q).getAttribute('href').slice(2)));
   for(const route of [...routes,...editors]){
    await p.evaluate(route=>location.hash='#/'+route,route);
    await p.waitForFunction(route=>document.body.dataset.page===route.split('/')[0]&&location.hash==='#/'+route,route);
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(80);
    const issues=await p.evaluate(()=>({
     overflow:document.documentElement.scrollWidth>innerWidth,
     broken:document.querySelector('#view').textContent.includes('Something went wrong'),
     header:document.querySelector('#bandTitle')?.clientWidth>0
    }));
    assert.deepEqual(issues,{overflow:false,broken:false,header:true},width+' '+route+' '+JSON.stringify(issues));
    if(route==='home' && width===1366 && process.env.SHOTS)await p.screenshot({path:'../CoachingRoom.png'});
   }
   assert.deepEqual(errors,[]);
   console.log('Passed',width,routes.length+editors.length,'screens');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
