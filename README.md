# State AI Safety Jobs

A public job board for California and New York state roles enforcing frontier AI safety law (SB 53 and the RAISE Act). Maintained by Secure AI Project.

## How it updates

Nothing here needs to be edited to update the list.

1. Two scheduled tasks screen new postings into the tracker sheet's "All postings" tab, including a candidate-facing "Public summary" (column P).
2. The sheet's "Website feed" tab uses formulas to pull only public fields for Direct and Adjacent rows that are still open. Rows with the "Hide from website" box (column Q) ticked, or whose Why / evidence starts with "Removed", are left out.
3. That tab is published to the web as CSV. `app.js` fetches it on every page load, and also hides roles past their closing date in the visitor's local time.

To hide a role from the site, tick its "Hide from website" box (column Q). Untick it to bring the role back. Changes show within about 5 minutes.

## Files

- `index.html`: the page's markup, styles and security policy.
- `app.js`: loads the published CSV (`FEED_URL` at the top) and draws the role list.
- `analytics.js`: anonymous, cookieless visit and click counts through PostHog.
- `CLAUDE.md`: rules and test steps for anyone editing the site with Claude Code.
- `CNAME`: the custom domain. Don't delete it.
