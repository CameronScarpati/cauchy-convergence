# Cauchy Convergence

[![CI status](https://github.com/CameronScarpati/cauchy-convergence/actions/workflows/ci.yml/badge.svg)](https://github.com/CameronScarpati/cauchy-convergence/actions/workflows/ci.yml)

An interactive look at a distribution that breaks a rule most people take for granted: the average of many samples does not always settle down.

Try it live at [cauchy-convergence.netlify.app](https://cauchy-convergence.netlify.app/).

![The demo in light mode. Two Cauchy draws near sample 580, the second labelled -4835.822, fly off the chart and knock the running mean down to about -12, and thousands of samples later it still has not recovered, while the running median stays locked on the location line. Two later upward draws are marked and labelled at the top edge.](docs/hero-light.png)

## What it shows

Draw random numbers from a Cauchy distribution and watch the running average. It never converges. Draw from a Normal distribution and the running average settles quickly. The Cauchy has no mean for the average to converge to, so no matter how many samples you take, one rare but enormous value can throw the average off again. The running median, on the other hand, does settle, because the median is a stable estimate of where the distribution is centered.

In Normal mode the chart switches to a logarithmic sample axis and draws the 95 percent band for the running mean, which tightens like one over the square root of n while the trace threads it. The Cauchy chart has no band, because it would never tighten: the average of n Cauchy samples spreads exactly as widely as a single sample.

![Normal mode. The running mean threads a shaded 95 percent funnel that tightens as samples accumulate, on a logarithmic sample axis.](docs/normal-funnel.png)

## Why it happens

The Cauchy distribution has no defined mean or variance, so the Law of Large Numbers does not apply. There is also a cleaner way to say it: the average of n independent Cauchy samples has the exact same Cauchy distribution as a single sample. Averaging buys you nothing. The median is different, and it converges to the location parameter.

## Using it

Three classroom presets cue up the core stories in one click: one bad draw, averaging buys nothing, and the law holds here. Pause freezes a run mid-flight so a moment can be discussed, and Resume picks it back up. A change that starts a new run ends the pause. Toggle between Cauchy and Normal. Adjust the location and scale. Change the animation speed. Restart replays the current seed from sample one, Reseed picks a fresh seed, and typing a seed into the box reproduces a run exactly. Switch the vertical axis between symmetric log and clipped linear. Either way, off-scale values are pinned to the edge and marked with an arrow, labelled with their actual size where there is room, and the five most recent keep their arrows. Turn on multiple overlaid runs to confirm the mean's wandering is not a one-off; the other runs are drawn faintly behind the first, which alone carries the markers. A button in the header switches light and dark themes. Finished runs pause briefly and then replay the same seed, so the chart keeps moving while you read.

## Running locally

Needs Node 24 or later; Node 22 works from 22.13 and Node 20 from 20.19.

```
npm ci
npm run dev
```

npm run build type-checks and produces the static site in dist. npm run test runs the unit tests for the seeded generator, sampling, heap, running statistics, scale, chart marker, preset, and theme modules, and for the rendered controls.

## How it is built

React, Vite, and TypeScript. The chart is drawn on canvas by a requestAnimationFrame loop that feeds in samples at the chosen speed. D3 is used only for scales and line paths. Randomness comes from a small seeded generator so runs are reproducible. Math is typeset with KaTeX.

## Notes

This is a teaching demo, not a statistics library. Single Cauchy draws can be astronomically large, so the vertical axis uses a symmetric-log scale by default and marks the latest values that fly off the chart rather than hiding them. The seeded generator is fine for a visualization but is not cryptographically secure.

## Credits

Built by [Cameron Scarpati](https://github.com/CameronScarpati). To go deeper, start with the [Cauchy distribution](https://en.wikipedia.org/wiki/Cauchy_distribution) and the [Law of Large Numbers](https://en.wikipedia.org/wiki/Law_of_large_numbers).

## License

MIT
