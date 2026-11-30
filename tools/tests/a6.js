const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const p=await (await b.newContext({viewport:{width:1600,height:1000}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('[data-adm="marza"]').click());await p.waitForTimeout(500);
await p.screenshot({path:'a6_hall_top.png'});
const dump=async(tag)=>{const d=await p.evaluate(()=>[...document.querySelectorAll('tr.mz-sub')].map(t=>{const pr=t.previousElementSibling;return [pr.querySelector('.c-nm b').textContent,pr.querySelector('.c-pr b').textContent,pr.querySelector('.c-rl b').textContent,pr.querySelector('.c-op').innerText.replace(/\s+/g,' '),t.querySelector('.ox-v').innerText.replace(/\s+/g,' ').replace('ЧТО ДЕЛАТЬ ','')]}));require('fs').writeFileSync('a6_'+tag+'.json',JSON.stringify(d));};
await dump('hall');
for(const ch of ['wolt','glovo']){await p.evaluate(c=>document.querySelector(`[data-fch="${c}"]`).click(),ch);await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('[data-fcity="Kragujevac"]').click());await p.waitForTimeout(400);await dump(ch);}
console.log(errs);await b.close()})();
