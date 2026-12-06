export const adminSections = ['overview', 'users', 'plans', 'moderation', 'notifications', 'audit'] as const;
export type AdminSection = (typeof adminSections)[number];
