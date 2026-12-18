# Queue Lab

[Try the staffing simulator](https://catherinemuigai.github.io/queue-lab/)

A fictional support desk has four agents and two extra staff-hours to spend. Should both relief agents start at 17:00, should the second start later, or should one person cover two hours?

**A half-hour shift in demand changes the decision.** For a 17:00 rush, doubling up gets 88.1% of cases into service within five minutes on an average shift. Move the same rush to 17:30 and that drops to 72.9%. Staggering the starts then leads at 81.8%.

## Try it in a minute

1. Start with **Double up**. At the default peak of 54 expected cases an hour, compare the green queue with the dashed line for the four core agents.
2. Click **Try a 17:30 rush**. Both relief agents still leave at 18:00, halfway through the rush.
3. Select **Stagger**. The second relief agent now stays until 18:30. Inspect the queue after 18:00 and compare the number of shifts that hit the target.
4. Increase average handling time to seven minutes. Reconsider whether two extra hours are enough.

| Schedule | Relief coverage | 17:00 rush | 17:30 rush |
| --- | --- | ---: | ---: |
| Core team | None | 50.8% | 51.5% |
| Double up | Two people from 17:00 to 18:00 | **88.1%** | 72.9% |
| Stagger | One hour each starting at 17:00 and 17:30 | 83.1% | **81.8%** |
| Stretch | One person from 17:00 to 19:00 | 76.3% | 76.8% |

Each result is the mean share of cases starting service within five minutes across 300 simulated shifts. These numbers describe the model. No customer or employer data was used.

## What could go wrong with a good average?

At six minutes per case, four agents can handle roughly 40 cases per hour if continuously busy. Six can handle roughly 60. That sounds comfortable for 54 expected arrivals, yet in the default scenario **62 of 300 shifts** miss the goal of serving 80% of cases within five minutes. Arrivals bunch together and some calls run long.

The 10th and 90th percentiles describe variation **between shifts**. For Double up they run from 69.6% to 100% in the default scenario. They do not measure the precision of the estimated mean. Small differences between plans can be simulation noise.

## Check the arithmetic

Imagine nine cases arriving at once and four agents taking exactly five minutes per case. Four people start immediately, four wait five minutes, and one waits ten. Eight of nine meet the target. Total waiting time is 30 minutes, so mean wait is 3.33 minutes. This example is an automated test.

Click **Download shift data** for 1,200 rows. Each shift appears once per schedule. To reproduce the default 88.1% in a spreadsheet, filter to Double up and average `share_pct`. To reproduce 238 successful shifts, count those rows where `share_pct` is at least 80. The percentages already run from 0 to 100. Pooling the case counts instead gives busier shifts more weight.

## How the model works

- **Demand.** The simulated desk opens empty at 16:00 East Africa Time and accepts cases until 20:00. Poisson arrivals average 26 cases per hour outside a one-hour rush. The peak rate and start time are adjustable. Independent lognormal handling times have a selectable mean and a standard deviation of 60% of that mean.
- **Fair comparison.** A seeded generator creates 300 workloads. Each schedule replays identical arrival times and durations within a shift. Moving the peak moves its cases together, sliding the displaced quiet interval earlier. This isolates timing while preserving the cases.
- **Dispatch.** The next arrival gets the earliest feasible start, with ties going to the worker scheduled to leave first. One person handles one case at a time. Relief workers cannot start another case at or after their cutoff. The core team clears any remaining queue after closing.
- **Measurement.** Every five minutes the chart counts cases that arrived but have yet to start service. The simulator uses precise event times for waits. The chart can miss brief spikes. Extra time sums staff-minutes worked past each scheduled end. Equal scheduled hours can still produce different costs.
- **Limits.** Everyone stays in line. There are no breaks, transfers, repeat calls or skill differences. A real staffing study would need measured demand, handling times, abandonment, availability and pay rules. The highest mean among these three schedules need not be the best possible schedule.

## Run offline

Open [index.html](index.html) in a browser. All JavaScript, styling and chart drawing are in that file. It makes no network requests for the simulation and stores no personal data.

With Node.js installed, run `node --test model.test.mjs`. The tests use the same model embedded in the page. They check queue boundaries, late finishes, scheduled hours, simulated demand, reproducibility and the change in winning schedule. No packages or build step are required.
