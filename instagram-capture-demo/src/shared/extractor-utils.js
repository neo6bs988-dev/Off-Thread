(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadExtractorUtils = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RESERVED_ROUTES = new Set([
    'p',
    'reel',
    'reels',
    'explore',
    'direct',
    'accounts',
    'stories',
    'about',
    'legal',
    'developer',
    'api',
    'tags',
    'tv',
    'directory',
    'emails',
    'session',
    'challenge',
    'privacy',
    'terms',
    'help',
    'press',
    'jobs',
    'blog',
    'nametag',
    'your_activity',
    'archive',
    'saved',
    'channels',
    'audio',
    'locations',
    'create',
    'web'
  ]);

  const EXACT_NOISE_PATTERNS = [
    /^좋아요$/i,
    /^답글\s*달기$/i,
    /^답글\s*숨기기$/i,
    /^답글\s*보기$/i,
    /^번역\s*보기$/i,
    /^원문\s*보기$/i,
    /^수정됨$/i,
    /^작성자$/i,
    /^더\s*보기$/i,
    /^간략히$/i,
    /^공유하기$/i,
    /^저장$/i,
    /^댓글\s*달기$/i,
    /^게시$/i,
    /^고정됨$/i,
    /^인증됨$/i,
    /^팔로우$/i,
    /^팔로잉$/i,
    /^reply$/i,
    /^like$/i,
    /^liked$/i,
    /^see\s+translation$/i,
    /^see\s+original$/i,
    /^hide\s+replies$/i,
    /^view\s+replies$/i,
    /^view\s+all\s+replies$/i,
    /^edited$/i,
    /^author$/i,
    /^more$/i,
    /^less$/i,
    /^post$/i,
    /^pinned$/i,
    /^verified$/i,
    /^follow$/i,
    /^following$/i,
    /^liked\s+by$/i,
    /^comment$/i,
    /^share$/i,
    /^save$/i
  ];

  const DYNAMIC_NOISE_PATTERNS = [
    /^답글\s*[\d,.]+\s*(?:개|천|만)?\s*모두\s*보기$/i,
    /^답글\s*[\d,.]+\s*(?:개|천|만)?\s*보기$/i,
    /^이전\s*답글\s*[\d,.]+\s*(?:개|천|만)?\s*보기$/i,
    /^답글\s*[\d,.]+\s*개\s*숨기기$/i,
    /^댓글\s*[\d,.]+\s*(?:개|천|만)?\s*모두\s*보기$/i,
    /^view\s+(?:all\s+)?[\d,.]+[km]?\s+replies?$/i,
    /^view\s+(?:all\s+)?[\d,.]+[km]?\s+comments?$/i,
    /^hide\s+[\d,.]+[km]?\s+replies?$/i,
    /^좋아요\s*[\d,.]+\s*(?:개|천|만)?$/i,
    /^[\d,.]+\s*(?:개|천|만)?\s*likes?$/i,
    /^[\d,.]+[km]?\s+likes?$/i,
    /^liked\s+by\s+.+$/i,
    /^.+님\s+외\s+[\d,.]+명이\s+좋아합니다$/i,
    /^.+님이\s+좋아합니다$/i,
    /^[\d,.]+\s*(?:초|분|시간|일|주|개월|년)(?:\s*전)?$/i,
    /^[\d,.]+\s*(?:s|sec|secs|m|min|mins|h|hr|hrs|d|day|days|w|wk|wks|mo|y|yr)(?:\s+ago)?$/i,
    /^방금(?:\s*전)?$/i,
    /^just\s+now$/i,
    /^[•·…\-–—]+$/,
    /^[\d,.]+$/
  ];

  function normalizeText(text) {
    if (text === null || text === undefined) return '';
    return String(text)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseInstagramUrl(url) {
    if (!url || typeof url !== 'string') {
      return { shortcode: null, postType: 'unknown' };
    }
    let pathname = url;
    try {
      const parsed = new URL(url, 'https://www.instagram.com');
      pathname = parsed.pathname;
    } catch (_) {
      pathname = url;
    }

    const match = pathname.match(/\/(?:[^/]+\/)?(p|reel|reels)\/([A-Za-z0-9_-]+)/i);
    if (!match) {
      return { shortcode: null, postType: 'unknown' };
    }

    const rawType = match[1].toLowerCase();
    const postType = rawType === 'p' ? 'post' : 'reel';
    return {
      shortcode: match[2],
      postType
    };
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

    // Plain integer with optional commas
    const intMatch = clean.match(/(\d{1,3}(?:,\d{3})+|\d+)/);
    if (intMatch) {
      const val = parseInt(intMatch[1].replace(/,/g, ''), 10);
      return Number.isFinite(val) ? val : null;
    }

    return null;
  }

  function isProfileHref(href) {
    if (!href || typeof href !== 'string') return null;

    let pathname = '';
    try {
      const parsed = new URL(href, 'https://www.instagram.com');
      const host = parsed.hostname.toLowerCase();
      if (host !== 'www.instagram.com' && host !== 'instagram.com') {
        return null;
      }
      pathname = parsed.pathname;
    } catch (_) {
      return null;
    }

    // Single path segment: /username/
    const match = pathname.match(/^\/([A-Za-z0-9._]{1,30})\/?$/);
    if (!match) return null;

    const handle = match[1];
    if (RESERVED_ROUTES.has(handle.toLowerCase())) {
      return null;
    }
    return handle;
  }

  function isUiNoiseText(text) {
    const clean = normalizeText(text);
    if (!clean) return true;

    for (let i = 0; i < EXACT_NOISE_PATTERNS.length; i++) {
      if (EXACT_NOISE_PATTERNS[i].test(clean)) return true;
    }
    for (let i = 0; i < DYNAMIC_NOISE_PATTERNS.length; i++) {
      if (DYNAMIC_NOISE_PATTERNS[i].test(clean)) return true;
    }
    return false;
  }

  function buildCommentKey(authorHandle, text) {
    const normAuthor = normalizeText(authorHandle || 'unknown').replace(/^@/, '').toLowerCase();
    const normText = normalizeText(text || '');
    return `${normAuthor}::${normText}`;
  }

  function isCaptionDuplicate(commentAuthor, commentText, postAuthor, postCaption) {
    const normComment = normalizeText(commentText);
    const normCaption = normalizeText(postCaption);
    if (!normComment || !normCaption) return false;

    const normCommentAuthor = normalizeText(commentAuthor || '').replace(/^@/, '').toLowerCase();
    const normPostAuthor = normalizeText(postAuthor || '').replace(/^@/, '').toLowerCase();

    // If both authors are known and differ, treat as distinct comment
    if (normCommentAuthor && normPostAuthor && normCommentAuthor !== normPostAuthor) {
      return false;
    }

    if (normComment === normCaption) {
      return true;
    }

    // Handle truncated caption preview ("... 더 보기") vs full caption
    const strippedComment = normComment.replace(/\s*(?:\.{3}|…)\s*(?:더\s*보기|more)?$/i, '').trim();
    const strippedCaption = normCaption.replace(/\s*(?:\.{3}|…)\s*(?:더\s*보기|more)?$/i, '').trim();

    if (strippedComment.length >= 12 && strippedCaption.startsWith(strippedComment)) {
      return true;
    }
    if (strippedCaption.length >= 12 && strippedComment.startsWith(strippedCaption)) {
      return true;
    }

    return false;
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

  return {
    RESERVED_ROUTES: Array.from(RESERVED_ROUTES),
    normalizeText,
    parseInstagramUrl,
    parseCountText,
    isProfileHref,
    isUiNoiseText,
    buildCommentKey,
    isCaptionDuplicate,
    createAnonymizer,
    computeScrollCaptureThreshold,
    shouldTriggerScrollCapture
  };
});
