import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const PD=process.cwd()+'/node_modules/pdfjs-dist/';
const srv=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://x').pathname;
 if(u==='/')return res.writeHead(200,{'content-type':'text/html; charset=utf-8'}),res.end(await readFile(process.cwd()+'/site/index.html'));
 if(u.startsWith('/__pdfjs/')){res.writeHead(200,{'content-type':'text/javascript','access-control-allow-origin':'*'});return res.end(await readFile(PD+'build/'+u.slice(9)))}
 res.writeHead(404);res.end()}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>srv.listen(4173,'127.0.0.1',r));
const b=await chromium.launch({args:['--no-sandbox']});
const errs=[];
async function mk(vp){const p=await b.newPage({viewport:vp});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text());});
 await p.addInitScript(()=>{
  window.__spoken=[];
  class U{constructor(t){this.text=t}}
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:U});
  const voice={name:'Microsoft Hamed',lang:'ar-SA',localService:true,voiceURI:'h'};
  let q=[];
  const SS={getVoices:()=>[voice],addEventListener(){},removeEventListener(){},cancel(){q=[]},pause(){},resume(){},
   speak(u){window.__spoken.push(u.text);q.push(u);if(q.length===1){const go=()=>{const x=q[0];if(!x)return;x.onstart&&x.onstart();setTimeout(()=>{q.shift();x.onend&&x.onend();go()},30)};go()}}};Object.defineProperty(window,'speechSynthesis',{configurable:true,value:SS});
 });
 const umd=existsSync(PD+'build/pdf.min.js');
 await p.route(/cdnjs.*pdf\.min\.js/,async r=>r.fulfill(umd?{contentType:'text/javascript',body:await readFile(PD+'build/pdf.min.js')}:{contentType:'text/javascript',body:`import('http://127.0.0.1:4173/__pdfjs/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='http://127.0.0.1:4173/__pdfjs/pdf.worker.min.mjs';window.pdfjsLib=m});`}));
 await p.route(/cdnjs.*pdf\.worker\.min\.js/,async r=>r.fulfill({contentType:'text/javascript',body:await readFile(PD+'build/pdf.worker.min.js').catch(()=>'')}));
 await p.route(/^https:\/\/(?!127)/,r=>{const u=r.request().url();if(/pdf(\.worker)?\.min\.js/.test(u))return r.fallback();r.abort()});
 return p}

async function run(vp,name){
 const p=await mk(vp);await p.goto('http://127.0.0.1:4173/');await p.click('#midadGuestEnter');
 await p.click('#heroStart');await p.fill('#newName','العلوم');await p.click('#createConfirm');await p.waitForSelector('#workspace.visible');
 const pp=await b.newPage();
 const png=await pp.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=260;const x=c.getContext('2d');x.fillStyle='#fde68a';x.fillRect(0,0,400,260);x.fillStyle='#dc2626';x.beginPath();x.arc(200,130,80,0,7);x.fill();x.fillStyle='#111';x.font='28px sans-serif';x.fillText('Sun',170,140);return c.toDataURL('image/png')});
 await pp.setContent('<meta charset="utf-8"><body style="font-size:20px"><p dir="rtl">الشمس هي نجم كبير في مركز المجموعة الشمسية وتعطي الأرض الضوء والحرارة. يوضح الشكل 1-1 تركيب الشمس بصورة مبسطة.</p><img src="'+png+'" style="width:420px"><p dir="rtl">الشكل 1-1: تركيب الشمس</p><p dir="rtl">تتكون الشمس من غاز الهيدروجين بصورة أساسية ويحدث فيها الاندماج النووي.</p></body>');
 const pdf=await pp.pdf({format:'A4'});
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#pickFiles')]);
 await fc.setFiles({name:'sun.pdf',mimeType:'application/pdf',buffer:pdf});
 await p.waitForFunction(()=>window.__spoken.length>1,null,{timeout:60000}).catch(()=>{});
 await p.waitForTimeout(1500);
 const info=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('riwaq-ai-v2',1);q.onsuccess=()=>{const g=q.result.transaction('books').objectStore('books').getAll();g.onsuccess=()=>{const b=g.result[0];r({figs:b.sources[0].pages.map(x=>(x.figures||[]).map(f=>[f.w,f.h,f.caption,f.num])),slides:b.lessonSlides.map(s=>[s.type,s.title,s.narration.slice(0,140)])})}}}));
 assert.ok(info.figs[0].length>=1,name+': figure must be extracted from PDF');assert.ok(info.slides.some(s=>s[0]==='figure'),name+': figure slide must exist');assert.ok(info.slides.some(s=>s[0]==='text'));
 await p.waitForTimeout(800);
 await p.locator('.lesson-frame').scrollIntoViewIfNeeded();
 await p.screenshot({path:name+'_board.png'});
 const dims=await p.evaluate(()=>{const c=document.getElementById('teacherCanvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0;for(let i=0;i<d.length;i+=400)if(d[i]<200)ink++;return{w:c.width,h:c.height,ink,fit:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1}});assert.ok(dims.ink>200,name+': board must be drawn');assert.ok(dims.fit,name+': no horizontal overflow');if(name==='mob')assert.ok(dims.h>dims.w,'tall board on phones');
 await p.close();
}
await run({width:1440,height:900},'desk');
await run({width:820,height:1100},'tab');
await run({width:390,height:844},'mob');
const real=errs.filter(e=>!/ERR_FAILED|net::|Failed to load resource/.test(e));assert.equal(real.length,0,real.join('|'));console.log('BOARD E2E OK');
await b.close();srv.close();
