const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [n,vp] of [['m',{width:390,height:844}],['s',{width:360,height:740}],['t',{width:820,height:1180}],['l',{width:1280,height:800}],['x',{width:1600,height:900}]]){
const p=await (await b.newContext({viewport:vp})).newPage();p.on('pageerror',e=>errs.push(n+e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=document.querySelector('[data-adm="marza"]');b.click()});await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelector('.tbl').scrollIntoView());await p.evaluate(()=>scrollBy(0,-10));await p.waitForTimeout(200);await p.screenshot({path:`rs2_${n}.png`});
const ov=await p.evaluate(()=>{const t=document.querySelector('.tbl');const bad=[...document.querySelectorAll('.mz-t td')].filter(td=>td.scrollWidth>td.clientWidth+2).length;return {sw:document.documentElement.scrollWidth,cw:innerWidth,tbl:t.scrollWidth,tblc:t.clientWidth,bad}});console.log(n,JSON.stringify(ov));
}
console.log(errs);await b.close()})();
