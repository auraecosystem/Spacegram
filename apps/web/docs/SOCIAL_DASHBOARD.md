# Social dashboard

The authenticated Spacegram web application exposes the feed-first social surface at `/social`. The existing workspace and real-time channel messaging remain at `/`.

## Included in this UI slice

- Responsive feed layout using the supplied charcoal, lime and purple design direction.
- Search, story rail, feed tabs, profile and discovery panels, trending topics.
- Interactive composer, likes, bookmarks, follows, light/dark mode and feedback toasts.
- The new route is linked from the authenticated workspace sidebar.

## Backend boundary

The current Spacegram API provides authenticated identity, workspaces, channels and real-time channel messaging, but does not yet expose social-post, follow, bookmark, story, moderation or media endpoints. The feed currently uses sample data and in-memory interactions. Do not treat those interactions as durable account actions.

## Next milestones

1. Define and implement social API contracts and database migrations.
2. Enforce authenticated post visibility, follow authorization and moderation server-side.
3. Add media uploads using signed object-storage URLs and content scanning.
4. Add cursor pagination, notifications, accessibility coverage and automated UI tests.
