import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/data/projects.json';
const previous = JSON.parse(readFileSync(file, 'utf8'));
const byId = new Map(previous.map(project => [project.id, project]));
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

// Fetch every page before replacing the snapshot. A failed request leaves it intact.
const projects = [];
const seen = new Set();
for (let page = 1; ; page++) {
  const response = await fetch(
    `https://api.github.com/users/choicespecs/repos?sort=full_name&per_page=100&page=${page}`,
    { headers }
  );
  if (!response.ok) throw new Error(`GitHub returned ${response.status} on page ${page}`);
  const repos = await response.json();
  if (!Array.isArray(repos)) throw new Error('Invalid GitHub repository list');
  for (const repo of repos) {
    if (repo.private || repo.fork) continue;
    if (!Number.isSafeInteger(repo.id) || !repo.name || seen.has(repo.id)) {
      throw new Error('Invalid or duplicate repository. Retry sync.');
    }
    seen.add(repo.id);
    const old = byId.get(repo.id);
    const pages = repo.has_pages ? `https://choicespecs.github.io/${repo.name}/` : null;
    projects.push({
      id: repo.id,
      name: repo.name,
      html_url: repo.html_url,
      live_url: /^https?:\/\//i.test(repo.homepage) ? repo.homepage : pages,
      description: repo.description || '',
      language: repo.language || 'Other',
      topics: (repo.topics || []).sort(),
      // Ignore our own automated commits to avoid an endless sync cycle.
      pushed_at: repo.name === 'choicespecssite' ? null : repo.pushed_at,
      category: old?.category ?? null,
      customDescription: old?.customDescription ?? null,
      hidden: old?.hidden ?? false,
      featured: old?.featured ?? false,
    });
  }
  if (repos.length < 100) break;
}
if (!projects.length) throw new Error('Refusing to replace the project list with an empty response');
projects.sort((a, b) => a.name.localeCompare(b.name, 'en'));
writeFileSync(file, JSON.stringify(projects, null, 2) + '\n');
