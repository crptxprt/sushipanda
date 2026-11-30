const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const p=await (await b.newContext({viewport:{width:1600,height:1000}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('[data-adm="marza"]').click());await p.waitForTimeout(500);
await p.evaluate(()=>document.querySelector('[data-faf="cut"]').click());await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('.tbl').scrollIntoView());await p.screenshot({path:'cut1.png'});
const data=await p.evaluate(()=>{document.querySelector('[data-faf="all"]').click();return [...document.querySelectorAll('tr.mz-sub')].map(t=>{const pr=t.previousElementSibling;return pr.querySelector('.c-nm b').textContent+' | '+pr.querySelector('.c-pr b').textContent+' || '+t.innerText.replace(/\s+/g,' ')})});
require('fs').writeFileSync('audit.json',JSON.stringify(data,null,0));console.log(data.length,errs);await b.close()})();
