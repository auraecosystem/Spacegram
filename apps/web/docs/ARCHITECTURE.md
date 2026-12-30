# Spacegram architecture

The web app is isolated under apps/web. The root repository retains its TDLib-related browser and C++ sources; those sources are not yet wired into the Next.js app. The prototype currently stores messages, channels and saved-message IDs in browser local storage.

## Target modular architecture

    Web/PWA -> API Gateway -> Identity, Messaging, Community, Social/Federation, Media
    Messaging -> PostgreSQL and Realtime Gateway -> Redis presence
    Messaging -> Event Bus -> Notifications
    Media -> Object Storage
    Optional LMLM adapter -> API Gateway

Start with a modular monolith. Extract services only when measured scale or operational isolation justifies it.

## Message lifecycle

    Client -> API: message + idempotency key
    API -> Authorization: membership and permission check
    API -> PostgreSQL: persist message
    API -> Realtime: publish message-created event
    Realtime -> subscribers: deliver event
    API -> Client: acknowledge persisted message

Persist before acknowledging success. Use idempotency keys and message-ID deduplication.

## TDLib integration

Before connecting the existing TDLib code, produce a pinned reproducible WebAssembly artifact, define a typed adapter for authorization state and updates, isolate per-account storage, and test worker lifecycle, fatal errors, logout and offline recovery. Existing TDLib sources alone do not establish a working network connection.
