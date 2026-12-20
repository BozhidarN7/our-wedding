/* Optional operator diagnostic. Uses an existing Playwright installation. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.OUR_STORY_PLAYWRIGHT_MODULE || 'playwright',
);

const origin = process.env.OUR_STORY_ORIGIN;
const invite = process.env.OUR_STORY_INVITE_SECRET;
const scenario = process.argv[2];
const mobile = process.argv[3] !== 'desktop';

// Collect aggregate measurements only. No URLs, images, cookies or traces leave
// the browser. Readiness is sampled from existing DOM images, without fetching
// alternate derivatives or advancing the playback controller.
function observe() {
  const stats = {
    started: null,
    completed: null,
    firstDecoded: null,
    longestMissingMs: 0,
    missingSamples: 0,
    failedSamples: 0,
    stripImages: 0,
    allStripsReadyMs: null,
    proposalStarted: null,
    stripRows: [],
    intervalCount: 0,
  };
  const intervals = new Set();
  let missingSince = null;
  let firstImage = null;
  window.storyMeasurement = { stats, stop: () => clearInterval(timer) };
  performance.setResourceTimingBufferSize(4000);
  const timer = setInterval(() => {
    const root = document.querySelector('[data-story-opening]');
    const status = root?.getAttribute('data-story-status');
    const now = performance.now();
    if (status === 'playing' || status === 'turning') {
      stats.started ??= now;
    }
    if (stats.started === null || stats.completed !== null) return;
    if (status === 'completed') stats.completed = now;
    const interval = root?.getAttribute('data-story-interval');
    if (interval) intervals.add(interval);
    stats.intervalCount = intervals.size;
    const images = [
      ...root.querySelectorAll('img[src*="/our-story/media/"]'),
    ].filter((img) => !img.src.includes('/film/'));
    const visible = images.filter((img) => {
      if (img.hidden) return true;
      if (!img.getClientRects().length) return false;
      for (
        let element = img;
        element && element !== root;
        element = element.parentElement
      ) {
        const style = getComputedStyle(element);
        if (style.visibility === 'hidden' || Number(style.opacity) < 0.05)
          return false;
      }
      return true;
    });
    const failed = visible.some(
      (img) => img.hidden || (img.complete && !img.naturalWidth),
    );
    const missing = visible.some(
      (img) => !img.complete || !img.naturalWidth || img.hidden,
    );
    if (failed) stats.failedSamples++;
    if (missing) {
      stats.missingSamples++;
      missingSince ??= now;
      stats.longestMissingMs = Math.max(
        stats.longestMissingMs,
        now - missingSince + 100,
      );
    } else missingSince = null;
    if (!firstImage) {
      firstImage = visible.find((img) => img.complete && img.naturalWidth);
      firstImage?.decode().then(
        () => {
          stats.firstDecoded = performance.now();
        },
        () => {},
      );
    }
    const proposal = root.querySelector('[data-story-proposal-stage]');
    if (proposal) stats.proposalStarted ??= now;
    const strips = [
      ...root.querySelectorAll('[data-direction] img[src*="/film/"]'),
    ];
    stats.stripImages = Math.max(stats.stripImages, strips.length);
    if (
      strips.length === 53 &&
      strips.every((img) => img.complete && img.naturalWidth)
    ) {
      stats.allStripsReadyMs ??= now;
    }
    const rows = [...root.querySelectorAll('[data-direction]')];
    rows.forEach((row, index) => {
      const frames = [...row.querySelectorAll('img[src*="/film/"]')];
      if (!frames.length) return;
      const sample = (stats.stripRows[index] ??= {
        frames: frames.length,
        readyMs: null,
        revealedMs: null,
      });
      if (frames.every((img) => img.complete && img.naturalWidth))
        sample.readyMs ??= now;
      if (Number(getComputedStyle(row).opacity) > 0) sample.revealedMs ??= now;
    });
  }, 100);
}

async function run() {
  assert(
    ['skip', 'skip-authorized', 'full', 'finale'].includes(scenario),
    'Use skip, skip-authorized, full or finale',
  );
  assert(
    origin?.startsWith('https://') && new URL(origin).origin === origin,
    'Set exact HTTPS origin',
  );
  if (scenario !== 'skip')
    assert(
      /^[A-Za-z0-9_-]{43}$/.test(invite ?? ''),
      'Set the fixture/release invite secret',
    );
  const browser = await chromium.launch({
    executablePath: process.env.OUR_STORY_CHROME || undefined,
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    if (mobile) {
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 200_000,
        uploadThroughput: 93_750,
        connectionType: 'cellular3g',
      });
    }
    let requests = 0;
    let runtimeRequests = 0;
    let filmRequests = 0;
    let failed = 0;
    const filmPaths = new Set();
    const media = (url) =>
      new URL(url).pathname.startsWith('/our-story/media/');
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/our-story/runtime/'))
        runtimeRequests++;
      if (media(request.url())) {
        requests++;
        if (request.url().includes('/film/')) {
          filmRequests++;
          filmPaths.add(new URL(request.url()).pathname);
        }
      }
    });
    page.on('requestfailed', (request) => {
      if (media(request.url())) failed++;
    });
    page.on('response', (response) => {
      if (media(response.url()) && response.status() >= 400) failed++;
    });
    if (scenario.startsWith('skip')) {
      if (scenario === 'skip-authorized') {
        await page.goto(`${origin}/our-story/access?key=${invite}`);
        await page
          .getByRole('link', { name: 'Нашата история', exact: true })
          .waitFor();
      } else {
        await page.goto(origin);
      }
      await page
        .getByRole('link', { name: 'Отговорете на поканата' })
        .first()
        .waitFor();
      await page.waitForTimeout(5000);
      assert.equal(requests, 0, 'Invitation requested album images');
      assert.equal(
        runtimeRequests,
        0,
        'Invitation requested protected reader runtime',
      );
      assert.equal(
        await page
          .getByRole('link', { name: 'Нашата история', exact: true })
          .count(),
        scenario === 'skip' ? 0 : 1,
      );
      console.log(
        JSON.stringify({
          scenario,
          mobile,
          requests,
          runtimeRequests,
          result: 'pass',
        }),
      );
      return;
    }
    await page.goto(`${origin}/our-story/access?key=${invite}`);
    assert.equal(
      new URL(page.url()).search,
      '',
      'Invitation secret was not removed',
    );
    await page
      .getByRole('link', { name: 'Нашата история', exact: true })
      .click();
    await page.getByRole('button', { name: 'Преживей историята' }).waitFor();
    await page.evaluate(observe);
    const clickTime = await page.evaluate(() => performance.now());
    await page.getByRole('button', { name: 'Преживей историята' }).click();
    let finaleClick = null;
    if (scenario === 'finale') {
      const jump = page.getByRole('button', {
        name: 'Отначало: Предложението',
      });
      await jump.waitFor();
      finaleClick = await page.evaluate(() => performance.now());
      await jump.click();
    }
    await page
      .locator('[data-story-status="completed"]')
      .waitFor({ timeout: 330_000 });
    await page.waitForTimeout(200);
    const metrics = await page.evaluate(() => {
      window.storyMeasurement.stop();
      const resources = performance
        .getEntriesByType('resource')
        .filter((entry) =>
          new URL(entry.name).pathname.startsWith('/our-story/media/'),
        );
      return {
        ...window.storyMeasurement.stats,
        resourceEntries: resources.length,
        transferBytes: resources.reduce(
          (sum, entry) => sum + entry.transferSize,
          0,
        ),
        encodedBodyBytes: resources.reduce(
          (sum, entry) => sum + entry.encodedBodySize,
          0,
        ),
      };
    });
    console.log(
      JSON.stringify(
        {
          scenario,
          mobile,
          clickTime,
          finaleClick,
          requests,
          filmRequests,
          distinctFilmVariants: filmPaths.size,
          failed,
          ...metrics,
        },
        null,
        2,
      ),
    );
    assert.equal(
      filmPaths.size,
      53,
      'Not every finale derivative was requested',
    );
    assert.equal(failed, 0, 'Media requests failed');
    assert(metrics.firstDecoded !== null, 'No decoded photo observed');
    assert(metrics.allStripsReadyMs !== null, 'No complete filmstrip observed');
  } finally {
    await browser.close();
  }
}

run().catch(() => {
  // Playwright errors may contain the secret navigation URL. Keep those out of logs.
  console.error(
    'Browser rehearsal failed. Inspect the browser locally and rerun with the correct fixture settings.',
  );
  process.exitCode = 1;
});
