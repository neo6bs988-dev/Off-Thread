(function (root, factory) {
  const api = factory(root && root.OffThreadRedditExtractorUtils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadRedditDom = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (utils) {
  'use strict';

  function norm(text) {
    return utils ? utils.normalizeText(text) : String(text || '').replace(/\s+/g, ' ').trim();
  }

  function isElementVisible(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = window.getComputedStyle(el);
    if (!style || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      return false;
    }
    return true;
  }

  function isInViewport(el) {
    if (!isElementVisible(el)) return false;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    return rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
  }

  function detectCurrentPost() {
    const info = utils
      ? utils.parseRedditUrl(window.location.href)
      : { subreddit: null, postId: null, sortParam: null, isPostPage: false };
    const hasShredditPost = Boolean(document.querySelector('shreddit-post'));
    const hasOldPost = Boolean(document.querySelector('.thing.link'));
    return {
      subreddit: info.subreddit,
      postId: info.postId,
      sortParam: info.sortParam,
      isPostPage: info.isPostPage || (hasShredditPost && Boolean(info.postId)),
      hasDomPost: hasShredditPost || hasOldPost,
      url: window.location.href
    };
  }

  function detectCommentSortOrder() {
    const info = utils ? utils.parseRedditUrl(window.location.href) : { sortParam: null };
    if (info.sortParam) return info.sortParam;

    // Shreddit sort dropdown button
    const shredditSort = document.querySelector(
      'shreddit-sort-dropdown button, comment-body-header shreddit-sort-dropdown, [data-testid="comment-sort-dropdown"]'
    );
    if (shredditSort && norm(shredditSort.textContent)) {
      return norm(shredditSort.textContent).slice(0, 40);
    }

    // Old Reddit sort indicator
    const oldSort = document.querySelector('.commentarea .menuarea .dropdown.lightdrop .selected');
    if (oldSort && norm(oldSort.textContent)) {
      return norm(oldSort.textContent);
    }
    return '';
  }

  function extractFromShredditPost(postEl) {
    const urlInfo = utils ? utils.parseRedditUrl(window.location.href) : {};
    const permalinkAttr = postEl.getAttribute('permalink') || '';
    const permalink = permalinkAttr
      ? new URL(permalinkAttr, 'https://www.reddit.com').href
      : window.location.href;
    const rawId = postEl.getAttribute('id') || urlInfo.postId || '';
    const postId = rawId.replace(/^t3_/i, '') || urlInfo.postId || null;
    const subreddit = (postEl.getAttribute('subreddit-name') || urlInfo.subreddit || '').replace(/^r\//i, '');
    const title = norm(
      postEl.getAttribute('post-title') ||
        (postEl.querySelector('[slot="title"], h1') && postEl.querySelector('[slot="title"], h1').textContent) ||
        ''
    );
    const authorHandle = norm(postEl.getAttribute('author') || '').replace(/^u\//i, '');
    const scoreRaw = postEl.getAttribute('score') || '';
    const score = scoreRaw !== '' && utils ? utils.parseCountText(scoreRaw) : null;
    const commentCountRaw = postEl.getAttribute('comment-count') || '';
    const reportedCommentCount = commentCountRaw !== '' && utils ? utils.parseCountText(commentCountRaw) : null;
    const createdUtcIso = postEl.getAttribute('created-timestamp') || null;
    const postType = (postEl.getAttribute('post-type') || 'text').toLowerCase();
    const contentHref = postEl.getAttribute('content-href') || '';
    const domain = postEl.getAttribute('domain') || '';

    const flairEl = postEl.querySelector('shreddit-post-flair [slot="flair"], [slot="post-flair"], faceplate-tracker[noun="flair"]');
    const flair = flairEl ? norm(flairEl.textContent) : '';

    const textBodyEl = postEl.querySelector('[slot="text-body"], [data-post-click-location="text-body"], .md');
    const bodyText = textBodyEl ? (textBodyEl.innerText || textBodyEl.textContent || '').trim() : '';

    const timeEl = postEl.querySelector('faceplate-timeago time, time');
    const postedAtText = timeEl ? norm(timeEl.textContent) : '';

    const galleryImgs = Array.from(postEl.querySelectorAll('gallery-carousel img, shreddit-media-lightbox-listener img'))
      .filter((img) => img.src && !/avatar|icon|emoji/i.test(img.src))
      .map((img) => img.src);
    const uniqueGallery = Array.from(new Set(galleryImgs));

    const hasGalleryControls = Boolean(
      postEl.querySelector('gallery-carousel, [aria-label*="Next" i], [aria-label*="다음"]')
    );

    return {
      url: window.location.href,
      permalink,
      postId,
      subreddit,
      title,
      authorHandle,
      flair,
      postType,
      bodyText,
      externalUrl: postType === 'link' ? contentHref : '',
      domain,
      score,
      scoreText: scoreRaw || (score !== null ? String(score) : ''),
      upvoteRatio: null,
      createdUtcIso,
      postedAtText,
      reportedCommentCount,
      commentSortOrder: detectCommentSortOrder(),
      galleryUrls: uniqueGallery,
      hasGalleryControls
    };
  }

  function extractFromOldRedditPost(linkEl) {
    const urlInfo = utils ? utils.parseRedditUrl(window.location.href) : {};
    const fullname = linkEl.getAttribute('data-fullname') || '';
    const postId = fullname.replace(/^t3_/i, '') || urlInfo.postId || null;
    const subreddit = linkEl.getAttribute('data-subreddit') || urlInfo.subreddit || '';
    const titleEl = linkEl.querySelector('a.title');
    const title = titleEl ? norm(titleEl.textContent) : '';
    const authorHandle = norm(linkEl.getAttribute('data-author') || '').replace(/^u\//i, '');
    const flairEl = linkEl.querySelector('.linkflairlabel');
    const flair = flairEl ? norm(flairEl.textContent) : '';
    const scoreAttr = linkEl.getAttribute('data-score') || '';
    const score = scoreAttr !== '' && utils ? utils.parseCountText(scoreAttr) : null;
    const numCommentsAttr = linkEl.getAttribute('data-comments-count') || '';
    const reportedCommentCount = numCommentsAttr !== '' && utils ? utils.parseCountText(numCommentsAttr) : null;
    const tsAttr = linkEl.getAttribute('data-timestamp');
    const createdUtcIso = tsAttr ? new Date(Number(tsAttr)).toISOString() : null;
    const timeEl = linkEl.querySelector('time');
    const postedAtText = timeEl ? norm(timeEl.textContent) : '';
    const bodyEl = linkEl.querySelector('.expando .usertext-body .md');
    const bodyText = bodyEl ? (bodyEl.innerText || bodyEl.textContent || '').trim() : '';
    const domain = linkEl.getAttribute('data-domain') || '';
    const isSelf = linkEl.classList.contains('self');
    const externalUrl = !isSelf && titleEl ? titleEl.href : '';

    return {
      url: window.location.href,
      permalink: window.location.href,
      postId,
      subreddit,
      title,
      authorHandle,
      flair,
      postType: isSelf ? 'text' : 'link',
      bodyText,
      externalUrl,
      domain,
      score,
      scoreText: scoreAttr || (score !== null ? String(score) : ''),
      upvoteRatio: null,
      createdUtcIso,
      postedAtText,
      reportedCommentCount,
      commentSortOrder: detectCommentSortOrder(),
      galleryUrls: [],
      hasGalleryControls: false
    };
  }

  function extractPostMetadata() {
    const shredditPost = document.querySelector('shreddit-post');
    if (shredditPost) {
      return extractFromShredditPost(shredditPost);
    }
    const oldPost = document.querySelector('.thing.link');
    if (oldPost) {
      return extractFromOldRedditPost(oldPost);
    }
    const urlInfo = utils ? utils.parseRedditUrl(window.location.href) : {};
    return {
      url: window.location.href,
      permalink: window.location.href,
      postId: urlInfo.postId || null,
      subreddit: urlInfo.subreddit || '',
      title: document.title.replace(/\s*:\s*r\/.*$/i, '').trim(),
      authorHandle: '',
      flair: '',
      postType: 'unknown',
      bodyText: '',
      externalUrl: '',
      domain: '',
      score: null,
      scoreText: '',
      upvoteRatio: null,
      createdUtcIso: null,
      postedAtText: '',
      reportedCommentCount: null,
      commentSortOrder: detectCommentSortOrder(),
      galleryUrls: [],
      hasGalleryControls: false
    };
  }

  function isCommentsSectionInView() {
    // Shreddit comment tree
    const shredditComments = document.querySelectorAll('shreddit-comment');
    for (let i = 0; i < Math.min(shredditComments.length, 8); i++) {
      if (isInViewport(shredditComments[i])) return true;
    }
    const tree = document.querySelector('#comment-tree, shreddit-comment-tree');
    if (tree && isInViewport(tree)) return true;

    // Old Reddit comments
    const oldComments = document.querySelectorAll('.commentarea .thing.comment');
    for (let i = 0; i < Math.min(oldComments.length, 8); i++) {
      if (isInViewport(oldComments[i])) return true;
    }
    const oldArea = document.querySelector('.commentarea');
    if (oldArea && isInViewport(oldArea) && oldComments.length > 0) return true;

    return false;
  }

  function extractShredditComments(postAuthor) {
    const nodes = document.querySelectorAll('shreddit-comment');
    const normOp = norm(postAuthor).replace(/^u\//i, '').toLowerCase();
    const results = [];
    const seen = new Set();

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const rawThingId = el.getAttribute('thingid') || '';
      const commentId = utils ? utils.normalizeCommentId(rawThingId) : rawThingId.replace(/^t1_/i, '');
      const parentId = el.getAttribute('parentid') || '';
      const author = norm(el.getAttribute('author') || '[deleted]').replace(/^u\//i, '');
      const depthAttr = parseInt(el.getAttribute('depth') || '0', 10);
      const depth = Number.isFinite(depthAttr) && depthAttr >= 0 ? depthAttr : 0;
      const scoreRaw = el.getAttribute('score') || '';
      const score = scoreRaw !== '' && utils ? utils.parseCountText(scoreRaw) : null;

      // Direct comment body slot (must belong to this shreddit-comment, not a nested reply)
      let bodyEl = null;
      const candidateBodies = el.querySelectorAll('[slot="comment"]');
      for (let j = 0; j < candidateBodies.length; j++) {
        if (candidateBodies[j].closest('shreddit-comment') === el) {
          bodyEl = candidateBodies[j];
          break;
        }
      }
      const text = bodyEl ? (bodyEl.innerText || bodyEl.textContent || '').trim() : '';
      if (!text && author !== '[deleted]') continue;

      let timeEl = null;
      const times = el.querySelectorAll('time[datetime], faceplate-timeago time');
      for (let j = 0; j < times.length; j++) {
        if (times[j].closest('shreddit-comment') === el) {
          timeEl = times[j];
          break;
        }
      }
      const postedAtIso = timeEl ? timeEl.getAttribute('datetime') || null : null;
      const postedAtText = timeEl ? norm(timeEl.textContent) : '';

      const isOp =
        el.getAttribute('author-is-op') === 'true' ||
        el.hasAttribute('op') ||
        (Boolean(normOp) && author.toLowerCase() === normOp);
      const distinguished = (el.getAttribute('distinguished') || '').toLowerCase();
      const isModerator = distinguished === 'moderator' || distinguished === 'admin';
      const isStickied = el.hasAttribute('stickied') || el.getAttribute('is-stickied') === 'true';
      const isDeleted =
        el.hasAttribute('is-comment-deleted') ||
        author === '[deleted]' ||
        author === '[removed]' ||
        text === '[deleted]' ||
        text === '[removed]';

      const commentKey = utils
        ? utils.buildCommentKey(author, text, commentId)
        : commentId
          ? `t1_${commentId}`
          : `${author.toLowerCase()}::${norm(text)}`;
      if (seen.has(commentKey)) continue;
      seen.add(commentKey);

      results.push({
        commentId,
        commentKey,
        parentId,
        depth,
        source: 'dom_shreddit',
        authorHandle: author,
        isOp,
        isModerator,
        isStickied,
        isDeleted,
        controversiality: 0,
        text,
        score,
        scoreText: scoreRaw || (score !== null ? String(score) : ''),
        postedAtText,
        postedAtIso,
        isVisibleNow: isInViewport(el)
      });
    }

    return results;
  }

  function extractOldRedditComments(postAuthor) {
    const nodes = document.querySelectorAll('.commentarea .thing.comment');
    const normOp = norm(postAuthor).replace(/^u\//i, '').toLowerCase();
    const results = [];
    const seen = new Set();

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.classList.contains('deleted') && !el.querySelector('.md')) continue;

      const fullname = el.getAttribute('data-fullname') || '';
      const commentId = utils ? utils.normalizeCommentId(fullname) : fullname.replace(/^t1_/i, '');
      const author = norm(el.getAttribute('data-author') || '[deleted]').replace(/^u\//i, '');

      // Compute depth by counting ancestor .thing.comment elements
      let depth = 0;
      let parentId = '';
      let p = el.parentElement;
      while (p) {
        if (p.classList && p.classList.contains('thing') && p.classList.contains('comment')) {
          if (!parentId) parentId = p.getAttribute('data-fullname') || '';
          depth += 1;
        }
        p = p.parentElement;
      }

      const entry = el.querySelector(':scope > .entry');
      if (!entry) continue;
      const bodyEl = entry.querySelector('.usertext-body .md');
      const text = bodyEl ? (bodyEl.innerText || bodyEl.textContent || '').trim() : '';
      if (!text && author !== '[deleted]') continue;

      const scoreEl = entry.querySelector('.tagline .score.unvoted, .tagline .score');
      const scoreText = scoreEl ? norm(scoreEl.textContent) : '';
      const score = scoreText && utils ? utils.parseCountText(scoreText) : null;

      const timeEl = entry.querySelector('.tagline time');
      const postedAtIso = timeEl ? timeEl.getAttribute('datetime') || null : null;
      const postedAtText = timeEl ? norm(timeEl.textContent) : '';

      const authorLink = entry.querySelector('.tagline a.author');
      const isOp =
        Boolean(authorLink && authorLink.classList.contains('submitter')) ||
        (Boolean(normOp) && author.toLowerCase() === normOp);
      const isModerator = Boolean(
        authorLink && (authorLink.classList.contains('moderator') || authorLink.classList.contains('admin'))
      );
      const isStickied = el.classList.contains('stickied');
      const isDeleted =
        el.classList.contains('deleted') || author === '[deleted]' || text === '[deleted]' || text === '[removed]';

      const commentKey = utils
        ? utils.buildCommentKey(author, text, commentId)
        : commentId
          ? `t1_${commentId}`
          : `${author.toLowerCase()}::${norm(text)}`;
      if (seen.has(commentKey)) continue;
      seen.add(commentKey);

      results.push({
        commentId,
        commentKey,
        parentId,
        depth,
        source: 'dom_old',
        authorHandle: author,
        isOp,
        isModerator,
        isStickied,
        isDeleted,
        controversiality: 0,
        text,
        score,
        scoreText,
        postedAtText,
        postedAtIso,
        isVisibleNow: isInViewport(el)
      });
    }

    return results;
  }

  function extractVisibleComments(postAuthor) {
    if (document.querySelector('shreddit-comment')) {
      return extractShredditComments(postAuthor);
    }
    if (document.querySelector('.commentarea .thing.comment')) {
      return extractOldRedditComments(postAuthor);
    }
    return [];
  }

  function detectCommentPrompts() {
    const prompts = {
      hasMoreReplies: false,
      moreButtonsCount: 0
    };
    const candidates = document.querySelectorAll(
      'faceplate-partial[src*="more-comments"], button, a.morecomments'
    );
    const limit = Math.min(candidates.length, 400);
    for (let i = 0; i < limit; i++) {
      const el = candidates[i];
      if (!isInViewport(el)) continue;
      if (el.tagName === 'FACEPLATE-PARTIAL' || el.classList.contains('morecomments')) {
        prompts.hasMoreReplies = true;
        prompts.moreButtonsCount += 1;
        continue;
      }
      const t = norm(el.textContent || '');
      if (t.length > 50) continue;
      if (/more\s+(?:repl(?:y|ies)|comments?)|view\s+more\s+comments|load\s+more|답글\s*더\s*보기|댓글\s*더\s*보기/i.test(t)) {
        prompts.hasMoreReplies = true;
        prompts.moreButtonsCount += 1;
      }
    }
    return prompts;
  }

  async function fetchPostAndCommentsJson(url, sortOrder) {
    if (!utils) {
      return { ok: false, error: 'Missing extractor utils' };
    }
    const jsonUrl = utils.buildRedditJsonUrl(url || window.location.href, sortOrder || undefined);
    if (!jsonUrl) {
      return { ok: false, error: '레딧 게시물 URL이 아닙니다.' };
    }
    try {
      const res = await fetch(jsonUrl, {
        credentials: 'include',
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) {
        return { ok: false, error: `HTTP ${res.status}` };
      }
      const listing = await res.json();
      const parsed = utils.parseRedditListingJson(listing);
      if (!parsed.post && parsed.comments.length === 0) {
        return { ok: false, error: '빈 JSON 응답' };
      }
      return {
        ok: true,
        jsonUrl,
        post: parsed.post,
        comments: parsed.comments,
        moreStubsCount: parsed.moreStubsCount
      };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  return {
    isElementVisible,
    isInViewport,
    detectCurrentPost,
    detectCommentSortOrder,
    extractPostMetadata,
    isCommentsSectionInView,
    extractVisibleComments,
    detectCommentPrompts,
    fetchPostAndCommentsJson
  };
});
