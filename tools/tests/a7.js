const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,vp] of [['d',{width:1440,height:900}],['m',{width:390,height:844}]]){const p=await (await b.newContext({viewport:vp})).newPage();
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('[data-adm="marza"]').click());await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('[data-fch="wolt"]').click());await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('[data-fcity="Kragujevac"]').click());await p.waitForTimeout(300);
await p.evaluate(()=>{const s=document.querySelector('#fq');s.value='coca';s.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(500);
await p.evaluate(()=>document.querySelector('.tbl').scrollIntoView());await p.screenshot({path:`a7_${n}.png`});}
await b.close()})();
