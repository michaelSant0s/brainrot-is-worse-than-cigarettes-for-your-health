// ==UserScript==
// @name         Hide YouTube shorts
// @namespace    https://github.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health
// @version      1.0.0
// @description  Removes every trace of Shorts from YouTube: shelves, tabs, menu entries, filters, search results, playlist entries and the Shorts player itself.
// @description:de  Entfernt alles, was auf YouTube mit Shorts zu tun hat: Regale, Tabs, Menüeinträge, Filter, Suchtreffer, Playlist-Einträge und den Shorts-Player selbst.
// @author       michaelSant0s
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @icon         https://www.youtube.com/favicon.ico
// @homepageURL  https://github.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health
// @supportURL   https://github.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health/issues
// @updateURL    https://raw.githubusercontent.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health/main/hide-youtube-shorts.user.js
// @downloadURL  https://raw.githubusercontent.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health/main/hide-youtube-shorts.user.js
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // Also hide regular videos and channels with "Shorts" in their name.
  // This hits videos about short trousers too. Set to false to keep them.
  const HIDE_MENTIONS = true;

  // Shorts can be up to three minutes long.
  const MAX_SHORT_SECONDS = 180;

  // The script marks elements with this attribute, the CSS below hides them.
  const ATTR = 'data-no-shorts';
  const CACHE_KEY = 'hide-youtube-shorts';
  const CACHE_LIMIT = 3000;

  // A single video, channel, playlist or post.
  const TILES = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-playlist-video-renderer',
    'ytd-playlist-panel-video-renderer',
    'ytd-playlist-renderer',
    'ytd-channel-renderer',
    'ytd-notification-renderer',
    'ytd-backstage-post-thread-renderer',
    'ytd-post-renderer',
    'yt-lockup-view-model',
    'ytm-rich-item-renderer',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
    'ytm-video-card-renderer',
    'ytm-playlist-video-renderer',
    'ytm-playlist-panel-video-renderer',
    'ytm-compact-playlist-renderer',
    'ytm-compact-channel-renderer',
    'ytm-backstage-post-thread-renderer',
  ].join(',');

  // A tile that contains one of these is a Short.
  const MARKERS = [
    'a[href^="/shorts/"]',
    'a[href*="youtube.com/shorts/"]',
    '[overlay-style="SHORTS"]',
    '[data-style="SHORTS"]',
    'ytm-shorts-lockup-view-model',
  ].join(',');

  // These contain nothing but Shorts.
  const SHORTS_ONLY = [
    'ytd-reel-shelf-renderer',
    'ytm-reel-shelf-renderer',
    'ytd-rich-shelf-renderer[is-shorts]',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'ytd-shorts',
  ].join(',');

  // Menu entries, tabs, filters and search suggestions, matched by their text.
  const ENTRIES = [
    'ytd-guide-entry-renderer',
    'yt-tab-shape',
    'yt-chip-cloud-chip-renderer',
    'chip-view-model',
    'ytm-chip-cloud-chip-renderer',
    'ytd-search-filter-renderer',
    'ytd-compact-link-renderer',
    'ytd-menu-service-item-renderer',
    'ytd-menu-navigation-item-renderer',
    'ytm-menu-item',
    'yt-list-item-view-model',
    'ytd-watch-metadata yt-button-view-model',
    'ytm-slim-video-action-bar-renderer button-view-model',
    '.ytSuggestionComponentSuggestion',
    'option',
  ].join(',');

  // Hidden once all their videos are hidden, so no empty heading is left.
  const SECTIONS = [
    'ytd-rich-section-renderer',
    'ytd-shelf-renderer',
    'ytd-item-section-renderer',
    'grid-shelf-view-model',
    'ytm-rich-section-renderer',
    'ytm-item-section-renderer',
    'ytm-shelf-renderer',
  ].join(',');

  // Playlist covers can show a Short.
  const COVERS = [
    'ytd-playlist-header-renderer img',
    'ytm-playlist-header-renderer img',
    'ytm-playlist-header-renderer-v2 img',
    'yt-page-header-view-model img',
    'yt-collection-thumbnail-view-model img',
  ].join(',');

  const DURATIONS = [
    'yt-thumbnail-badge-view-model',
    'ytd-thumbnail-overlay-time-status-renderer',
    'ytm-thumbnail-overlay-time-status-renderer',
    'badge-shape',
  ].join(',');

  // "Shorts", "#shorts", "ytshorts" and so on, but not "#shortsqueeze".
  const MENTION = /(?<![\p{L}\p{N}])(?:(?:yt|youtube)?shorts(?:feed|videos?|viral)?|#short)(?![\p{L}\p{N}])/iu;
  const SHORTS_CHANNEL = /[\p{Ll}\p{N}]Shorts(?![\p{L}\p{N}])/u; // "SomeoneShorts"
  const HASHTAG = /^\/hashtag\/(?:yt|youtube)?shorts?(?:feed|videos?|viral)?(?:[/?]|$)/i;
  const REMIX = /^remix(?:en)?$/i; // The Remix button only creates Shorts.

  // Some languages translate "Shorts". learnLabels() finds missing ones.
  const labels = new Set(['shorts', 'curts', 'kortvideo’s', 'ショート']);

  // CSS hides everything recognisable before it appears on screen.
  const css = `
    [${ATTR}="hide"], ${SHORTS_ONLY},
    yt-tab-shape[tab-title="Shorts"],
    a[href^="/shorts"], a[href*="youtube.com/shorts/"], a[href*="%2Fshorts%2F"] {
      display: none !important;
    }
    [${ATTR}="pending"], [${ATTR}="blank"],
    html[${ATTR}="skipping"] :is(ytd-watch-flexy, ytm-watch, #player),
    img[src*="ytimg.com/vi/"][src*="/oar"] { /* upright playlist covers */
      visibility: hidden !important;
    }
    html[${ATTR}="blocked"] body { display: none !important; }

    :is(${TILES}):has(${MARKERS}),
    :is(ytd-rich-section-renderer, ytm-rich-section-renderer):has(ytd-rich-shelf-renderer[is-shorts], ytm-shorts-lockup-view-model),
    grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
    ytd-mini-guide-entry-renderer:has(a[href^="/shorts"]),
    ytd-guide-entry-renderer:has(a[title="Shorts"]),
    ytm-pivot-bar-item-renderer:has(.pivot-shorts),
    ytd-search-filter-renderer:has(a[href*="sp=EgIQCQ"]), /* the Shorts filter */
    .ytp-ce-element:has(a[href*="/shorts/"]) {
      display: none !important;
    }
  `;

  function addStyles() {
    // The script can start before <html> exists.
    if (!document.documentElement) {
      new MutationObserver((_, observer) => {
        if (!document.documentElement) return;
        observer.disconnect();
        addStyles();
      }).observe(document, { childList: true });
      return;
    }
    const style = document.createElement('style');
    style.textContent = css;
    (document.head ?? document.documentElement).append(style);
  }

  // Playlists show Shorts as regular videos. Their thumbnail gives them away:
  // oar2.jpg is upright for a Short and landscape for everything else.
  const shorts = new Set(readCache());
  const regular = new Set();
  const asking = new Set();

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY)) ?? [];
    } catch {
      return [];
    }
  }

  function remember(id) {
    shorts.add(id);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify([...shorts].slice(-CACHE_LIMIT)));
    } catch {
      // Storage is full or blocked. It works without the cache too.
    }
  }

  function thumbnailState(id) {
    if (shorts.has(id)) return 'hide';
    if (regular.has(id)) return null;
    if (!asking.has(id)) {
      asking.add(id);
      const image = new Image();
      const settle = (isShort) => {
        if (isShort) remember(id);
        else regular.add(id);
        asking.delete(id);
        schedule();
      };
      image.onload = () => settle(image.naturalHeight > image.naturalWidth);
      image.onerror = () => settle(false);
      image.src = `https://i.ytimg.com/vi/${id}/oar2.jpg`;
    }
    return 'pending';
  }

  // A Short may play if its link was opened from outside YouTube, for example
  // from a chat. guardPage() forwards such a link from /shorts/ to /watch.
  const openedPath = location.pathname;
  const fromYouTube = document.referrer.startsWith(`${location.origin}/`);
  const forwarded = document.referrer.startsWith(`${location.origin}/shorts/${watchId()}`);
  const inPlaylist = new URLSearchParams(location.search).has('list');
  const openedVideo = (fromYouTube && !forwarded) || inPlaylist ? null : watchId();

  let leaving = false;
  let skipping = null;

  function leave(path) {
    if (leaving) return;
    leaving = true;
    document.documentElement?.setAttribute(ATTR, 'blocked');
    pauseVideos();
    location.replace(path);
  }

  function pauseVideos() {
    for (const video of document.querySelectorAll('video')) video.pause();
  }

  function watchId() {
    return location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
  }

  function guardPage() {
    const path = location.pathname;
    const link = !fromYouTube && path === openedPath && path.match(/^\/shorts\/([\w-]{11})\/?$/);
    // Shorts tab of a channel or hashtag
    const tab = path.match(/^(\/(?:@[^/]+|(?:channel|c|user|hashtag)\/[^/]+))\/shorts\/?$/i);

    if (link) {
      // The regular player has no feed to scroll through.
      leave(`/watch?v=${link[1]}`);
    } else if (/^\/shorts(?:\/|$)/i.test(path) || /^\/source\/[^/]+\/shorts/i.test(path) || HASHTAG.test(path)) {
      leave('/');
    } else if (tab) {
      leave(tab[1]);
    } else {
      guardWatch();
    }
  }

  // YouTube only serves /shorts/<id> for Shorts. Other videos redirect.
  let checkedId = null;
  async function guardWatch() {
    const id = watchId();
    if (id && shorts.has(id)) {
      if (id !== openedVideo) skipVideo(id);
      return;
    }
    if (id === checkedId) return;
    checkedId = id;
    if (!id) return;
    try {
      const response = await fetch(`/shorts/${id}`, { method: 'HEAD', redirect: 'manual' });
      if (response.type !== 'basic' || !response.ok) return;
      remember(id);
      if (watchId() === id && id !== openedVideo) skipVideo(id);
    } catch {
      // Offline. Let the video play.
    }
  }

  // Rewinds a linked Short when it ends, or YouTube would play another video.
  function stopAtEnd() {
    const id = watchId();
    if (id !== openedVideo || !shorts.has(id) || document.querySelector('.ad-showing')) return;
    const player = document.getElementById('movie_player');
    player?.seekTo?.(0, true);
    player?.pauseVideo?.();
  }

  // Plays the next regular video of the playlist. Without one, goes home.
  function skipVideo(id) {
    if (skipping === id) return;
    skipping = id;
    document.documentElement?.setAttribute(ATTR, 'skipping');
    const hasPlaylist = new URLSearchParams(location.search).has('list');
    let deadline = Date.now() + 10000;
    let advanced = false;

    const step = () => {
      if (leaving || skipping !== id) return;
      if (watchId() !== id) {
        skipping = null;
        document.documentElement.removeAttribute(ATTR);
        return;
      }
      if (!hasPlaylist || Date.now() > deadline) {
        leave('/');
        return;
      }
      if (!advanced) {
        pauseVideos();
        // The player needs a few seconds to load its playlist.
        const player = document.getElementById('movie_player');
        const list = player?.getPlaylist?.() ?? [];
        if (list.length) {
          const current = player.getPlaylistIndex();
          const next = list.findIndex((video, index) => index > current && !shorts.has(video));
          if (next === -1) {
            leave('/');
            return;
          }
          advanced = true;
          deadline = Date.now() + 5000;
          player.playVideoAt(next);
        }
      }
      setTimeout(step, 100);
    };
    step();
  }

  const mentionsShorts = (text) => HIDE_MENTIONS && (MENTION.test(text) || SHORTS_CHANNEL.test(text));
  const textOf = (element) => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';

  function mark(element, state) {
    if (!state) element.removeAttribute(ATTR);
    else if (element.getAttribute(ATTR) !== state) element.setAttribute(ATTR, state);
  }

  function learnLabels() {
    const add = (text) => text && labels.add(text.trim().toLowerCase());
    add(document.querySelector('ytd-mini-guide-entry-renderer a[href^="/shorts"]')?.getAttribute('aria-label'));
    add(textOf(document.querySelector('.pivot-shorts')));
    for (const entry of document.querySelectorAll('ytd-guide-entry-renderer')) {
      if (entry.data?.icon?.iconType?.startsWith('TAB_SHORTS')) add(textOf(entry));
    }
    const pages = [window.ytInitialData, ...[...document.querySelectorAll('ytd-browse')].map((page) => page.data)];
    for (const { contents } of pages.filter(Boolean)) {
      const columns = contents?.twoColumnBrowseResultsRenderer ?? contents?.singleColumnBrowseResultsRenderer;
      for (const { tabRenderer: tab } of columns?.tabs ?? []) {
        if (tab?.endpoint?.commandMetadata?.webCommandMetadata?.url?.endsWith('/shorts')) add(tab.title);
      }
    }
  }

  function seconds(tile) {
    for (const badge of tile.querySelectorAll(DURATIONS)) {
      const time = textOf(badge).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
      if (time) return Number(time[1] ?? 0) * 3600 + Number(time[2]) * 60 + Number(time[3]);
    }
    return Infinity; // no duration shown, for example on live streams
  }

  // Checks each text on its own. Joined, a name and the view count next to it
  // would run together, as in "SomeoneShorts387 views".
  function tileMentionsShorts(tile) {
    const texts = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      if (mentionsShorts(texts.currentNode.data)) return true;
    }
    return false;
  }

  function tileState(tile) {
    if (tile.querySelector(MARKERS)) return 'hide';
    if (tileMentionsShorts(tile)) return 'hide';
    if (seconds(tile) > MAX_SHORT_SECONDS) return null;

    const link = tile.querySelector('a[href*="/watch?"]');
    const id = link && new URL(link.href).searchParams.get('v');
    return id ? thumbnailState(id) : null;
  }

  function entryState(entry) {
    const text = textOf(entry);
    const hide = labels.has(text.toLowerCase()) || REMIX.test(text) || mentionsShorts(text);
    return hide ? 'hide' : null;
  }

  function sectionState(section) {
    // YouTube stops loading more videos if its spinner is hidden.
    if (section.querySelector('ytd-continuation-item-renderer, ytm-continuation-item-renderer')) return null;
    const content = [...section.querySelectorAll(`${TILES},${SHORTS_ONLY}`)];
    const empty = content.length && content.every((item) => item.matches(SHORTS_ONLY) || item.closest(`[${ATTR}="hide"]`));
    return empty ? 'hide' : null;
  }

  function clean() {
    guardPage();
    if (leaving) return;
    learnLabels();
    for (const tile of document.querySelectorAll(TILES)) mark(tile, tileState(tile));
    for (const entry of document.querySelectorAll(ENTRIES)) mark(entry, entryState(entry));
    for (const link of document.querySelectorAll('a[href^="/hashtag/"]')) {
      mark(link, HASHTAG.test(link.getAttribute('href')) ? 'hide' : null);
    }
    for (const image of document.querySelectorAll(COVERS)) {
      const id = image.src.match(/ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\//)?.[1];
      mark(image, id && thumbnailState(id) ? 'blank' : null);
    }
    // Last, because it depends on which tiles are hidden.
    for (const section of document.querySelectorAll(SECTIONS)) {
      mark(section, null);
      mark(section, sectionState(section));
    }
  }

  // Not requestAnimationFrame: it pauses in background tabs, where a playlist
  // may still be running.
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      clean();
    }, 100);
  }

  addStyles();
  guardPage();
  schedule();
  window.addEventListener('ended', stopAtEnd, true);

  new MutationObserver((mutations) => {
    // Ignore the player, its clock changes constantly.
    if (mutations.some(({ target }) => !(target.parentElement ?? target).closest?.('.html5-video-player'))) schedule();
  }).observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['href', 'src', 'overlay-style', 'is-shorts', 'tab-title'],
  });

  for (const event of ['yt-navigate-start', 'yt-navigate-finish', 'popstate']) {
    window.addEventListener(event, () => {
      guardPage();
      schedule();
    });
  }
})();
