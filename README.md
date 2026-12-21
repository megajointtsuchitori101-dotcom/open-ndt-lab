# OpenNDT Lab

Practice ultrasonic testing offline with interactive A-scans. Compare thickness readings, trace sound paths through welds and print a worksheet with an answer key.

By [QualityNDT](https://quality-ndt.com/). Designed for instructors and students learning ultrasonic testing (UT).

Two ultrasonic thickness displays both read **33 mm**. One sample has a coating. The other trace has a faint echo before the one the instrument picked. What would you change to tell them apart?

**[Try the original thickness exercises at QualityNDT](https://quality-ndt.com/pages/ut-a-scan#ut-thickness-practice)** · [Worksheet source](worksheet.html) · [Adapt a lesson](CONTRIBUTING.md)

## Try the 33 mm exercise

1. Download the repository as a ZIP and extract the whole folder. Open **`index.html`** in a browser with JavaScript enabled. Keep the `src` folder next to it.
2. Choose **Thickness practice** and **High reading**. Compare the times of the first two peaks on each trace.
3. Increase gain from 20 to 26 dB. Which reading changed? Explain why, then use **Check answer**.

There is no installation or account. The exercises run with the network disconnected. Links to QualityNDT open the related online tools.

![At 26 dB, trace A still reads 33 mm while the earlier return on trace B gives 16.5 mm.](docs/preview.png)

## Run a short lab

| Exercise | What to change | What to record |
| --- | --- | --- |
| A-scan | Move the probe, adjust gain or change the gate | Reflector time, height and detection state |
| Thickness practice | Compare the three pairs of low, high and missing readings | The first echo that meets the gate conditions |
| Weld geometry | Switch between positions A and B in three cases | One-way path, transit time and plausible echo source |

Open **Instructor worksheet** in the app. Print page 1 for students and keep page 2 as the answer key. Choose **Reset** or reload before a new session. The app keeps no scores or student data.

## What the simulation assumes

- For a straight pulse-echo path, round-trip time in microseconds is `2000 × depth_mm / speed_m_s`. At 6,000 m/s, a reflector 12 mm deep returns at 4 µs.
- On the A-scan, only the reflector is tested against the gate. If rounding would make a peak or arrival time appear to land exactly on a gate boundary, the display shows extra digits. Detection uses the full value. On the paired traces, the instrument uses the earliest peak inside the gate at or above 20% of full screen height. A missing reading leaves thickness unknown.
- The weld cases use a nominal 60° refracted angle measured from the normal, a 12 mm plate and a shear-wave speed of 3,240 m/s. The paths unfold a backwall reflection to show how two echoes can come from the same point. The backing case extends below the plate.
- Peak heights and angular response are synthetic. The displays omit real instrument noise, coupling changes and many interactions between reflectors.

Use these examples for discussion. Independent Level III review is pending. Field inspection, calibration, acceptance decisions and qualification require the applicable procedures and qualified personnel.

## Work on the lab

The lesson data lives in [src/lessons.js](src/lessons.js). The calculations are in [src/lab.js](src/lab.js). Run `node --test` with Node.js 24 from the repository root. The tests use Node's built-in test runner. [Contributing](CONTRIBUTING.md) covers the optional browser checks.

## Reuse

The [MIT License](LICENSE) covers the code. The original exercises, traces and worksheet use [CC BY 4.0](CONTENT.md). Please credit the lesson author when adapting the material.
