import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/data/projects.json';
const previous = JSON.parse(readFileSync(file, 'utf8'));
const byId = new Map(previous.map(project => [project.id, project]));
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const pinOrder = new Map();
if (process.env.GITHUB_TOKEN) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `{ user(login: "choicespecs") {
        pinnedItems(first: 6, types: [REPOSITORY]) {
          nodes { ... on Repository { databaseId } }
        }
      } }`,
    }),
  });
  if (!response.ok) throw new Error(`GitHub pins request failed with ${response.status}`);
  const result = await response.json();
  const pins = result.data?.user?.pinnedItems?.nodes;
  if (result.errors?.length || !Array.isArray(pins) ||
      pins.some(pin => !Number.isSafeInteger(pin?.databaseId))) {
    throw new Error('Invalid GitHub pins response');
  }
  pins.forEach((pin, index) => pinOrder.set(pin.databaseId, index + 1));
} else {
  console.warn('No GITHUB_TOKEN supplied. Keeping existing profile pins.');
  for (const project of previous) {
    if (project.pinOrder) pinOrder.set(project.id, project.pinOrder);
  }
}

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
      featured: pinOrder.has(repo.id),
      pinOrder: pinOrder.get(repo.id),
    });
  }
  if (repos.length < 100) break;
}
if (!projects.length) throw new Error('Refusing to replace the project list with an empty response');
projects.sort((a, b) => a.name.localeCompare(b.name, 'en'));
writeFileSync(file, JSON.stringify(projects, null, 2) + '\n');
