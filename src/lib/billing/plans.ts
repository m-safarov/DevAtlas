import type { MembershipTier } from './entitlements';

/**
 * The three plans people see: Start (free), Pro (main) and Ultra (max).
 * The stored membership tier keeps its old database name: `expert` is Ultra.
 */
export type PlanId = 'start' | 'pro' | 'ultra';
export const PLAN_IDS: readonly PlanId[] = ['start', 'pro', 'ultra'];

export function planForTier(tier: MembershipTier): PlanId {
  return tier === 'expert' ? 'ultra' : tier === 'pro' ? 'pro' : 'start';
}

/**
 * Monthly price in USD shown on the plans page. It must match the price of the Dodo
 * product in DODO_PRODUCT_PRO / DODO_PRODUCT_ULTRA: Dodo charges its own product price,
 * this number is only the label. Change both together (see docs/BILLING.md).
 */
export const PLAN_PRICE_USD: Record<'pro' | 'ultra', number> = { pro: 5, ultra: 12 };

/** Name shown to people. Use this instead of printing the stored tier. */
export function planName(tier: MembershipTier): string {
  return { start: 'Start', pro: 'Pro', ultra: 'Ultra' }[planForTier(tier)];
}

export type PlanFeature =
  | 'platformIntro'
  | 'basicLessons'
  | 'editorChecks'
  | 'deepStudy'
  | 'allCourses'
  | 'practiceTasks'
  | 'certificate'
  | 'portfolioCv'
  | 'aiTutor'
  | 'lessonPresentations'
  | 'mentor'
  | 'projectReview'
  | 'privateCommunity'
  | 'jobPrep'
  | 'careerStudio'
  | 'voiceAssistant'
  | 'helpdeskWorkspace'
  | 'helpdeskOperations'
  | 'helpdeskDossier'
  | 'inventoryLab'
  | 'productAnalyticsLab';

/**
 * The first plan that includes a feature. Pro includes Start, and Ultra includes
 * Pro. The AI Tutor chat is Pro, the voice assistant is Ultra.
 *
 * COMMUNITY ACCESS SWITCH: `privateCommunity` decides who may use the community chat.
 * 'start' = every signed-in member (owner decision 2026-11-17). Set 'ultra' to make it
 * Ultra-only again; the database side follows 20261118000000_community_all_members.sql.
 */
export const FEATURE_PLAN: Record<PlanFeature, PlanId> = {
  platformIntro: 'start',
  basicLessons: 'start',
  editorChecks: 'start',
  deepStudy: 'start',
  allCourses: 'start',
  practiceTasks: 'start',
  certificate: 'pro',
  portfolioCv: 'pro',
  aiTutor: 'pro',
  lessonPresentations: 'pro',
  helpdeskWorkspace: 'pro',
  inventoryLab: 'pro',
  mentor: 'ultra',
  projectReview: 'ultra',
  privateCommunity: 'start',
  jobPrep: 'ultra',
  careerStudio: 'ultra',
  voiceAssistant: 'ultra',
  helpdeskOperations: 'ultra',
  helpdeskDossier: 'ultra',
  productAnalyticsLab: 'ultra',
};

const RANK: Record<PlanId, number> = { start: 0, pro: 1, ultra: 2 };

/** True when a plan includes a feature, either directly or from a lower plan. */
export function planIncludes(plan: PlanId, feature: PlanFeature): boolean {
  return RANK[plan] >= RANK[FEATURE_PLAN[feature]];
}

/** The features a plan adds on top of the plan below it, in display order. */
export function planOwnFeatures(plan: PlanId): PlanFeature[] {
  return (Object.keys(FEATURE_PLAN) as PlanFeature[]).filter(
    (feature) => FEATURE_PLAN[feature] === plan,
  );
}
