---
name: verify
description: Prove a Price Match Helper change works by running the unit tests and driving the app in a real browser at phone size with canned data. Use before committing, before opening or updating a PR, and whenever asked whether something works.
---

# Verify Price Match Helper

1. **Both checks.** They are independent, so run them at the same time:

   ```bash
   npm test & T=$!; node .claude/skills/verify/check-ui.cjs <screenshot-dir> & U=$!
   wait $T && wait $U && echo VERIFY PASS
   ```

   The browser check starts its own server with `MOCK_API=1`, so it makes no API calls and costs nothing. At 390px and 320px wide it enters a PIN, identifies a photo, confirms, compares, opens the counter screen, saves to the list, reloads, and searches by typing. It checks the price maths ($12.25 on the canned data) and fails on page errors, console errors and sideways scrolling.

2. **Look at the screenshots** for anything visible you changed. The script can't tell whether a screen looks right.

3. **Check your own change.** If the script doesn't touch what you changed, drive that flow with Playwright too (`require("playwright")` is preinstalled in cloud sessions).

## Rules

- If you change an icon or the manifest, bump `CACHE_NAME` in `sw.js`, or phones that already have the app keep the old one. The page itself is always fetched fresh when online.
- If you change the canned data in `lib/mock.js` or the match rules in `lib/policy.js`, work out the new expected price by hand before you change the number in the check.

## What this doesn't cover

Canned data says nothing about live lookups: whether Claude identifies a real photo, or finds real prices. If you change a prompt, model, schema or search setting, say that live lookups are **not tested**. A live test needs an API key and costs money, so ask first.

## Report

Give the commands you ran, what they showed, a screenshot for visible changes, and anything you could not check. Never say "done" for something you didn't run.
