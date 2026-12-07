import {test,expect} from '@playwright/test';

test('shows frozen Word Wolf turns and keeps scores hidden until completion',async({page},info)=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Thinking about Thinking',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'wordwolf',exact:true})).toBeVisible();
  await expect(page.getByText('Benchmarking Metacognition and Theory of Mind in Large Language Models',{exact:true})).toBeVisible();
  await expect(page.getByText(/10 of 100 planned pilot episodes/)).toBeVisible();
  await page.getByRole('button',{name:'Play as D',exact:true}).click();
  await expect(page.locator('.ww-clues li')).toHaveCount(3);
  await expect(page.getByRole('heading',{name:'Submit or withhold?'})).toHaveCount(0);
  for(let i=0;i<10;i++){
    await page.getByRole('button',{name:'No · Civilian',exact:true}).click();
    await expect(page.getByText('Answer locked',{exact:false})).toBeVisible();
    await expect(page.getByRole('button',{name:'Yes · Undercover',exact:true})).toHaveCount(0);
    await page.getByRole('button',{name:'Withhold',exact:true}).click();
  }
  await expect(page.getByRole('heading',{name:'Experiment replay',exact:true})).toBeVisible();
  await expect(page.locator('.ww-round table tbody tr')).toHaveCount(4);
  await expect(page.getByText(/Fit status: constant_actions/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.wordwolf').screenshot({path:info.outputPath('word-wolf-replay.png')});
});

test('replays actual pilot and inspects isolated reference requests',async({page})=>{
  await page.goto('/#/play/meta');
  await page.getByRole('link',{name:'Replay this result',exact:true}).first().click();
  await expect(page.getByRole('heading',{name:'Experiment replay',exact:true})).toBeVisible();
  await expect(page.getByText(/Numerical fit for this small sample/)).toBeVisible();
  await page.getByText('Actual target requests and responses',{exact:true}).click();
  await expect(page.locator('.ww-prompt')).toContainText('Your answer has been recorded and cannot be changed.');
  await page.goto('/#/wordwolf/method');
  await page.getByLabel('Request',{exact:true}).selectOption('B');
  await expect(page.locator('.ww-prompt')).toContainText('previous_descriptions');
  await expect(page.locator('.ww-prompt')).not.toContainText('ground_truth');
  await page.getByRole('button',{name:'切换为中文'}).click();
  await expect(page.getByRole('heading',{name:'实际提示词检查',exact:true})).toBeVisible();
  await page.goto('/#/wordwolf/dataset');
  await expect(page.locator('.wordwolf table').last().locator('tbody tr')).toHaveCount(18);
  await expect(page.locator('.wordwolf table').last().getByText('HTTP 403',{exact:true})).toHaveCount(9);
});
