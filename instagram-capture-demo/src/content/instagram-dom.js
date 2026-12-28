(function (root, factory) {
  const api = factory(root && root.OffThreadExtractorUtils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadInstagramDom = api;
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
    return (
      rect.bottom > 0 &&
      rect.right > 0 &&
      rect.top < (window.innerHeight || document.documentElement.clientHeight) &&
      rect.left < (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  function findActivePostContainer() {
    // 1. Open modal dialog (standard Instagram desktop behavior when clicking a post)
    const dialogs = Array.from(document.querySelectorAll('div[role="dialog"]')).filter(isElementVisible);
    for (let i = dialogs.length - 1; i >= 0; i--) {
      const dialog = dialogs[i];
      const article = dialog.querySelector('article');
      if (article && isElementVisible(article)) {
        return article;
      }
      const hasMedia = dialog.querySelector('img, video');
      const hasInteractive = dialog.querySelector('time, textarea, [role="button"]');
      if (hasMedia && hasInteractive) {
        return dialog;
      }
    }

    // 2. Standalone post or reel page (/p/..., /reel/..., /reels/...)
    const parsed = utils ? utils.parseInstagramUrl(window.location.href) : { shortcode: null };
    if (parsed.shortcode) {
      const mainArticle = document.querySelector('main article');
      if (mainArticle && isElementVisible(mainArticle)) {
        return mainArticle;
      }
      const mainSection = document.querySelector('main section');
      if (mainSection && isElementVisible(mainSection)) {
        return mainSection;
      }
      const main = document.querySelector('main');
      if (main && isElementVisible(main)) {
        return main;
      }
    }

    return null;
  }

  function findCandidatePostFromElement(el) {
    if (!el || !(el instanceof Element)) return null;
    if (el.closest('#offthread-capture-host')) return null;

    // Inside a dialog, select its article/dialog
    const dialog = el.closest('div[role="dialog"]');
    if (dialog && isElementVisible(dialog)) {
      const dialogArticle = dialog.querySelector('article');
      return {
        element: dialogArticle || dialog,
        kind: 'dialog',
        href: resolvePostUrlFromContainer(dialogArticle || dialog)
      };
    }

    // Grid link on profile/explore/saved pages
    const link = el.closest('a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"]');
    if (link && isElementVisible(link)) {
      const rect = link.getBoundingClientRect();
      if (rect.width >= 60 && rect.height >= 60) {
        return {
          element: link,
          kind: 'link',
          href: link.href
        };
      }
    }

    // Feed article
    const article = el.closest('article');
    if (article && isElementVisible(article)) {
      return {
        element: article,
        kind: 'article',
        href: resolvePostUrlFromContainer(article)
      };
    }

    return null;
  }

  function resolvePostUrlFromContainer(container) {
    if (!container) return window.location.href;
    const urlInfo = utils ? utils.parseInstagramUrl(window.location.href) : { shortcode: null };
    if (urlInfo.shortcode) {
      return window.location.href;
    }

    // Anchor containing a <time> element is usually the canonical permalink for the post
    const timeLinks = container.querySelectorAll('a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"]');
    for (let i = 0; i < timeLinks.length; i++) {
      const a = timeLinks[i];
      if (a.querySelector('time')) {
        return a.href;
      }
    }
    if (timeLinks.length > 0) {
      return timeLinks[0].href;
    }
    return window.location.href;
  }

  function getHandleFromAnchor(anchor) {
    if (!anchor || !anchor.getAttribute) return null;
    const href = anchor.getAttribute('href');
    if (!href || !utils) return null;
    return utils.isProfileHref(href);
  }

  function extractPostAuthor(container) {
    if (!container) return '';
    const header = container.querySelector('header');
    if (header) {
      const links = header.querySelectorAll('a[href]');
      for (let i = 0; i < links.length; i++) {
        const handle = getHandleFromAnchor(links[i]);
        if (handle) return handle;
      }
    }

    // Fallback for reels/modal variants without <header>
    const links = container.querySelectorAll('a[href]');
    for (let i = 0; i < Math.min(links.length, 20); i++) {
      const link = links[i];
      const handle = getHandleFromAnchor(link);
      if (handle && norm(link.textContent)) {
        return handle;
      }
    }
    return '';
  }

  function extractPostTimestamp(container) {
    if (!container) return { postedAtIso: null, postedAtText: '' };
    const times = Array.from(container.querySelectorAll('time[datetime]'));
    // Prefer a time inside an anchor linking to the post permalink
    for (let i = times.length - 1; i >= 0; i--) {
      const t = times[i];
      const anchor = t.closest('a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"]');
      if (anchor) {
        return {
          postedAtIso: t.getAttribute('datetime') || null,
          postedAtText: norm(t.textContent || t.getAttribute('title') || '')
        };
      }
    }
    if (times.length > 0) {
      const last = times[times.length - 1];
      return {
        postedAtIso: last.getAttribute('datetime') || null,
        postedAtText: norm(last.textContent || last.getAttribute('title') || '')
      };
    }
    return { postedAtIso: null, postedAtText: '' };
  }

  function getClippedRect(el, stopAt) {
    const rect = el.getBoundingClientRect();
    let left = Math.max(rect.left, 0);
    let top = Math.max(rect.top, 0);
    let right = Math.min(rect.right, window.innerWidth || document.documentElement.clientWidth);
    let bottom = Math.min(rect.bottom, window.innerHeight || document.documentElement.clientHeight);

    let parent = el.parentElement;
    while (parent && parent !== document.documentElement) {
      const style = window.getComputedStyle(parent);
      if (style) {
        const clipsX = /hidden|clip|scroll|auto/.test(style.overflowX || style.overflow || '');
        const clipsY = /hidden|clip|scroll|auto/.test(style.overflowY || style.overflow || '');
        if (clipsX || clipsY) {
          const pRect = parent.getBoundingClientRect();
          if (clipsX) {
            left = Math.max(left, pRect.left);
            right = Math.min(right, pRect.right);
          }
          if (clipsY) {
            top = Math.max(top, pRect.top);
            bottom = Math.min(bottom, pRect.bottom);
          }
        }
      }
      if (parent === stopAt) break;
      parent = parent.parentElement;
    }

    return { rect, left, top, right, bottom };
  }

  function extractVisibleMedia(container) {
    if (!container) return [];
    const results = [];
    const seenSrc = new Set();
    const containerRect = container.getBoundingClientRect();

    const candidates = container.querySelectorAll('img, video');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!isElementVisible(el)) continue;

      const { rect, left, top, right, bottom } = getClippedRect(el, container);
      // Filter out small avatars, icons, emoji images
      if (rect.width < 160 || rect.height < 160) continue;

      // Intersect clipped visible area with container bounds to exclude off-screen carousel slides
      const visLeft = Math.max(left, containerRect.left);
      const visTop = Math.max(top, containerRect.top);
      const visRight = Math.min(right, containerRect.right);
      const visBottom = Math.min(bottom, containerRect.bottom);
      const overlapX = Math.max(0, visRight - visLeft);
      const overlapY = Math.max(0, visBottom - visTop);
      if (overlapX < rect.width * 0.55 || overlapY < rect.height * 0.55) continue;

      const isVideo = el.tagName === 'VIDEO';
      const src = isVideo
        ? el.currentSrc || el.getAttribute('src') || el.getAttribute('poster') || ''
        : el.currentSrc || el.getAttribute('src') || '';
      if (!src || seenSrc.has(src)) continue;
      seenSrc.add(src);

      results.push({
        type: isVideo ? 'video' : 'image',
        src,
        alt: norm(el.getAttribute('alt') || ''),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      });
    }
    return results;
  }

  function hasCommentInput(el) {
    if (!el) return false;
    const inputs = el.querySelectorAll(
      'textarea, input[placeholder*="댓글"], input[placeholder*="comment" i], [aria-label*="댓글 달기"], [aria-label*="Add a comment" i]'
    );
    return Array.from(inputs).some(isElementVisible);
  }

  function hasScrollableRegion(el) {
    if (!el) return false;
    const nodes = el.querySelectorAll('div, ul, section');
    const limit = Math.min(nodes.length, 220);
    for (let i = 0; i < limit; i++) {
      const node = nodes[i];
      if (node.scrollHeight > node.clientHeight + 24 && node.clientHeight >= 100) {
        const style = window.getComputedStyle(node);
        if (style && /auto|scroll/.test(style.overflowY || style.overflow || '')) {
          return true;
        }
      }
    }
    return false;
  }

  function countReplyControls(el) {
    if (!el) return 0;
    let count = 0;
    const candidates = el.querySelectorAll('button, [role="button"], span');
    const limit = Math.min(candidates.length, 300);
    for (let i = 0; i < limit; i++) {
      const c = candidates[i];
      if (c.children.length > 0) continue;
      const t = norm(c.textContent);
      if (/^(답글\s*달기|reply)$/i.test(t) || /답글\s*[\d,.]+.*보기|view\s+(?:all\s+)?[\d,.]+.*replies/i.test(t)) {
        count += 1;
      }
    }
    return count;
  }

  function findCommentScope(activeContainer) {
    // 1. Topmost visible dialog that looks like a post/comments modal
    const dialogs = Array.from(document.querySelectorAll('div[role="dialog"]')).filter(isElementVisible);
    for (let i = dialogs.length - 1; i >= 0; i--) {
      const dialog = dialogs[i];
      if (dialog.closest('#offthread-capture-host')) continue;
      const article = dialog.querySelector('article');
      const hasInput = hasCommentInput(dialog);
      const replyCount = countReplyControls(dialog);
      const hasHeading = Array.from(dialog.querySelectorAll('h1, h2, h3, span, div')).some((el) => {
        if (el.children.length > 0) return false;
        const t = norm(el.textContent);
        return t === '댓글' || /^comments$/i.test(t);
      });
      const scrollable = hasScrollableRegion(dialog);

      if (article && isElementVisible(article) && (hasInput || replyCount >= 1 || scrollable)) {
        return article;
      }
      if (hasInput || replyCount >= 1 || (hasHeading && scrollable)) {
        return dialog;
      }
    }

    // 2. Standalone Reel comments drawer / side panel
    const parsed = utils ? utils.parseInstagramUrl(window.location.href) : { shortcode: null, postType: 'unknown' };
    if (parsed.postType === 'reel') {
      const inputs = Array.from(
        document.querySelectorAll(
          'textarea, input[placeholder*="댓글"], input[placeholder*="comment" i], [aria-label*="댓글 달기"], [aria-label*="Add a comment" i]'
        )
      ).filter(isElementVisible);
      for (let i = 0; i < inputs.length; i++) {
        let cur = inputs[i].parentElement;
        let depth = 0;
        while (cur && cur !== document.body && depth < 12) {
          depth += 1;
          const rect = cur.getBoundingClientRect();
          if (rect.width >= 240 && rect.height >= 260 && (hasScrollableRegion(cur) || countReplyControls(cur) >= 1)) {
            return cur;
          }
          cur = cur.parentElement;
        }
      }
    }

    // 3. Standalone post page (/p/... or /reel/...) already showing comments inline
    if (parsed.shortcode && activeContainer && isElementVisible(activeContainer)) {
      const nonHeaderTimes = Array.from(activeContainer.querySelectorAll('time')).filter(
        (t) => !t.closest('header')
      );
      if (
        hasCommentInput(activeContainer) ||
        countReplyControls(activeContainer) >= 1 ||
        (nonHeaderTimes.length >= 2 && hasScrollableRegion(activeContainer))
      ) {
        return activeContainer;
      }
    }

    return null;
  }

  function findCarouselControls(container) {
    if (!container) {
      return { nextBtn: null, prevBtn: null, isCarousel: false };
    }
    const buttons = container.querySelectorAll('button, [role="button"]');
    let nextBtn = null;
    let prevBtn = null;

    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      if (!isElementVisible(btn)) continue;
      const label = norm(btn.getAttribute('aria-label') || '');
      if (!label) continue;
      if (/^(다음|next)$/i.test(label) || /다음\s*(사진|슬라이드|항목)|next\s*(slide|photo|item)?/i.test(label)) {
        nextBtn = btn;
      } else if (/^(이전|go\s+back|previous|back)$/i.test(label) || /이전\s*(사진|슬라이드|항목)|prev(ious)?\s*(slide|photo|item)?/i.test(label)) {
        prevBtn = btn;
      }
    }

    // Carousel dot indicators (ul inside presentation/media region or multiple small sibling dots)
    const hasDots = Boolean(
      container.querySelectorAll('div[role="presentation"] ~ div, ul li').length >= 2 &&
        (nextBtn || prevBtn)
    );

    return {
      nextBtn,
      prevBtn,
      isCarousel: Boolean(nextBtn || prevBtn || hasDots)
    };
  }

  function findExpandableCaptionButton(container) {
    if (!container) return null;
    const candidates = container.querySelectorAll('button, [role="button"], span');
    for (let i = 0; i < Math.min(candidates.length, 150); i++) {
      const el = candidates[i];
      if (!isInViewport(el)) continue;
      if (el.children.length > 1) continue;
      const text = norm(el.textContent);
      if (text === '더 보기' || text === 'more') {
        const style = window.getComputedStyle(el);
        if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || style.cursor === 'pointer') {
          return el;
        }
      }
    }
    return null;
  }

  function extractCaption(container, authorHandle) {
    if (!container) return '';
    // Strategy 1: <h1> inside post container (Instagram commonly puts the caption in <h1>)
    const h1 = container.querySelector('h1');
    if (h1 && norm(h1.textContent)) {
      return norm(h1.textContent);
    }

    // Strategy 2: First substantial span[dir="auto"] associated with post author near the top
    const normAuthor = norm(authorHandle).toLowerCase();
    const listItems = container.querySelectorAll('ul > div, ul li, section > div');
    for (let i = 0; i < Math.min(listItems.length, 15); i++) {
      const item = listItems[i];
      const links = item.querySelectorAll('a[href]');
      let matchesAuthor = false;
      for (let j = 0; j < links.length; j++) {
        const h = getHandleFromAnchor(links[j]);
        if (h && normAuthor && h.toLowerCase() === normAuthor) {
          matchesAuthor = true;
          break;
        }
      }
      if (!matchesAuthor && i > 2) continue;

      const spans = item.querySelectorAll('span[dir="auto"]');
      for (let j = 0; j < spans.length; j++) {
        const text = norm(spans[j].textContent);
        if (!text) continue;
        if (normAuthor && text.replace(/^@/, '').toLowerCase() === normAuthor) continue;
        if (utils && utils.isUiNoiseText(text)) continue;
        if (text.length >= 2) {
          return text;
        }
      }
    }

    return '';
  }

  function extractCounts(container) {
    let likeCountText = '';
    let likeCount = null;
    let reportedCommentCountText = '';
    let reportedCommentCount = null;

    if (!container) {
      return { likeCountText, likeCount, reportedCommentCountText, reportedCommentCount };
    }

    const candidates = container.querySelectorAll('section span, section a, button span, a[href*="liked_by"]');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.children.length > 2) continue;
      const text = norm(el.textContent);
      if (!text || text.length > 80) continue;

      if (!likeCountText) {
        if (/좋아요\s*[\d,.]+\s*(?:개|천|만)?/i.test(text) || /^[\d,.]+[km]?\s+likes?$/i.test(text) || /님\s*외\s*[\d,.]+\s*(?:명|천명|만명)?이?\s*좋아합니다/i.test(text)) {
          likeCountText = text;
          likeCount = utils ? utils.parseCountText(text) : null;
        }
      }

      if (!reportedCommentCountText) {
        if (/댓글\s*[\d,.]+\s*(?:개|천|만)?\s*모두\s*보기/i.test(text) || /view\s+all\s+[\d,.]+[km]?\s+comments?/i.test(text)) {
          reportedCommentCountText = text;
          reportedCommentCount = utils ? utils.parseCountText(text) : null;
        }
      }

      if (likeCountText && reportedCommentCountText) break;
    }

    // Fallback: aria-label on comment icon link / button
    if (!reportedCommentCountText) {
      const ariaEls = container.querySelectorAll('[aria-label*="댓글"], [aria-label*="comment" i]');
      for (let i = 0; i < ariaEls.length; i++) {
        const label = norm(ariaEls[i].getAttribute('aria-label') || '');
        if (/[\d,.]+/.test(label)) {
          const parsed = utils ? utils.parseCountText(label) : null;
          if (parsed !== null && parsed >= 0) {
            reportedCommentCountText = label;
            reportedCommentCount = parsed;
            break;
          }
        }
      }
    }

    return { likeCountText, likeCount, reportedCommentCountText, reportedCommentCount };
  }

  function extractPostMetadata(container) {
    const url = resolvePostUrlFromContainer(container);
    const urlInfo = utils ? utils.parseInstagramUrl(url) : { shortcode: null, postType: 'unknown' };
    const authorHandle = extractPostAuthor(container);
    const caption = extractCaption(container, authorHandle);
    const timestamp = extractPostTimestamp(container);
    const counts = extractCounts(container);
    const carousel = findCarouselControls(container);
    const visibleMedia = extractVisibleMedia(container);
    const expandableBtn = findExpandableCaptionButton(container);

    return {
      url,
      shortcode: urlInfo.shortcode,
      postType: urlInfo.postType,
      authorHandle,
      caption,
      postedAtIso: timestamp.postedAtIso,
      postedAtText: timestamp.postedAtText,
      likeCountText: counts.likeCountText,
      likeCount: counts.likeCount,
      reportedCommentCountText: counts.reportedCommentCountText,
      reportedCommentCount: counts.reportedCommentCount,
      isCarousel: carousel.isCarousel,
      hasNextSlide: Boolean(carousel.nextBtn),
      hasPrevSlide: Boolean(carousel.prevBtn),
      hasExpandableCaption: Boolean(expandableBtn),
      visibleMedia
    };
  }

  function findCommentBlockFromAnchorNode(anchorNode, container) {
    let cur = anchorNode;
    let steps = 0;
    while (cur && cur !== container && cur !== document.body && steps < 10) {
      steps += 1;
      if (cur.tagName === 'LI') {
        return cur;
      }
      const hasProfileLink = Array.from(cur.querySelectorAll('a[href]')).some((a) =>
        Boolean(getHandleFromAnchor(a))
      );
      const hasDirAutoSpan = cur.querySelector('span[dir="auto"]') !== null;
      if (hasProfileLink && hasDirAutoSpan) {
        // Avoid walking up into a huge list wrapper containing multiple comments
        const timeCount = cur.querySelectorAll('time').length;
        if (timeCount <= 2) {
          return cur;
        }
        return null;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function parseCommentBlock(block, postMeta) {
    if (!block) return null;
    if (block.closest('header')) return null;

    // Locate author handle (first valid profile link with text or inside first region)
    const links = Array.from(block.querySelectorAll('a[href]'));
    let authorHandle = '';
    for (let i = 0; i < links.length; i++) {
      const handle = getHandleFromAnchor(links[i]);
      if (!handle) continue;
      if (norm(links[i].textContent)) {
        authorHandle = handle;
        break;
      }
      if (!authorHandle) authorHandle = handle;
    }
    if (!authorHandle) return null;

    const normAuthor = norm(authorHandle).toLowerCase();

    // Extract timestamp
    const timeEl = block.querySelector('time');
    const postedAtIso = timeEl ? timeEl.getAttribute('datetime') || null : null;
    const postedAtText = timeEl ? norm(timeEl.textContent || timeEl.getAttribute('title') || '') : '';

    // Extract comment likes
    let likeCountText = '';
    let likeCount = null;
    const buttons = block.querySelectorAll('button, span');
    for (let i = 0; i < buttons.length; i++) {
      const el = buttons[i];
      if (el.children.length > 0) continue;
      const t = norm(el.textContent);
      if (/^좋아요\s*[\d,.]+\s*(?:개|천|만)?$/i.test(t) || /^[\d,.]+[km]?\s+likes?$/i.test(t)) {
        likeCountText = t;
        likeCount = utils ? utils.parseCountText(t) : null;
        break;
      }
    }

    // Collect meaningful comment text from span[dir="auto"]
    const candidateTexts = [];
    const spans = block.querySelectorAll('span[dir="auto"]');
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      // Skip nested duplicate spans whose parent is already captured
      if (span.parentElement && span.parentElement.closest('span[dir="auto"]')) {
        continue;
      }
      // Skip time or author link wrapper
      if (span.closest('time')) continue;
      const insideLink = span.closest('a[href]');
      if (insideLink) {
        const linkHandle = getHandleFromAnchor(insideLink);
        if (linkHandle && norm(span.textContent).replace(/^@/, '').toLowerCase() === linkHandle.toLowerCase()) {
          continue;
        }
      }
      const text = norm(span.textContent);
      if (!text) continue;
      if (text.replace(/^@/, '').toLowerCase() === normAuthor) continue;
      if (utils && utils.isUiNoiseText(text)) continue;
      candidateTexts.push(text);
    }

    const commentText = candidateTexts.join(' ').trim();
    if (!commentText) return null;

    // Exclude the post caption so it doesn't get counted as a comment
    if (
      utils &&
      utils.isCaptionDuplicate(
        authorHandle,
        commentText,
        postMeta ? postMeta.authorHandle : '',
        postMeta ? postMeta.caption : ''
      )
    ) {
      return null;
    }

    // Determine if this block is a nested reply
    let isReply = false;
    const parentLi = block.parentElement ? block.parentElement.closest('li') : null;
    if (parentLi && parentLi !== block) {
      isReply = true;
    } else if (block.closest('ul ul')) {
      isReply = true;
    }

    // Also inspect sibling aria / container depth hint if it's a nested reply list
    if (!isReply) {
      const firstParentUl = block.closest('ul');
      if (firstParentUl) {
        const rectBlock = block.getBoundingClientRect();
        const rectUl = firstParentUl.getBoundingClientRect();
        if (rectUl.width > 0 && rectBlock.left - rectUl.left >= 36) {
          isReply = true;
        }
      }
    }

    const commentKey = utils
      ? utils.buildCommentKey(authorHandle, commentText)
      : `${normAuthor}::${commentText}`;

    return {
      commentKey,
      authorHandle,
      isReply,
      text: commentText,
      likeCountText,
      likeCount,
      postedAtText,
      postedAtIso,
      isVisibleNow: isInViewport(block)
    };
  }

  function extractVisibleComments(container, postMeta) {
    if (!container) return [];
    const results = [];
    const seenKeys = new Set();
    const seenBlocks = new Set();

    const tryAddBlock = (block) => {
      if (!block || seenBlocks.has(block)) return;
      seenBlocks.add(block);
      const parsed = parseCommentBlock(block, postMeta);
      if (!parsed) return;
      if (seenKeys.has(parsed.commentKey)) return;
      seenKeys.add(parsed.commentKey);
      results.push(parsed);
    };

    // Primary strategy: anchor on <time> elements inside the container
    const times = container.querySelectorAll('time');
    for (let i = 0; i < times.length; i++) {
      const timeEl = times[i];
      // Skip post header timestamp inside <header>
      if (timeEl.closest('header')) continue;
      const block = findCommentBlockFromAnchorNode(timeEl, container);
      if (block) tryAddBlock(block);
    }

    // Secondary fallback: anchor on "답글 달기" / "Reply" controls
    const replyCandidates = container.querySelectorAll('button, span, [role="button"]');
    for (let i = 0; i < replyCandidates.length; i++) {
      const el = replyCandidates[i];
      if (el.children.length > 0) continue;
      const text = norm(el.textContent);
      if (!/^(답글\s*달기|reply)$/i.test(text)) continue;
      const block = findCommentBlockFromAnchorNode(el, container);
      if (block) tryAddBlock(block);
    }

    return results;
  }

  function detectMoreCommentPrompts(container) {
    const prompts = {
      hasViewReplies: false,
      viewRepliesCount: 0,
      hasLoadMoreComments: false
    };
    if (!container) return prompts;

    const candidates = container.querySelectorAll('button, [role="button"], span');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.children.length > 1) continue;
      if (!isInViewport(el)) continue;
      const text = norm(el.textContent);
      if (!text || text.length > 50) continue;

      if (
        /답글\s*[\d,.]+\s*(?:개|천|만)?\s*(?:모두\s*)?보기/i.test(text) ||
        /^view\s+(?:all\s+)?[\d,.]+[km]?\s+replies?$/i.test(text) ||
        /^이전\s*답글\s*보기$/i.test(text)
      ) {
        prompts.hasViewReplies = true;
        prompts.viewRepliesCount += 1;
      } else if (
        /댓글\s*더\s*보기|load\s+more\s+comments|view\s+more\s+comments|more\s+comments/i.test(text)
      ) {
        prompts.hasLoadMoreComments = true;
      }
    }

    return prompts;
  }

  function getMediaSignature(postMeta) {
    if (!postMeta || !Array.isArray(postMeta.visibleMedia) || postMeta.visibleMedia.length === 0) {
      return '';
    }
    return postMeta.visibleMedia
      .map((m) => `${m.type}:${(m.src || '').slice(0, 140)}:${(m.alt || '').slice(0, 40)}`)
      .join('|');
  }

  return {
    isElementVisible,
    isInViewport,
    findActivePostContainer,
    findCommentScope,
    findCandidatePostFromElement,
    resolvePostUrlFromContainer,
    extractPostMetadata,
    extractVisibleComments,
    detectMoreCommentPrompts,
    getMediaSignature
  };
});
