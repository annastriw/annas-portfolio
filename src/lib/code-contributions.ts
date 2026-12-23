import type { ContributionDay } from './github-contributions.ts';

export type GitLabCalendar = {
  updatedAt: string | null;
  days: Record<string, number>;
};

export type CombinedContributionDay = ContributionDay & {
  github: number | null;
  gitlab: number | null;
};

export function parseGitLabCalendar(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected a GitLab contribution calendar');
  }

  const days: Record<string, number> = {};
  for (const [date, count] of Object.entries(value)) {
    const instant = new Date(date + 'T00:00:00Z');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(instant.valueOf()) ||
      instant.toISOString().slice(0, 10) !== date ||
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < 0
    ) {
      throw new Error('Invalid day in GitLab contribution calendar');
    }
    days[date] = count;
  }
  return days;
}

export function combineContributions(
  github: ContributionDay[],
  gitlab: GitLabCalendar,
): CombinedContributionDay[] {
  if (!gitlab.updatedAt) {
    return github.map((day) => ({ ...day, github: day.count, gitlab: null }));
  }

  const gitlabEnd = gitlab.updatedAt.slice(0, 10);
  const gitlabStart = new Date(gitlabEnd + 'T00:00:00Z');
  gitlabStart.setUTCFullYear(gitlabStart.getUTCFullYear() - 1);
  const gitlabFirst = gitlabStart.toISOString().slice(0, 10);
  const githubDays = new Map(github.map((day) => [day.date, day]));
  const end = [gitlabEnd, github.at(-1)?.date ?? ''].sort()[1];
  const start = new Date(end + 'T00:00:00Z');
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const result: CombinedContributionDay[] = [];
  for (let date = start.toISOString().slice(0, 10); date <= end;) {
    const githubDay = githubDays.get(date);
    const githubCount = githubDay?.count ?? null;
    // GitLab omits inactive dates. Only treat them as zero within its snapshot range.
    const gitlabCount = date >= gitlabFirst && date <= gitlabEnd ? (gitlab.days[date] ?? 0) : null;
    const known = (githubCount ?? 0) + (gitlabCount ?? 0);
    const level = [1, 4, 8, 12].filter((threshold) => known >= threshold).length;
    result.push({
      date,
      level: githubCount === null ? Math.max(githubDay?.level ?? 0, level) : level,
      count: githubCount === null || gitlabCount === null ? null : known,
      github: githubCount,
      gitlab: gitlabCount,
    });
    start.setUTCDate(start.getUTCDate() + 1);
    date = start.toISOString().slice(0, 10);
  }
  return result;
}
