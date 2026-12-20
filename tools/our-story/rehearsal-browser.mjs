/* Optional operator diagnostic. Uses an existing Playwright installation. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { observe } from './rehearsalBrowserMeasurement.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.OUR_STORY_PLAYWRIGHT_MODULE || 'playwright',
);

const origin = process.env.OUR_STORY_ORIGIN;
const invite = process.env.OUR_STORY_INVITE_SECRET;
const scenario = process.argv[2];
const mobile = process.argv[3] !== 'desktop';

async function run() {
  assert(
    ['skip', 'skip-authorized', 'opening', 'full', 'finale'].includes(scenario),
    'Use skip, skip-authorized, opening, full or finale',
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
    const candidateRuntime = process.env.OUR_STORY_CANDIDATE_RUNTIME;
    if (candidateRuntime) {
      const body = (await readFile(candidateRuntime)).toString('base64');
      await cdp.send('Fetch.enable', {
        patterns: [{ urlPattern: `${origin}/our-story/runtime/story.js` }],
      });
      cdp.on('Fetch.requestPaused', async ({ requestId }) => {
        await cdp.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: 'Content-Type', value: 'text/javascript; charset=utf-8' },
            { name: 'Cache-Control', value: 'private, no-store' },
          ],
          body,
        });
      });
    }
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
    let cancelled = 0;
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
      if (!media(request.url())) return;
      if (request.failure()?.errorText === 'net::ERR_ABORTED') cancelled++;
      else failed++;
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
    if (scenario === 'opening') {
      await page.waitForFunction(
        () => window.storyMeasurement.stats.openingNoteDecoded !== null,
      );
      const metrics = await page.evaluate(() => {
        window.storyMeasurement.stop();
        return window.storyMeasurement.stats;
      });
      console.log(
        JSON.stringify({
          scenario,
          mobile,
          clickTime,
          requests,
          failed,
          ...metrics,
        }),
      );
      return;
    }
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
          cancelled,
          candidateRuntime: !!candidateRuntime,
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
    await page.getByRole('button', { name: 'Отначало', exact: true }).click();
    await page
      .locator('[data-story-status="playing"], [data-story-status="turning"]')
      .waitFor();
    console.log(JSON.stringify({ scenario, mobile, replay: 'pass' }));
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
