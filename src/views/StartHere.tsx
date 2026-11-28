import { useEffect, useState } from 'react';
import { Card, Callout, Table, money, EvidenceRefs } from '../components/ui';
import { planBreakers, buildableNow, first30Days, gates, REVIEWED_ON } from '../data/plan';
import { assumptionValue } from '../data/assumptions';
import { laneComparison } from '../model/lanes';
import {
  laneContext, employedClinicianCostRange,
  OUTPATIENT_UNIT_RATE_TEST, EI_VISIT_RATE_TEST_POINT,
} from '../model/defaults';

const STORE_KEY = 'bluestar.first30.v1';

/** Ticks are a per-device convenience; the page must work without storage. */
function loadTicks(): string[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function LaneBar({ label, value, max, tone, note }: {
  label: string; value: number; max: number; tone: 'closed' | 'open'; note: string;
}) {
  return (
    <div className="lane-bar">
      <div className="lane-bar-head">
        <span>{label}</span>
        <span className="lane-bar-value">{money(value)}</span>
      </div>
      <div className="lane-track">
        <div className={`lane-fill ${tone}`} style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
      </div>
      <div className="lane-bar-note">{note}</div>
    </div>
  );
}

export function StartHere({ go }: { go: (v: string) => void }) {
  const [unitRate, setUnitRate] = useState<number>(OUTPATIENT_UNIT_RATE_TEST.default);
  const [eiAsUnits, setEiAsUnits] = useState(true);
  const [ticks, setTicks] = useState<string[]>(loadTicks);

  useEffect(() => {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(ticks)); } catch { /* storage unavailable */ }
  }, [ticks]);

  const toggle = (id: string) =>
    setTicks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const agencyRate = assumptionValue('AS-001') ?? 0;
  const lanes = laneComparison(
    { agencyRatePerVisit: agencyRate, outpatientRatePerUnit: unitRate, eiRatePerVisit: eiAsUnits ? null : EI_VISIT_RATE_TEST_POINT },
    laneContext(),
  );
  const cost = employedClinicianCostRange();
  const { agency, outpatient } = lanes;
  const max = Math.max(agency.collectedPerYear, cost.high);
  const sharePct = Math.round(lanes.outpatientShareOfAgency * 100);

  const hireVerdict =
    outpatient.collectedPerYear < cost.low
      ? `That is less than an employed PT costs at even the lowest salary found (${money(cost.low)} fully loaded). At this rate, hiring on Medicaid alone loses money.`
      : outpatient.collectedPerYear < cost.high
        ? `That sits inside the range an employed PT costs (${money(cost.low)} to ${money(cost.high)} fully loaded). Whether hiring pays depends on the salary you actually have to offer.`
        : `That is more than an employed PT costs at even the highest salary found (${money(cost.high)} fully loaded). At this rate, hiring can pay.`;

  const done = first30Days.filter((s) => ticks.includes(s.taskId)).length;

  return (
    <>
      <p className="lead">The whole plan on one page. Reviewed {REVIEWED_ON}.</p>

      <section className="verdict">
        <div className="verdict-tag">Where this stands</div>
        <h2>Not ready to launch as written — but a smaller version can be built now.</h2>
        <p>
          The plan's numbers assume a way of billing that new companies are locked out of until at
          least May 2027. The lane that is open pays about half as much. Six actions in the next 30
          days tell you whether the smaller version is worth starting.
        </p>
      </section>

      <div className="phase-hdr"><span className="n">1</span><h2>Five things that change the plan</h2></div>
      <Card>
        <ol className="breakers">
          {planBreakers.map((b) => (
            <li key={b.id}>
              <div className="breaker-head">{b.headline}</div>
              <div className="breaker-plain">{b.plain}</div>
              <div className="breaker-fix"><span>Settled by</span> {b.settledBy}</div>
              <EvidenceRefs ids={b.evidenceIds} />
            </li>
          ))}
        </ol>
        <button className="btn" onClick={() => go('unknowns')}>See the detail behind each</button>
      </Card>

      <div className="phase-hdr"><span className="n">2</span><h2>What one clinician collects in a year</h2></div>
      <Card>
        <p className="small muted">
          Same clinician, same week — Ellen's real schedule of {agency.visitsPerWeek} visits. The only
          thing that changes is how the work is paid.
        </p>

        <LaneBar
          label="Home health agency — closed to new companies"
          value={agency.collectedPerYear}
          max={max}
          tone="closed"
          note={`${money(agencyRate, { decimals: 2 })} flat per visit. What the rest of this system assumed.`}
        />
        <LaneBar
          label="Outpatient practice — the lane open today"
          value={outpatient.collectedPerYear}
          max={max}
          tone="open"
          note={`${money(outpatient.nonEiVisitRevenue)} for a 30-minute visit, ${money(outpatient.eiVisitRevenue)} for a 60-minute Early Intervention visit.`}
        />

        <Callout tone="bad" title={`The open lane collects about ${sharePct}% of what the plan assumed`}>
          {hireVerdict} For Ellen as owner-clinician it is {money(outpatient.collectedPerYear)} a year
          before mileage, insurance, software and billing costs.
        </Callout>

        <div className="ctl">
          <label>
            <span>Outpatient payment per 15 minutes</span>
            <span>{money(unitRate, { decimals: 2 })}</span>
          </label>
          <input
            type="range"
            min={OUTPATIENT_UNIT_RATE_TEST.min}
            max={OUTPATIENT_UNIT_RATE_TEST.max}
            step={OUTPATIENT_UNIT_RATE_TEST.step}
            value={unitRate}
            aria-label="Outpatient payment per 15-minute unit"
            onChange={(e) => setUnitRate(Number(e.target.value))}
          />
          <div className="src">
            {OUTPATIENT_UNIT_RATE_TEST.label}. Slide it to the real figure once you have read it.
          </div>
        </div>

        <div className="small muted" style={{ marginBottom: 5 }}>Early Intervention visits are paid…</div>
        <div className="btn-row">
          <button className={`btn${eiAsUnits ? ' active' : ''}`} aria-pressed={eiAsUnits} onClick={() => setEiAsUnits(true)}>
            as four outpatient units
          </button>
          <button className={`btn${!eiAsUnits ? ' active' : ''}`} aria-pressed={!eiAsUnits} onClick={() => setEiAsUnits(false)}>
            at {money(EI_VISIT_RATE_TEST_POINT, { decimals: 2 })} a visit (test point)
          </button>
        </div>

        <details>
          <summary>Show the arithmetic</summary>
          <Table head={<tr><th>Lane</th><th className="num">Per week</th><th className="num">Avg per visit</th><th className="num">Collected per year</th></tr>}>
            {[agency, outpatient].map((l) => (
              <tr key={l.id}>
                <td>{l.name}<div className="muted" style={{ fontSize: 11 }}>{l.howItPays}</div></td>
                <td className="num">{money(l.grossPerWeek)}</td>
                <td className="num">{money(l.averagePerVisit, { decimals: 2 })}</td>
                <td className="num">{money(l.collectedPerYear)}</td>
              </tr>
            ))}
          </Table>
          <p className="small muted">
            {Math.round(lanes.completedVisitsPerYear).toLocaleString('en-US')} completed visits a year,
            with the makeup day recovering cancellations, at the register's collection rate. An
            employed PT costs {money(cost.low)} to {money(cost.high)} fully loaded across the three
            published salary figures, which disagree with each other.
          </p>
        </details>
      </Card>

      <div className="phase-hdr"><span className="n">3</span><h2>The version you can build now</h2></div>
      <Card>
        <dl className="roles">
          {buildableNow.map((r) => (
            <div key={r.who}>
              <dt>{r.who}</dt>
              <dd>{r.what}</dd>
            </div>
          ))}
        </dl>
        <Callout tone="warn">
          This is what the evidence allows, not a decision made for you. Ownership and lane are yours
          to decide once the attorney has answered.
          <div style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => go('decisions')}>Open the two decisions</button>
          </div>
        </Callout>
      </Card>

      <div className="phase-hdr"><span className="n">4</span><h2>Your next 30 days</h2></div>
      <Card>
        <div className="progress-line">
          <span>{done} of {first30Days.length} done</span>
          <span className="muted">Ticks are saved on this device</span>
        </div>
        <div className="bar" style={{ marginBottom: 10 }}>
          <div style={{ width: `${(done / first30Days.length) * 100}%` }} />
        </div>
        <ul className="checklist">
          {first30Days.map((s) => {
            const checked = ticks.includes(s.taskId);
            return (
              <li key={s.taskId} className={checked ? 'done' : ''}>
                <label>
                  <input type="checkbox" checked={checked} onChange={() => toggle(s.taskId)} />
                  <span className="check-body">
                    <span className="check-do">{s.do}</span>
                    <span className="pills">
                      <span className="pill accent">{s.who}</span>
                      <span className="pill neutral">{s.cost}</span>
                      <span className="pill neutral mono">{s.taskId}</span>
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <button className="btn" onClick={() => go('roadmap')}>Full roadmap</button>
      </Card>

      <div className="phase-hdr"><span className="n">5</span><h2>Four gates — do not pass one early</h2></div>
      <Card>
        <ol className="gates">
          {gates.map((g) => (
            <li key={g.id}>
              <div className="gate-name">{g.name}</div>
              <div className="gate-pass">{g.passWhen}</div>
            </li>
          ))}
        </ol>
      </Card>

      <Callout tone="warn" title="How far to trust this page">
        Every legal and rate claim here came from a search summary of the source, not the source
        itself, and none of it is legal advice. That is exactly why the first 30 days are spent
        confirming it with an attorney and the fee schedules before any money is committed.
        <div style={{ marginTop: 8 }}>
          <button className="btn" onClick={() => go('evidence')}>See every source</button>
        </div>
      </Callout>
    </>
  );
}
