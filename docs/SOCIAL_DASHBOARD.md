# Social dashboard

The `/social` route adds a feed-first social surface while preserving the existing Spacegram conversation workspace at `/`.

## Included

- Responsive desktop, tablet and mobile layouts using the charcoal, lime and purple visual direction supplied for this task.
- Search, story rail, feed tabs, profile rail, discovery suggestions and trending topics.
- Interactive composer, likes, bookmarks, follows, theme toggle and toast feedback.
- No external media, identity, analytics or messaging services are contacted.

## Integration boundary

This route currently uses illustrative in-memory sample data. It is a frontend interaction slice, not a production social backend. Connect it to server-authoritative identity, feed, moderation and media APIs before treating likes, follows, saves or publishing as durable account actions. Existing Spacegram messaging remains at `/`.

## Next milestones

1. Define shared API contracts for posts, follows, bookmarks, stories and feed ranking.
2. Add authenticated server actions and database persistence.
3. Add media upload with signed object-storage URLs and content scanning.
4. Add moderation/reporting, visibility enforcement, pagination and accessibility tests.
