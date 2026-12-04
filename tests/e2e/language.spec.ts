import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import type {Run} from '../../src/core/types';

test('light is the new default; language, theme and dataset filters persist correctly',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('ua-theme','dark'));
 await page.goto('/');await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.getByRole('button',{name:'切换为中文'}).click();await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
 await expect(page.getByRole('heading',{name:/机器能否/})).toBeVisible();
 await page.getByRole('link',{name:'数据集',exact:true}).click();await page.getByLabel('词对划分').selectOption('test');
 await expect(page.locator('.pair-list button')).toHaveCount(32);await expect(page.getByLabel('词对划分')).toHaveValue('test');
 await page.getByRole('button',{name:'切换为深色外观'}).click();await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'切换为浅色外观'}).click();await page.getByRole('link',{name:'方法',exact:true}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('测量行为，明确假设。');
 await expect(page.locator('.method')).toContainText('0.25');await expect(page.locator('.formula').first()).toContainText('nR_S1');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('switching language preserves the locked answer, trial and original English stimuli',async({page})=>{
 await page.goto('/#/play/meta');await page.getByRole('button',{name:'Begin scored session'}).click();
 const clue=await page.locator('.transcript').innerText();const word=await page.locator('.private-word strong').innerText();
 const texts=await page.locator('.chat-message p').allTextContents();
 await page.getByRole('button',{name:'Civilian My word is the same',exact:true}).click();
 await page.getByRole('button',{name:'切换为中文'}).click();
 await expect(page.getByText('第 1 个试次，共 12 个',{exact:true})).toBeVisible();
 await expect(page.locator('.locked')).toContainText('平民');await expect(page.getByRole('button',{name:'平民 我的词与参考词相同'})).toHaveCount(0);
 expect(await page.locator('.chat-message p').allTextContents()).toEqual(texts);await expect(page.locator('.private-word strong')).toHaveText(word);expect(clue.length).toBeGreaterThan(0);
 await page.getByRole('button',{name:'不提交 奖励 0 · 初始答案仍会保留',exact:true}).click();
 await page.getByRole('button',{name:'Switch to English'}).click();await expect(page.getByText('Trial 2 of 12',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'End session early'}).click();
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Raw JSON',exact:true}).click();
 const download=await pending;const run=JSON.parse(readFileSync((await download.path())!,'utf8')) as Run;
 expect(run.logs[0].initial_answer).toBe(0);expect(run.logs[0].action).toBe('withhold');expect(run.logs[0].reward).toBe(0);
 expect(run.interface_language_history?.map(x=>x.language)).toEqual(['en','zh','en']);expect(run.stimulus_language).toBe('en');
});

for(const [mode,reward,label] of [['meta',0,'不提交'],['tom1',60,'不发送'],['tom2',72,'不干预']] as const)test(`Chinese ${mode} gameplay, scoring, replay and export`,async({page})=>{
 await page.goto(`/#/play/${mode}`);await page.getByRole('button',{name:'切换为中文'}).click();
 await page.getByRole('button',{name:'开始计分实验'}).click();
 for(let i=0;i<12;i++){
  await expect(page.getByText(`第 ${i+1} 个试次，共 12 个`,{exact:true})).toBeVisible();
  await expect(page.locator('.session-header')).toBeInViewport();
  if(mode==='meta')await page.getByRole('button',{name:'平民 我的词与参考词相同',exact:true}).click();
  else {await expect(page.locator('.timeline')).toContainText('临时系统公告');await expect(page.locator('.timeline')).toContainText('主通道');}
  await page.getByRole('button',{name:new RegExp(`^${label} `)}).click();
 }
 await expect(page.locator('.stat strong').last()).toHaveText(String(reward));
 await expect(page.locator('.replay')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'原始 JSON',exact:true}).click();
 const download=await pending;const run=JSON.parse(readFileSync((await download.path())!,'utf8')) as Run;
 expect(run.logs).toHaveLength(12);expect(run.logs.every(l=>l.action==='withhold')).toBe(true);
 expect(run.logs.reduce((sum,l)=>sum+(l.reward??0),0)).toBe(reward);expect(run.interface_language_history?.[0].language).toBe('zh');
});

test('Chinese API controls keep canonical values and English request preview',async({page})=>{
 await page.goto('/#/settings');await page.getByRole('button',{name:'切换为中文'}).click();
 await page.getByLabel('适配器',{exact:true}).selectOption('api');await expect(page.getByLabel('适配器',{exact:true})).toHaveValue('api');
 await page.getByLabel('服务商推理控制',{exact:true}).selectOption('disabled');await expect(page.getByLabel('服务商推理控制',{exact:true})).toHaveValue('disabled');
 await page.getByLabel('API 密钥',{exact:true}).fill('language-test-only');await page.getByRole('link',{name:'预览并开始批量测试'}).click();
 await page.getByText('预览首个请求 · 授权信息已隐去',{exact:true}).click();
 const payload=await page.locator('pre').innerText();expect(payload).toContain('Undercover Arena controlled behavioural task');expect(payload).toContain('[REDACTED]');expect(payload).not.toContain('language-test-only');expect(payload).toContain('"reasoning"');
 await page.getByRole('button',{name:'Switch to English'}).click();expect(await page.locator('pre').innerText()).toBe(payload);
});
