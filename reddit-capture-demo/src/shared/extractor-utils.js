(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadRedditExtractorUtils = api;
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

  function parseRedditUrl(url) {
    if (!url || typeof url !== 'string') {
      return { subreddit: null, postId: null, sortParam: null, isPostPage: false };
    }
    let parsed;
    try {
      parsed = new URL(url, 'https://www.reddit.com');
    } catch (_) {
      return { subreddit: null, postId: null, sortParam: null, isPostPage: false };
    }

    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;
    const sortParam = parsed.searchParams.get('sort') || null;

    // redd.it/<postId>
    if (host === 'redd.it') {
      const m = pathname.match(/^\/([A-Za-z0-9]+)/);
      return m
        ? { subreddit: null, postId: m[1], sortParam, isPostPage: true }
        : { subreddit: null, postId: null, sortParam, isPostPage: false };
    }

    if (!/(^|\.)reddit\.com$/.test(host)) {
      return { subreddit: null, postId: null, sortParam: null, isPostPage: false };
    }

    // /r/<sub>/comments/<postId>/<slug>/
    const subPost = pathname.match(/^\/r\/([A-Za-z0-9_]+)\/comments\/([A-Za-z0-9]+)/i);
    if (subPost) {
      return {
        subreddit: subPost[1],
        postId: subPost[2],
        sortParam,
        isPostPage: true
      };
    }

    // /comments/<postId>/
    const barePost = pathname.match(/^\/comments\/([A-Za-z0-9]+)/i);
    if (barePost) {
      return {
        subreddit: null,
        postId: barePost[1],
        sortParam,
        isPostPage: true
      };
    }

    // /r/<sub>/ (subreddit feed)
    const subOnly = pathname.match(/^\/r\/([A-Za-z0-9_]+)/i);
    return {
      subreddit: subOnly ? subOnly[1] : null,
      postId: null,
      sortParam,
      isPostPage: false
    };
  }

  function buildRedditJsonUrl(url, sortOverride) {
    const info = parseRedditUrl(url);
    if (!info.isPostPage || !info.postId) return null;

    let origin = 'https://www.reddit.com';
    try {
      const parsed = new URL(url, 'https://www.reddit.com');
      if (/(^|\.)reddit\.com$/i.test(parsed.hostname)) {
        origin = parsed.origin;
      }
    } catch (_) {}

    const basePath = info.subreddit
      ? `/r/${info.subreddit}/comments/${info.postId}/.json`
      : `/comments/${info.postId}/.json`;

    const params = new URLSearchParams();
    params.set('raw_json', '1');
    params.set('limit', '200');
    const sort = sortOverride || info.sortParam;
    if (sort) {
      params.set('sort', sort);
    }

    return `${origin}${basePath}?${params.toString()}`;
  }

  function parseCountText(text) {
    const clean = normalizeText(text);
    if (!clean) return null;

    // Korean suffix numbers: 1.2만, 3.4천, 5억 (allow leading minus sign)
    const koMatch = clean.match(/(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*(억|만|천)/);
    if (koMatch) {
      const num = parseFloat(koMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      const unit = koMatch[2];
      const mult = unit === '억' ? 100000000 : unit === '만' ? 10000 : 1000;
      return Math.round(num * mult);
    }

    // English suffix numbers: -1.2k, 2.5K, 1.1M
    const enMatch = clean.match(/(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*([KMB])(?![A-Za-z])/i);
    if (enMatch) {
      const num = parseFloat(enMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      const unit = enMatch[2].toUpperCase();
      const mult = unit === 'B' ? 1000000000 : unit === 'M' ? 1000000 : 1000;
      return Math.round(num * mult);
    }

    // Plain signed integer with optional commas
    const intMatch = clean.match(/(-?(?:\d{1,3}(?:,\d{3})+|\d+))/);
    if (intMatch) {
      const val = parseInt(intMatch[1].replace(/,/g, ''), 10);
      return Number.isFinite(val) ? val : null;
    }

    return null;
  }

  function normalizeCommentId(commentId) {
    if (!commentId) return '';
    return String(commentId).trim().replace(/^t1_/i, '');
  }

  function buildCommentKey(authorHandle, text, commentId) {
    const cleanId = normalizeCommentId(commentId);
    if (cleanId) {
      return `t1_${cleanId}`;
    }
    const normAuthor = normalizeText(authorHandle || 'unknown').replace(/^u\//i, '').toLowerCase();
    const normText = normalizeText(text || '');
    return `${normAuthor}::${normText}`;
  }

  function extractGalleryUrlsFromPostData(postData) {
    const urls = [];
    if (!postData || typeof postData !== 'object') return urls;

    if (postData.is_gallery && postData.gallery_data && Array.isArray(postData.gallery_data.items)) {
      const meta = postData.media_metadata || {};
      for (let i = 0; i < postData.gallery_data.items.length; i++) {
        const item = postData.gallery_data.items[i];
        const entry = item && meta[item.media_id];
        if (!entry || !entry.s) continue;
        const rawUrl = entry.s.u || entry.s.gif || '';
        if (rawUrl) urls.push(decodeHtmlEntities(rawUrl));
      }
      if (urls.length > 0) return urls;
    }

    if (postData.post_hint === 'image' && typeof postData.url === 'string') {
      urls.push(decodeHtmlEntities(postData.url));
    } else if (
      postData.preview &&
      Array.isArray(postData.preview.images) &&
      postData.preview.images[0] &&
      postData.preview.images[0].source &&
      postData.preview.images[0].source.url
    ) {
      urls.push(decodeHtmlEntities(postData.preview.images[0].source.url));
    }

    return urls;
  }

  function parseRedditListingJson(listing) {
    if (!Array.isArray(listing) || listing.length === 0) {
      return { post: null, comments: [], moreStubsCount: 0 };
    }

    const postChild =
      listing[0] &&
      listing[0].data &&
      Array.isArray(listing[0].data.children) &&
      listing[0].data.children[0];
    const d = postChild && postChild.data ? postChild.data : null;

    let post = null;
    if (d) {
      const galleryUrls = extractGalleryUrlsFromPostData(d);
      let postType = 'link';
      if (d.is_self) postType = 'text';
      else if (d.is_gallery) postType = 'gallery';
      else if (d.is_video || d.post_hint === 'hosted:video') postType = 'video';
      else if (d.post_hint === 'image') postType = 'image';

      const permalink = d.permalink ? `https://www.reddit.com${d.permalink}` : '';
      post = {
        postId: d.id || null,
        subreddit: d.subreddit || '',
        title: d.title || '',
        authorHandle: d.author || '[deleted]',
        flair: d.link_flair_text || '',
        postType,
        bodyText: typeof d.selftext === 'string' ? d.selftext : '',
        externalUrl: d.is_self ? '' : d.url || '',
        domain: d.domain || '',
        score: typeof d.score === 'number' ? d.score : null,
        scoreText: typeof d.score === 'number' ? String(d.score) : '',
        upvoteRatio: typeof d.upvote_ratio === 'number' ? d.upvote_ratio : null,
        createdUtcIso:
          typeof d.created_utc === 'number' ? new Date(d.created_utc * 1000).toISOString() : null,
        reportedCommentCount: typeof d.num_comments === 'number' ? d.num_comments : null,
        galleryUrls,
        permalink,
        url: permalink || d.url || ''
      };
    }

    const comments = [];
    let moreStubsCount = 0;

    function walkChildren(children, fallbackDepth) {
      if (!Array.isArray(children)) return;
      for (let i = 0; i < children.length; i++) {
        const node = children[i];
        if (!node || typeof node !== 'object') continue;
        if (node.kind === 'more') {
          const stubCount =
            node.data && typeof node.data.count === 'number' && node.data.count > 0
              ? node.data.count
              : 1;
          moreStubsCount += stubCount;
          continue;
        }
        if (node.kind !== 't1' || !node.data) continue;

        const c = node.data;
        const depth = typeof c.depth === 'number' ? c.depth : fallbackDepth;
        const author = c.author || '[deleted]';
        const body = typeof c.body === 'string' ? c.body.trim() : '';
        const isDeleted =
          author === '[deleted]' ||
          author === '[removed]' ||
          body === '[deleted]' ||
          body === '[removed]';

        const commentId = c.id || '';
        const parentId = c.parent_id || '';
        const postedAtIso =
          typeof c.created_utc === 'number' ? new Date(c.created_utc * 1000).toISOString() : null;

        comments.push({
          commentId,
          commentKey: buildCommentKey(author, body, commentId),
          parentId,
          depth,
          authorHandle: author,
          isOp: Boolean(c.is_submitter),
          isModerator: c.distinguished === 'moderator' || c.distinguished === 'admin',
          isStickied: Boolean(c.stickied),
          isDeleted,
          controversiality: typeof c.controversiality === 'number' ? c.controversiality : 0,
          text: body,
          score: typeof c.score === 'number' ? c.score : null,
          scoreText: typeof c.score === 'number' ? String(c.score) : '',
          postedAtIso,
          postedAtText: postedAtIso ? '' : ''
        });

        if (c.replies && c.replies.data && Array.isArray(c.replies.data.children)) {
          walkChildren(c.replies.data.children, depth + 1);
        }
      }
    }

    if (listing[1] && listing[1].data && Array.isArray(listing[1].data.children)) {
      walkChildren(listing[1].data.children, 0);
    }

    return { post, comments, moreStubsCount };
  }

  function createAnonymizer() {
    const handleToAlias = new Map();
    let counter = 0;

    return {
      getAlias(handle) {
        const key = normalizeText(handle || 'unknown').replace(/^u\//i, '').toLowerCase() || 'unknown';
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
    normalizeText,
    decodeHtmlEntities,
    parseRedditUrl,
    buildRedditJsonUrl,
    parseCountText,
    normalizeCommentId,
    buildCommentKey,
    parseRedditListingJson,
    createAnonymizer,
    computeScrollCaptureThreshold,
    shouldTriggerScrollCapture
  };
});
