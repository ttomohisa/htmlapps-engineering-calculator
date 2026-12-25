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

async function auditWorkbench(page, width, label) {
  const mobile = width <= 680;
  if (mobile) await page.locator('[data-page="browsePage"]').click();
  const search = page.locator(mobile ? '#mobileSearch' : '#desktopSearch');
  const results = page.locator(mobile ? '#mobileSearchResults' : '#desktopSearchResults');
  for (const q of ['トルク rpm', 'ＲＰＭ　トルク']) {
    await search.fill(q);
    assert.equal(await results.locator('[data-open]').first().getAttribute('data-open'), 'power-torque-rpm', label + ': bilingual ranked search');
  }
  await search.fill('温度換算');
  const routeBefore = new URL(page.url()).hash;
  assert.notEqual(routeBefore, '#calc=convert-temperature');
  assert.equal(await results.locator('[data-open]').first().isVisible(), true);
  for (const composing of [{isComposing: true}, {keyCode: 229}]) {
    await search.evaluate((el, options) => el.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true, ...options})), composing);
    assert.equal(new URL(page.url()).hash, routeBefore, label + ': IME confirmation does not navigate');
  }
  await search.press('Escape');
  await search.press('Enter');
  assert.equal(new URL(page.url()).hash, routeBefore, label + ': Enter cannot activate dismissed results');
  await search.fill('rpm torque');
  await search.press('ArrowDown');
  await search.press('Enter');
  assert.equal(await page.locator('#field-target').inputValue(),'torque',label + ': keyboard result opens calculator');
  assert.equal(await page.locator('[data-copy-result="torque"]').isVisible(),true);
  assert.equal(await page.locator('#shareButton').isVisible(),false);
  assert.equal(await page.locator('#noteFilename').isVisible(),false);
  assert.equal(await page.locator('#compareCapture').isVisible(),false);
  assert.ok(await page.locator('#formulaDetails').evaluate(e=>Boolean(e.compareDocumentPosition(document.querySelector('#resultShare'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  await page.locator('#resultShare > summary').press('Enter');
  assert.equal(await page.locator('#shareButton').isVisible(),true);
  assert.equal(await page.locator('#noteFilename').isVisible(),false);
  await page.locator('#noteSave > summary').click();
  await page.locator('#noteFilename').fill('torque note');
  const pending = page.waitForEvent('download');
  await page.locator('#downloadNoteButton').click();
  const download = await pending;
  assert.equal(download.suggestedFilename(),'torque note.txt');
  assert.match(fs.readFileSync(await download.path(),'utf8'),/4\.7746 N·m/);
  await page.locator('#resultShare > summary').click();

  await page.locator('#compareBox > summary').click();
  await page.locator('#compareCapture').click();
  await page.locator('#field-rpm').fill('1800');
  const table=page.locator('.compare-table');
  assert.match(await table.innerText(),/4\.7746 N·m[\s\S]*3\.9789 N·m[\s\S]*−0\.795775 N·m/);
  assert.ok(await table.evaluate(e=>e.scrollWidth<=e.clientWidth+1), label+': comparison fits');
  await page.locator('[data-result-unit="torque"]').selectOption('Nmm');
  assert.match(await table.innerText(),/4,770 N·mm[\s\S]*3,980 N·mm[\s\S]*−795\.77 N·mm/);
  await page.locator('#compareInputs > summary').click();
  assert.match(await page.locator('#compareInputs').innerText(),/1500 rpm[\s\S]*1800 rpm/);
  await page.locator('#field-rpm').fill('');
  assert.equal(await table.count(),0,label+': no stale difference on invalid input');
  assert.equal(await page.locator('#compareCapture').isDisabled(),true);
  assert.equal(await page.locator('#resultShare').isVisible(),false);
  await page.locator('#field-rpm').fill('1800');
  assert.equal(await table.isVisible(),true);
  await page.locator('#field-target').selectOption('power');
  assert.equal(await page.locator('#compareBox').getAttribute('open'),'');
  assert.equal(await table.count(),0,label+': incompatible outputs not compared');
  await page.locator('#field-target').selectOption('torque');
  assert.equal(await table.isVisible(),true);
  await table.evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:path.join(evidence,'comparison-'+label+'.png')});
  await page.locator('#compareClear').click();
  assert.equal(await table.count(),0);
  assert.equal(await page.locator('#compareCapture').isVisible(),true);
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
        if (await badge.isVisible()) assert.ok(await badge.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.left>=p.left&&r.right<=p.right+1;}), label+': badge not clipped');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': page width');
        assert.equal(await page.locator('#heroLead').innerText(), language==='ja'?'トルクやたわみなど、設計・製造で使う計算ができます。':'Calculate torque, beam deflection, and more.');
        assert.equal(await page.locator('.page-intro .local-badge').isVisible(),width > 820,label+': mobile local-processing badge hidden');
        assert.equal(await page.locator('#footerVersion').textContent(), 'v'+require('../app.config.json').version);
        assert.equal(await page.locator('footer a').getAttribute('href'),'https://github.com/ttomohisa/htmlapps-engineering-calculator');
        if (width > 680) {
          await page.locator('#quickInput').fill('2+3*4');
          assert.equal(await page.locator('#quickResult').innerText(),'14',label+': quick calculator still works');
        }
        assert.equal(await page.locator('footer').isVisible(),page.viewportSize().width > 820,'Existing footer behavior preserved.');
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

        const info=page.locator('#helpDialog [data-bk-about]:last-child');
        const summary=info.locator(':scope > summary');
        assert.equal(await summary.innerText(),language==='ja'?'アプリ情報':'About this app');
        assert.equal(await info.getAttribute('open'),null);
        assert.deepEqual(await summary.locator('.about-icon').evaluate(svg => [...svg.children].map(el => el.localName)), ['circle','path','circle']);
        await summary.scrollIntoViewIfNeeded();
        await summary.press('Enter');
        assert.equal(await page.locator('#helpDialog').isVisible(),true,label+': keyboard disclosure keeps Help open');
        assert.equal(await info.locator('[data-bk-info]').getAttribute('data-version'),require('../app.config.json').version);
        assert.match(await info.locator('[data-bk-info]').getAttribute('data-built'),/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/);
        assert.match(await info.locator('.about-list').innerText(),/MIT License/);
        await info.locator('.license-details summary').click();
        assert.match(await info.locator('.license-text').innerText(),/Copyright \(c\) 2026 ttomohisa/);
        await info.locator('.license-text').evaluate(el=>el.scrollIntoView({block:'end'}));
        const close=await page.locator('#closeHelpButton').boundingBox();
        assert.ok(close && close.y>=0 && close.y+close.height<=height);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#helpDialog').isVisible(),false);
        if ([320,1360].includes(width)) await auditWorkbench(page,width,label);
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
