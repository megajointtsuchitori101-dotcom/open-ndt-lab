'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

const pages = fs.readdirSync(root).filter(name=>name.endsWith('.html')).sort();
assert.deepEqual(pages,['index.html','worksheet.html']);

for (const name of pages) test(name+' uses local resources and blocks form and network requests', () => {
  const html = fs.readFileSync(path.join(root,name), 'utf8');
  assert.match(html,/default-src 'none'/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/<(?:form|iframe|object|base)\b|\son[a-z]+=/i);
  for(const match of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
    assert.match(match[1],/^[a-zA-Z0-9._/-]+$/);
    assert.ok(!match[1].includes('..') && fs.existsSync(path.join(root,match[1])));
  }
  for (const [,url] of html.matchAll(/<a\b[^>]*?href="([^"]+)"/g)) {
    if (url.startsWith('https://')) {
      assert.ok(['quality-ndt.com','creativecommons.org'].includes(new URL(url).hostname));
    } else if (url.startsWith('#')) {
      assert.ok(html.includes('id="'+url.slice(1)+'"'));
    } else {
      assert.ok(!url.includes('..') && fs.statSync(path.join(root,url)).isFile());
    }
  }
});

test('app scripts do not send or persist data or interpret HTML input', () => {
  for(const f of fs.readdirSync(path.join(root,'src')).filter(s=>s.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(root,'src',f),'utf8');
    assert.doesNotMatch(code,/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|sendBeacon|\.postMessage\(|fetch\(|\.innerHTML\s*=|\.insertAdjacentHTML\(|\beval\(|new WebSocket/);
  }
});

test('the exercises have ordered echoes, two traces and one answer each', () => {
  const {lessons}=require('../src/lab.js');
  for (const lesson of lessons) {
    assert.equal(lesson.traces.length,2);
    assert.equal(lesson.choices.filter(c=>c.length===1).length,1);
    for (const [speed,peaks] of lesson.traces) {
      assert.ok(Number.isFinite(speed) && speed>0);
      assert.ok(peaks.length>0);
      for (const [i,[time,height]] of peaks.entries()) {
        assert.ok(time>0 && time<=22 && height>=0 && height<=100);
        if (i) assert.ok(time>peaks[i-1][0]);
      }
    }
  }
});
