importScripts(
  '../shared/extractor-utils.js',
  '../shared/schema.js',
  '../shared/storage.js'
);

const MIN_CAPTURE_GAP_MS = 520;
let lastCaptureAt = 0;
let captureQueue = Promise.resolve();

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function captureForSender(tab) {
  if (!Number.isInteger(tab.id) || tab.id < 0 ||
      !Number.isInteger(tab.windowId) || tab.windowId < 0) {
    throw new Error('Missing capture context');
  }
  async function verifyActiveTab() {
    const [current] = await chrome.tabs.query({active: true, windowId: tab.windowId});
    if (!current || current.id !== tab.id || current.url !== tab.url || current.pendingUrl) {
      throw new Error('Capture context changed. Please retry.');
    }
  }
  await verifyActiveTab();
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: 'jpeg',
    quality: 80
  });
  lastCaptureAt = Date.now();
  await verifyActiveTab();
  return dataUrl;
}

function enqueueCapture(tab) {
  const run = async () => {
    const now = Date.now();
    const waitMs = Math.max(0, MIN_CAPTURE_GAP_MS - (now - lastCaptureAt));
    if (waitMs > 0) {
      await delay(waitMs);
    }
    try {
      return await captureForSender(tab);
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      if (/MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/i.test(msg)) {
        await delay(550);
        return captureForSender(tab);
      }
      throw err;
    }
  };

  const resultPromise = captureQueue.then(run, run);
  captureQueue = resultPromise.catch(() => {});
  return resultPromise;
}

async function runMainWorldTranscriptFetch(tabId, expectedVideoId) {
  const execResults = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    args: [expectedVideoId || ''],
    func: async (videoId) => {
      const debugTrail = [];

      function matchVideoId(resp) {
        if (!resp || typeof resp !== 'object') return false;
        const vid = resp.videoDetails && resp.videoDetails.videoId;
        if (!videoId) return Boolean(vid);
        return vid === videoId;
      }

      function pickTrack(tracks) {
        if (!Array.isArray(tracks) || tracks.length === 0) return null;
        const valid = tracks.filter((t) => t && (t.baseUrl || t.languageCode));
        if (valid.length === 0) return null;
        const lang = (t) => String(t.languageCode || '').toLowerCase();
        const isAsr = (t) => String(t.kind || '').toLowerCase() === 'asr';
        return (
          valid.find((t) => lang(t).startsWith('ko') && !isAsr(t)) ||
          valid.find((t) => lang(t).startsWith('ko')) ||
          valid.find((t) => lang(t).startsWith('en') && !isAsr(t)) ||
          valid.find((t) => lang(t).startsWith('en')) ||
          valid[0]
        );
      }

      function trackLabel(t) {
        if (!t) return '';
        if (t.name && t.name.simpleText) return t.name.simpleText;
        if (t.name && Array.isArray(t.name.runs)) {
          return t.name.runs.map((r) => (r && r.text) || '').join('');
        }
        if (typeof t.displayName === 'string') return t.displayName;
        return t.languageCode || '';
      }

      function extractLangFromTimedTextUrl(url) {
        try {
          const u = new URL(url, window.location.origin);
          return u.searchParams.get('lang') || '';
        } catch (_) {
          return '';
        }
      }

      function pickBestTimedTextUrl(entries, targetVid) {
        const matched = [];
        for (let i = entries.length - 1; i >= 0; i--) {
          const name = entries[i] && entries[i].name ? String(entries[i].name) : '';
          if (!name.includes('/api/timedtext')) continue;
          try {
            const u = new URL(name, window.location.origin);
            const vParam = u.searchParams.get('v') || '';
            if (targetVid && vParam && vParam !== targetVid) continue;
            matched.push({ url: name, lang: (u.searchParams.get('lang') || '').toLowerCase(), hasPot: u.searchParams.has('pot'), kind: (u.searchParams.get('kind') || '').toLowerCase() });
          } catch (_) {}
        }
        if (matched.length === 0) return null;

        const score = (e) => {
          let s = 0;
          if (e.hasPot) s += 100;
          if (e.lang.startsWith('ko')) s += 40;
          else if (e.lang.startsWith('en')) s += 20;
          if (e.kind !== 'asr') s += 5;
          return s;
        };
        matched.sort((a, b) => score(b) - score(a));
        return matched[0].url;
      }

      async function fetchTimedTextUnmodified(url) {
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) return '';
        const text = await res.text();
        return text && text.trim().length > 0 ? text : '';
      }

      function getCookie(name) {
        const parts = document.cookie ? document.cookie.split(';') : [];
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i].trim();
          if (p.startsWith(`${name}=`)) return p.slice(name.length + 1);
        }
        return '';
      }

      async function buildAuthHeader() {
        const sapisid = getCookie('SAPISID') || getCookie('__Secure-3PAPISID') || getCookie('APISID');
        if (!sapisid || !window.crypto || !window.crypto.subtle) return null;
        const ts = Math.floor(Date.now() / 1000);
        const origin = window.location.origin;
        const data = new TextEncoder().encode(`${ts} ${sapisid} ${origin}`);
        const hashBuf = await window.crypto.subtle.digest('SHA-1', data);
        const hashHex = Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        return `SAPISIDHASH ${ts}_${hashHex}`;
      }

      function findJsonArrayAfterMarker(html, marker) {
        const idx = html.indexOf(marker);
        if (idx < 0) return null;
        const start = html.indexOf('[', idx + marker.length);
        if (start < 0) return null;
        let depth = 0;
        let inStr = false;
        let esc = false;
        for (let i = start; i < html.length; i++) {
          const ch = html[i];
          if (inStr) {
            if (esc) esc = false;
            else if (ch === '\\') esc = true;
            else if (ch === '"') inStr = false;
          } else {
            if (ch === '"') inStr = true;
            else if (ch === '[') depth += 1;
            else if (ch === ']') {
              depth -= 1;
              if (depth === 0) {
                try {
                  return JSON.parse(html.slice(start, i + 1));
                } catch (_) {
                  return null;
                }
              }
            }
          }
        }
        return null;
      }

      function findTranscriptParamsDeep(rootObj, maxNodes) {
        if (!rootObj || typeof rootObj !== 'object') return null;
        const stack = [rootObj];
        const seen = new Set();
        let visited = 0;
        const limit = maxNodes || 25000;
        while (stack.length > 0 && visited < limit) {
          const cur = stack.pop();
          visited += 1;
          if (!cur || typeof cur !== 'object' || seen.has(cur)) continue;
          seen.add(cur);
          if (
            cur.getTranscriptEndpoint &&
            typeof cur.getTranscriptEndpoint.params === 'string' &&
            cur.getTranscriptEndpoint.params
          ) {
            return cur.getTranscriptEndpoint.params;
          }
          const keys = Object.keys(cur);
          for (let i = 0; i < keys.length; i++) {
            const v = cur[keys[i]];
            if (v && typeof v === 'object') stack.push(v);
          }
        }
        return null;
      }

      function findTranscriptParamsFromData(dataObj) {
        if (!dataObj || typeof dataObj !== 'object') return null;
        // Fast path: engagementPanels directly contains the transcript endpoint
        if (Array.isArray(dataObj.engagementPanels)) {
          const p = findTranscriptParamsDeep(dataObj.engagementPanels, 8000);
          if (p) return p;
        }
        return findTranscriptParamsDeep(dataObj, 25000);
      }

      // Gather playerResponse & full description first
      let playerResp = null;
      const mp = document.getElementById('movie_player');
      try {
        if (mp && typeof mp.getPlayerResponse === 'function') {
          const r = mp.getPlayerResponse();
          if (matchVideoId(r)) playerResp = r;
        }
      } catch (_) {}

      const flexy = document.querySelector('ytd-watch-flexy');
      if (!playerResp) {
        try {
          const r = flexy && flexy.playerData && flexy.playerData.playerResponse;
          if (matchVideoId(r)) playerResp = r;
        } catch (_) {}
      }
      if (!playerResp && matchVideoId(window.ytInitialPlayerResponse)) {
        playerResp = window.ytInitialPlayerResponse;
      }

      let tracks =
        (playerResp &&
          playerResp.captions &&
          playerResp.captions.playerCaptionsTracklistRenderer &&
          playerResp.captions.playerCaptionsTracklistRenderer.captionTracks) ||
        [];
      let fullDescription =
        (playerResp && playerResp.videoDetails && playerResp.videoDetails.shortDescription) || '';

      const availableTracks = tracks.map((t) => ({
        languageCode: t.languageCode || '',
        name: trackLabel(t),
        isAutoGenerated: String(t.kind || '').toLowerCase() === 'asr'
      }));

      // Method 1: Already-loaded pot-signed /api/timedtext URL from Resource Timing
      try {
        const entries = performance.getEntriesByType('resource') || [];
        const existingUrl = pickBestTimedTextUrl(entries, videoId);
        if (existingUrl) {
          const raw = await fetchTimedTextUnmodified(existingUrl);
          if (raw) {
            debugTrail.push('m1_resource_timing:ok');
            return {
              ok: true,
              format: 'auto',
              source: 'youtube_player_timedtext',
              raw,
              language: extractLangFromTimedTextUrl(existingUrl),
              isAutoGenerated: existingUrl.includes('kind=asr'),
              availableTracks,
              fullDescription,
              debugTrail
            };
          }
          debugTrail.push('m1_resource_timing:empty_body');
        } else {
          debugTrail.push('m1_resource_timing:no_url');
        }
      } catch (e) {
        debugTrail.push(`m1_err:${e && e.message ? e.message : 'unknown'}`);
      }

      // Method 2: Trigger #movie_player captions module + PerformanceObserver to capture a fresh pot-signed URL
      if (mp && typeof mp.loadModule === 'function' && typeof mp.setOption === 'function') {
        let observer = null;
        let prevTrack = null;
        let didTouchTrack = false;
        try {
          let capturedUrl = '';
          const waitForUrl = new Promise((resolve) => {
            if (typeof PerformanceObserver !== 'function') {
              resolve('');
              return;
            }
            observer = new PerformanceObserver((list) => {
              const items = list.getEntries() || [];
              const url = pickBestTimedTextUrl(items, videoId);
              if (url && !capturedUrl) {
                capturedUrl = url;
                resolve(url);
              }
            });
            try {
              observer.observe({ entryTypes: ['resource'] });
            } catch (_) {
              resolve('');
              return;
            }
            setTimeout(() => resolve(capturedUrl), 1500);
          });

          try {
            prevTrack = mp.getOption('captions', 'track');
          } catch (_) {}
          mp.loadModule('captions');
          let trackList = [];
          try {
            trackList = mp.getOption('captions', 'tracklist') || [];
          } catch (_) {}
          const chosen = pickTrack(trackList) || pickTrack(tracks);
          if (chosen && chosen.languageCode) {
            didTouchTrack = true;
            mp.setOption('captions', 'track', {
              languageCode: chosen.languageCode,
              kind: chosen.kind || undefined
            });
            const url = await waitForUrl;
            if (url) {
              const raw = await fetchTimedTextUnmodified(url);
              if (raw) {
                debugTrail.push('m2_player_observer:ok');
                return {
                  ok: true,
                  format: 'auto',
                  source: 'youtube_player_timedtext',
                  raw,
                  language: trackLabel(chosen) || extractLangFromTimedTextUrl(url),
                  isAutoGenerated: String(chosen.kind || '').toLowerCase() === 'asr',
                  availableTracks,
                  fullDescription,
                  debugTrail
                };
              }
              debugTrail.push('m2_player_observer:empty_body');
            } else {
              debugTrail.push('m2_player_observer:timeout');
            }
          } else {
            debugTrail.push('m2_player_observer:no_track');
          }
        } catch (e) {
          debugTrail.push(`m2_err:${e && e.message ? e.message : 'unknown'}`);
        } finally {
          if (observer) {
            try {
              observer.disconnect();
            } catch (_) {}
          }
          if (didTouchTrack) {
            try {
              if (prevTrack && prevTrack.languageCode) {
                mp.setOption('captions', 'track', prevTrack);
              } else {
                mp.setOption('captions', 'track', {});
              }
            } catch (_) {}
          }
        }
      } else {
        debugTrail.push('m2_player_observer:no_player');
      }

      // Method 3: Innertube /youtubei/v1/get_transcript with engagementPanels fast lookup + auth headers
      try {
        const params =
          findTranscriptParamsFromData(flexy && flexy.data) ||
          findTranscriptParamsFromData(window.ytInitialData);
        const apiKey =
          window.ytcfg && typeof window.ytcfg.get === 'function'
            ? window.ytcfg.get('INNERTUBE_API_KEY')
            : '';
        const context =
          window.ytcfg && typeof window.ytcfg.get === 'function'
            ? window.ytcfg.get('INNERTUBE_CONTEXT')
            : null;
        const clientName =
          window.ytcfg && typeof window.ytcfg.get === 'function'
            ? window.ytcfg.get('INNERTUBE_CLIENT_NAME')
            : '1';
        const clientVersion =
          window.ytcfg && typeof window.ytcfg.get === 'function'
            ? window.ytcfg.get('INNERTUBE_CLIENT_VERSION')
            : '';

        if (params && apiKey && context) {
          const headers = {
            'Content-Type': 'application/json',
            'X-Origin': window.location.origin,
            'X-YouTube-Client-Name': String(clientName || '1')
          };
          if (clientVersion) {
            headers['X-YouTube-Client-Version'] = String(clientVersion);
          }
          const auth = await buildAuthHeader();
          if (auth) {
            headers['Authorization'] = auth;
          }

          const iRes = await fetch(`/youtubei/v1/get_transcript?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            credentials: 'include',
            headers,
            body: JSON.stringify({ context, params })
          });
          if (iRes.ok) {
            const json = await iRes.json();
            if (json && typeof json === 'object') {
              debugTrail.push('m3_innertube:ok');
              const selected = pickTrack(tracks);
              return {
                ok: true,
                format: 'innertube',
                source: 'youtube_innertube_transcript',
                raw: json,
                language: selected ? trackLabel(selected) : '',
                isAutoGenerated: selected ? String(selected.kind || '').toLowerCase() === 'asr' : false,
                availableTracks,
                fullDescription,
                debugTrail
              };
            }
          }
          debugTrail.push(`m3_innertube:http_${iRes.status}`);
        } else {
          debugTrail.push(`m3_innertube:missing_${!params ? 'params' : !apiKey ? 'key' : 'ctx'}`);
        }
      } catch (e) {
        debugTrail.push(`m3_err:${e && e.message ? e.message : 'unknown'}`);
      }

      // Method 4: HTML + direct captionTracks[].baseUrl fallback
      if (tracks.length === 0 || !fullDescription) {
        try {
          const htmlRes = await fetch(window.location.href, { credentials: 'include' });
          if (htmlRes.ok) {
            const html = await htmlRes.text();
            if (tracks.length === 0) {
              const parsedTracks = findJsonArrayAfterMarker(html, '"captionTracks":');
              if (Array.isArray(parsedTracks)) tracks = parsedTracks;
            }
            if (!fullDescription) {
              const descMatch = html.match(/"shortDescription":"((?:\\.|[^"\\])*)"/);
              if (descMatch) {
                try {
                  fullDescription = JSON.parse(`"${descMatch[1]}"`);
                } catch (_) {}
              }
            }
          }
        } catch (_) {}
      }

      const selectedDirect = pickTrack(tracks);
      if (selectedDirect && selectedDirect.baseUrl) {
        const lang = trackLabel(selectedDirect);
        const isAutoGenerated = String(selectedDirect.kind || '').toLowerCase() === 'asr';
        try {
          const sep = selectedDirect.baseUrl.includes('?') ? '&' : '?';
          const jRes = await fetch(`${selectedDirect.baseUrl}${sep}fmt=json3`, { credentials: 'include' });
          if (jRes.ok) {
            const text = await jRes.text();
            if (text && text.trim().startsWith('{')) {
              const parsed = JSON.parse(text);
              if (parsed && Array.isArray(parsed.events) && parsed.events.length > 0) {
                debugTrail.push('m4_direct_json3:ok');
                return {
                  ok: true,
                  format: 'json3',
                  source: 'youtube_timedtext_json3',
                  raw: parsed,
                  language: lang,
                  isAutoGenerated,
                  availableTracks,
                  fullDescription,
                  debugTrail
                };
              }
            }
          }
        } catch (_) {}

        try {
          const xRes = await fetch(selectedDirect.baseUrl, { credentials: 'include' });
          if (xRes.ok) {
            const xml = await xRes.text();
            if (xml && (xml.includes('<text') || xml.includes('<p '))) {
              debugTrail.push('m4_direct_xml:ok');
              return {
                ok: true,
                format: 'xml',
                source: 'youtube_timedtext_xml',
                raw: xml,
                language: lang,
                isAutoGenerated,
                availableTracks,
                fullDescription,
                debugTrail
              };
            }
          }
        } catch (_) {}
        debugTrail.push('m4_direct:empty');
      } else {
        debugTrail.push('m4_direct:no_tracks');
      }

      return {
        ok: false,
        reason: tracks.length === 0 ? 'no_caption_tracks' : 'fetch_empty',
        availableTracks,
        fullDescription,
        debugTrail
      };
    }
  });

  return execResults && execResults[0] ? execResults[0].result : null;
}

async function handleMessage(message, sender) {
  if (!message || typeof message.type !== 'string') {
    return { ok: false, error: 'Invalid message' };
  }

  switch (message.type) {
    case 'CAPTURE_TAB': {
      const senderUrl = sender && sender.tab ? sender.tab.url || '' : '';
      if (!/^https:\/\/(www\.)?youtube\.com\//i.test(senderUrl)) {
        return { ok: false, error: '유튜브 탭에서만 캡처할 수 있습니다.' };
      }
      const dataUrl = await enqueueCapture(sender.tab);
      return { ok: true, dataUrl };
    }

    case 'FETCH_TRANSCRIPT_AUTO': {
      const senderUrl = sender && sender.tab ? sender.tab.url || '' : '';
      if (!sender || !sender.tab || !/^https:\/\/(www\.)?youtube\.com\//i.test(senderUrl)) {
        return { ok: false, error: '유튜브 탭에서만 자막을 자동 추출할 수 있습니다.' };
      }
      const fetched = await runMainWorldTranscriptFetch(sender.tab.id, message.videoId || '');
      if (!fetched) {
        return { ok: false, reason: 'exec_failed', debugTrail: ['exec_null'], segments: [], fullDescription: '' };
      }
      if (!fetched.ok) {
        return {
          ok: false,
          reason: fetched.reason || 'fetch_empty',
          debugTrail: fetched.debugTrail || [],
          availableTracks: fetched.availableTracks || [],
          fullDescription: fetched.fullDescription || '',
          segments: []
        };
      }

      const utils = globalThis.OffThreadYtExtractorUtils;
      let segments = [];
      if (fetched.format === 'auto') {
        segments = utils.parseTimedTextAuto(fetched.raw);
      } else if (fetched.format === 'json3') {
        segments = utils.parseTimedTextJson3(fetched.raw);
      } else if (fetched.format === 'xml') {
        segments = utils.parseTimedTextXml(fetched.raw);
      } else if (fetched.format === 'innertube') {
        segments = utils.parseInnertubeTranscript(fetched.raw);
      }

      if (segments.length === 0) {
        return {
          ok: false,
          reason: 'parse_empty',
          debugTrail: [...(fetched.debugTrail || []), `parse_empty:${fetched.format}`],
          availableTracks: fetched.availableTracks || [],
          fullDescription: fetched.fullDescription || '',
          segments: []
        };
      }

      return {
        ok: true,
        source: fetched.source,
        language: fetched.language || '',
        isAutoGenerated: Boolean(fetched.isAutoGenerated),
        debugTrail: fetched.debugTrail || [],
        availableTracks: fetched.availableTracks || [],
        fullDescription: fetched.fullDescription || '',
        segments
      };
    }

    case 'SAVE_SESSION': {
      if (!message.session) {
        return { ok: false, error: 'Missing session payload' };
      }
      const normalized = globalThis.OffThreadYtSchema.recomputeCoverage(message.session);
      const sessionId = await globalThis.OffThreadYtStorage.saveSession(normalized);
      return { ok: true, sessionId, coverage: normalized.coverage };
    }

    case 'LIST_SESSIONS': {
      const summaries = await globalThis.OffThreadYtStorage.listSessionSummaries();
      return { ok: true, sessions: summaries };
    }

    case 'GET_SESSION': {
      const session = await globalThis.OffThreadYtStorage.getSession(message.sessionId);
      if (!session) {
        return { ok: false, error: 'Session not found' };
      }
      return { ok: true, session };
    }

    case 'DELETE_SESSION': {
      await globalThis.OffThreadYtStorage.deleteSession(message.sessionId);
      return { ok: true };
    }

    case 'CLEAR_SESSIONS': {
      await globalThis.OffThreadYtStorage.clearAllSessions();
      return { ok: true };
    }

    case 'OPEN_VIEWER': {
      const query = message.sessionId
        ? `?sessionId=${encodeURIComponent(message.sessionId)}`
        : '';
      const url = chrome.runtime.getURL(`src/viewer/viewer.html${query}`);
      await chrome.tabs.create({ url });
      return { ok: true, url };
    }

    case 'DOWNLOAD_JSON': {
      const jsonText = message.jsonText || '';
      const filename = message.filename || `offthread-yt-capture-${Date.now()}.json`;
      if (jsonText.length > 2 * 1024 * 1024) {
        return { ok: false, error: 'Payload too large for data URL download; use Blob URL' };
      }
      const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(jsonText)}`;
      const downloadId = await chrome.downloads.download({
        url: dataUrl,
        filename,
        saveAs: Boolean(message.saveAs)
      });
      return { ok: true, downloadId };
    }

    default:
      return { ok: false, error: `Unknown message type: ${message.type}` };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((result) => sendResponse(result))
    .catch((err) => {
      console.error('[Off-Thread YT SW]', err);
      sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
    });
  return true;
});
