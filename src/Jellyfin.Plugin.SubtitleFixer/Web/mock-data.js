/* Subtitle Fixer mock API for ?mock=1 (UI.md, mock mode). Loaded only in mock mode.
   4 libraries (one of movies), 9 series, one season with 40 episodes mixing eligible, synced, attempted and ineligible.
   Simulates the shared queue: another user's (hidden) episode is running when the page opens.
   Options: &user=member (not admin), &user=denied (not allowed), &subsync=off, &slow=1 (500 ms latency),
   &bazarr=off (no Find subtitles), &bazarr=error (search fails), &bazarr=none (no results), &bazarr=dlfail (Get fails). */
(function () {
    'use strict';

    var params = new URLSearchParams(window.location.search);
    var userMode = params.get('user') || 'admin';
    var latency = params.get('slow') ? 500 : 60;
    var ME = 'user-me';
    var OTHER = 'user-other';

    var items = {};      // id -> node
    var children = {};   // parentId -> [ids]
    function add(node, parentId) {
        items[node.id] = node;
        (children[parentId] = children[parentId] || []).push(node.id);
        return node;
    }

    var libraries = [
        { id: 'lib-tv', name: 'TV Shows' },
        { id: 'lib-anime', name: 'Anime' },
        { id: 'lib-kids', name: 'Kids' },
        { id: 'lib-movies', name: 'Movies', libraryType: 'movies' }
    ];
    libraries.forEach(function (l) { add({ id: l.id, name: l.name, type: 'Library', libraryType: l.libraryType || 'tvshows' }, 'root'); });

    // 30 movies in a mix of states (MOVIES-PLAN.md).
    var movieTitles = ['Harbor of Glass', 'The Ninth Bell', 'Quiet Engines', 'Orchard Road', 'Paper Moon Hotel', 'Static Summer',
        'The Long Way North', 'Copper Sky', 'Lantern Street', 'Night Ferry', 'Salt and Ash', 'The Cartographer', 'Low Orbit',
        'Winter Garden', 'Tin Soldiers', 'Blue Hour', 'The Glass Archive', 'Second Sun', 'Field Notes', 'The Last Tram',
        'Open Season', 'Midnight Market', 'River Stones', 'The Small Print', 'Echo Valley', 'Iron Bloom', 'The Quiet Room',
        'Northern Lights', 'Paper Planes', 'Signal Fire'];
    movieTitles.forEach(function (t, i) {
        var n = i + 1;
        var facts = n % 6 === 0 ? { state: 'done' } : n % 7 === 0 ? { state: 'no_sidecar' } : n % 9 === 0 ? { state: 'no_english_audio' } :
            n === 11 ? { state: 'check', message: 'Matched only 6 lines; is this the subtitle for this video?' } : { state: 'ok' };
        if (n === 9 || n === 18) { facts = { state: 'no_english_audio', untagged: true }; }  // audio tagged "und" (D48); Check: 9 English, 18 Danish (D49)
        if (n % 5 === 0) { facts.hi = true; }    // the English subtitle on disk is .en.hi.srt (D48)
        add({ id: 'mov-' + n, name: t, type: 'Movie', productionYear: 1995 + (n * 7) % 30, facts: facts }, 'lib-movies');
    });

    var titles = ['The Day in Question', 'Open Water', 'A Quiet Return', 'Signals', 'The Long Night', 'Crossing', 'Paper Walls',
        'Low Tide', 'Second Chances', 'The Archive', 'North Road', 'Small Hours', 'Distant Shore', 'Old Friends', 'The Visit'];

    function makeSeries(id, name, libraryId, seasons) {
        var s = add({ id: id, name: name, type: 'Series', seriesId: id, seriesName: name }, libraryId);
        seasons.forEach(function (count, si) {
            var seasonNo = si + 1;
            var seasonId = id + '-s' + seasonNo;
            add({ id: seasonId, name: 'Season ' + seasonNo, type: 'Season', seriesId: id, seriesName: name, indexNumber: seasonNo }, id);
            for (var e = 1; e <= count; e++) {
                add({
                    id: seasonId + '-e' + e,
                    name: titles[(e + si) % titles.length],
                    type: 'Episode',
                    seriesId: id,
                    seriesName: name,
                    seasonId: seasonId,
                    indexNumber: e,
                    parentIndexNumber: seasonNo,
                    facts: factsFor(id, seasonNo, e)
                }, seasonId);
            }
        });
        return s;
    }

    // Deterministic mix per episode.
    function factsFor(seriesId, season, e) {
        if (seriesId === 'ser-mecha') { return e % 4 === 0 ? { state: 'ok' } : { state: 'no_english_audio' }; }
        if (seriesId === 'ser-kids') { return e % 3 === 0 ? { state: 'ok' } : { state: 'no_sidecar' }; }
        if (seriesId === 'ser-long' && season === 1) {
            if (e === 17) { return { state: 'no_video_file' }; }
            if (e % 7 === 0) { return { state: 'done' }; }
            if (e % 11 === 0) { return { state: 'check', message: 'Matched only 4 lines; is this the subtitle for this video?' }; }
            if (e % 9 === 0) { return { state: 'no_english_audio' }; }
            if (e % 13 === 0) { return { state: 'no_sidecar' }; }
            if (e === 23) { return { state: 'failed', message: 'SubSync could not read the audio track.' }; }
            return { state: 'ok' };
        }
        return e % 5 === 0 ? { state: 'done' } : { state: 'ok' };
    }

    makeSeries('ser-long', 'The Long Show', 'lib-tv', [40, 12, 10]);
    makeSeries('ser-harbor', 'Harbor Lights', 'lib-tv', [8, 8]);
    makeSeries('ser-quiet', 'Quiet Signal', 'lib-tv', [6]);
    makeSeries('ser-mecha', 'Mecha Dawn', 'lib-anime', [12]);
    makeSeries('ser-kids', 'Little Explorers', 'lib-kids', [10]);
    // More names for the letter picker (D47): a leading "The" sorts by the next word, numbers go under #.
    makeSeries('ser-archive', 'The Archive Room', 'lib-tv', [6]);
    makeSeries('ser-autumn', 'Autumn Ward', 'lib-tv', [8]);
    makeSeries('ser-nine', '9 Lives Café', 'lib-tv', [5]);
    makeSeries('ser-zero', 'Zero Hour Radio', 'lib-tv', [7]);

    // Jellyfin's sort name: a leading article dropped, numbers padded so they sort first.
    function sortName(name) {
        return String(name).replace(/^(the|a|an)\s+/i, '').replace(/\d+/g, function (d) { return ('0000000000' + d).slice(-10); }).toLowerCase();
    }
    function startsWith(node, letter) {
        var s = sortName(node.name);
        return letter === '#' ? s < 'a' : s.charAt(0) === letter.toLowerCase();
    }

    function libraryOf(node) {
        var seriesId = node.type === 'Library' ? null : node.seriesId;
        if (!seriesId) { return node.type === 'Library' ? node : null; }
        for (var i = 0; i < libraries.length; i++) {
            if ((children[libraries[i].id] || []).indexOf(seriesId) >= 0) { return items[libraries[i].id]; }
        }
        return null;
    }

    function evaluate(ep) {
        var f = ep.facts;
        switch (f.state) {
            case 'done': return { status: 'done', eligible: false, reason: 'already_synced', message: null };
            case 'check': case 'failed': return { status: 'attempted', eligible: true, reason: null, message: f.message };
            case 'no_video_file': case 'no_english_audio': case 'no_sidecar': return { status: 'none', eligible: false, reason: f.state, message: null };
            default: return { status: 'none', eligible: true, reason: null, message: null };
        }
    }

    function row(node) {
        var r = {
            id: node.id, name: node.name, type: node.type, seriesId: node.seriesId || null, seriesName: node.seriesName || null,
            seasonId: node.seasonId || null, indexNumber: node.indexNumber == null ? null : node.indexNumber,
            parentIndexNumber: node.parentIndexNumber == null ? null : node.parentIndexNumber,
            libraryType: node.libraryType || null, productionYear: node.productionYear || null,
            episodeCount: null, eligibleCount: null, syncedCount: null, status: 'none', eligible: null, reason: null, message: null
        };
        if (node.type === 'Season') {
            var eps = (children[node.id] || []).map(function (id) { return items[id]; });
            r.episodeCount = eps.length;
            r.eligibleCount = eps.filter(function (e) { return evaluate(e).eligible; }).length;
            r.syncedCount = eps.filter(function (e) { return evaluate(e).status === 'done'; }).length;
            r.noSubtitleCount = eps.filter(function (e) { return evaluate(e).reason === 'no_sidecar'; }).length;
        }
        if (node.type === 'Episode' || node.type === 'Movie') {
            var ev = evaluate(node);
            r.status = ev.status; r.eligible = ev.eligible; r.reason = ev.reason; r.message = ev.message;
            r.audioUntagged = !!node.facts.untagged && ev.reason === 'no_english_audio';
            r.audioCheck = node.facts.checked || null;
            r.subtitleHi = ev.reason !== 'no_sidecar' && !!node.facts.hi;
            // D50/D52: one entry per language. Mock: every third episode (and some movies) also has a Danish subtitle.
            var enThere = ev.reason !== 'no_sidecar' && ev.reason !== 'no_video_file';
            var noAudio = ev.reason === 'no_english_audio';
            var daThere = node.facts.da || (((node.indexNumber || node.productionYear || 0) % 3) === 0 && ev.reason !== 'no_video_file');
            var daDone = daThere && (node.facts.daState === 'done' || (!node.facts.daState && (node.indexNumber || 0) % 6 === 0));
            r.subtitles = [
                { language: 'en', present: enThere, hi: enThere && !!node.facts.hi, status: ev.status, eligible: ev.eligible, reason: ev.reason, message: ev.message,
                  syncedWith: ev.status === 'done' ? (node.facts.old ? '1.3.1' : '1.5.0') : null, outdated: ev.status === 'done' && !!node.facts.old },
                { language: 'da', present: daThere, hi: false, status: daDone ? 'done' : 'none', eligible: daThere && !daDone && !noAudio,
                  reason: !daThere ? 'no_sidecar' : daDone ? 'already_synced' : noAudio ? 'no_english_audio' : null, message: null,
                  syncedWith: daDone ? '1.5.0' : null, outdated: false }
            ];
            if (node.facts.state === 'done' && (node.indexNumber || 0) % 4 === 0) { r.subtitles[0].outdated = true; r.subtitles[0].syncedWith = '1.3.1'; }
            if (!ev.eligible && r.subtitles[1].eligible) { r.eligible = true; r.reason = null; }
        }
        return r;
    }

    function crumbs(node) {
        var trail = [];
        var lib = libraryOf(node);
        if (lib) { trail.push(lib); }
        if (node.type !== 'Library') {
            trail.push(items[node.seriesId]);
            if (node.type === 'Season') { trail.push(node); }
            if (node.type === 'Episode') { trail.push(items[node.seasonId]); trail.push(node); }
        }
        return trail.map(function (n) { return { id: n.id, name: n.name, type: n.type }; });
    }

    function page(ids, start, limit) {
        return { totalCount: ids.length, items: ids.slice(start, start + limit).map(function (id) { return row(items[id]); }) };
    }

    // ---------- selection rules (mirror of the server) ----------
    function validate(ids) {
        if (!ids || !ids.length) { return { error: ['nothing_eligible', 'Select at least one season or episode.'] }; }
        var series = {}, episodes = [], seen = {}, movies = false, tv = false;
        for (var i = 0; i < ids.length; i++) {
            var n = items[ids[i]];
            if (!n) { return { error: ['unsupported_item_type', 'An item was not found or you cannot access it.'] }; }
            if (n.type !== 'Season' && n.type !== 'Episode' && n.type !== 'Movie') { return { error: ['unsupported_item_type', 'Only seasons, episodes and movies can be selected, not series or libraries.'] }; }
            if (n.type === 'Movie') { movies = true; } else { tv = true; }
            if (movies && tv) { return { error: ['mixed_selection', 'Pick either movies or episodes, not both at once.'] }; }
            if (n.type === 'Movie') { if (!seen[n.id]) { seen[n.id] = true; episodes.push(n); } continue; }
            series[n.seriesId] = true;
            if (Object.keys(series).length > 1) { return { error: ['multiple_series', 'Pick seasons or episodes of one series at a time.'] }; }
            (n.type === 'Season' ? children[n.id].map(function (id) { return items[id]; }) : [n]).forEach(function (e) {
                if (!seen[e.id]) { seen[e.id] = true; episodes.push(e); }
            });
        }
        var skipped = { alreadySynced: 0, noEnglishAudio: 0, noSidecar: 0, noVideoFile: 0 }, eligible = [], attempted = 0;
        episodes.forEach(function (e) {
            var ev = evaluate(e);
            if (ev.eligible) { eligible.push(e); if (ev.status === 'attempted') { attempted++; } }
            else if (ev.reason === 'already_synced') { skipped.alreadySynced++; }
            else if (ev.reason === 'no_english_audio') { skipped.noEnglishAudio++; }
            else if (ev.reason === 'no_sidecar') { skipped.noSidecar++; }
            else { skipped.noVideoFile++; }
        });
        if (eligible.length > 150) { return { error: ['cap_exceeded', eligible.length + (movies ? ' movies' : ' episodes') + ' can be fixed, but one request may queue at most 150. Select fewer seasons or episodes.'] }; }
        var sid = Object.keys(series)[0];
        if (movies) { return { kind: 'movies', seriesId: null, seriesName: null, selected: episodes.length, eligible: eligible, skipped: skipped, attemptedBefore: attempted }; }
        return { kind: 'episodes', seriesId: sid, seriesName: items[sid].name, selected: episodes.length, eligible: eligible, skipped: skipped, attemptedBefore: attempted };
    }

    // ---------- queue simulation ----------
    var queue = [];
    var stopReason = null;
    var jobSeq = 0;
    function job(itemId, name, seriesName, userId, status, language, again) {
        return { jobId: 'job-' + (++jobSeq), itemId: itemId, name: name, seriesName: seriesName, userId: userId, status: status || 'queued',
            message: null, source: 'manual', note: null, seconds: null, startedUtc: null, cancelRequested: false, language: language || 'en', again: !!again };
    }
    // Another user's episode from a library this viewer cannot see, already running.
    var other = job('hidden-1', 'S02E05 Private', 'Private Show', OTHER, 'running');
    other.startedUtc = new Date().toISOString();
    queue.push(other);
    queue.push(job('hidden-2', 'S02E06 Private', 'Private Show', OTHER));

    // Failed-syncs log (D44): failed and check outcomes, newest first. One seeded entry each for me and someone else.
    var failedLog = [];
    var failedSeq = 0;
    function logFailure(j, ep) {
        failedLog.unshift({ id: ++failedSeq, itemId: j.itemId, name: j.name, seriesName: j.seriesName, userId: j.userId, status: j.status,
            message: j.message, source: j.source, note: j.note, finishedUtc: new Date().toISOString(), ep: ep });
    }
    logFailure({ itemId: 'ser-long-s1-e23', name: 'S01E23 ' + titles[(23) % titles.length], seriesName: 'The Long Show', userId: ME, status: 'failed',
        message: 'SubSync could not read the audio track.', source: 'manual', note: null });
    logFailure({ itemId: 'hidden-9', name: 'S01E02 Private', seriesName: 'Private Show', userId: OTHER, status: 'check',
        message: 'Matched only 3 lines; is this the subtitle for this video?', source: 'manual', note: null });

    var outcomeSeq = 0;
    function tick() {
        var running = queue.filter(function (j) { return j.status === 'running'; })[0];
        if (running) {
            outcomeSeq++;
            var ep = items[running.itemId];
            if (running.cancelRequested) {
                running.status = 'cancelled'; running.message = 'Cancelled.';
            } else if (running.source === 'audio_check') {
                // Check audio is a queue item (D49): mov-9 is English, anything else untagged sounds Danish.
                var english = running.itemId === 'mov-9';
                var heard = english
                    ? { language: 'en', probability: 0.985, english: true, checkedUtc: new Date().toISOString(), message: 'Sounds like English (99% sure). It can be re-timed now.' }
                    : { language: 'da', probability: 0.91, english: false, checkedUtc: new Date().toISOString(), message: 'Sounds like Danish (DA, 91% sure), not English.' };
                running.status = 'done';
                running.message = heard.message;
                if (ep) { ep.facts = { state: english ? 'ok' : 'no_english_audio', untagged: true, hi: ep.facts.hi, checked: heard }; }
            } else if (outcomeSeq % 6 === 0) {
                running.status = 'check'; running.message = 'Matched only 5 lines; is this the subtitle for this video?';
                if (ep) { ep.facts = { state: 'check', message: running.message }; }
            } else if (outcomeSeq % 9 === 0) {
                running.status = 'failed'; running.message = 'SubSync could not read the audio track.';
                if (ep) { ep.facts = { state: 'failed', message: running.message }; }
            } else {
                running.status = 'done';
                if (ep) { ep.facts = { state: 'done' }; }
            }
            running.seconds = 70 + (outcomeSeq * 13) % 40;
            running.finishedUtc = new Date().toISOString();
            if (running.status === 'failed' || running.status === 'check') { logFailure(running); }
        }
        var next = queue.filter(function (j) { return j.status === 'queued'; })[0];
        if (next) { next.status = 'running'; next.startedUtc = new Date().toISOString(); }
    }
    setInterval(tick, 2500);

    // Like SubSync: a moment reading the audio, most of the time listening, then matching the lines.
    function mockStage(j) {
        var ran = (Date.now() - new Date(j.startedUtc).getTime()) / 1000;
        return ran < 0.4 ? 'reading_audio' : ran < 2.2 ? 'listening' : 'matching';
    }

    // Like SubSync 1.3.0: listening reports how much of the soundtrack has been heard, in steps.
    function mockPercent(j) {
        var ran = (Date.now() - new Date(j.startedUtc).getTime()) / 1000;
        if (ran < 0.4 || ran >= 2.2) { return null; }
        var heard = Math.floor((ran - 0.4) / 1.8 * 5) / 5;
        return Math.round((0.15 + heard * 0.8) * 100);
    }

    // Finished entries drop out of the list a minute after they end (D44).
    function prune() {
        var cutoff = Date.now() - 60000;
        queue = queue.filter(function (j) { return !j.finishedUtc || new Date(j.finishedUtc).getTime() >= cutoff; });
    }

    function status() {
        prune();
        var visible = function (j) { return j.userId === ME || j.itemId.indexOf('hidden') !== 0; };
        var map = function (j) {
            var v = visible(j);
            return { jobId: j.jobId, itemId: v ? j.itemId : null, name: v ? j.name : 'Episode in another library', seriesName: v ? j.seriesName : null,
                status: j.status, message: j.message, mine: j.userId === ME, source: j.source, note: v ? j.note : null, seconds: j.seconds, startedUtc: j.startedUtc,
                stage: j.status === 'running' ? mockStage(j) : null, expectedSeconds: j.status === 'running' ? 3 : null,
                percent: j.status === 'running' ? mockPercent(j) : null, language: j.language || 'en', again: !!j.again };
        };
        var order = queue.filter(function (j) { return ['queued', 'running'].indexOf(j.status) < 0; })
            .concat(queue.filter(function (j) { return j.status === 'running'; }))
            .concat(queue.filter(function (j) { return j.status === 'queued'; }));
        var count = function (s) { return queue.filter(function (j) { return j.status === s; }).length; };
        var pending = count('queued') + count('running');
        var ran = queue.filter(function (j) { return j.seconds && ['done', 'check', 'failed'].indexOf(j.status) >= 0; });
        var avg = ran.length ? ran.reduce(function (a, j) { return a + j.seconds; }, 0) / ran.length : null;
        var ahead = null, idx = 0;
        order.filter(function (j) { return j.status === 'queued' || j.status === 'running'; }).some(function (j) {
            if (j.userId === ME) { ahead = idx; return true; }
            idx++;
            return false;
        });
        var running = queue.filter(function (j) { return j.status === 'running'; })[0];
        var stopping = running && running.cancelRequested;
        return {
            state: stopping ? 'stopping' : pending ? 'running' : 'idle',
            subsyncAvailable: params.get('subsync') !== 'off',
            stopReason: stopReason,
            current: running ? map(running) : null,
            totals: { queued: count('queued'), running: count('running'), done: count('done'), check: count('check'), failed: count('failed'), cancelled: count('cancelled'), skipped: count('skipped') },
            etaSeconds: avg == null ? null : pending * avg,
            aheadOfYours: ahead,
            items: order.map(map)
        };
    }

    // ---------- router ----------
    function ok(body, code) { return { status: code || 200, body: body }; }
    function err(code, http, message) { return { status: http, body: { error: code, message: message } }; }

    function route(method, path, body) {
        var url = new URL(path, 'http://mock/');
        var q = url.searchParams;
        var start = parseInt(q.get('startIndex') || '0', 10);
        var limit = Math.min(200, parseInt(q.get('limit') || '50', 10));
        var isAdmin = userMode === 'admin';
        var allowed = userMode !== 'denied';
        var p = url.pathname.replace(/^\//, '');

        if (p === 'Me') {
            return ok({ userId: ME, name: isAdmin ? 'Mock Admin' : 'Mock Member', isAdmin: isAdmin, allowed: allowed,
                reason: allowed ? null : 'not_configured',
                message: allowed ? null : 'Subtitle Fixer isn’t set up yet. Ask an administrator to finish its settings.' });
        }
        if (!allowed) { return err('forbidden', 403, 'An administrator has not allowed your account to use Subtitle Fixer.'); }

        if (p === 'Browse') {
            var parentId = q.get('parentId');
            if (!parentId) { var libs = page(children.root, start, limit); libs.parent = null; return ok(libs); }
            var parent = items[parentId];
            if (!parent || parent.type === 'Episode') { return err('not_found', 404, 'That item was not found or you cannot access it.'); }
            var ids = children[parentId] || [];
            if (parent.type === 'Library') {
                var letter = q.get('startsWith');
                if (letter && !/^([A-Za-z]|#)$/.test(letter)) {
                    return err('bad_request', 400, 'startsWith must be a letter A to Z, or # for names that start with a digit or symbol.');
                }
                ids = ids.filter(function (id) { return !letter || startsWith(items[id], letter); })
                    .sort(function (a, b) { return sortName(items[a].name) < sortName(items[b].name) ? -1 : 1; });
            }
            var result = page(ids, start, limit);
            result.parent = { id: parent.id, name: parent.name, type: parent.type, breadcrumb: crumbs(parent) };
            return ok(result);
        }
        if (p === 'Search') {
            var term = (q.get('q') || '').trim().toLowerCase();
            var hits = Object.keys(items).filter(function (id) {
                var n = items[id];
                return term && (n.type === 'Series' || n.type === 'Episode' || n.type === 'Movie') && n.name.toLowerCase().indexOf(term) >= 0;
            });
            var res = page(hits, start, limit); res.parent = null;
            return ok(res);
        }
        if (p === 'Jobs/Preview' || p === 'Jobs') {
            var v = validate(body && body.itemIds);
            if (v.error) { return err(v.error[0], 400, v.error[1]); }
            if (p === 'Jobs/Preview') {
                return ok({ kind: v.kind, seriesId: v.seriesId, seriesName: v.seriesName, selected: v.selected, eligible: v.eligible.length, skipped: v.skipped, attemptedBefore: v.attemptedBefore });
            }
            if (params.get('subsync') === 'off') { return err('subsync_unavailable', 503, 'SubSync is not configured. Ask an administrator.'); }
            if (body && body.again) {  // Sync again (D51): one episode, one language
                var one = items[body.itemIds[0]];
                var lang = (body.languages && body.languages[0]) || 'en';
                queue.push(job(one.id, one.type === 'Movie' ? one.name + ' (' + one.productionYear + ')' : 'S' + pad(one.parentIndexNumber) + 'E' + pad(one.indexNumber) + ' ' + one.name, one.seriesName || '', ME, 'queued', lang, true));
                return ok({ queued: 1, skipped: 0, queueLength: queue.filter(function (j) { return j.status === 'queued' || j.status === 'running'; }).length }, 202);
            }
            if (!v.eligible.length) { return err('nothing_eligible', 400, 'None of the selected episodes can be fixed.'); }
            var pendingIds = {};
            queue.forEach(function (j) { if (j.status === 'queued' || j.status === 'running') { pendingIds[j.itemId] = true; } });
            var fresh = v.eligible.filter(function (e) { return !pendingIds[e.id]; });
            var pendingCount = Object.keys(pendingIds).length;
            if (pendingCount + fresh.length > 300) { return err('queue_full', 409, 'The queue holds at most 300 episodes and has ' + pendingCount + '.'); }
            fresh.forEach(function (e) {
                queue.push(job(e.id, e.type === 'Movie' ? e.name + ' (' + e.productionYear + ')' : 'S' + pad(e.parentIndexNumber) + 'E' + pad(e.indexNumber) + ' ' + e.name, e.seriesName || '', ME));
            });
            stopReason = null;
            return ok({ queued: fresh.length, skipped: v.selected - fresh.length, queueLength: pendingCount + fresh.length }, 202);
        }
        if (p === 'Status') { return ok(status()); }
        if (p === 'Jobs/Cancel') {
            queue.forEach(function (j) {
                if (!(isAdmin || j.userId === ME)) { return; }
                if (j.status === 'queued') { j.status = 'cancelled'; j.message = 'Cancelled.'; j.finishedUtc = new Date().toISOString(); }
                if (j.status === 'running') { j.cancelRequested = true; }
            });
            return ok(status());
        }
        var one = /^Jobs\/([^/]+)\/Cancel$/.exec(p);
        if (one && method === 'POST') {  // D55: one entry, the viewer's own or any for an admin
            var target1 = queue.filter(function (j) { return j.jobId === one[1] && (isAdmin || j.userId === ME); })[0];
            if (!target1) { return err('not_found', 404, 'That queue item was not found, or it isn’t yours to cancel.'); }
            if (target1.status === 'queued') { target1.status = 'cancelled'; target1.message = 'Cancelled.'; target1.finishedUtc = new Date().toISOString(); }
            if (target1.status === 'running') { target1.cancelRequested = true; }
            return ok(status());
        }
        if (p === 'Jobs/Clear') {
            queue = queue.filter(function (j) { return j.status === 'queued' || j.status === 'running' || !(isAdmin || j.userId === ME); });
            return ok(status());
        }
        if (p === 'FailedSyncs') {
            var mineOnly = failedLog.filter(function (f) { return isAdmin || f.userId === ME; });
            return ok({ totalCount: mineOnly.length, items: mineOnly.slice(start, start + Math.min(100, limit)).map(function (f) {
                var v = f.userId === ME || f.itemId.indexOf('hidden') !== 0;
                return { id: f.id, itemId: v ? f.itemId : null, name: v ? f.name : 'Episode in another library', seriesName: v ? f.seriesName : null,
                    status: f.status, message: v ? f.message : null, mine: f.userId === ME, source: f.source, note: v ? f.note : null, finishedUtc: f.finishedUtc };
            }) });
        }
        if (p === 'FailedSyncs/Clear') {
            if (!isAdmin) { return err('forbidden', 403, 'Only an administrator can clear the failed-syncs log.'); }
            failedLog = [];
            return ok({ totalCount: 0, items: [] });
        }
        var retry = /^FailedSyncs\/(\d+)\/Retry$/.exec(p);
        if (retry) {
            var entry = failedLog.filter(function (f) { return String(f.id) === retry[1] && (isAdmin || f.userId === ME); })[0];
            if (!entry) { return err('not_found', 404, 'That log entry was not found.'); }
            if (!items[entry.itemId]) { return err('not_found', 404, 'That item was not found or you cannot access it.'); }
            var res2 = route('POST', 'Jobs', { itemIds: [entry.itemId] });
            if (res2.status === 202) { failedLog = failedLog.filter(function (f) { return f !== entry; }); }
            return res2;
        }
        if (p === 'Admin/Diagnostics' || p === 'Admin/Diagnostics/State') {
            if (!isAdmin) { return err('forbidden', 403, 'Administrators only.'); }
            return ok({ pluginVersion: '0.0.0-mock', stateLocation: 'C:\\mock\\state.db', stateReady: true, stateError: null, menuRegistered: true, menuError: null,
                lastDiagnosticWrite: p === 'Admin/Diagnostics/State' ? new Date().toISOString() : null });
        }
        if (p === 'Admin/TestSubSync') {
            if (!isAdmin) { return err('forbidden', 403, 'Administrators only.'); }
            return ok({ ok: true, version: '1.2.0-mock', mode: 'GPU', message: 'SubSync is ready.', checkExitCode: 0, checkOutput: 'mock check output' });
        }
        if (p === 'AudioCheck' && method === 'POST') {
            // Check audio is a queue item (D49); tick() applies its result.
            var c = body && items[body.itemId];
            if (!c || !c.facts || !c.facts.untagged) { return err('audio_tagged', 409, 'Only untagged audio can be checked.'); }
            if (queue.some(function (j) { return j.itemId === c.id && (j.status === 'queued' || j.status === 'running'); })) {
                return ok({ queued: false, queueLength: queue.length, message: 'This item is already in the queue.' });
            }
            var cj = job(c.id, c.name + ' (' + c.productionYear + ')', '', ME);
            cj.source = 'audio_check';
            cj.note = 'Check audio';
            queue.push(cj);
            stopReason = null;
            return ok({ queued: true, queueLength: queue.length, message: 'The audio check is in the queue.' }, 202);
        }
        if (p === 'Bazarr/Info') { return ok({ enabled: params.get('bazarr') !== 'off' }); }
        if (p === 'Bazarr/Search') {
            var target = items[q.get('itemId')];
            if (!target || (target.type !== 'Episode' && target.type !== 'Movie')) { return err('not_found', 404, 'That item was not found or you cannot access it.'); }
            // D52: a search for one language is refused only when that language is there and it isn't Download new
            var wantLang = q.get('language');
            var have = (row(target).subtitles || []).filter(function (x) { return x.language === (wantLang || 'en'); })[0];
            if (have && have.present && q.get('replace') !== 'true') {
                return err('has_subtitle', 409, 'This item already has a' + (wantLang === 'da' ? ' Danish' : 'n English') + ' subtitle. Sync it again, or choose Download new.');
            }
            if (params.get('bazarr') === 'error') { return err('search_failed', 502, 'Bazarr: Movie file not found. Path mapping issue?'); }
            searchFor = target.id;
            var base = target.type === 'Movie' ? target.name.replace(/\W+/g, '.') + '.' + target.productionYear : 'Show.S01E' + pad(target.indexNumber || 1);
            var results = params.get('bazarr') === 'none' ? [] : [
                hit(97, false, 'opensubtitlescom', [base + '.1080p.BluRay.x264-GROUP', base + '.1080p.BluRay.x264-OTHER', base + '.720p.BluRay.x264-GROUP'], 'subsmaster', ['title', 'year', 'source', 'resolution', 'release_group'], []),
                hit(91, true, 'yifysubtitles', [base + '.1080p.BluRay.H264.AAC-RARBG'], 'FUNKSW', ['title', 'year', 'source'], ['release_group', 'streaming_service']),
                hit(88, false, 'opensubtitlescom', [base + '.1080p.BluRay.x264-GROUP'], 'danskesubs', ['title', 'year', 'source'], ['release_group'], 'da'),
                hit(84, false, 'podnapisi', [base + '.WEB-DL.DDP5.1.H.264-NTb'], null, ['title', 'year'], ['source', 'release_group']),
                hit(79, true, 'podnapisi', [base + '.WEB-DL.DDP5.1.H.264-NTb'], null, ['title', 'year'], ['source'], 'da'),
                hit(66, false, 'embeddedsubtitles', [base], null, ['title'], ['source', 'resolution', 'video_codec', 'release_group'])
            ];
            return ok({ itemId: target.id, kind: target.type === 'Movie' ? 'movie' : 'episode',
                resource: (target.type === 'Movie' ? 'D:\\Movies\\' : '/tv/Show/Season 01/') + base + '.mkv',
                matchedBy: 'path', results: results, hidden: 1 });
        }
        if (p === 'Bazarr/Download') {
            var dl = body && items[body.itemId];
            var picked = body && bazarrHits[body.resultId];
            if (!dl) { return err('not_found', 404, 'That item was not found or you cannot access it.'); }
            if (!picked || picked.itemId !== dl.id) { return err('result_expired', 410, 'That search result has expired. Search again.'); }
            if (evaluate(dl).reason !== 'no_sidecar') { return err('has_subtitle', 409, 'This item already has an English subtitle. Re-time it instead.'); }
            if (params.get('bazarr') === 'dlfail') {
                return err('download_failed', 502, 'Bazarr didn’t save a usable English subtitle within 120 seconds. Check Bazarr’s System > Logs: the provider may have throttled it.');
            }
            if (picked.language !== 'en') {
                // Another language is kept as Bazarr saved it and never re-timed (D48).
                var other = (dl.type === 'Movie' ? dl.name : 'S01E' + pad(dl.indexNumber || 1)) + '.' + picked.language + (picked.hearingImpaired ? '.hi' : '') + '.srt';
                return ok({ queued: false, subtitle: other, message: 'Downloaded ' + other + ' from ' + picked.provider + '. Subtitle Fixer only re-times English subtitles, so this one stays as it is.' });
            }
            // The item now has a subtitle, so it re-times like any other.
            dl.facts = { state: 'ok' };
            var file = (dl.type === 'Movie' ? dl.name : 'S01E' + pad(dl.indexNumber || 1)) + (picked.hearingImpaired ? '.en.hi.srt' : '.en.srt');
            var j = job(dl.id, dl.type === 'Movie' ? dl.name + ' (' + dl.productionYear + ')' : 'S' + pad(dl.parentIndexNumber) + 'E' + pad(dl.indexNumber) + ' ' + dl.name, dl.seriesName || '', ME);
            j.source = 'bazarr';
            j.note = 'downloaded from ' + picked.provider;
            queue.push(j);
            stopReason = null;
            return ok({ queued: true, subtitle: file, message: 'Downloaded ' + file + ' from ' + picked.provider + '. It’s in the queue to be re-timed.' }, 202);
        }
        return err('not_found', 404, 'No mock for ' + method + ' ' + p);
    }

    var hitSeq = 0;
    var bazarrHits = {}; // result id -> { itemId, provider, hearingImpaired }
    var searchFor = null;
    function hit(score, hi, provider, releases, uploader, matches, dontMatches, language) {
        var id = 'mock-' + (++hitSeq);
        var code = language || 'en';
        bazarrHits[id] = { itemId: searchFor, provider: provider, hearingImpaired: hi, language: code };
        return { id: id, score: score, language: code.toUpperCase() + (hi ? ':HI' : ''), hearingImpaired: hi, provider: provider,
            releases: releases, uploader: uploader, matches: matches, dontMatches: dontMatches, languageCode: code, english: code === 'en' };
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    window.SubtitleFixerMock = {
        handle: function (method, path, body) {
            return new Promise(function (resolve) {
                setTimeout(function () { resolve(route(method, path, body)); }, latency);
            });
        }
    };
})();
