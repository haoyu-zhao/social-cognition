import {chromium} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const base=process.argv[2]||'http://127.0.0.1:4177',folder=process.argv[3]||'docs/screenshots/v3';mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true}),checks=[];
try{for(const width of [1440,390])for(const language of ['en','zh']){
 const context=await browser.newContext({viewport:{width,height:1100}});await context.addInitScript(lang=>localStorage.setItem('mindfold-language',lang),language);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const label=`${width===1440?'desktop':'mobile'}-${language}`;await page.goto(base);const demo=page.locator('.protocol-demo');await demo.locator('h2').waitFor();await page.evaluate(()=>document.fonts.ready);await demo.locator('.mpd-judgment button').first().click();await demo.locator('.mpd-commitment button').last().click();await demo.screenshot({path:`${folder}/how-it-works-${label}.png`});
 await page.goto(base+'/#/dataset');await page.locator('.dataset-diagnostics').waitFor();await page.locator('#dataset-pilot').waitFor();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`${folder}/dataset-${label}.png`});await page.locator('#dataset-pilot').screenshot({path:`${folder}/pilot-${label}.png`});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Dataset overflow '+label);
 const links=await page.locator('.license-links a').evaluateAll(nodes=>nodes.map(n=>n.href));for(const url of links){const response=await page.request.get(url);if(!response.ok())throw Error('Missing source license '+url);}
 await page.goto(base+'/#/method');await page.locator('#prompt-investigation').waitFor();await page.locator('#dataset-pilot').waitFor();if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Method overflow '+label);
 if(errors.length)throw Error(JSON.stringify(errors));checks.push({width,language,js_errors:errors,overflow:false,source_license_links:'passed',actual_pilot_visible:true});await context.close();
}writeFileSync(folder+'/report.json',JSON.stringify({at:new Date().toISOString(),base,checks},null,2)+'\n');console.log(JSON.stringify(checks));}finally{await browser.close();}
