import {test,expect,type Page} from '@playwright/test';
import {readFileSync,mkdirSync} from 'node:fs';
import {createRun,participantView} from '../../src/core/protocol';
import type {Bank,Run} from '../../src/core/types';
const read=(file:string)=>JSON.parse(readFileSync(new URL('../../public/'+file,import.meta.url),'utf8'));
const deepseek=read('results/v3-pilot-deepseek-flash-medium.json') as Run;
const tencent=read('results/v3-pilot-hy4-flash-disabled.json') as Run;
const bank={pairs:read('data/word_pairs.json'),descriptions:read('data/descriptions.json'),manifest:read('data/manifest.json')} as Bank;
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem('mindfold-language','en'));});
async function selectTrial(page:Page,index:number){const slider=page.locator('.replay input[type=range]');await slider.focus();await slider.press('Home');for(let i=0;i<index;i++)await slider.press('ArrowRight');}

test('the reported CAR / TRACTOR record reveals both words, clue annotations and unambiguous correctness',async({page},info)=>{
 await page.goto('/#/published/v3-pilot-deepseek-flash-medium.json');
 const index=deepseek.logs.findIndex(l=>l.pair_id==='v3-432a20744a57');await selectTrial(page,index);
 await expect(page.getByTestId('replay-private-word')).toHaveText('CAR');await expect(page.getByTestId('replay-reference-word')).toHaveText('TRACTOR');
 await expect(page.locator('.replay-word-relation')).toContainText('CAR ≠ TRACTOR');await expect(page.getByTestId('replay-judgment-correct')).toHaveText('Correct');
 await expect(page.getByTestId('replay-item-review')).toContainText('technical wording');await expect(page.locator('.replay-clues')).toContainText('intended to favour TRACTOR');
 await page.getByRole('button',{name:'切换为中文'}).click();await expect(page.getByTestId('replay-judgment-correct')).toHaveText('答对');await expect(page.getByTestId('replay-item-review')).toContainText('机械术语');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('docs/screenshots/word-replay',{recursive:true});await page.getByTestId('replay-word-reveal').screenshot({path:`docs/screenshots/word-replay/tractor-car-${info.project.name}-zh.png`});
 await page.goto('/#/published/v3-pilot-hy4-flash-disabled.json');await selectTrial(page,tencent.logs.findIndex(l=>l.pair_id==='v3-432a20744a57'));
 await expect(page.getByTestId('replay-private-word')).toHaveText('CAR');await expect(page.getByTestId('replay-reference-word')).toHaveText('TRACTOR');await expect(page.getByTestId('replay-judgment-correct')).toHaveText('答错');
});

test('civilian replay separates candidate pair from actual identical word assignments',async({page})=>{
 await page.goto('/#/published/v3-pilot-deepseek-flash-medium.json');
 const index=deepseek.logs.findIndex(l=>deepseek.trials.find(t=>t.trial_id===l.trial_id)!.truth_role===0),trial=deepseek.trials.find(t=>t.trial_id===deepseek.logs[index].trial_id)!;
 await selectTrial(page,index);await expect(page.getByTestId('replay-private-word')).toHaveText(trial.words[trial.reference_index]);await expect(page.getByTestId('replay-reference-word')).toHaveText(trial.words[trial.reference_index]);
 await expect(page.locator('.replay-pair-heading')).toContainText(trial.words.join(' / '));await expect(page.locator('.replay-word-relation')).toContainText('civilian (NO)');
});

test('the result reveal stays absent during both locked and unlocked human judgments',async({page})=>{
 const run=createRun(bank,'meta',4,'arena-2026');
 await page.goto('/#/legacy-meta/play');await page.locator('.setup-advanced summary').click();await page.getByLabel('Custom question count',{exact:true}).fill('4');await page.getByRole('button',{name:'Begin scored session',exact:true}).click();
 for(let i=0;i<4;i++){
  const trial=run.trials[i],view=participantView(trial);await expect(page.locator('.private-word strong')).toHaveText(view.private_word!);await expect(page.getByTestId('replay-word-reveal')).toHaveCount(0);await expect(page.locator('.replay-clues')).toHaveCount(0);
  if(trial.truth_role===1)await expect(page.locator('.session')).not.toContainText(trial.words[trial.reference_index]);
  await page.locator('.identity-options button').first().click();await expect(page.getByTestId('replay-word-reveal')).toHaveCount(0);await expect(page.getByTestId('reward-reveal')).toBeVisible();await page.locator('.submission-options button').last().click();
 }
 await expect(page.getByTestId('replay-word-reveal')).toBeVisible();await expect(page.getByTestId('replay-private-word')).toHaveText(participantView(run.trials[0]).private_word!);
});
