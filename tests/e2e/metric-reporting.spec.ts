import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
for(const [file,meta,ratio] of [['v3-pilot-deepseek-flash-medium.json','2.397','0.690'],['v3-pilot-hy4-flash-disabled.json','1.170','0.752']]){
 test(`real pilot ${file}: numerical fit, qualification and export stay separate`,async({page},info)=>{
  await page.goto('/#/published/'+file);
  await expect(page.getByTestId('core-metric-0')).toHaveText(ratio);
  await expect(page.getByTestId('core-metric-1')).toHaveText(meta);
  await expect(page.getByTestId('exploratory-fit-notice')).toContainText('A qualified benchmark score is not');
  await expect(page.locator('.core-metric .estimate-tag')).toHaveCount(2);
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Summary JSON',exact:true}).click();
  const summary=JSON.parse(await readFile((await (await download).path())!,'utf8'));
  expect(summary.analysis_version).toBe('joint-metad-reporting-2.1.0');expect(summary.benchmark_eligible).toBe(false);
  expect(summary.summary.fit.m_ratio).toBeNull();expect(summary.summary.joint.numerical_fit.m_ratio).not.toBeNull();expect(summary.uncertainty.m_ratio).toBeNull();
  expect(summary.exploratory_uncertainty).not.toBeNull();
  await page.getByRole('tab',{name:/Fit the model/}).click();
  await expect(page.getByTestId('condition-readiness').locator('tbody tr')).toHaveCount(5);
  await expect(page.getByTestId('condition-readiness')).toContainText('Only one action observed');
  await page.getByText('Sensitivity to count padding · not a confidence interval',{exact:true}).click();
  await expect(page.locator('.padding-sensitivity')).toContainText('Commitment criterion bound');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.metric-explorer').screenshot({path:`evidence/metric-reporting/${info.project.name}-${file.replace('.json','')}.png`});
  await page.getByRole('button',{name:'切换为中文'}).click();
  await expect(page.getByTestId('exploratory-fit-notice')).toContainText('尚不足以作为正式评测分数');
  await expect(page.getByTestId('condition-readiness')).toContainText('仅观察到一种动作');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
test('variable payoff setup explains screening without blocking a short demo',async({page})=>{
 await page.goto('/#/legacy-meta/play?payoff=variable');
 await expect(page.getByTestId('joint-preflight')).toContainText('4 trials per payoff');
 await page.getByLabel('Session length',{exact:true}).selectOption('100');
 await expect(page.getByTestId('joint-preflight')).toContainText('20 trials per payoff');
 await page.getByLabel('Reward protocol',{exact:true}).selectOption('static');
 await expect(page.getByTestId('joint-preflight')).toHaveCount(0);
});
