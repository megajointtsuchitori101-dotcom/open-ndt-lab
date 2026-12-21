'use strict';
(function () {
// The exercise text and traces are licensed under CC BY 4.0. See CONTENT.md.
const echoTime = (depth, speed) => 2000 * depth / speed;
// Each entry holds the instrument setting and a fixed list of [arrival in µs,
// percentage of full screen height at 20 dB]. All metal samples use 6 mm/µs.
const wall=mm=>echoTime(mm,6000);
const coating=echoTime(1.2,2400);
const lessons=[
 {
  label:'Low reading', title:'Two 15 mm reference plates',
  traces:[
   [6000,[[wall(12),45],[wall(15),74]]],
   [4800,[[wall(15),74],[2*wall(15),34]]]
  ],
  question:'What would help explain the two low readings at the starting settings?',
  choices:[
   ['Compare only the heights of the tallest peaks.','Height changes with gain. It cannot tell you which echo the display used.'],
   ['Compare the selected times and velocity settings with the reference plate.'],
   ['Check whether the two displays still agree in inches.','Changing units preserves the same timing and velocity errors.']
  ],
  explanation:'Both plates have a known sound speed of 6,000 m/s. At the start, A picks an early echo at 4 µs. Its backwall arrives at 5 µs. B picks the 5 µs backwall but uses 4,800 m/s. Move the gate start to 4.5 µs. Only A recovers 15 mm. The early echo alone cannot identify its source.'
 },
 {
  label:'High reading', title:'Two high readings at 6,000 m/s',
  traces:[
   [6000,[[coating+wall(30),68],[coating+2*wall(30),36]]],
   [6000,[[wall(16.5),12],[2*wall(16.5),54],[3*wall(16.5),27]]]
  ],
  question:'Both displays started at 33 mm. How could you distinguish a coating delay from a second backwall echo?',
  choices:[
   ['Compare the spacing of successive returns and look for a weak earlier peak.'],
   ['Assume the first peak above the threshold is always the first backwall.','A weak first echo can fall below the gate threshold. Look to the left of the selected peak.'],
   ['Subtract the same coating thickness from both readings.','You would need evidence of a coating and its sound speed. A later multiple can also give a high reading.']
  ],
  explanation:'A has a 1 µs coating delay from 1.2 mm of material at 2,400 m/s. Its echoes at 11 and 21 µs are 10 µs apart, consistent with 30 mm of metal. B initially picks the second return at 11 µs. At 26 dB, the first one at 5.5 µs clears the gate, giving 16.5 mm. Spacing only helps if you can identify successive backwall echoes.'
 },
 {
  label:'No reading', title:'Expected backwall at 5 µs',
  traces:[
   [6000,[[wall(15),12]]],
   [6000,[[wall(6),3]]]
  ],
  question:'Neither trace gave a reading at 20 dB. What would distinguish a weak return from a missing backwall?',
  choices:[
   ['Treat both blank displays as zero remaining thickness.','No peak met the gate conditions. That leaves thickness unknown.'],
   ['Use the earliest visible peak, regardless of its time.','An early echo may come from another interface. It cannot stand in for the expected backwall.'],
   ['Keep 5 µs inside the gate and compare the traces at 26 dB.']
  ],
  explanation:'At 26 dB, the 5 µs peak in A rises from 12% to about 24% and crosses the threshold. B still has no return there. Its small 2 µs peak cannot establish thickness. Coupling, attenuation and geometry can all affect a return. The cause remains unresolved.'
 }
];

const api = Object.freeze({lessons});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else globalThis.EchoLessons = api;
})();
