import {createRequire} from 'module';import V from './views.mjs';const {chromium}=createRequire('/opt/npm-tools/node_modules/')('playwright');
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1600,height:1200}});p.setDefaultTimeout(180000);
p.on('console',m=>{if(m.type()=='error')console.log(m.text().slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8123/mk/view.html');await p.waitForFunction('window.ready');
for(const k of process.argv.slice(2)){console.log(k,await p.evaluate(v=>go(v),V[k]));await p.screenshot({path:k+'.png'});if(k=='glance')console.log(JSON.stringify(await p.evaluate(()=>[['map',-.335,-.5,-.7],['mid',0,-.517,-.7],['dmg',.335,-.5,-.7],['load',-.5,-.485,-.59],['power',.42,-.535,-.6],['dial',0,-.65,-.64],['eject',0,-.62,-.5],['sL',-.4,-.44,-.36],['sR',.4,-.44,-.36]].map(a=>[a[0],...proj(...a.slice(1)).map((q,i)=>Math.round(q*[1600,1200][i]))]))))}
await b.close();
