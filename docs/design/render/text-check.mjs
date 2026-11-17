import { chromium } from 'file:///C:/Users/Dodot/.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
const b=await chromium.launch({channel:'chrome',headless:true});
const p=await b.newPage({viewport:{width:1180,height:760}});
await p.goto('http://localhost:1420/',{waitUntil:'domcontentloaded',timeout:20000});
await p.waitForTimeout(2000);
console.log((await p.evaluate(()=>document.body.innerText)).slice(0,500));
await b.close();
