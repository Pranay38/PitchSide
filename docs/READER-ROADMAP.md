# Football desk and reader tools

## Reddit research

In Newsroom → Topic radar open one of the 11 subreddit links. Copy the full discussion permalink containing /r/community/comments/id/ and give the question your own working title. Short share redirects need to be opened in Reddit first. Import multiple links to compare communities. Two shared keywords suggest a possible overlap. Check each suggestion before saving a brief. Unsaved imports last until the panel closes. Saved briefs keep links and research prompts. Verify claims independently.

Topic radar checks the combined hot and new listings on opening, then every 15 minutes while visible. There is no paid data service, scheduled worker or AI model. It does not run with the newsroom closed. Manual refresh and pause are also available. An upstream limit pauses requests for the cooldown period.

Only enable after [Reddit approves the intended use](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy) and confirms free eligibility. Disclose the publication and any commercial plans. Decline any paid offer. Configure the approved application-only OAuth client as server environment variables REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET, plus REDDIT_USER_AGENT in Reddit’s required format (web:app-id:version (by /u/account)). Redeploy after configuration. REDDIT_ACCESS_TOKEN is still supported for an approved short-lived read token if no client pair is present. Never use NEXT_PUBLIC_ for these settings.

The private endpoint reads public post titles, links, timestamps and engagement metadata. No comment text or usernames are requested for display. Listings stay in memory and are replaced on refresh. Check the source before saving a brief and use your own headline. Remove content and links from saved briefs if a source is deleted. Do not infer reader sentiment from the vote ratio.

## Readers

- /daily rotates at midnight UTC. One attempt per browser and day. Streaks count consecutive days played and live in local storage.
- /blind hides both names until the pick. Sharing a pair link hides the result. The downloadable card reveals it.
- /rabbit-holes lists topics with two or more published articles. Follow a shared tag under an article to switch paths.

## Growth and newsletter

Newsroom → Performance accepts manually entered Instagram insights. Use the same observation window across posts. Reuse a consistent hook label to group posts. Views are the denominator, including repeat views.

Newsletter → The Weekly Whistle pairs two published articles with an opening note. Stars indicate matching editorial categories. Load the issue into the composer or copy the HTML. Save a local copy before leaving the tab. Verify the recipient group and links before sending. No send occurs during assembly.
