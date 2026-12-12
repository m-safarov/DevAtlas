export const adminSections = ['overview', 'users', 'plans', 'moderation', 'notifications', 'audit', 'courses'] as const;
export type AdminSection = (typeof adminSections)[number];
