'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {scan, pair, lessons, weldReading, weldPositions, checkWeld, beam, weldCases} = require('../src/lab.js');
const defaults = {gain:20, position:50, gate:2, end:6, threshold:20, depth:12, speed:6000, thickness:30};
const approx = (value, wanted) => assert.ok(Math.abs(value - wanted) < 1e-8);

test('the 12 mm reflector and backwall return at 4 and 10 microseconds', () => {
  const x = scan(defaults);
  approx(x.time, 4);
  approx(x.backwall, 10);
  approx(x.amplitude, 45);
  assert.equal(x.detected,true);
  assert.deepEqual(scan({...defaults,time:5000,detected:false}),x);
  assert.deepEqual(scan(defaults),x);
});
test('gain and probe movement affect the height but not the time of flight', () => {
  const x = scan({...defaults,position:30});
  assert.equal(x.time,4);
  assert.equal(x.detected,false);
  assert.equal(scan({...defaults,gain:40}).amplitude,100);
  assert.equal(scan({...defaults,gate:4}).detected,true);
  assert.equal(scan({...defaults,gate:4.1}).detected,false);
  assert.equal(scan({...defaults,end:4}).detected,true);
  assert.equal(scan({...defaults,threshold:46}).detected,false);
});
test('check numeric inputs and reject unknown cases', () => {
  for (const change of [{speed:0},{gain:41},{gate:-1},{end:2},{depth:30},{position:NaN},{threshold:101},{speed:'5000'}])
    assert.throws(()=>scan({...defaults,...change}),RangeError);
  for(const id of [-1,0.5,lessons.length,1e9,'PRIVATE']) assert.throws(()=>pair(id,0,20),{message:'PRACTICE_SETTINGS'});
  for(const v of [[1,-1,20],[1,40,20],[1,1.1,20],[1,1,33]])assert.throws(()=>pair(...v),RangeError);
  assert.throws(()=>weldPositions(0), RangeError);
  assert.throws(()=>weldReading(1,Infinity), RangeError);
});
test('the paired exercises distinguish equal readings, later echoes and missing readings', () => {
  const values = (...args) => pair(...args).map(x=>x.value);
  assert.deepEqual(values(0,0,20),[12,12]);
  assert.deepEqual(values(0,4.5,20),[15,12]);
  assert.deepEqual(values(1,0,20),[33,33]);
  assert.deepEqual(values(1,0,26),[33,16.5]);
  assert.deepEqual(values(2,0,20),[null,null]);
  assert.deepEqual(values(2,0,26),[15,null]);
  for(const c of lessons) {
    assert.equal(c.choices.filter(x=>x.length===1).length,1);
    assert.ok(c.explanation.length);
  }
});
test('plate skips and wall transitions use the refracted angle from the normal', () => {
  const b=beam(45,12,Math.sqrt(288));
  approx(b.full,24);
  approx(b.depth,12);
  assert.equal(b.leg,1);
  approx(beam(45,12,Math.sqrt(288)*1.5).depth,6);
  assert.throws(()=>beam(90,12,4),RangeError);
});
test('all weld cases have a reference position and require both observations', () => {
  assert.equal(weldCases.length,3);
  for (const [index,c] of weldCases.entries()) {
    const id=index+1, [a,b]=weldPositions(id);
    assert.equal(weldReading(id,a).height,80);
    assert.ok(weldReading(id,b).time>0);
    assert.equal(checkWeld(id,a,c.origin,c.reason),'reveal');
    assert.equal(checkWeld(id,a,c.origin,''),'incomplete');
    assert.equal(checkWeld(id,38,c.origin,c.reason),'off');
  }
});
