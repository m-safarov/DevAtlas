export function githubRepositoryUrl(value: string) {
  const url = value.trim();
  if (!/^https:\/\/github\.com\/[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+\/?$/i.test(url)) return null;
  const parsed = new URL(url);
  return parsed.pathname.split('/').filter(Boolean).length === 2 ? parsed.href : null;
}
