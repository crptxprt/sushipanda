const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [w,h,ch,id] of [[390,844,'hall','d_nigiri_sake_dimljeni'],[390,844,'wolt','d_nigiri_sake_dimljeni'],[1440,900,'hall','d_nigiri_sake_dimljeni'],[820,1180,'wolt','d_coca_cola']]){
const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto((process.env.BASE||'http://localhost:8765/ta.html')+'#sush1adm');await p.waitForTimeout(600);await p.fill('#lg-u','sushipanda.rs@gmail.com');await p.fill('#lg-p',process.env.ADMIN_PASSWORD||'');await p.click('#lgForm button');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('[data-adm="marza"]').click());await p.waitForTimeout(400);
if(ch!=='hall'){await p.evaluate(c=>{const b=document.querySelector(`[data-fch="${c}"]`);b&&b.click()},ch);await p.waitForTimeout(400)}
const ok=await p.evaluate(id=>{const r=document.querySelector(`tr[data-tk="${id}"]`);if(!r)return false;r.click();return true},id);await p.waitForTimeout(600);
const m=await p.evaluate(()=>{const d=document.querySelector('#drawer');return {sh:d.scrollHeight,ch:d.clientHeight,sw:d.scrollWidth,cw:d.clientWidth,tbl:d.querySelector('.tbl').offsetHeight,tab:d.querySelector('table').offsetHeight}});console.log(w,ch,id,ok,JSON.stringify(m));
await p.locator('#drawer').screenshot({path:`tk_${w}_${ch}.png`}).catch(async()=>{});
// full drawer screenshot via scrolling
const n=Math.ceil(m.sh/m.ch);for(let i=0;i<n&&i<4;i++){await p.evaluate(y=>document.querySelector('#drawer').scrollTop=y,i*m.ch);await p.waitForTimeout(150);await p.screenshot({path:`tk_${w}_${ch}_${i}.png`})}
}console.log(errs);await b.close()})();
