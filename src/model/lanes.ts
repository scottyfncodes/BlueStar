import type { CaseloadCohort } from '../data/caseload';
import { observedCaseload } from '../data/caseload';

/**
 * Lane comparison — what the SAME week of work collects in each regulatory lane.
 *
 * The rest of the model prices every visit at one flat rate. That is only true
 * in the home health agency lane. In the outpatient lane a visit is paid by the
 * 15-minute unit, and Early Intervention visits may be paid on separate terms
 * again. This module holds the caseload constant and varies only how it is paid,
 * so the difference between lanes is never hidden inside a single number.
 */

export const UNIT_MINUTES = 15;
/** Daily cap on PT units per member in the outpatient benefit (EV-009). */
export const DAILY_UNIT_CAP = 5;

export interface LaneRates {
  /** Home health agency lane: flat payment per visit, any length up to 2.5 hours. */
  agencyRatePerVisit: number;
  /** Outpatient lane: payment per 15-minute unit. */
  outpatientRatePerUnit: number;
  /**
   * Payment for a 60-minute Early Intervention visit in the outpatient lane.
   * Null means "billed as ordinary outpatient units".
   */
  eiRatePerVisit: number | null;
}

export interface LaneContext {
  cohorts?: CaseloadCohort[];
  workingWeeksPerYear: number;
  /** Share of scheduled visits actually delivered, after makeup-day recovery. */
  completionRate: number;
  collectionRate: number;
}

export interface LaneResult {
  id: 'agency' | 'outpatient';
  name: string;
  /** Can a brand-new company bill in this lane today? */
  openToNewEntrants: boolean;
  status: string;
  howItPays: string;
  nonEiVisitRevenue: number;
  eiVisitRevenue: number;
  visitsPerWeek: number;
  grossPerWeek: number;
  collectedPerYear: number;
  averagePerVisit: number;
}

export interface LaneComparison {
  agency: LaneResult;
  outpatient: LaneResult;
  /** Outpatient collected revenue as a fraction of agency collected revenue. */
  outpatientShareOfAgency: number;
  completedVisitsPerYear: number;
}

/** Whole 15-minute units a visit can bill, capped at the daily limit. */
export function billableUnits(visitMinutes: number): number {
  const units = Math.floor(Math.max(0, visitMinutes) / UNIT_MINUTES);
  return Math.min(DAILY_UNIT_CAP, units);
}

function lane(
  base: Pick<LaneResult, 'id' | 'name' | 'openToNewEntrants' | 'status' | 'howItPays'>,
  cohorts: CaseloadCohort[],
  ctx: LaneContext,
  revenueFor: (c: CaseloadCohort) => number,
): LaneResult {
  const visitsPerWeek = cohorts.reduce((a, c) => a + c.patients * c.visitsPerPatientPerWeek, 0);
  const grossPerWeek = cohorts.reduce(
    (a, c) => a + c.patients * c.visitsPerPatientPerWeek * revenueFor(c), 0,
  );
  const nonEi = cohorts.find((c) => !c.isEarlyIntervention);
  const ei = cohorts.find((c) => c.isEarlyIntervention);
  return {
    ...base,
    nonEiVisitRevenue: nonEi ? revenueFor(nonEi) : 0,
    eiVisitRevenue: ei ? revenueFor(ei) : 0,
    visitsPerWeek,
    grossPerWeek,
    collectedPerYear: grossPerWeek * ctx.workingWeeksPerYear * ctx.completionRate * ctx.collectionRate,
    averagePerVisit: visitsPerWeek > 0 ? grossPerWeek / visitsPerWeek : 0,
  };
}

export function laneComparison(rates: LaneRates, ctx: LaneContext): LaneComparison {
  const cohorts = ctx.cohorts ?? observedCaseload;

  const agency = lane(
    {
      id: 'agency',
      name: 'Home health agency',
      openToNewEntrants: false,
      status: 'Closed to new companies until at least May 12, 2027',
      howItPays: 'One flat payment per visit, whatever its length',
    },
    cohorts, ctx,
    () => rates.agencyRatePerVisit,
  );

  const outpatient = lane(
    {
      id: 'outpatient',
      name: 'Outpatient practice, visiting homes',
      openToNewEntrants: true,
      status: 'Open — attorney still to confirm no agency licence is needed',
      howItPays: 'Per 15-minute unit; Early Intervention on its own terms',
    },
    cohorts, ctx,
    (c) =>
      c.isEarlyIntervention && rates.eiRatePerVisit !== null
        ? rates.eiRatePerVisit
        : billableUnits(c.visitMinutes) * rates.outpatientRatePerUnit,
  );

  const visitsPerWeek = agency.visitsPerWeek;
  return {
    agency,
    outpatient,
    outpatientShareOfAgency:
      agency.collectedPerYear > 0 ? outpatient.collectedPerYear / agency.collectedPerYear : 0,
    completedVisitsPerYear: visitsPerWeek * ctx.workingWeeksPerYear * ctx.completionRate,
  };
}
