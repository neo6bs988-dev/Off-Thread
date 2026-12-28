(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadYtExtractorUtils = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function normalizeText(text) {
    if (text === null || text === undefined) return '';
    return String(text)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseYouTubeUrl(url) {
    if (!url || typeof url !== 'string') {
      return { videoId: null, videoType: 'unknown' };
    }
    let parsed;
    try {
      parsed = new URL(url, 'https://www.youtube.com');
    } catch (_) {
      return { videoId: null, videoType: 'unknown' };
    }

    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    // youtu.be/<id>
    if (host === 'youtu.be') {
      const m = pathname.match(/^\/([A-Za-z0-9_-]{6,20})/);
      return m ? { videoId: m[1], videoType: 'watch' } : { videoId: null, videoType: 'unknown' };
    }

    if (!/(^|\.)youtube\.com$/.test(host)) {
      return { videoId: null, videoType: 'unknown' };
    }

    // /shorts/<id>
    const shortsMatch = pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,20})/);
    if (shortsMatch) {
      return { videoId: shortsMatch[1], videoType: 'shorts' };
    }

    // /live/<id>
    const liveMatch = pathname.match(/^\/live\/([A-Za-z0-9_-]{6,20})/);
    if (liveMatch) {
      return { videoId: liveMatch[1], videoType: 'watch' };
    }

    // /watch?v=<id>
    if (pathname === '/watch' || pathname.startsWith('/watch/')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) {
        return { videoId: v, videoType: 'watch' };
      }
    }

    return { videoId: null, videoType: 'unknown' };
  }

  function parseTimestampToSeconds(ts) {
    const clean = normalizeText(ts);
    if (!clean) return null;
    const match = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return null;

    if (match[3] !== undefined) {
      const hours = parseInt(match[1], 10);
      const mins = parseInt(match[2], 10);
      const secs = parseInt(match[3], 10);
      if (mins >= 60 || secs >= 60) return null;
      return hours * 3600 + mins * 60 + secs;
    }

    const mins = parseInt(match[1], 10);
    const secs = parseInt(match[2], 10);
    if (secs >= 60) return null;
    return mins * 60 + secs;
  }

  function formatSecondsToTimestamp(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function extractTimestampsFromText(text) {
    const clean = String(text || '');
    if (!clean) return [];
    const regex = /(?:^|[^\d:])(\d{1,2}:\d{2}(?::\d{2})?)(?=$|[^\d:])/g;
    const results = [];
    const seen = new Set();
    let match;
    while ((match = regex.exec(clean)) !== null) {
      const label = match[1];
      const seconds = parseTimestampToSeconds(label);
      if (seconds === null) continue;
      if (seen.has(seconds)) continue;
      seen.add(seconds);
      results.push({ label, seconds });
    }
    return results;
  }

  function findTranscriptContext(segments, targetSeconds, windowSeconds) {
    if (!Array.isArray(segments) || segments.length === 0) return [];
    const target = Number(targetSeconds);
    if (!Number.isFinite(target) || target < 0) return [];
    const win = typeof windowSeconds === 'number' && windowSeconds >= 0 ? windowSeconds : 12;

    const inWindow = [];
    let nearestPreceding = null;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!seg || typeof seg.startSeconds !== 'number') continue;
      if (seg.startSeconds <= target) {
        if (!nearestPreceding || seg.startSeconds >= nearestPreceding.startSeconds) {
          nearestPreceding = seg;
        }
      }
      if (Math.abs(seg.startSeconds - target) <= win) {
        inWindow.push(seg);
      }
    }

    if (inWindow.length > 0) {
      return inWindow;
    }
    return nearestPreceding ? [nearestPreceding] : [];
  }

  function parseChaptersFromDescription(description) {
    if (!description || typeof description !== 'string') return [];
    const lines = description.replace(/\r\n/g, '\n').split('\n');
    const chapters = [];
    const seenSeconds = new Set();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
      if (!line) continue;

      // Matches "0:00 Intro", "03:42 - Core point", "[1:05:12] Summary"
      const m = line.match(/^[\[(]?(\d{1,2}:\d{2}(?::\d{2})?)[\])]?\s*(?:[-–—:|·•]\s*)?(.+)$/);
      if (!m) continue;
      const startSeconds = parseTimestampToSeconds(m[1]);
      if (startSeconds === null || seenSeconds.has(startSeconds)) continue;
      const title = normalizeText(m[2]);
      if (!title) continue;

      seenSeconds.add(startSeconds);
      chapters.push({
        startSeconds,
        timestampText: formatSecondsToTimestamp(startSeconds),
        title
      });
    }

    chapters.sort((a, b) => a.startSeconds - b.startSeconds);
    return chapters;
  }

  function parseCountText(text) {
    const clean = normalizeText(text);
    if (!clean) return null;

    // Korean suffix numbers: 1.2만, 3.4천, 5억
    const koMatch = clean.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(억|만|천)/);
    if (koMatch) {
      const num = parseFloat(koMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      const unit = koMatch[2];
      const mult = unit === '억' ? 100000000 : unit === '만' ? 10000 : 1000;
      return Math.round(num * mult);
    }

    // English suffix numbers: 2.5K, 1.1M, 3B
    const enMatch = clean.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*([KMB])(?![A-Za-z])/i);
    if (enMatch) {
      const num = parseFloat(enMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      const unit = enMatch[2].toUpperCase();
      const mult = unit === 'B' ? 1000000000 : unit === 'M' ? 1000000 : 1000;
      return Math.round(num * mult);
    }

    const intMatch = clean.match(/(\d{1,3}(?:,\d{3})+|\d+)/);
    if (intMatch) {
      const val = parseInt(intMatch[1].replace(/,/g, ''), 10);
      return Number.isFinite(val) ? val : null;
    }

    return null;
  }

  function buildCommentKey(authorHandle, text) {
    const normAuthor = normalizeText(authorHandle || 'unknown').replace(/^@/, '').toLowerCase();
    const normText = normalizeText(text || '');
    return `${normAuthor}::${normText}`;
  }

  function createAnonymizer() {
    const handleToAlias = new Map();
    let counter = 0;

    return {
      getAlias(handle) {
        const key = normalizeText(handle || 'unknown').replace(/^@/, '').toLowerCase() || 'unknown';
        if (handleToAlias.has(key)) {
          return handleToAlias.get(key);
        }
        counter += 1;
        const alias = `participant_${String(counter).padStart(3, '0')}`;
        handleToAlias.set(key, alias);
        return alias;
      },
      size() {
        return handleToAlias.size;
      }
    };
  }

  function computeScrollCaptureThreshold(viewportHeight) {
    return Math.max(180, Math.min(340, Math.round((viewportHeight || 600) * 0.55)));
  }

  function shouldTriggerScrollCapture(params) {
    const p = params || {};
    const accumulatedScrollPx = Number(p.accumulatedScrollPx) || 0;
    const pendingNewComments = Number(p.pendingNewComments) || 0;
    const minComments = typeof p.minComments === 'number' && p.minComments > 0 ? p.minComments : 4;
    const threshold = computeScrollCaptureThreshold(p.viewportHeight);

    if (accumulatedScrollPx >= threshold) {
      return { trigger: true, reason: 'scroll', threshold };
    }
    if (pendingNewComments >= minComments) {
      return { trigger: true, reason: 'comments', threshold };
    }
    return { trigger: false, reason: null, threshold };
  }

  function decodeHtmlEntities(str) {
    if (!str) return '';
    return String(str)
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  function selectPreferredCaptionTrack(tracks) {
    if (!Array.isArray(tracks) || tracks.length === 0) return null;
    const valid = tracks.filter((t) => t && typeof t.baseUrl === 'string' && t.baseUrl.length > 0);
    if (valid.length === 0) return null;

    const langOf = (t) => String(t.languageCode || '').toLowerCase();
    const isAsr = (t) => String(t.kind || '').toLowerCase() === 'asr';

    return (
      valid.find((t) => langOf(t).startsWith('ko') && !isAsr(t)) ||
      valid.find((t) => langOf(t).startsWith('ko')) ||
      valid.find((t) => langOf(t).startsWith('en') && !isAsr(t)) ||
      valid.find((t) => langOf(t).startsWith('en')) ||
      valid[0]
    );
  }

  function parseTimedTextJson3(input) {
    let data = input;
    if (typeof input === 'string') {
      try {
        data = JSON.parse(input);
      } catch (_) {
        return [];
      }
    }
    if (!data || !Array.isArray(data.events)) return [];

    const segments = [];
    for (let i = 0; i < data.events.length; i++) {
      const ev = data.events[i];
      if (!ev || !Array.isArray(ev.segs)) continue;
      const joined = ev.segs.map((s) => (s && typeof s.utf8 === 'string' ? s.utf8 : '')).join('');
      const text = normalizeText(decodeHtmlEntities(joined));
      if (!text) continue;
      const startMs = Number(ev.tStartMs) || 0;
      const startSeconds = Math.max(0, Math.floor(startMs / 1000));
      segments.push({
        index: segments.length,
        startSeconds,
        timestampText: formatSecondsToTimestamp(startSeconds),
        text
      });
    }
    return segments;
  }

  function parseTimedTextXml(xmlText) {
    if (!xmlText || typeof xmlText !== 'string') return [];
    const segments = [];

    // Classic timedtext: <text start="12.34" dur="2.1">...</text>
    const textRegex = /<text\b[^>]*\bstart="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/gi;
    let m;
    while ((m = textRegex.exec(xmlText)) !== null) {
      const startSeconds = Math.max(0, Math.floor(parseFloat(m[1]) || 0));
      const stripped = m[2].replace(/<[^>]+>/g, '');
      const text = normalizeText(decodeHtmlEntities(stripped));
      if (!text) continue;
      segments.push({
        index: segments.length,
        startSeconds,
        timestampText: formatSecondsToTimestamp(startSeconds),
        text
      });
    }
    if (segments.length > 0) return segments;

    // srv3 timedtext: <p t="12340" d="2100"><s>word</s>...</p>
    const pRegex = /<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/gi;
    while ((m = pRegex.exec(xmlText)) !== null) {
      const startMs = parseInt(m[1], 10) || 0;
      const startSeconds = Math.max(0, Math.floor(startMs / 1000));
      const stripped = m[2].replace(/<[^>]+>/g, '');
      const text = normalizeText(decodeHtmlEntities(stripped));
      if (!text) continue;
      segments.push({
        index: segments.length,
        startSeconds,
        timestampText: formatSecondsToTimestamp(startSeconds),
        text
      });
    }
    return segments;
  }

  function parseTimedTextVtt(vttText) {
    if (!vttText || typeof vttText !== 'string') return [];
    const lines = vttText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const segments = [];
    const cueRegex = /^(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:\.\d{1,3})?\s*-->\s*/;

    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      const match = line.match(cueRegex);
      if (!match) {
        i += 1;
        continue;
      }
      const hours = match[1] ? parseInt(match[1], 10) : 0;
      const mins = parseInt(match[2], 10) || 0;
      const secs = parseInt(match[3], 10) || 0;
      const startSeconds = Math.max(0, hours * 3600 + mins * 60 + secs);

      i += 1;
      const textLines = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim());
        i += 1;
      }

      const stripped = textLines.join(' ').replace(/<[^>]+>/g, '');
      const text = normalizeText(decodeHtmlEntities(stripped));
      if (!text) continue;

      // Avoid duplicating identical consecutive rolling captions
      if (segments.length > 0 && segments[segments.length - 1].text === text) {
        continue;
      }

      segments.push({
        index: segments.length,
        startSeconds,
        timestampText: formatSecondsToTimestamp(startSeconds),
        text
      });
    }

    return segments;
  }

  function parseTimedTextAuto(raw) {
    if (!raw) return [];
    if (typeof raw === 'object') {
      return parseTimedTextJson3(raw);
    }
    if (typeof raw !== 'string') return [];
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('{')) {
      return parseTimedTextJson3(trimmed);
    }
    if (/^WEBVTT\b/i.test(trimmed)) {
      return parseTimedTextVtt(trimmed);
    }
    if (trimmed.includes('<text') || trimmed.includes('<p ')) {
      return parseTimedTextXml(trimmed);
    }
    return [];
  }

  function parseInnertubeTranscript(data) {
    if (!data || typeof data !== 'object') return [];

    // Bounded DFS to locate initialSegments array regardless of wrapper nesting
    let initialSegments = null;
    const stack = [data];
    const seen = new Set();
    let visited = 0;

    while (stack.length > 0 && visited < 12000) {
      const cur = stack.pop();
      visited += 1;
      if (!cur || typeof cur !== 'object' || seen.has(cur)) continue;
      seen.add(cur);

      if (Array.isArray(cur.initialSegments)) {
        initialSegments = cur.initialSegments;
        break;
      }
      const keys = Object.keys(cur);
      for (let i = 0; i < keys.length; i++) {
        const val = cur[keys[i]];
        if (val && typeof val === 'object') {
          stack.push(val);
        }
      }
    }

    if (!Array.isArray(initialSegments)) return [];

    const segments = [];
    for (let i = 0; i < initialSegments.length; i++) {
      const item = initialSegments[i];
      if (!item || typeof item !== 'object') continue;

      const seg = item.transcriptSegmentRenderer;
      if (seg) {
        const startMs = parseInt(seg.startMs, 10) || 0;
        const startSeconds = Math.max(0, Math.floor(startMs / 1000));
        const rawText = seg.snippet && Array.isArray(seg.snippet.runs)
          ? seg.snippet.runs.map((r) => (r && r.text ? r.text : '')).join('')
          : seg.snippet && seg.snippet.simpleText
            ? seg.snippet.simpleText
            : '';
        const text = normalizeText(rawText);
        if (!text) continue;

        segments.push({
          index: segments.length,
          startSeconds,
          timestampText: formatSecondsToTimestamp(startSeconds),
          text
        });
        continue;
      }

      const vm = item.transcriptSegmentViewModel;
      if (vm) {
        const rawTs =
          (vm.timestampText && (vm.timestampText.content || vm.timestampText.simpleText)) ||
          (typeof vm.timestamp === 'string' ? vm.timestamp : '');
        const parsedSec = parseTimestampToSeconds(rawTs);
        const startSeconds = parsedSec !== null ? parsedSec : 0;
        const rawText =
          (vm.transcriptText && (vm.transcriptText.content || vm.transcriptText.simpleText)) ||
          (vm.text && (vm.text.content || vm.text.simpleText)) ||
          (typeof vm.snippet === 'string' ? vm.snippet : '');
        const text = normalizeText(rawText);
        if (!text) continue;

        segments.push({
          index: segments.length,
          startSeconds,
          timestampText: formatSecondsToTimestamp(startSeconds),
          text
        });
      }
    }
    return segments;
  }

  return {
    normalizeText,
    parseYouTubeUrl,
    parseTimestampToSeconds,
    formatSecondsToTimestamp,
    extractTimestampsFromText,
    findTranscriptContext,
    parseChaptersFromDescription,
    parseCountText,
    buildCommentKey,
    createAnonymizer,
    computeScrollCaptureThreshold,
    shouldTriggerScrollCapture,
    decodeHtmlEntities,
    selectPreferredCaptionTrack,
    parseTimedTextJson3,
    parseTimedTextXml,
    parseTimedTextVtt,
    parseTimedTextAuto,
    parseInnertubeTranscript
  };
});
