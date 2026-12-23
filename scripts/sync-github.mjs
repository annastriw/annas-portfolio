import { readFile, writeFile } from 'node:fs/promises';
import { parseContributions } from '../src/lib/github-contributions.ts';
import { parseGitLabCalendar } from '../src/lib/code-contributions.ts';

const file = new URL('../src/content/github.json', import.meta.url);
const gitlabFile = new URL('../src/content/gitlab.json', import.meta.url);
const previous = JSON.parse(await readFile(file, 'utf8'));
async function get(url, accept = 'text/html') {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'annas-portfolio-build',
      Accept: accept,
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error(`${new URL(url).hostname} returned ${response.status}`);
  return accept === 'text/html' ? response.text() : response.json();
}
const results = await Promise.allSettled([
  get('https://github.com/users/annastriw/contributions'),
  get(
    'https://api.github.com/users/annastriw/events/public?per_page=12',
    'application/vnd.github+json',
  ),
  get('https://gitlab.com/users/annastriw/calendar.json', 'application/json').then(
    parseGitLabCalendar,
  ),
]);
let days = previous.days,
  calendarUpdatedAt = previous.calendarUpdatedAt ?? previous.updatedAt,
  events = previous.events.filter((e) => !e.repo.endsWith('/employee-attendance-system'));
if (results[0].status === 'fulfilled') {
  const parsed = parseContributions(results[0].value);
  if (parsed.length) {
    days = parsed;
    calendarUpdatedAt = new Date().toISOString();
  }
}
if (results[1].status === 'fulfilled') {
  const seen = new Set();
  events = results[1].value
    .filter((e) => {
      if (
        e.repo.name.endsWith('/employee-attendance-system') ||
        seen.has(e.repo.name) ||
        !['PushEvent', 'PullRequestEvent', 'CreateEvent', 'ReleaseEvent', 'IssuesEvent'].includes(
          e.type,
        )
      )
        return false;
      seen.add(e.repo.name);
      return true;
    })
    .slice(0, 3)
    .map((e) => ({
      type: e.type,
      repo: e.repo.name,
      date: e.created_at,
      url: `https://github.com/${e.repo.name}`,
    }));
}
const succeeded = results.slice(0, 2).some((r) => r.status === 'fulfilled');
const data = {
  updatedAt: succeeded ? new Date().toISOString() : previous.updatedAt,
  calendarUpdatedAt,
  days,
  events,
};
await writeFile(file, JSON.stringify(data, null, 2) + '\n');
console.log(
  succeeded
    ? `GitHub public snapshot: ${days.length} days, ${events.length} events.`
    : 'GitHub unavailable; keeping the last public snapshot.',
);

if (results[2].status === 'fulfilled') {
  const days = results[2].value;
  const data = { updatedAt: new Date().toISOString(), days };
  await writeFile(gitlabFile, JSON.stringify(data, null, 2) + '\n');
  console.log(`GitLab public snapshot: ${Object.keys(days).length} recorded days.`);
} else {
  console.log('GitLab unavailable; keeping the last public snapshot.');
}
