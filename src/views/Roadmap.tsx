import { Card, Callout } from '../components/ui';
import { phases, tasks, tasksById } from '../data/roadmap';

export function Roadmap() {
  return (
    <>
      <p className="lead">
        Phases with real dependencies, not a list sorted by category. A task cannot start before the
        tasks it depends on — the tests enforce that the graph is acyclic and never points forward.
      </p>

      <Callout tone="warn" title="Three gates hold the sequence together">
        Gate 1 (T-007): real rates and legal answers in hand before any money is spent on formation.
        Gate 2 (T-052): Ellen leaves her job only on measured patients and six months of runway.
        Gate 3 (T-070): hire only when your own books show a clinician earns more than they cost. The
        agency lane, with its licence and certification steps, is closed to new companies until at
        least May 12, 2027 and is revisited in T-071.
      </Callout>

      {phases.map((p) => {
        const list = tasks.filter((t) => t.phase === p.number);
        return (
          <div key={p.number}>
            <div className="phase-hdr">
              <span className="n">PHASE {p.number}</span>
              <h2>{p.name}</h2>
            </div>
            <Card>
              <p className="small muted" style={{ marginTop: 0 }}>{p.objective}</p>
              <h3>Exit criteria</h3>
              <ul className="tight">{p.exitCriteria.map((c, i) => <li key={i}>{c}</li>)}</ul>

              {list.length === 0 ? (
                <p className="small muted" style={{ marginBottom: 0 }}>
                  No tasks detailed yet — this phase is mapped but not yet broken down.
                </p>
              ) : (
                list.map((t) => (
                  <div className={`task${t.blockedBy ? ' blocked' : ''}`} key={t.id}>
                    <div className="t">{t.title}</div>
                    <div className="d">{t.detail}</div>
                    <div className="pills">
                      <span className="pill neutral mono">{t.id}</span>
                      <span className="pill accent">{t.owner}</span>
                      <span className="pill neutral">{t.status}</span>
                      {t.estimatedDurationDays === null
                        ? <span className="pill unknown">Duration unknown</span>
                        : <span className="pill neutral">~{t.estimatedDurationDays}d</span>}
                      {t.dependsOn.map((d) => (
                        <span key={d} className="pill warn mono">
                          after {d}: {tasksById.get(d)?.title.slice(0, 26)}…
                        </span>
                      ))}
                    </div>
                    {t.blockedBy && <div className="small" style={{ color: 'var(--warn)' }}>Blocked — {t.blockedBy}</div>}
                  </div>
                ))
              )}
            </Card>
          </div>
        );
      })}
    </>
  );
}
