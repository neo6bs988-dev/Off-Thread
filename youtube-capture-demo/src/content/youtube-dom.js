(function (root, factory) {
  const api = factory(root && root.OffThreadYtExtractorUtils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadYtDom = api;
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

  function detectCurrentVideo() {
    const info = utils
      ? utils.parseYouTubeUrl(window.location.href)
      : { videoId: null, videoType: 'unknown' };
    return {
      videoId: info.videoId,
      videoType: info.videoType,
      url: window.location.href
    };
  }

  function extractTitle(videoType) {
    if (videoType === 'shorts') {
      const shortsTitle = document.querySelector(
        'ytd-reel-video-renderer[is-active] h2.title, ytd-reel-video-renderer[is-active] yt-formatted-string.title, #overlay h2'
      );
      if (shortsTitle && norm(shortsTitle.textContent)) {
        return norm(shortsTitle.textContent);
      }
    }
    const selectors = [
      'ytd-watch-metadata h1 yt-formatted-string',
      'h1.ytd-watch-metadata',
      '#title h1 yt-formatted-string',
      'h1.title'
    ];
    for (let i = 0; i < selectors.length; i++) {
      const el = document.querySelector(selectors[i]);
      if (el && norm(el.textContent)) {
        return norm(el.textContent);
      }
    }
    const docTitle = document.title.replace(/\s*-\s*YouTube$/i, '').trim();
    return docTitle;
  }

  function extractChannel(videoType) {
    const rootScope =
      videoType === 'shorts'
        ? document.querySelector('ytd-reel-video-renderer[is-active]') || document
        : document.querySelector('ytd-watch-metadata') || document;

    const channelLink = rootScope.querySelector(
      'ytd-channel-name #text a, ytd-video-owner-renderer #channel-name a, a.yt-simple-endpoint[href^="/@"]'
    );
    const channelName = channelLink ? norm(channelLink.textContent) : '';
    const channelUrl = channelLink && channelLink.href ? channelLink.href : '';

    const subEl = rootScope.querySelector('#owner-sub-count');
    const subscriberCountText = subEl ? norm(subEl.textContent) : '';

    return { channelName, channelUrl, subscriberCountText };
  }

  function extractViewAndDate() {
    let viewCountText = '';
    let viewCount = null;
    let publishedDateText = '';

    const infoContainer = document.querySelector(
      'ytd-watch-metadata #info-container #info, ytd-watch-info-text #info, #description-inner #info'
    );
    if (infoContainer) {
      const spans = infoContainer.querySelectorAll('span');
      for (let i = 0; i < spans.length; i++) {
        const text = norm(spans[i].textContent);
        if (!text) continue;
        if (!viewCountText && (/조회수|views?/i.test(text))) {
          viewCountText = text;
          viewCount = utils ? utils.parseCountText(text) : null;
        } else if (!publishedDateText && (/\d{4}\.\s*\d{1,2}\.\s*\d{1,2}|\d+.*전|ago|premiered|최초 공개|실시간/i.test(text))) {
          publishedDateText = text;
        }
      }
    }

    if (!viewCountText) {
      const viewEl = document.querySelector('ytd-video-view-count-renderer .view-count');
      if (viewEl && norm(viewEl.textContent)) {
        viewCountText = norm(viewEl.textContent);
        viewCount = utils ? utils.parseCountText(viewCountText) : null;
      }
    }

    return { viewCountText, viewCount, publishedDateText };
  }

  function extractLikeCount(videoType) {
    const scope =
      videoType === 'shorts'
        ? document.querySelector('ytd-reel-video-renderer[is-active]') || document
        : document.querySelector('ytd-watch-metadata') || document;

    const btn = scope.querySelector(
      'like-button-view-model button, segmented-like-dislike-button-view-model like-button-view-model button, ytd-toggle-button-renderer button[aria-label*="좋아요"], ytd-toggle-button-renderer button[aria-label*="like" i]'
    );
    if (btn) {
      const aria = norm(btn.getAttribute('aria-label') || '');
      const text = norm(btn.textContent || '');
      const label = text || aria;
      const count = utils ? utils.parseCountText(text || aria) : null;
      return { likeCountText: label, likeCount: count };
    }
    return { likeCountText: '', likeCount: null };
  }

  function extractDescription() {
    const expander = document.querySelector(
      'ytd-watch-metadata ytd-text-inline-expander, #description ytd-text-inline-expander'
    );
    if (expander) {
      const expandedText = expander.querySelector(
        '#expanded yt-attributed-string, #expanded .yt-core-attributed-string, #expanded span'
      );
      if (expandedText && isElementVisible(expandedText) && norm(expandedText.textContent)) {
        return expandedText.innerText.trim();
      }
      const snippet = expander.querySelector('#snippet yt-attributed-string, #snippet-text');
      if (snippet && norm(snippet.textContent)) {
        return snippet.innerText.trim();
      }
    }

    const legacy = document.querySelector('#description .content');
    if (legacy && norm(legacy.textContent)) {
      return legacy.innerText.trim();
    }
    return '';
  }

  function hasCollapsedDescription() {
    const expandBtn = document.querySelector(
      'ytd-watch-metadata ytd-text-inline-expander #expand, #description ytd-text-inline-expander #expand, tp-yt-paper-button#expand'
    );
    return Boolean(expandBtn && isElementVisible(expandBtn));
  }

  function hasTranscriptButtonVisible() {
    const btn = document.querySelector(
      'ytd-video-description-transcript-section-renderer button, ytd-video-description-transcript-section-renderer #primary-button button'
    );
    if (btn && isElementVisible(btn)) return true;

    const candidates = document.querySelectorAll('ytd-watch-metadata button, ytd-engagement-panel-section-list-renderer button');
    for (let i = 0; i < Math.min(candidates.length, 80); i++) {
      const c = candidates[i];
      if (!isElementVisible(c)) continue;
      const t = norm(c.textContent || c.getAttribute('aria-label') || '');
      if (/스크립트\s*표시|show\s+transcript/i.test(t)) return true;
    }
    return false;
  }

  function extractReportedCommentInfo() {
    let reportedCommentCountText = '';
    let reportedCommentCount = null;
    let commentSortOrder = '';

    const countEl = document.querySelector('#comments #count, ytd-comments-header-renderer #count');
    if (countEl && norm(countEl.textContent)) {
      reportedCommentCountText = norm(countEl.textContent);
      reportedCommentCount = utils ? utils.parseCountText(reportedCommentCountText) : null;
    }

    // Active sort order item in comment header menu
    const sortMenu = document.querySelector(
      'ytd-comments-header-renderer yt-sort-filter-sub-menu-renderer'
    );
    if (sortMenu) {
      const selected = sortMenu.querySelector(
        'tp-yt-paper-item.iron-selected, tp-yt-paper-item[aria-selected="true"], [aria-selected="true"] .item'
      );
      if (selected && norm(selected.textContent)) {
        commentSortOrder = norm(selected.textContent);
      } else {
        const trigger = sortMenu.querySelector('#icon-label');
        if (trigger && norm(trigger.textContent)) {
          commentSortOrder = norm(trigger.textContent);
        }
      }
    }

    return { reportedCommentCountText, reportedCommentCount, commentSortOrder };
  }

  function extractChapters(description) {
    const map = new Map();

    // 1. DOM chapters (macro markers panel if rendered)
    const items = document.querySelectorAll('ytd-macro-markers-list-item-renderer');
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const titleEl = item.querySelector('#details h4, h4.macro-markers');
      const timeEl = item.querySelector('#time');
      const title = titleEl ? norm(titleEl.textContent) : '';
      const timeText = timeEl ? norm(timeEl.textContent) : '';
      const startSeconds = utils ? utils.parseTimestampToSeconds(timeText) : null;
      if (title && startSeconds !== null && !map.has(startSeconds)) {
        map.set(startSeconds, {
          startSeconds,
          timestampText: utils ? utils.formatSecondsToTimestamp(startSeconds) : timeText,
          title
        });
      }
    }

    // 2. Description chapter lines
    if (utils && description) {
      const parsed = utils.parseChaptersFromDescription(description);
      for (let i = 0; i < parsed.length; i++) {
        const ch = parsed[i];
        if (!map.has(ch.startSeconds)) {
          map.set(ch.startSeconds, ch);
        }
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => a.startSeconds - b.startSeconds);
    return list;
  }

  function extractVideoMetadata() {
    const cur = detectCurrentVideo();
    const title = extractTitle(cur.videoType);
    const channel = extractChannel(cur.videoType);
    const viewInfo = extractViewAndDate();
    const likeInfo = extractLikeCount(cur.videoType);
    const description = extractDescription();
    const commentInfo = extractReportedCommentInfo();
    const chapters = extractChapters(description);
    const thumbnailUrl = cur.videoId
      ? `https://i.ytimg.com/vi/${cur.videoId}/hqdefault.jpg`
      : '';

    return {
      url: cur.url,
      videoId: cur.videoId,
      videoType: cur.videoType,
      title,
      channelName: channel.channelName,
      channelUrl: channel.channelUrl,
      subscriberCountText: channel.subscriberCountText,
      viewCountText: viewInfo.viewCountText,
      viewCount: viewInfo.viewCount,
      publishedDateText: viewInfo.publishedDateText,
      likeCountText: likeInfo.likeCountText,
      likeCount: likeInfo.likeCount,
      description,
      thumbnailUrl,
      reportedCommentCountText: commentInfo.reportedCommentCountText,
      reportedCommentCount: commentInfo.reportedCommentCount,
      commentSortOrder: commentInfo.commentSortOrder,
      chapters,
      hasCollapsedDescription: hasCollapsedDescription(),
      hasTranscriptButtonVisible: hasTranscriptButtonVisible()
    };
  }

  function findTranscriptPanel() {
    const panels = document.querySelectorAll(
      'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"], ytd-engagement-panel-section-list-renderer[target-id="PAmodern_transcript_view"]'
    );
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      const vis = p.getAttribute('visibility') || '';
      if (vis === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' || isElementVisible(p)) {
        return p;
      }
    }
    const renderer = document.querySelector('ytd-transcript-renderer');
    if (renderer && isElementVisible(renderer)) {
      return renderer;
    }
    return null;
  }

  function extractTranscriptFromDom() {
    const panel = findTranscriptPanel();
    if (!panel) {
      return { panelOpen: false, language: '', segments: [], sectionChapters: [] };
    }

    // Selected language label if shown in transcript footer
    let language = '';
    const langEl = panel.querySelector(
      '#footer yt-dropdown-menu #label-text, #footer tp-yt-paper-button #label-text, #footer .dropdown-trigger-text'
    );
    if (langEl && norm(langEl.textContent)) {
      language = norm(langEl.textContent);
    }

    const segments = [];
    const sectionChapters = [];

    // Modern & classic segment elements
    const segmentNodes = panel.querySelectorAll(
      'ytd-transcript-segment-renderer, transcript-segment-view-model'
    );

    if (segmentNodes.length > 0) {
      for (let i = 0; i < segmentNodes.length; i++) {
        const node = segmentNodes[i];
        const tsEl = node.querySelector('.segment-timestamp, .ytwTranscriptSegmentViewModelTimestamp');
        const textEl = node.querySelector('.segment-text, yt-formatted-string.segment-text, .yt-core-attributed-string');
        const rawTs = tsEl ? norm(tsEl.textContent) : '';
        const text = textEl ? norm(textEl.textContent) : '';
        if (!text) continue;
        const startSeconds = utils ? utils.parseTimestampToSeconds(rawTs) : null;
        segments.push({
          index: segments.length,
          timestampText:
            startSeconds !== null && utils
              ? utils.formatSecondsToTimestamp(startSeconds)
              : rawTs,
          startSeconds: startSeconds !== null ? startSeconds : 0,
          text
        });
      }
    }

    // Structural fallback inside opened transcript panel if custom element names changed
    if (segments.length === 0) {
      const seenRows = new Set();
      const leafNodes = panel.querySelectorAll('div, span, button');
      const limit = Math.min(leafNodes.length, 6000);
      for (let i = 0; i < limit; i++) {
        const el = leafNodes[i];
        if (el.children.length > 0) continue;
        const tsText = norm(el.textContent);
        if (!/^\d{1,2}:\d{2}(?::\d{2})?$/.test(tsText)) continue;
        const startSeconds = utils ? utils.parseTimestampToSeconds(tsText) : null;
        if (startSeconds === null) continue;

        let row = el.parentElement;
        let steps = 0;
        let text = '';
        while (row && row !== panel && steps < 4) {
          steps += 1;
          const rowText = norm(row.textContent || '');
          if (rowText.length > tsText.length + 1 && rowText.length < 400) {
            text = rowText.replace(tsText, '').trim();
            break;
          }
          row = row.parentElement;
        }
        if (!text || !row || seenRows.has(row)) continue;
        seenRows.add(row);
        segments.push({
          index: segments.length,
          timestampText: utils ? utils.formatSecondsToTimestamp(startSeconds) : tsText,
          startSeconds,
          text
        });
      }
    }

    // Section headers inside transcript panel (e.g. chapter markers)
    const headerNodes = panel.querySelectorAll('ytd-transcript-section-header-renderer');
    for (let i = 0; i < headerNodes.length; i++) {
      const h = headerNodes[i];
      const title = norm(h.textContent);
      if (title) {
        sectionChapters.push(title);
      }
    }

    return {
      panelOpen: true,
      language,
      segments,
      sectionChapters
    };
  }

  function findShortsCommentsPanel() {
    const panels = document.querySelectorAll(
      'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]'
    );
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      const vis = p.getAttribute('visibility') || '';
      if (vis === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' || isElementVisible(p)) {
        return p;
      }
    }
    return null;
  }

  function isCommentsSectionInView() {
    const cur = detectCurrentVideo();
    if (cur.videoType === 'shorts') {
      const panel = findShortsCommentsPanel();
      return Boolean(panel);
    }

    const header = document.querySelector('ytd-comments-header-renderer');
    if (header && isInViewport(header)) {
      return true;
    }
    const firstThreads = document.querySelectorAll('#comments ytd-comment-thread-renderer');
    for (let i = 0; i < Math.min(firstThreads.length, 5); i++) {
      if (isInViewport(firstThreads[i])) {
        return true;
      }
    }
    return false;
  }

  function parseSingleCommentElement(el, isReply) {
    if (!el) return null;
    const authorEl = el.querySelector('#author-text, #author-text span');
    const textEl = el.querySelector('#content-text');
    const authorHandle = authorEl ? norm(authorEl.textContent) : '';
    const text = textEl ? norm(textEl.innerText || textEl.textContent) : '';
    if (!text) return null;

    const likeEl = el.querySelector('#vote-count-middle');
    const likeCountText = likeEl ? norm(likeEl.textContent) : '';
    const likeCount = likeCountText && utils ? utils.parseCountText(likeCountText) : null;

    const timeEl = el.querySelector(
      '#published-time-text a, #published-time-text, a[href*="&lc="], a[href*="?lc="]'
    );
    const postedAtText = timeEl ? norm(timeEl.textContent) : '';

    const isPinned = Boolean(el.querySelector('#pinned-comment-badge'));
    const isHeartedByCreator = Boolean(
      el.querySelector('#creator-heart ytd-creator-heart-renderer, #creator-heart svg, #hearted')
    );

    const mentionedTimestamps = utils ? utils.extractTimestampsFromText(text) : [];
    const safeAuthor = authorHandle || 'unknown';
    const commentKey = utils
      ? utils.buildCommentKey(safeAuthor, text)
      : `${safeAuthor.toLowerCase()}::${text}`;

    return {
      commentKey,
      authorHandle: safeAuthor,
      isReply: Boolean(isReply),
      isPinned,
      isHeartedByCreator,
      text,
      likeCountText,
      likeCount,
      postedAtText,
      mentionedTimestamps,
      isVisibleNow: isInViewport(el)
    };
  }

  function extractVisibleComments() {
    const cur = detectCurrentVideo();
    const rootScope =
      cur.videoType === 'shorts'
        ? findShortsCommentsPanel()
        : document.querySelector('#comments') || document;

    if (!rootScope) return [];

    const threads = rootScope.querySelectorAll('ytd-comment-thread-renderer');
    const results = [];
    const seenKeys = new Set();

    const pushParsed = (parsed) => {
      if (!parsed || seenKeys.has(parsed.commentKey)) return;
      seenKeys.add(parsed.commentKey);
      results.push(parsed);
    };

    for (let i = 0; i < threads.length; i++) {
      const thread = threads[i];
      const topEl = thread.querySelector(
        ':scope > ytd-comment-view-model#comment, :scope > ytd-comment-renderer#comment, #comment'
      );
      if (topEl) {
        pushParsed(parseSingleCommentElement(topEl, false));
      }

      const replyContainer = thread.querySelector('ytd-comment-replies-renderer #expander-contents, ytd-comment-replies-renderer #contents');
      if (replyContainer) {
        const replyEls = replyContainer.querySelectorAll(
          'ytd-comment-view-model, ytd-comment-renderer'
        );
        for (let j = 0; j < replyEls.length; j++) {
          pushParsed(parseSingleCommentElement(replyEls[j], true));
        }
      }
    }

    return results;
  }

  function detectCommentPrompts() {
    const prompts = {
      hasRepliesButtons: false,
      repliesButtonsCount: 0,
      hasReadMoreButtons: false
    };
    const scope = findShortsCommentsPanel() || document.querySelector('#comments');
    if (!scope) return prompts;

    const replyBtns = scope.querySelectorAll('ytd-comment-replies-renderer #more-replies button, #more-replies');
    for (let i = 0; i < replyBtns.length; i++) {
      if (isInViewport(replyBtns[i])) {
        prompts.hasRepliesButtons = true;
        prompts.repliesButtonsCount += 1;
      }
    }

    const moreBtns = scope.querySelectorAll('tp-yt-paper-button#more');
    for (let i = 0; i < moreBtns.length; i++) {
      if (isInViewport(moreBtns[i])) {
        prompts.hasReadMoreButtons = true;
        break;
      }
    }

    return prompts;
  }

  return {
    isElementVisible,
    isInViewport,
    detectCurrentVideo,
    extractVideoMetadata,
    extractChapters,
    findTranscriptPanel,
    extractTranscriptFromDom,
    isCommentsSectionInView,
    extractVisibleComments,
    detectCommentPrompts
  };
});
