// Post-deploy smoke test for the single rsvp.express origin. Asserts both halves
// of the routing model render: the static Astro LANDING at reserved public paths
// and the root-mounted Angular APP shell for application deep links. A broken
// deploy (blank page, 404, wrong half served, dead worker) fails here before
// users see it. See landings/worker.js (mirrors the requoter.app deployment).
//
// Usage: node scripts/post-deploy-smoke.mjs [baseUrl]
//   baseUrl defaults to https://rsvp.express

const base = (process.argv[2] || 'https://rsvp.express').replace(/\/$/, '');

const failures = [];
const check = (cond, msg) => {
  if (!cond) failures.push(msg);
};

async function get(path, redirect = 'follow') {
  const res = await fetch(base + path, { redirect });
  const body = res.status < 400 ? await res.text() : '';
  return { url: res.url, status: res.status, body, res };
}

const isLanding = (b) => /RSVP/i.test(b) && !/<rsvpexpress-root>/.test(b);
const isAppShell = (b) => /<rsvpexpress-root>/.test(b);

console.log(`Smoke: ${base}`);

// --- Landing (reserved public paths) ---
const home = await get('/');
check(home.status === 200, `GET / → ${home.status}, want 200`);
check(isLanding(home.body), 'GET / should render the landing (RSVP.express home)');

// --- Root-mounted app (application deep links) ---
for (const path of ['/login', '/my']) {
  const r = await get(path);
  check(r.status === 200, `GET ${path} → ${r.status}, want 200 (app shell)`);
  check(isAppShell(r.body), `GET ${path} should serve the <rsvpexpress-root> app shell`);
}

if (failures.length) {
  console.error(`\nSMOKE FAILED (${failures.length}):`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('Smoke OK: landing + root-mounted app both serve correctly.');
