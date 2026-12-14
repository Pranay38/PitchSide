# The Touchline Dribble: system design

Measured on 14 December 2026 against production (read-only queries, sequential requests). Laptop load average during runs: 3.5–4.4, so laptop-side timings carry some noise.

## 1. What the system does

```mermaid
flowchart LR
  R[Instagram reel] --> W[Write post + tactics boards]
  W --> A[Admin editor] --> API[/api/posts on Vercel functions/]
  API --> DB[(MongoDB Atlas, Mumbai)]
  DB --> P[Post pages + league pages]
  DB --> C1[Sunday digest cron]
  DB --> C2[Welcome emails cron]
  C1 --> RS[Resend] --> S[Subscribers]
  C2 --> RS
  P --> FD[football-data.org, cached 15 min]
```

| Requirement | Target |
|---|---|
| Readers | Mostly India; small today (55 Instagram followers, 9 subscribers), plan for ~10k visits a month |
| Writes | About 2 posts a week, one editor |
| Page load (time to first byte) | Under 1 s for readers |
| Admin post list | Under 2 s, always current, never a stale copy |
| Drafts | Never visible to the public without a preview token |
| Durability | A post body must never be overwritten by an empty or stale copy |
| Newsletter | Sends every Sunday a new post exists; failures are visible, not silent |

This is a read-heavy, low-write, single-editor system. Throughput is not the problem. The cost of each request is: how many bytes it moves and how far they travel.

## 2. Measured numbers

| Measure | Value |
|---|---|
| Posts | 45 documents, 6.1 MB in total |
| Of which inline images | 3.74 MB of base64 covers + 1.9 MB of base64 images inside article bodies = **5.64 MB (92%)** |
| Largest post document | 835 KB (median 60 KB) |
| Stories | 2 documents, 0.38 MB, 0.35 MB of it a cover image |
| Database location | AWS ap-south-1 (Mumbai) |
| Server function location | **iad1 (Washington DC)**, the Vercel default |
| Database ping from a laptop in India | 11–81 ms |
| Full post list query (laptop) | 9,812 ms |
| Summary list query, images replaced by references (laptop) | 63 ms (about 156× less) |
| Full post list on the live site before PR #8 | HTTP 500 after 92 s |

Live endpoints, five sequential requests each, before and after moving functions to Mumbai (PR #10). Laptop load average 3.5–4.4 before, 4.0–5.1 after.

| Endpoint | iad1 median (max) | bom1 median (max) | Change |
|---|---|---|---|
| `/api/posts?summary=1` | 0.70 s (3.48 s) | 0.42 s (1.54 s) | 40% faster |
| `/api/settings` | 10.34 s (12.59 s) | 8.85 s (9.78 s) | 14% faster; still the slowest by far |
| `/api/posts?id=…` (one full post) | 1.71 s (2.12 s) | 0.36 s (1.03 s) | 79% faster |
| `/` (pre-rendered) | 0.57 s (0.63 s) | 0.24 s (0.29 s) | 58% faster |
| `/premier-league` | 1.04 s (1.54 s) | 0.26 s (0.29 s) | 75% faster |

Two numbers rule designs out:
- **92% of the bytes are images stored inside documents.** Any query that touches a post body or cover carries them. Base64 is also about 33% larger than the image file.
- **Every database round trip crosses from Washington to Mumbai and back.** A query that takes 63 ms from India costs seconds through the site, and pages that make several queries multiply it.

## 3. Design decisions: current vs proposed

| Area | Current design | Proposed design | Status |
|---|---|---|---|
| Function region | iad1, far from the database | bom1 (Mumbai), next to the database and the readers | **Done**, PR #10; 14–79% faster on every endpoint measured |
| Admin post list | Every post with full body and images; silent fallback to a localStorage copy | Summary list with drafts for admins; full post fetched when opened | **Done**, PR #8 |
| Draft privacy | `/post/[slug]` served any draft to anyone | 404 unless `?preview=` matches the post's token; previews `noindex` | **Done**, PR #9; live check: draft 404, published 200 |
| Images | Base64 inside MongoDB documents | Upload to object storage (Vercel Blob or similar); documents store URLs | Proposed |
| Covers in lists | Replaced by short references in an aggregation | Becomes unnecessary once images are URLs | **Done** as a stopgap, PR #6 |
| Editorial blocks on post pages | Converted with `DOMParser`, which doesn't exist on the server; React kept the unconverted server HTML, so charts and boards never showed | Rebuild the article after mount in the browser | Fix in progress |
| Editor block format | Two formats: `[marker]` paragraphs and `<div data-editorial-block>` | One format: the editor converts markers to native blocks on load | Proposed |
| Concurrent edits | Last write wins; autosave can overwrite newer content | Save sends the `updatedAt` it loaded; the API rejects stale saves | Proposed |
| Newsletter | Digest skips silently when there's no new post | Log every skip and failure in `cron_logs`; show the last run in the admin | Proposed |
| `/api/settings` | ~9–10 s, 135 KB, even with functions next to the database | Find what makes it heavy (likely embedded images), split it, cache it | Proposed, needs investigation |

### Why object storage for images

- Images are 92% of the database's post bytes, so the database is mostly an image server.
- The database is the slowest and furthest part of every request today. Images served from a CDN are cached near the reader and never touch the database.
- Base64 inflates every image by a third, and bodies with inline images reach 835 KB, which made the full list unusable.
- Cost of the change: one migration script (decode each `data:image/` value, upload, replace with the URL) and an editor upload change. The `/api/media` route added in PR #5 already shows the decode-and-serve step works.

### Why a region change before anything else

It is one line in `vercel.json`, it is easy to undo, and it affects every request. The database, the editor and the main readers are all in or near Mumbai.

## 4. Invariants

| Invariant | How it's checked |
|---|---|
| A draft or scheduled post is never visible without its preview token | Unit tests in `__tests__/adminPostList.test.ts` (list and single fetch); live check after PR #9: draft 404, demo draft 404, published post 200 |
| Visitors never receive drafts from the list API, even with `drafts=1` | `__tests__/adminPostList.test.ts` |
| The editor never saves a post it hasn't fully loaded | Fetch-on-open in `AdminPage.handleEditPost` (PR #8); no automated test yet |
| A save never overwrites newer content | **Not enforced yet** (see "Concurrent edits") |
| Signed-out visitors are never shown "subscribed" | `__tests__/newsletterStatus.test.ts` |

## 5. Where it breaks

- **Two editors or two tabs** editing the same post: the last autosave wins, and content can be lost. This is the most likely data-loss path left.
- **Database slow or down**: API routes wait for the function timeout. Pages pre-rendered at build time keep working; admin and live data don't.
- **Image growth**: each new post with inline images adds hundreds of KB to every query that reads bodies, until images move out.
- **Resend failure on Sunday**: logged as failed in `cron_logs`, but no one is told.

## 6. What was not done, and why

The usual workflow for this kind of design adds a load test and fault injection. Neither was run here:
- The live site is the only environment with real data, and load-testing production is not worth the risk at this traffic.
- The measured problem is the cost of each request (bytes and distance), not throughput, and sequential timing shows that directly.
- Preview deployments sit behind Vercel's login, so the bom1 change was measured on the live site before and after merging.

## 7. Summary

The Touchline Dribble is a read-heavy blog with one editor. Its slowness came from two measured causes. 92% of post bytes are base64 images stored inside MongoDB documents. And server functions ran in Washington while the database is in Mumbai. Moving list queries to image references cut a 9.8 s query to 63 ms. Loading admin bodies on demand turned a 92 s failing request into a 17.6 KB response. Moving functions to Mumbai cut a single post fetch from 1.71 s to 0.36 s and league pages from 1.04 s to 0.26 s. `/api/settings` is still 8.85 s and is the next thing to fix, then images to object storage and stale-save protection in the editor.

## 8. Reproduce

```bash
# Live endpoint timings (5 sequential requests each)
./bench.sh

# Function region of any response
curl -sI https://www.thetouchlinedribble.in/api/posts?summary=1 | grep -i x-vercel-id
```

Data sizes and query times came from a read-only script that counts documents, sums `data:image/` bytes and times `find()` against a summary aggregation.
