'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true});
  try {
    const page = await browser.newPage({offline:true,viewport:{width:1366,height:900}});
    page.setDefaultTimeout(3000);
    const errors = [], warnings = [];
    page.on('pageerror', e => errors.push(e.name));
    page.on('console', m => {
      if (m.type()==='error') errors.push(m.type());
      if (m.type()==='warning') warnings.push(m.text());
    });
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push('external request'); });
    page.on('requestfailed', r => errors.push('failed ' + r.resourceType()));
    const $ = sel => page.locator(sel);
    const read = sel => $(sel).textContent();
    const click = sel => $(sel).click();
    const fit = async name => {
      for (const width of [320,390,768,1024,1440]) {
        await page.setViewportSize({width,height:900});
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow<=1, name+' at '+width+' overflows by '+overflow);
      }
    };
    const stableHover = async selector => {
      const color = () => $(selector).evaluate(el => getComputedStyle(el).backgroundColor);
      await page.mouse.move(1,1);
      await page.waitForTimeout(220);
      const before = await color();
      await $(selector).hover();
      await page.waitForTimeout(220);
      assert.equal(await color(),before,selector+' should stay selected on hover');
    };
    const pages = async format => {
      const pdf = await page.pdf({format, printBackground:true});
      return (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
    };
    await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href);
    const set = (id,val) => $(id).evaluate((el,n) => {
      el.value = n;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    },val);
    assert.equal(await read('#arrival'),'4 µs');
    assert.equal(await read('#wall'),'10 µs');
    assert.equal(await read('#peak'),'45%');
    await fit('A-scan');
    // Keep comparisons at full precision. A rounded tie must not contradict the gate decision.
    await set('#scanControls-position',32);
    await set('#scanControls-gain',30);
    await set('#scanControls-threshold',15);
    assert.equal(await read('#status'),'Below threshold');
    assert.ok(parseFloat(await read('#peak'))<15,'a just-missed peak must read below 15%');
    await click('#resetScan');
    await set('#scanControls-speed',3510);
    await set('#scanControls-depth',10);
    await set('#scanControls-gate',5.7);
    assert.equal(await read('#status'),'Outside time window');
    assert.ok(parseFloat(await read('#arrival'))<5.7,'show the echo arriving before the gate');
    assert.ok((await $('#wave svg').getAttribute('aria-label')).includes(await read('#arrival')));
    await set('#scanControls-gate',0);
    await set('#scanControls-end',5.7);
    await set('#scanControls-speed',6140);
    await set('#scanControls-depth',17.5);
    assert.equal(await read('#status'),'Outside time window');
    assert.ok(parseFloat(await read('#arrival'))>5.7,'show the echo arriving after the gate');
    await click('#resetScan');
    await set('#scanControls-position',20);
    assert.equal(await read('#status'),'Below threshold');
    await set('#scanControls-gate',9);
    assert.equal(await read('#status'),'Outside time window');
    await set('#scanControls-thickness',5);
    assert.equal(await $('#scanControls-depth').inputValue(),'4.5');
    await click('#resetScan');
    assert.equal(await read('#status'),'Detected');
    await click('[data-mode="pairs"]');
    const pairs = [
      ['12 mm','gate',4.5,'15 mm','12 mm',1],
      ['33 mm','gain',26,'33 mm','16.5 mm',0],
      ['No reading','gain',26,'15 mm','No reading',2]
    ];
    for (const [i,[start,key,n,a,b,choice]] of pairs.entries()) {
      await click('[data-lesson="'+i+'"]');
      assert.deepEqual([await read('#valueA'),await read('#valueB')],[start,start]);
      await click('#checkPair');
      assert.match(await read('#pairFeedback'),/Select/);
      await set('#pairControls-'+key,n);
      assert.deepEqual([await read('#valueA'),await read('#valueB')],[a,b]);
      await $('#answers input').nth(choice).check();
      await click('#checkPair');
      assert.ok(await $('#pairFeedback.success').isVisible());
      if (i===1) await fit('traces');
      await click('#resetPair');
      assert.equal(await read('#valueA'),start);
      assert.ok(await $('#pairFeedback').isHidden());
    }
    await click('[data-mode="weld"]');
    const welds = [['flaw','pair','12 mm'],['root','wall','24 mm'],['bar','below','30 mm']];
    for (const [i,[origin,reason,length]] of welds.entries()) {
      await click('[data-case="'+(i+1)+'"]');
      assert.equal(await read('#path'),length);
      await click('#posB');
      if (i===0) {
        assert.equal(await read('#path'),'36 mm');
        assert.equal(await read('#leg'),'Leg 2');
        await click('[data-unit="in"]');
        assert.equal(await read('#path'),'1.417 in');
        await click('[data-unit="mm"]');
      }
      await click('#posA');
      await $('input[name="origin"][value="'+origin+'"]').check();
      await $('input[name="reason"][value="'+reason+'"]').check();
      await click('#checkWeld');
      assert.ok(await $('#weldFeedback.success').isVisible());
      assert.ok(await $('#marked').isVisible());
      if (i===2) await fit('weld paths');
      await set('#weldControls-x',5);
      assert.equal(await read('#leg'),'No return');
      assert.ok(await $('#marked').isHidden());
    }
    await stableHover('[data-mode="weld"]');
    await stableHover('[data-unit="mm"]');
    await click('a[href="worksheet.html"]');
    await fit('worksheet');
    for (const format of ['A4','Letter']) assert.equal(await pages(format),2,format+' worksheet');
    await click('a[href="index.html"]');
    assert.equal(await read('#status'),'Detected');
    assert.deepEqual(warnings,[]);
    assert.deepEqual(errors,[]);
    console.log('Offline Chromium checks passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
