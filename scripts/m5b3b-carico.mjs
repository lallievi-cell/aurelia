// node scripts/m5b3b-carico.mjs from the repository root
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { specialist, campus, invest, open } from "./m5b3a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const markets = JSON.parse(readFileSync("docs/implementation/m5b3a/economia.json", "utf8")).records;
withoutFloating(() => {
  const starts = markets.map(
    ({ market, focus, difficulty }) => campus({ market, focus, difficulty }).g,
  );
  for (const [cap, choice] of [
    [3, "one"],
    [4, "one"],
    [5, "one"],
    [5, "two"],
    [5, "desk"],
  ]) {
    const margins = [];
    let lots = 0,
      late = 0,
      affected = 0;
    for (const start of starts) {
      let g = invest(structuredClone(start), choice);
      const initialLate = late;
      while (g.week < start.week + 52) {
        g = open(g, choice);
        const list = g.offers
          .filter((o) => ["pilota", "standard"].includes(o.tier) && o.expires >= g.week)
          .sort(
            (a, b) =>
              Number(specialist(b)) - Number(specialist(a)) ||
              b.batches - a.batches ||
              b.pay - a.pay,
          );
        for (const o of list) {
          if (g.jobs.length >= cap) break;
          if (m.contractForecast(g, o).feasible) g = m.acceptOffer(g, o.id);
        }
        const next = operate(g, 0);
        for (const d of next.productionReport.deliveries) {
          lots++;
          const j = g.jobs.find((x) => x.id === d.jobId);
          if (d.lotNumber === j.batches) {
            margins.push(j.due - next.week);
            late += Number(!d.onTime);
          }
        }
        g = next;
      }
      affected += Number(late > initialLate);
    }
    margins.sort((a, b) => a - b);
    console.log({
      cap,
      choice,
      lots,
      late,
      completed: margins.length,
      affected,
      median: margins[Math.floor(margins.length / 2)],
    });
  }
});
