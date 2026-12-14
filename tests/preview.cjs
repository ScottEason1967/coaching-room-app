/* Run from the repository root with node tests/preview.cjs. Produces a single
   offline board demo with an example squad and no cloud credentials. */
const fs = require('node:fs'), path = require('node:path');
const read = file => fs.readFileSync(file, 'utf8');
const asset = (file,type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const css = (read('css/app.css')+'\n'+read('css/workspace.css')).replace(/\.\.\/fonts\/[\w-]+\.woff2/g, p=>asset(p.slice(3),'font/woff2'));
const imports = {};
for (const file of fs.readdirSync('js',{recursive:true}).filter(f=>f.endsWith('.js'))) {
  const key = 'js/' + file.replaceAll('\\','/');
  let src = key === 'js/config.js' ? "export default {url:'',anonKey:''}" : read(key);
  src = src.replace(/((?:from\s*|import\s*\(?\s*)['"])(\.[^'"]+\.js)(['"])/g,
    (_,pre,ref,end)=>pre+path.posix.join(path.posix.dirname(key),ref)+end);
  src = src.replaceAll('icons/badge-thornaby.png',asset('icons/badge-thornaby.png','image/png'));
  imports[key] = 'data:text/javascript;base64,' + Buffer.from(src).toString('base64');
}
const html = read('index.html');
const boot = [
  "import * as S from 'js/store.js';",
  "S.load({example:true}); S.setMeta('startHereDone',true); S.setMeta('hideInstall',true);",
  "if(!S.meta().exampleReady && S.get('bd-shape')) {",
  "const {today,addDays}=await import('js/util.js');",
  "const {createSession}=await import('js/views/session.js');",
  "const {createMatch}=await import('js/views/match.js');",
  "const {newDrill}=await import('js/views/drill.js');",
  "const drills=['Rondo with a neutral','Overload the flank','Directional game'].map((name,i)=>newDrill({name,objective:['Find a free player','Release the overlapping runner','Switch play before attacking'][i],items:[[3,3],[16,4],[4,15],[15,16],[9,11],[11,8],[7,6],[4,4]].map(([x,y],j)=>({x,y,id:'item'+j,kind:j<4?'att':j<6?'def':j===6?'neu':'ball'}))}));",
  "createSession(S.team().id,{theme:'Creating the overlap',date:today(),time:'18:30',venue:'Training ground',length:75,blocks:drills.map((d,i)=>({id:'practice'+i,drillId:d.id,minutes:[15,25,35][i],talk:3}))});",
  "const match=createMatch(S.team().id,addDays(today(),3));match.opponent='Riverside United';match.venue='Home';match.ko='14:00';match.plan.keys='Draw their winger inside. Release our full back into space.';match.plan.first='Find the spare player before switching the play.';match.plan.planB='If they cover the overlap, play inside to the eight.';match.boardIds=['example-play'];S.put(match);",
  "const f=(await import('js/views/board.js')).newBoardFrame(S.team().id,S.team().formation,'',true);",
  "const back=f.items[1], wide=f.items[8], ball=f.items.find(i=>i.kind==='ball'); back.pid='pl-2';",
  "ball.x=back.x-1.6; ball.y=back.y;",
  "f.name='Overlap on the right'; f.notes='The winger comes inside. The full back goes beyond. Can we play into the space they leave?';",
  "f.arrows=[{id:'wide',style:'run',x1:wide.x,y1:wide.y,x2:45,y2:36},{id:'overlap',style:'run',x1:back.x,y1:back.y,x2:62,y2:46},{id:'feed',style:'pass',x1:ball.x,y1:ball.y,x2:46,y2:37}];",
  "S.setMeta('exampleReady',true); S.put({id:'example-play',kind:'board',team:S.team().id,name:'The overlap',type:'sketch',frames:[f]});}",
  "S.flush();",
  "if(!location.hash) history.replaceState(null,'','#/home');",
  "await import('js/app.js');"
].join('\n');
fs.writeFileSync(process.argv[2] || 'PlayBuilder.html',
  html.slice(0,html.indexOf('<link')) + '<style>'+css+'</style><script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">'+boot+'</script>'+html.slice(html.indexOf('</head>')));
