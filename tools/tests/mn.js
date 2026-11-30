const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const p=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#meni');await p.waitForTimeout(1500);
for(const c of ['dorucak','hot-kitchen','starters','coffee-cold-drinks']){await p.evaluate(c=>{const b=document.querySelector(`[data-cat="${c}"]`);b&&b.click()},c);await p.waitForTimeout(700);await p.evaluate(async()=>{for(let y=0;y<3000;y+=300){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});await p.waitForTimeout(500);await p.screenshot({path:`mn_${c}.png`,fullPage:true});}
console.log(errs);await b.close()})();
