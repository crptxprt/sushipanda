const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [n,vp] of [['s',{width:360,height:740}],['t',{width:820,height:1180}]]){
const p=await (await b.newContext({viewport:vp})).newPage();p.on('pageerror',e=>errs.push(n+e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
const tabs=await p.evaluate(()=>[...document.querySelectorAll('[data-adm]')].map(b=>b.dataset.adm));
for(const t of [...new Set(tabs)]){await p.evaluate(t=>document.querySelector(`[data-adm="${t}"]`).click(),t);await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const W=innerWidth;const sw=document.documentElement.scrollWidth;const tb=[...document.querySelectorAll('.a-main .tbl')].map(x=>x.scrollWidth-x.clientWidth).filter(x=>x>4);const off=[...document.querySelectorAll('.a-main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>W+1&&!e.closest('.tbl')&&getComputedStyle(e).position!=='fixed'}).slice(0,3).map(e=>e.tagName+'.'+e.className);return {sw,W,tblScroll:tb,off}});
console.log(n,t,JSON.stringify(r));await p.screenshot({path:`pg_${n}_${t}.png`});}
}console.log(errs);await b.close()})();
