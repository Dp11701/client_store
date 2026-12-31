// Run after a deploy, in a small container of its own next to the web container
// (see deploy.sh), so its memory does not count against the web server's limit:
//
//   WARM_WEB_URL=http://web:3000 node scripts/warm-cache.mjs
//
// 1. Visits the home page, the category pages and every product page, so each is
//    built and cached before a customer asks for it.
// 2. Requests every resized photo those pages point at, ONE AT A TIME. The server has
//    a single core: resizing in parallel is what made the site crawl after a deploy.
//
// Already-resized photos answer from the disk cache in a few milliseconds, so running
// this again is cheap. It only reads; nothing is written except Next's own caches.

const WEB = process.env.WARM_WEB_URL ?? 'http://127.0.0.1:3000';
const API = (process.env.API_INTERNAL_URL ?? 'http://api:8888/api').replace(/\/$/, '');
/** Phone widths for the gallery photos that are not in the first HTML. */
const GALLERY_WIDTHS = [640, 828];
const QUALITY = 75;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function getPage(path) {
  try {
    const res = await fetch(`${WEB}${path}`, { headers: { accept: 'text/html' } });
    const html = await res.text();
    return { status: res.status, html };
  } catch (err) {
    return { status: 0, html: '', error: String(err) };
  }
}

function imageUrlsIn(html) {
  const found = new Set();
  const re = /\/_next\/image\?url=[^"'\s<>]+/g;
  for (const m of html.matchAll(re)) {
    found.add(m[0].replaceAll('&amp;', '&'));
  }
  return found;
}

async function main() {
  const started = Date.now();
  const [categories, products] = await Promise.all([
    getJson(`${API}/categories`),
    getJson(`${API}/products`),
  ]);
  if (!categories || !products) {
    console.error('warm-cache: API not reachable, nothing warmed');
    process.exit(1);
  }

  const paths = [
    '/',
    '/danh-muc',
    ...categories.map((c) => `/danh-muc/${c.slug}`),
    ...products.map((p) => `/san-pham/${p.slug}`),
  ];

  // Pages first, twice: the first visit after a refresh may still return the previous
  // copy while the new one is built in the background.
  const images = new Set();
  let pagesOk = 0;
  for (let round = 0; round < 2; round++) {
    pagesOk = 0;
    for (const path of paths) {
      const page = await getPage(encodeURI(path));
      if (page.status === 200) pagesOk++;
      else console.error(`warm-cache: ${path} -> ${page.status}`);
      for (const u of imageUrlsIn(page.html)) images.add(u);
    }
    if (round === 0) await sleep(1500);
  }

  // Gallery photos beyond the first are only mounted when a visitor turns to them,
  // so they are not in the HTML. Take the media address from a URL that is.
  // Uploaded photos only: bundled pictures live under /_next/static/media and must not match.
  const sample = [...images].find((u) => u.includes('%2Fmedia%2Fstore%2F'));
  const mediaBase = sample
    ? decodeURIComponent(sample.split('url=')[1].split('&')[0]).split('/media/')[0] + '/media'
    : null;
  if (mediaBase) {
    for (const p of products) {
      for (const raw of [p.image, ...(p.images ?? [])]) {
        if (!raw) continue;
        let url = raw;
        try {
          const key = raw.startsWith('http') ? new URL(raw).pathname.replace(/^\//, '') : raw.replace(/^\//, '');
          if (key.startsWith('media/')) url = `${mediaBase}/${key.slice('media/'.length)}`;
          else if (key.startsWith('store/')) url = `${mediaBase}/${key}`;
        } catch {
          /* keep as is */
        }
        for (const w of GALLERY_WIDTHS) {
          images.add(`/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=${QUALITY}`);
        }
      }
    }
  }

  let made = 0;
  let cached = 0;
  let failed = 0;
  for (const u of images) {
    try {
      const res = await fetch(`${WEB}${u}`, { headers: { accept: 'image/webp,*/*' } });
      await res.arrayBuffer();
      if (!res.ok) failed++;
      else if (res.headers.get('x-nextjs-cache') === 'HIT') cached++;
      else made++;
    } catch {
      failed++;
    }
  }

  const secs = Math.round((Date.now() - started) / 1000);
  console.log(
    `warm-cache: pages ${pagesOk}/${paths.length} ok; images ${images.size} ` +
      `(${made} resized now, ${cached} already cached, ${failed} failed) in ${secs}s`
  );
}

main();
