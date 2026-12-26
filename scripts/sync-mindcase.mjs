import fs from 'node:fs/promises';
import path from 'node:path';

const API_BASE = 'https://api.mindcase.co';
const OUT_DIR = path.resolve(process.cwd(), 'public/data');

const ENDPOINTS = [
  {
    tab: 'shark-tank',
    id: 'startups/shark-tank-india',
    file: 'shark-tank-india.json',
    params: {},
  },
  {
    tab: 'directories',
    id: 'startups/directories-dataset',
    file: 'directories.json',
    params: {},
  },
  {
    tab: 'x-launches',
    id: 'startups/x-launches',
    file: 'x-launches.json',
    params: { excludeLikelyPaid: true },
  },
  {
    tab: 'alumni',
    id: 'startups/ai-lab-alumni',
    file: 'ai-lab-alumni.json',
    params: {},
  },
  {
    tab: 'india-funding-rounds',
    id: 'india-funding/rounds',
    file: 'india-funding-rounds.json',
    params: { maxResults: 3000 },
  },
  {
    tab: 'india-funding-companies',
    id: 'india-funding/companies',
    file: 'india-funding-companies.json',
    params: { maxResults: 3000 },
  },
  {
    tab: 'india-funding-founders',
    id: 'india-funding/founders',
    file: 'india-funding-founders.json',
    params: { maxResults: 2000 },
  },
  {
    tab: 'yc-founders',
    id: 'ycombinator/founders-dataset',
    file: 'yc-founders.json',
    params: { maxResults: 3000 },
  },
  {
    tab: 'ai-jobs',
    id: 'ai-jobs/india',
    file: 'ai-jobs-india.json',
    params: { maxResults: 2500 },
  },
];

async function loadEnvFile() {
  try {
    const raw = await fs.readFile(path.resolve(process.cwd(), '.env'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // .env is optional if MINDCASE_API_KEY is set in the environment
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchEndpointRows(endpoint, apiKey) {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  console.log(`→ Starting ${endpoint.id}...`);
  let result = await fetchJson(
    `${API_BASE}/v1/data/${endpoint.id}/run?wait=true`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ params: endpoint.params }),
    }
  );

  const jobId = result.job_id;
  if (!jobId) {
    throw new Error(`Missing job_id for ${endpoint.id}`);
  }

  let attempts = 0;
  while (result.status === 'queued' || result.status === 'running') {
    attempts += 1;
    if (attempts > 90) {
      throw new Error(`Timed out waiting for job ${jobId} (${endpoint.id})`);
    }
    await sleep(2000);
    result = await fetchJson(`${API_BASE}/v1/jobs/${jobId}`, { headers });
  }

  if (result.status !== 'completed') {
    throw new Error(
      `Job ${jobId} (${endpoint.id}) ended with status: ${result.status}`
    );
  }

  if (!result.truncated && Array.isArray(result.data)) {
    return result.data;
  }

  // Full download avoids truncation at 100 rows
  console.log(`  Downloading full JSON for job ${jobId}...`);
  const rows = await fetchJson(
    `${API_BASE}/v1/jobs/${jobId}/download?format=json`,
    { headers }
  );

  if (Array.isArray(rows)) return rows;
  if (Array.isArray(rows?.data)) return rows.data;
  throw new Error(`Unexpected JSON download shape for ${endpoint.id}`);
}

async function main() {
  await loadEnvFile();
  const apiKey = process.env.MINDCASE_API_KEY;
  if (!apiKey || apiKey === 'mk_live_your_key_here') {
    console.error(
      'Missing MINDCASE_API_KEY. Copy .env.example to .env and paste your Mindcase key (mk_live_...).'
    );
    process.exit(1);
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  const counts = {};

  for (const endpoint of ENDPOINTS) {
    const rows = await fetchEndpointRows(endpoint, apiKey);
    await fs.writeFile(
      path.join(OUT_DIR, endpoint.file),
      JSON.stringify(rows),
      'utf8'
    );
    counts[endpoint.tab] = rows.length;
    console.log(`✓ Saved ${rows.length} rows to public/data/${endpoint.file}`);
  }

  const hubCounts = {
    'shark-tank': counts['shark-tank'] ?? 0,
    'india-funding': counts['india-funding-rounds'] ?? 0,
    'yc-founders': counts['yc-founders'] ?? 0,
    'ai-jobs': counts['ai-jobs'] ?? 0,
    directories: counts.directories ?? 0,
    'x-launches': counts['x-launches'] ?? 0,
    alumni: counts.alumni ?? 0,
  };

  const meta = {
    mode: 'live',
    syncedAt: new Date().toISOString(),
    source: 'https://api.mindcase.co',
    counts: hubCounts,
    expectedTotals: hubCounts,
    subCounts: {
      'india-funding-rounds': counts['india-funding-rounds'] ?? 0,
      'india-funding-companies': counts['india-funding-companies'] ?? 0,
      'india-funding-founders': counts['india-funding-founders'] ?? 0,
    },
  };
  await fs.writeFile(
    path.join(OUT_DIR, 'meta.json'),
    JSON.stringify(meta, null, 2),
    'utf8'
  );
  console.log('✓ Sync complete! Updated public/data/meta.json');
}

main().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exit(1);
});
