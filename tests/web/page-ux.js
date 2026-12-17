/* Page behaviour checks in mock mode (TESTING.md, UI tests; D54). Needs Node and Playwright with Chromium:
     node tests/web/page-ux.js
   Serves src/.../Web itself on a free port at the plugin's paths, runs each check in headless Chromium against
   ?mock=1&slow=1 (500 ms per request, so "still working" states are visible), and exits 1 on the first failure. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const WEB = path.join(__dirname, '..', '..', 'src', 'Jellyfin.Plugin.SubtitleFixer', 'Web');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' };

function serve() {
    const server = http.createServer((req, res) => {
        const p = new URL(req.url, 'http://x').pathname;
        let file = null;
        if (/^\/SubtitleFixer\/Page\/?$/.test(p)) { file = 'index.html'; }
        const m = /^\/SubtitleFixer\/Page\/([A-Za-z0-9._-]+)$/.exec(p);
        if (m) { file = m[1]; }
        const full = file && path.join(WEB, file);
        if (!full || !fs.existsSync(full)) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] + '; charset=utf-8' });
        res.end(fs.readFileSync(full));
    });
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function check(ok, what) {
    if (!ok) { throw new Error('FAILED: ' + what); }
    console.log('ok   ' + what);
}

const rows = pg => pg.$$eval('#list .row', r => r.map(x => x.innerText.replace(/\n/g, ' | ')));
const crumbs = pg => pg.textContent('#crumbs');

(async () => {
    const server = await serve();
    const base = 'http://127.0.0.1:' + server.address().port + '/SubtitleFixer/Page?mock=1&slow=1';
    const browser = await chromium.launch();
    const errors = [];
    try {
        const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        pg.on('pageerror', e => errors.push(e.message));
        await pg.goto(base);
        await pg.waitForSelector('#list .row[data-id=lib-tv]');

        // Searching shows that it's searching, at once.
        await pg.type('#q', 'Pa', { delay: 20 });
        await pg.waitForTimeout(100);
        check(/Searching for “Pa”/.test(await pg.textContent('#list-status')), 'search shows "Searching for …" while it runs');
        check(await pg.$eval('#searchbar', e => e.classList.contains('busy')), 'search box shows a spinner while searching');
        await pg.waitForFunction(() => document.getElementById('list-status').hidden);
        check((await crumbs(pg)).includes('Search: “Pa”'), 'search results arrive and the spinner goes');

        // Esc while a search is on its way returns to the folder, and the late answer doesn't come back.
        await pg.fill('#q', 'Paper');
        await pg.waitForTimeout(350);
        await pg.press('#q', 'Escape');
        await pg.waitForTimeout(1500);
        check((await crumbs(pg)) === '' || !(await crumbs(pg)).includes('Search'), 'Esc mid-search leaves the search for good');
        check((await rows(pg)).some(r => r.startsWith('TV Shows')), 'the folder is shown after Esc');

        // A folder that loads slowly can't replace a search typed meanwhile.
        await pg.click('#list .row[data-id=lib-tv]');
        await pg.waitForTimeout(50);
        await pg.fill('#q', 'Signals');
        await pg.waitForTimeout(2000);
        check((await crumbs(pg)).includes('Search: “Signals”'), 'a search typed while a folder loads wins');
        await pg.press('#q', 'Escape');
        await pg.waitForTimeout(1200);

        // Back from a search result returns to the results at once (cached), not to the top.
        await pg.fill('#q', 'Paper Walls');
        await pg.waitForFunction(() => /Search: “Paper Walls”/.test(document.getElementById('crumbs').textContent) && document.getElementById('list-status').hidden);
        await pg.click('#list .row >> nth=0 >> .name button');
        await pg.waitForFunction(() => /Season 1/.test(document.getElementById('crumbs').textContent));
        await pg.goBack();
        await pg.waitForTimeout(200);
        check((await crumbs(pg)).includes('Search: “Paper Walls”') && (await pg.inputValue('#q')) === 'Paper Walls', 'Back from a result shows the search again within 200 ms');
        await pg.press('#q', 'Escape');
        await pg.waitForTimeout(1200);

        // Check audio stays where you are (D54): same library, same letter, Libraries still open.
        await pg.click('#list .row[data-id=lib-movies]');
        await pg.waitForFunction(() => /Movies/.test(document.getElementById('crumbs').textContent));
        await pg.click('#letters button:text-is("L")');
        await pg.waitForTimeout(1200);
        await pg.click('#list .check-btn');
        await pg.waitForFunction(() => !document.getElementById('toast').hidden);
        await pg.waitForTimeout(800);
        check((await crumbs(pg)).includes('Movies'), 'Check audio keeps the library on screen');
        check(await pg.$eval('#letters [aria-pressed=true]', e => e.textContent) === 'L', 'Check audio keeps the letter');
        check(await pg.$eval('#libraries-toggle', e => e.getAttribute('aria-expanded')) === 'true', 'Check audio leaves Libraries open');
        check((await rows(pg)).some(r => /Lantern Street.*Check queued|Lantern Street.*Checking/.test(r)), 'the row says the check is queued');
        check(/Show queue/.test(await pg.textContent('#toast')), 'a note offers Show queue');

        // Start keeps the place too (D54, owner 2026-12-17).
        await pg.click('#toast-close');
        for (let n = 0; n < 3; n++) { await pg.click('#list .row input[type=checkbox]:not(:disabled):not(:checked) >> nth=0'); }
        await pg.waitForFunction(() => !document.getElementById('start').disabled);
        await pg.click('#start');
        await pg.waitForTimeout(1500);
        check((await crumbs(pg)).includes('Movies'), 'Start keeps the library on screen');
        check(await pg.$eval('#libraries-toggle', e => e.getAttribute('aria-expanded')) === 'true', 'Start leaves Libraries open');
        check(/added to the queue/.test(await pg.textContent('#toast-text')), 'Start says what was added');
        check(!(await pg.$eval('#toast-queue', e => e.hidden)), 'Start offers Show queue');
        check(await pg.$$eval('#list input[type=checkbox]:checked', b => b.length) === 0, 'Start clears the selection');

        // One item's Cancel (D55): only that row ends, the rest stay queued.
        await pg.waitForFunction(() => document.querySelectorAll('#queue-list .row-cancel').length >= 2);
        const queuedMine = await pg.$$eval('#queue-list .row', r => r.filter(x => /Yours/.test(x.innerText) && /Queued/.test(x.innerText)).length);
        await pg.click('#queue-list .row:has-text("Yours"):has-text("Queued") .row-cancel');
        await pg.waitForTimeout(800);
        const after = await pg.$$eval('#queue-list .row', r => r.map(x => x.innerText.replace(/\n/g, ' | ')));
        check(after.filter(x => /Yours/.test(x) && /Cancelled/.test(x)).length === 1, 'a row\'s ✕ cancels that item');
        check(after.filter(x => /Yours/.test(x) && /Queued|Syncing/.test(x)).length >= queuedMine - 1, 'the other items stay in the queue');

        check(!errors.length, 'no script errors (' + errors.join('; ') + ')');
        console.log('All page checks passed.');
    } finally {
        await browser.close();
        server.close();
    }
})().catch(e => { console.error(e.message); process.exit(1); });
