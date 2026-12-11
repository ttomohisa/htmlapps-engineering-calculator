'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const evidence = path.resolve('test-results/mobile-label');
// Check rendered geometry, including clipping by an ancestor (isVisible alone misses it).
async function auditHeader(page, label) {
  assert.equal(await page.locator('header #versionBadge').count(), 0, label + ': no header version');
  assert.equal(await page.locator('h1').textContent(), 'Engineering Calculator', label + ': accessible page title');
  assert.equal(await page.locator('h1').evaluate(el=>el.getBoundingClientRect().width),1,label+': no visible hero title');
  const brand = page.locator('#brandName');
  assert.equal(await brand.innerText(), 'Engineering Calculator');
  assert.ok(await brand.evaluate(el => {
    const box = el.getBoundingClientRect(), header = el.closest('.header-inner').getBoundingClientRect();
    const actions = el.closest('.header-inner').querySelector('.header-actions').getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = [...range.getClientRects()].filter(r => r.width > 0);
    return lines.length > 0 && lines.every(r => r.left >= box.left - 1 && r.right <= Math.min(box.right, actions.left) + 1 &&
      r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.top > header.top && r.bottom < header.bottom);
  }), label + ': all header title glyphs fit without clipping or overlapping controls');
  const help = page.locator('#helpButton svg');
  assert.equal(await help.isVisible(), true, label + ': Help icon visible');
  assert.ok(await help.evaluate(svg => {
    const paths = [...svg.querySelectorAll('path')], shape = paths.map(p => p.getAttribute('d')).join(' ');
    return /[aAcC]/.test(shape) && paths.some(p => /[hH]\.01/.test(p.getAttribute('d')) && getComputedStyle(p).strokeLinecap === 'round') && svg.getBBox().width > 0;
  }), label + ': question-mark curve and painted dot, not information icon');
  const shield = page.locator('.local-badge svg');
  if (await shield.count()) {
    assert.ok(await shield.evaluate(svg => [...svg.querySelectorAll('path')].some(p => /^M12 3 5 6/.test(p.getAttribute('d')))), label + ': local-processing shield');
  }
}

async function main() {
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE_PATH ? {executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH} : {});
  try {
    for (const file of ['index.html','index.self-extract.html']) for (const language of ['ja', 'en']) for (const [width, height] of [[1360,900],[681,568],[680,568],[320,568], [360,640], [390,844],[393,252]]) {
      const context = await browser.newContext({ viewport: {width,height}, locale: language, reducedMotion:'reduce' });
      const page = await context.newPage();
      const errors=[], requests=[];
      const label=`${file}-${language}-${width}x${height}`;
      page.on('pageerror', e=>errors.push(e.message));
      page.on('console', m=>{if(m.type()==='error')errors.push(m.text());});
      page.on('request', r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
      try {
        await page.goto(pathToFileURL(path.resolve(__dirname,'../dist',file)).href);
        await page.locator('#languageButton').waitFor();
        if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#languageButton').click();
        const badge=page.locator('#brandMeta');
        assert.equal(await badge.innerText(),language==='ja'?'単一HTML・完全ローカル処理・技術計算':'Single HTML · Fully local processing · Engineering tools');
        assert.equal(await badge.isVisible(), width > 680, label+': preserve existing mobile badge hiding');
        if(width > 680) assert.ok(await badge.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.left>=p.left&&r.right<=p.right+1;}), label+': badge not clipped');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': page width');
        assert.equal(await page.locator('#heroLead').innerText(), language==='ja'?'トルクやたわみなど、設計・製造で使う計算ができます。':'Calculate torque, beam deflection, and more.');
        assert.equal(await page.locator('.page-intro .local-badge').isVisible(),width > 680,label+': mobile local-processing badge hidden');
        assert.equal(await page.locator('#footerVersion').textContent(), 'v'+require('../app.config.json').version);
        assert.equal(await page.locator('footer a').getAttribute('href'),'https://github.com/ttomohisa/htmlapps-engineering-calculator');
        if (width > 680) {
          await page.locator('#quickInput').fill('2+3*4');
          assert.equal(await page.locator('#quickResult').innerText(),'14',label+': quick calculator still works');
        }
        assert.equal(await page.locator('footer').isVisible(),width > 680,'Existing footer behavior preserved.');
        if([1360,320].includes(width)) await page.screenshot({path:path.join(evidence,label+'.png')});
        await auditHeader(page, label);
        await page.locator('#helpButton').click();
        const visibleHelpText = await page.locator('#helpDialog').innerText();
        assert.doesNotMatch(visibleHelpText, /(?:EN\s*\/\s*JA|JA\s*[\/／]\s*EN|ヘッダーのEN|Use EN in the header)/, label + ': redundant language instructions removed');
        assert.match(visibleHelpText, language === 'ja' ? /計算式・前提を見る/ : /Show formula & assumptions/, label + ': calculation assumptions remain discoverable');
        assert.match(visibleHelpText, language === 'ja' ? /共有リンクには入力値と単位/ : /Shared links include your values and units/, label + ': sharing risk is visible');
        const mobileHint = page.locator('#helpBody .help-mobile-hint');
        assert.equal(await mobileHint.isVisible(), width <= 680, label + ': mobile help points to Find');
        const instructions = await page.locator('#helpBody').evaluate(el => [...el.children].filter(n => n.tagName !== 'DETAILS').map(n => n.innerText).join(' ').replace(/\s+/g, ' ').trim());
        assert.ok(language === 'ja' ? instructions.length < 280 : instructions.split(' ').length < 115, label + ': concise help');
        if ([1360, 320, 390].includes(width)) await page.screenshot({path:path.join(evidence,'help-'+label+'.png')});

        const info=page.locator('#helpBody > details#buildInfoDetails:last-child');
        const summary=info.locator(':scope > summary');
        assert.equal(await summary.innerText(),language==='ja'?'アプリ情報':'About this app');
        assert.equal(await info.getAttribute('open'),null);
        assert.deepEqual(await summary.locator('.about-icon').evaluate(svg => [...svg.children].map(el => el.localName)), ['circle','path','circle']);
        await summary.scrollIntoViewIfNeeded();
        await summary.press('Enter');
        assert.equal(await page.locator('#helpDialog').isVisible(),true,label+': keyboard disclosure keeps Help open');
        assert.equal(await info.locator('#buildVersion').innerText(),require('../app.config.json').version);
        assert.match(await info.locator('#builtAt').innerText(),/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/);
        assert.match(await info.locator('.about-list').innerText(),/MIT License/);
        await info.locator('.license-details summary').click();
        assert.match(await info.locator('.license-text').innerText(),/Copyright \(c\) 2026 ttomohisa/);
        await info.locator('.license-text').evaluate(el=>el.scrollIntoView({block:'end'}));
        const close=await page.locator('#closeHelpButton').boundingBox();
        assert.ok(close && close.y>=0 && close.y+close.height<=height);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#helpDialog').isVisible(),false);
        assert.deepEqual(errors,[],label+': runtime errors');
        assert.deepEqual(requests,[],label+': external requests');
        console.log('PASS '+label);
      } catch(error) {
        await page.screenshot({path:path.join(evidence,'failure-'+label+'.png')}).catch(()=>{});
        throw error;
      } finally {await context.close();}
    }
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
