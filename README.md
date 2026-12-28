# Hide YouTube shorts

A userscript that removes Shorts from YouTube, along with everything that points to them.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser.
2. Open [hide-youtube-shorts.user.js](https://raw.githubusercontent.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health/main/hide-youtube-shorts.user.js) and click "Install".
3. Reload YouTube.

In Chrome, Tampermonkey also needs the "Allow User Scripts" switch on its page under `chrome://extensions`.

Tampermonkey checks this repository for updates.

## What it removes

- Shorts shelves on the home page, in subscriptions, search results, history and channels, and next to videos
- the Shorts entry in the sidebar and in the bottom bar of the mobile site
- the Shorts tab on channel and hashtag pages, and the Shorts chips and search filter
- Shorts in playlists, where YouTube lists them as regular videos, and playlist covers that show a Short
- the Remix button, `#shorts` hashtags and links to Shorts in comments and descriptions
- videos, channels and search suggestions with the word "Shorts" in their name

A channel's Shorts tab opens the channel's main page. If a playlist reaches a Short, the next regular video plays.

It works on `www.youtube.com` and `m.youtube.com`. The YouTube apps for phones and TVs cannot run userscripts.

## When someone sends you a Short

A link to a Short from a chat, an email or another website still works. The Short opens in the regular YouTube player, where you cannot scroll to the next one. When it ends, it goes back to the start and stops, so YouTube does not play another video after it.

This only applies to links opened from outside YouTube. Within YouTube, a Short leads to the home page, or to the next regular video if you are in a playlist.

## Videos about short trousers

Hiding everything with "Shorts" in its name also hides some unrelated videos, such as a review of running shorts. To keep them, change this line at the top of the script:

```js
const HIDE_MENTIONS = false;
```

An update from this repository overwrites the change, so turn off updates for the script in Tampermonkey if you edit it.

## How it recognises Shorts

Most Shorts link to `/shorts/` and are hidden with CSS before they appear. Playlists give no such hint, so for videos of up to three minutes the script loads a thumbnail from YouTube's image server and checks whether it is upright. When you open a video, it also asks YouTube once whether that video is a Short.

The script sends nothing to anyone but YouTube. It stores the IDs of Shorts it has recognised in your browser.

If a Short still shows up, please [open an issue](https://github.com/michaelSant0s/brainrot-is-worse-than-cigarettes-for-your-health/issues) with the page address and a screenshot.
