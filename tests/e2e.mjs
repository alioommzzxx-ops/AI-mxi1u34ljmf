import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const PD=process.cwd()+'/node_modules/pdfjs-dist/';
const srv=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://x').pathname;
 if(u==='/')return res.writeHead(200,{'content-type':'text/html; charset=utf-8'}),res.end(await readFile(process.cwd()+'/site/index.html'));
 if(u.startsWith('/__pdfjs/')){res.writeHead(200,{'content-type':'text/javascript','access-control-allow-origin':'*'});return res.end(await readFile(PD+'build/'+u.slice(9)))}
 res.writeHead(404);res.end()}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>srv.listen(4173,'127.0.0.1',r));
const b=await chromium.launch({args:['--no-sandbox']});
const errs=[];
async function mk(vp){const p=await b.newPage({viewport:vp});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())});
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
const p=await mk({width:1586,height:992});
await p.goto('http://127.0.0.1:4173/');
await p.click('#midadGuestEnter');
await p.waitForTimeout(500);
await p.screenshot({path:'home.png'});
assert.equal(await p.locator('#themeGrid .theme-swatch').count(),14);
// create material + upload txt (windows-1256)
await p.click('#heroStart');await p.fill('#newName','الفيزياء');await p.click('#createConfirm');
await p.waitForSelector('#workspace.visible');
const iconv=Buffer.from([...'قانون نيوتن الأول ينص على أن الجسم الساكن يبقى ساكنا ما لم تؤثر عليه قوة خارجية. القوة تساوي الكتلة × التسارع.'].map(c=>c)); 
// encode cp1256 manually
const map={};const cp='ءآأؤإئابةتثجحخدذرزسشصضطظعغـفقكلمنهوىي';
const base=0xC1;const arr=[];
const s='قانون نيوتن الأول ينص على أن الجسم الساكن يبقى ساكنا ما لم تؤثر عليه قوة خارجية. القوة = الكتلة × التسارع. وهذه جملة ثالثة لاختبار التقسيم الصوتي بشكل صحيح ومتواصل بدون انقطاع.';
const t={ء:0xC1,آ:0xC2,أ:0xC3,ؤ:0xC4,إ:0xC5,ئ:0xC6,ا:0xC7,ب:0xC8,ة:0xC9,ت:0xCA,ث:0xCB,ج:0xCC,ح:0xCD,خ:0xCE,د:0xCF,ذ:0xD0,ر:0xD1,ز:0xD2,س:0xD3,ش:0xD4,ص:0xD5,ض:0xD6,'×':0xD7,ط:0xD8,ظ:0xD9,ع:0xDA,غ:0xDB,ف:0xDD,ق:0xDE,ك:0xDF,ل:0xE1,م:0xE3,ن:0xE4,ه:0xE5,و:0xE6,ى:0xEC,ي:0xED};
for(const ch of s){arr.push(ch in t?t[ch]:ch.charCodeAt(0))}
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#pickFiles')]);
await fc.setFiles({name:'ar1256.txt',mimeType:'text/plain',buffer:Buffer.from(arr)});
await p.waitForSelector('#sourceList .source-item',{timeout:20000});
await p.waitForTimeout(3000);console.log('DBG',await p.evaluate(()=>({st:document.getElementById('lessonStatus').textContent,toast:document.getElementById('toast').textContent,sp:window.__spoken.length})),errs);
const txt=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('riwaq-ai-v2',1);q.onsuccess=()=>{const g=q.result.transaction('books').objectStore('books').getAll();g.onsuccess=()=>r(g.result[0].sources[0].pages[0].text)}}));
console.log('TXT:',txt);
console.log('SPOKEN:',JSON.stringify(await p.evaluate(()=>window.__spoken)));
// PDF test
const pp=await b.newPage();await pp.setContent('<meta charset="utf-8"><p dir="rtl" style="font-size:20px">هذا اختبار عربي لاستخراج النص من ملف PDF ويجب أن تظهر الكلمات بصورة صحيحة في المنصة.</p><p>English sample text for PDF extraction verification.</p>');
const pdf=await pp.pdf({format:'A4'});
const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('#pickFiles')]);
await fc2.setFiles({name:'t.pdf',mimeType:'application/pdf',buffer:pdf});
await p.waitForFunction(()=>document.querySelectorAll('#sourceList .source-item').length>=2,null,{timeout:40000}).catch(async()=>console.log('PDFSTATUS',await p.textContent('#uploadLabel'),await p.evaluate(()=>document.getElementById('toast').textContent)));
const ptxt=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('riwaq-ai-v2',1);q.onsuccess=()=>{const g=q.result.transaction('books').objectStore('books').getAll();g.onsuccess=()=>r((g.result[0].sources[1]?.pages||[]).map(x=>x.text).join('|'))}}));
console.log('PDF:',ptxt);assert.ok(ptxt.includes('اختبار عربي'),'PDF Arabic must be in logical order: '+ptxt);assert.ok(txt.includes('نيوتن')&&!txt.includes('ê'),'windows-1256 TXT must decode');const sp=await p.evaluate(()=>window.__spoken.join(' '));assert.ok(sp.includes('يساوي')&&!/[=×]/.test(sp),'speech text must be free of symbols');
await p.screenshot({path:'ws.png'});
await p.click('[data-view="home"]');await p.waitForTimeout(400);
await p.screenshot({path:'home2.png',fullPage:true});
const m=await mk({width:390,height:844});await m.goto('http://127.0.0.1:4173/');await m.click('#midadGuestEnter');await m.waitForTimeout(400);
console.log('overflow',await m.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]));
await m.screenshot({path:'mobile.png',fullPage:true});
const real=errs.filter(e=>!/ERR_FAILED|net::|Failed to load resource/.test(e));assert.equal(real.length,0,real.join('|'));const ov=await m.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);assert.ok(ov,'no horizontal overflow on mobile');console.log('E2E OK');
await b.close();srv.close();
