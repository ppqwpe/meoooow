# INOUT publishing

Static GitHub Pages magazine. No runtime API, database, subscription or scheduled publishing.

## Add a story

1. Copy an existing `posts/YYYY-MM-DD.json` into a NEW date-based JSON file. For multiple posts in one day use `YYYY-MM-DD-short-slug.json`; set `slug` to the filename without extension.
2. Write original text, verify factual claims against primary sources, add source URLs and verification date. Add an image under `assets/images/` and state its license/attribution or label it as an original illustration in `caption`. Set alt text and estimated reading minutes.
3. From the repository root run `node inandout/scripts/build.mjs`. No install is required (Node 18+). All JSON posts are published; keep drafts outside posts. Dates label publication and do not schedule it.
4. Preview locally, check the article and filters on mobile and desktop. Commit the new JSON/assets AND regenerated HTML/data index. Push to the existing main branch, then verify the GitHub Pages deployment and live URLs.

The generator discovers all JSON posts, sorts newest first, creates static article pages, TODAY, archive filters, previous/next links and `data/posts.json`. Existing post JSON remains the source of truth. Do not hand-edit generated HTML.

## Preserved invitation

`invitation.html` retains the original invitation, commands, Alien nickname, Kakao open-chat URL and threaded local comments. Storage keys remain `io-alien-nick`, `io-alien-history-v2`, `io-alien-confirmed-v2`, `io-comments`. Same-origin browser data continues to work. Comments are not shared or realtime; browser data clearing removes them. The invitation share command points to the invitation URL.

The December 2026 film mission is intentionally dated, not automatically rolled forward. Update mission copy in the generator for a new month.

## Artwork

`assets/images/seeing.svg` is an original geometric vector illustration created with Codex for this edition, not a reproduction of a Magritte painting. No museum artwork files are embedded. Museum links identify the factual sources and let readers view original works.

## Archive-first edition

The home page and archive render the same complete catalog. TODAY is now `today.html`. SIGNAL includes original essays from `posts/*.json`; FEED is editorially selected links in `data/curated.json`. Add a record with a unique id, source, Korean title or publisher headline, short independently written description (or blank), source publication date (null if unknown), categories, canonical HTTPS URL, access, collected date and editorial flag. Run the existing build command after editing. Original category graphics are illustrative, not publisher photos. Do not copy subscriber text or unlicensed covers.

## Feed review

- `python inandout/scripts/collect_feed.py --self-test` checks fixture parsing, duplicate handling and canonical links.
- `python inandout/scripts/collect_feed.py` requests the Public Domain Review RSS feed and saves candidate links to `data/feed-review.json` only. This file is not published by the builder.
- Review candidates; merge approved records into `data/curated.json`, then run `node inandout/scripts/build.mjs`.
- No automatic cron, no paid-site scraping, no external full-text or image copying. See `data/SOURCES.md` for source restrictions. Live RSS is not yet integration-tested.
