import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Test the exact embedded model served to visitors.
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const src = html.match(/<script id="model">([\s\S]+?)<\/script>/)[1];
const { run, plans, defaults, experiment, workload, N } = runInNewContext(
  src + "\n({run, plans, defaults, experiment, workload, N})"
);
const batch = (at, duration, count) => Array.from({length: count}, () => ({at, duration}));

test("each relief schedule uses exactly two scheduled staff-hours", () => {
  for (const p of plans.slice(1)) {
    assert.equal(p.windows.reduce((s,[a,b]) => s+b-a, 0), 120);
  }
});
test("the five-minute threshold is inclusive, and a service start leaves the queue", () => {
  const r = run(batch(0,5,9), []);
  assert.equal(r.queue[0], 5);
  assert.equal(r.queue[1], 1);
  assert.equal(r.queue[2], 0);
  assert.equal(r.onTime, 8);
  assert.equal(r.totalWait, 30);
});
test("a queued case can take a future opening, then the next case gets the next worker", () => {
  const r = run([...batch(55, 15, 4), ...batch(56, 12, 2)], [[60,120]]);
  assert.equal(r.totalWait, 4 + 14);
  assert.equal(r.queue[12], 1);
  assert.equal(r.queue[14], 0);
});
test("relief workers finish late, but take no fresh case at the cutoff", () => {
  const r = run([...batch(119,10,5),...batch(120,3,1)], [[60,120]]);
  assert.equal(r.overtime, 9);
  assert.equal(r.totalWait, 9);
  const exact = run(batch(120,6,5), [[60,120]]);
  assert.equal(exact.totalWait, 6);
  assert.equal(exact.overtime, 0);
});
test("unserved cases at closing still count in wait and staff overruns", () => {
  const r = run(batch(239, 8, 5), []);
  assert.equal(r.queue.at(-1), 1);
  assert.equal(r.totalWait, 8);
  assert.equal(r.overtime, 4*7 + 8);
});
test("moving the rush retains every case and sorts arrivals", () => {
  const early = workload(defaults, 78);
  const late = workload({...defaults,delay:45}, 78);
  assert.deepEqual(early.map(x=>x.duration).sort(), late.map(x=>x.duration).sort());
  assert.ok(late.every(({at},i) => at < 240 && at >= 0 && (!i || at >= late[i-1].at)));
});
test("repeating a seed reproduces all outputs, changing it changes arrivals", () => {
  assert.deepEqual(experiment(defaults, 479, 10), experiment(defaults, 479, 10));
  assert.notDeepEqual(workload(defaults, 479), workload(defaults, 480));
});
test("generated arrivals and service moments approximate the stated model", () => {
  const shifts = 1500;
  let count = 0, rush = 0, total = 0, square = 0;
  for (let i=0; i<shifts; i++) {
    for (const c of workload(defaults,i)) {
      count++;
      rush += Number(c.at >= 60 && c.at < 120);
      total += c.duration;
      square += c.duration ** 2;
    }
  }
  const mu = total/count;
  assert.ok(Math.abs(rush/shifts - 54) < 1);
  assert.ok(Math.abs((count-rush)/shifts/3 - 26) < 0.5);
  assert.ok(Math.abs(mu - 6) < 0.1);
  assert.ok(Math.abs(Math.sqrt(square/count - mu*mu)/mu - 0.6) < 0.02);
});
test("the worked example and the schedule reversal reproduce", () => {
  const base = experiment(defaults);
  const late = experiment({...defaults, delay:30});
  assert.equal(N,300);
  assert.equal(base[0].score.toFixed(1),"50.8");
  assert.equal(base[1].score.toFixed(1),"88.1");
  assert.equal(base[1].hits,238);
  assert.equal(base[1].wait.toFixed(2),"1.74");
  assert.equal(late[1].score.toFixed(1),"72.9");
  assert.equal(late[2].score.toFixed(1),"81.8");
  for (const [result,winner] of [[base,1],[late,2]]) {
    assert.equal(Math.max(...result.map(r=>r.score)), result[winner].score);
    result.forEach(r => assert.deepEqual(r.rows.map(x=>x.count), result[0].rows.map(x=>x.count)));
  }
});
