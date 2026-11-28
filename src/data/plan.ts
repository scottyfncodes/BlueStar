/**
 * The plan on one page.
 *
 * Everything here is a plain-language reading of records that live elsewhere in
 * the knowledge base. Each item points at the evidence, decision or task behind
 * it, and the tests check that every pointer resolves — so this page can be
 * short without being unsupported.
 */

export const REVIEWED_ON = '2026-11-28';

export interface PlanBreaker {
  id: string;
  headline: string;
  plain: string;
  settledBy: string;
  evidenceIds: string[];
  taskId: string;
}

export const planBreakers: PlanBreaker[] = [
  {
    id: 'PB-1',
    headline: 'The $143-a-visit lane is closed to new companies',
    plain:
      'Billing that rate takes Medicare certification, and new Medicare home health enrolment is frozen nationwide until at least May 12, 2027.',
    settledBy: 'Attorney confirms; recheck the freeze in April 2027',
    evidenceIds: ['EV-031', 'EV-032'],
    taskId: 'T-002',
  },
  {
    id: 'PB-2',
    headline: 'The lane that is open pays about half',
    plain:
      'Outpatient therapy is paid per 15 minutes, at rates cut twice in 2026. The same week of work collects far less — see the comparison below.',
    settledBy: 'Read the real per-unit rate off the fee schedule',
    evidenceIds: ['EV-033', 'EV-009'],
    taskId: 'T-001',
  },
  {
    id: 'PB-3',
    headline: 'Scott may not be allowed to own it',
    plain:
      'Colorado appears to require every owner of a PT practice to be a licensed PT. On paper this may need to be Ellen\'s practice, operated by Scott.',
    settledBy: 'Attorney, before any entity is formed',
    evidenceIds: ['EV-035'],
    taskId: 'T-002',
  },
  {
    id: 'PB-4',
    headline: 'A third of the visits are priced wrong',
    plain:
      'Early Intervention visits are not paid the home health rate. The one figure found is about $62 for the hour, not $143.',
    settledBy: 'One call to a local Early Intervention broker',
    evidenceIds: ['EV-034'],
    taskId: 'T-001',
  },
  {
    id: 'PB-5',
    headline: 'Blue Star starts with zero patients',
    plain:
      'Ellen\'s 25 patients belong to her employer, and the law that frees departing clinicians does not clearly cover PTs. Every patient has to come from a new referral source.',
    settledBy: 'Attorney reads her agreement; 10 referral conversations',
    evidenceIds: ['EV-036'],
    taskId: 'T-006',
  },
];

export interface PlanRole {
  who: string;
  what: string;
}

/** The version of the business the current evidence allows a new company to build. */
export const buildableNow: PlanRole[] = [
  {
    who: 'The business',
    what:
      'A small pediatric PT practice that treats children at home: Medicaid billed by the unit, Early Intervention under contract, plus commercial insurance and private pay so one rate cut cannot sink it.',
  },
  {
    who: 'Ellen',
    what: 'Owner and clinician. Probably the only legal owner. Starts part-time if her agreement allows.',
  },
  {
    who: 'Scott',
    what:
      'Runs everything that is not treatment: billing, prior authorizations, scheduling, credentialing and winning referral sources. All learnable; part-time at one clinician.',
  },
  {
    who: 'What it is not, yet',
    what:
      'A company that pays Scott a salary or profits from hired clinicians. That needs either better-paying payers or the agency lane reopening.',
  },
];

export interface PlanStep {
  taskId: string;
  do: string;
  who: string;
  cost: string;
}

export const first30Days: PlanStep[] = [
  { taskId: 'T-008', do: 'Ask Ellen how her employer bills her visits, and how her EI visits are paid', who: 'Ellen', cost: 'Free' },
  { taskId: 'T-001', do: 'Write down three real rates: home health visit, outpatient unit, EI visit', who: 'Scott', cost: 'Free' },
  { taskId: 'T-002', do: 'One attorney meeting: who can own it, which lane is legal, what Ellen\'s agreement allows', who: 'Both', cost: 'Legal fee — get a quote' },
  { taskId: 'T-003', do: 'Email the state health department the licence question, to get it in writing', who: 'Scott', cost: 'Free' },
  { taskId: 'T-006', do: 'Talk to 10 referral sources: pediatricians, EI coordinators, specialty clinics', who: 'Both', cost: 'Free' },
  { taskId: 'T-007', do: 'Gate 1: put the real numbers in, then decide go or no-go', who: 'Both', cost: 'Free' },
];

export interface PlanGate {
  id: string;
  name: string;
  passWhen: string;
  taskId: string;
}

export const gates: PlanGate[] = [
  {
    id: 'G-1',
    name: 'Is it worth starting?',
    passWhen: 'With real rates, one clinician-year in a lane you can legally enter clears Ellen\'s current pay after expenses.',
    taskId: 'T-007',
  },
  {
    id: 'G-2',
    name: 'Does the money actually arrive?',
    passWhen: 'One real claim has gone from visit to cash in the bank.',
    taskId: 'T-042',
  },
  {
    id: 'G-3',
    name: 'Can Ellen leave her job?',
    passWhen: 'Measured patient count supports her income, and the household holds six months of expenses.',
    taskId: 'T-052',
  },
  {
    id: 'G-4',
    name: 'Can Blue Star hire?',
    passWhen: 'Your own books show a clinician collects more than they cost, and there is a waiting list.',
    taskId: 'T-070',
  },
];
