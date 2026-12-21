# Contributing to OpenNDT Lab

A useful new exercise starts with two plausible explanations for one reading. Give the learner a control that can separate them. Include the expected result and one explanation the trace alone cannot support.

## Change a paired exercise

1. In [src/lessons.js](src/lessons.js), copy one object inside the `lessons` array. Give it a short label, a title and a question.
2. Supply exactly two traces. For example, `[6000, [[4, 45], [5, 74]]]` sets the instrument to 6,000 m/s and places two peaks at 4 and 5 µs. Their heights are percentages of full screen height at 20 dB gain. Sort arrivals by time and stay inside the 0–22 µs display.
3. Write one correct choice as `['answer']` and give each alternative a hint in its second slot. Explain the physics in `explanation`. Check the result independently with the time and distance equations.
4. Update [the tests](test/lab.test.js), [the browser scenarios](checks/browser.cjs) and the [worksheet](worksheet.html) if their examples or counts change. Print both pages on A4 and Letter.

Run `node --test` in the repository root with Node.js 24. For a browser check, make `playwright-core` available to Node and set `CHROME_PATH` to a local Chrome or Chromium executable. Run `node checks/browser.cjs`. The browser runs offline.

## Send a change

Include the settings, expected display, observed display and the calculation or reference that supports your change. For a browser issue, include the browser version and viewport width.

Use original synthetic examples. Leave out employer records, exam questions, proprietary diagrams and extracts from standards. Keep third-party scripts, analytics and remote assets out of the app. Submit code under [MIT](LICENSE) and original teaching material under [CC BY 4.0](CONTENT.md).
