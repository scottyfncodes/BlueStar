import { describe, it, expect } from 'vitest';
import { laneComparison, billableUnits, DAILY_UNIT_CAP } from '../model/lanes';
import { laneContext, employedClinicianCostRange, OUTPATIENT_UNIT_RATE_TEST, EI_VISIT_RATE_TEST_POINT } from '../model/defaults';
import { caseloadComposition } from '../model/caseload';
import { assumptionsById } from '../data/assumptions';
import { evidenceById } from '../data/evidence';
import { tasksById } from '../data/roadmap';
import { decisions } from '../data/decisions';
import { planBreakers, first30Days, gates } from '../data/plan';

const ctx = { workingWeeksPerYear: 46, completionRate: 1, collectionRate: 1 };

describe('billable units', () => {
  it('bills whole 15-minute units', () => {
    expect(billableUnits(30)).toBe(2);
    expect(billableUnits(60)).toBe(4);
    expect(billableUnits(44)).toBe(2);
    expect(billableUnits(0)).toBe(0);
  });

  it('never exceeds the daily unit cap', () => {
    expect(billableUnits(150)).toBe(DAILY_UNIT_CAP);
  });
});

describe('lane comparison', () => {
  const comp = caseloadComposition();

  it('pays every visit the flat rate in the agency lane', () => {
    const r = laneComparison({ agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: null }, ctx);
    expect(r.agency.visitsPerWeek).toBe(comp.totalVisitsPerWeek);
    expect(r.agency.grossPerWeek).toBeCloseTo(comp.totalVisitsPerWeek * 100);
    expect(r.agency.averagePerVisit).toBeCloseTo(100);
  });

  it('pays the outpatient lane by the unit, from the same caseload', () => {
    const r = laneComparison({ agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: null }, ctx);
    // Patient-facing minutes / 15 = units, since every observed visit is a whole number of units under the cap.
    const units = comp.totalPatientFacingMinutesPerWeek / 15;
    expect(r.outpatient.grossPerWeek).toBeCloseTo(units * 25);
    expect(r.outpatient.nonEiVisitRevenue).toBe(50);
    expect(r.outpatient.eiVisitRevenue).toBe(100);
  });

  it('uses a separate Early Intervention rate when one is given', () => {
    const asUnits = laneComparison({ agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: null }, ctx);
    const atRate = laneComparison({ agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: 60 }, ctx);
    expect(atRate.outpatient.eiVisitRevenue).toBe(60);
    expect(atRate.outpatient.nonEiVisitRevenue).toBe(50);
    expect(atRate.outpatient.grossPerWeek).toBeLessThan(asUnits.outpatient.grossPerWeek);
    // The agency lane is indifferent to how EI is paid elsewhere.
    expect(atRate.agency.grossPerWeek).toBe(asUnits.agency.grossPerWeek);
  });

  it('applies weeks, completion and collection to the annual figure', () => {
    const r = laneComparison(
      { agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: null },
      { workingWeeksPerYear: 40, completionRate: 0.9, collectionRate: 0.5 },
    );
    expect(r.agency.collectedPerYear).toBeCloseTo(r.agency.grossPerWeek * 40 * 0.9 * 0.5);
    expect(r.completedVisitsPerYear).toBeCloseTo(comp.totalVisitsPerWeek * 40 * 0.9);
  });

  it('marks the agency lane closed and the outpatient lane open', () => {
    const r = laneComparison({ agencyRatePerVisit: 100, outpatientRatePerUnit: 25, eiRatePerVisit: null }, ctx);
    expect(r.agency.openToNewEntrants).toBe(false);
    expect(r.outpatient.openToNewEntrants).toBe(true);
  });

  it('at the register rate and default test point, the open lane collects well under the agency lane', () => {
    const r = laneComparison(
      {
        agencyRatePerVisit: assumptionsById.get('AS-001')!.value!,
        outpatientRatePerUnit: OUTPATIENT_UNIT_RATE_TEST.default,
        eiRatePerVisit: null,
      },
      laneContext(),
    );
    expect(r.outpatientShareOfAgency).toBeGreaterThan(0.3);
    expect(r.outpatientShareOfAgency).toBeLessThan(0.7);
  });
});

describe('lane inputs stay honest', () => {
  it('the outpatient and EI rates are null in the register, not guessed', () => {
    for (const id of ['AS-032', 'AS-033']) {
      const a = assumptionsById.get(id)!;
      expect(a.value, id).toBeNull();
      expect(a.confidence, id).toBe('Unknown');
    }
  });

  it('test points are labelled as test points', () => {
    expect(OUTPATIENT_UNIT_RATE_TEST.label).toContain('TEST POINT');
    expect(OUTPATIENT_UNIT_RATE_TEST.default).toBeGreaterThanOrEqual(OUTPATIENT_UNIT_RATE_TEST.min);
    expect(OUTPATIENT_UNIT_RATE_TEST.default).toBeLessThanOrEqual(OUTPATIENT_UNIT_RATE_TEST.max);
    expect(EI_VISIT_RATE_TEST_POINT).toBeGreaterThan(0);
  });

  it('employed clinician cost is ordered low to high', () => {
    const c = employedClinicianCostRange();
    expect(c.low).toBeLessThan(c.mid);
    expect(c.mid).toBeLessThan(c.high);
  });
});

describe('one-page plan', () => {
  it('every plan-breaker cites evidence and a task that exist', () => {
    for (const b of planBreakers) {
      expect(b.evidenceIds.length, b.id).toBeGreaterThan(0);
      for (const ref of b.evidenceIds) expect(evidenceById.has(ref), `${b.id} -> ${ref}`).toBe(true);
      expect(tasksById.has(b.taskId), `${b.id} -> ${b.taskId}`).toBe(true);
    }
  });

  it('every 30-day step is a real phase-0 task, listed once', () => {
    const ids = first30Days.map((s) => s.taskId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of first30Days) {
      expect(tasksById.get(s.taskId)?.phase, s.taskId).toBe(0);
    }
  });

  it('every gate points at a real task, in roadmap order', () => {
    const phasesInOrder = gates.map((g) => tasksById.get(g.taskId)!.phase);
    for (const g of gates) expect(tasksById.has(g.taskId), g.id).toBe(true);
    expect([...phasesInOrder].sort((a, b) => a - b)).toEqual(phasesInOrder);
  });

  it('ownership is the first decision, and it is still the owner\'s to make', () => {
    expect(decisions[0].id).toBe('D-005');
    expect(decisions[0].chosenOptionId).toBeNull();
  });
});
