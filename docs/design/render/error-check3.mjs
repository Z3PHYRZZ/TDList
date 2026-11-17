import { chromium } from 'file:///C:/Users/Dodot/.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
const b=await chromium.launch({channel:'chrome',headless:true});
const p=await b.newPage({viewport:{width:1180,height:760}});
await p.goto('http://localhost:1420/?fresh=3',{waitUntil:'domcontentloaded',timeout:20000});
await p.waitForTimeout(2500);
const els=await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.textContent?.toLowerCase().includes('cannot read properties')&&e.children.length===0).map(e=>({tag:e.tagName,text:e.textContent?.slice(0,150),cls:e.className})));
console.log(JSON.stringify(els.slice(0,5)));
await b.close();
