# Spacegram

**One universe. Every conversation.**

Spacegram is an experimental communication platform combining private messaging, community spaces and open social conversations. It brings Telegram-inspired messaging, Discord-inspired communities and Mastodon-inspired public social networking into one coherent product with its own identity.

## Product pillars

- **Messaging:** direct and group conversations, channels, threads, reactions and media.
- **Communities:** spaces, rooms, roles, permissions, moderation and events.
- **Open social:** profiles, follows, public timelines, hashtags and a future federation layer.
- **Intelligence:** optional AI assistance, translation, summaries, bots and automation.
- **Interoperability:** documented APIs, webhooks, SDKs and open protocols.

## Repository structure

    Spacegram/
    ├── apps/web/       # Next.js web application
    ├── docs/           # Existing product and build documentation
    ├── helpers/        # Existing browser worker support
    ├── src/            # Existing TDLib browser client source
    ├── td/             # Existing TDLib API/web sources
    └── CMakeLists.txt  # Existing native example build

## Run the web application

    cd apps/web
    npm install
    npm run dev

Open http://localhost:3000.

The web client currently supports responsive channel navigation, local message composition, local channel creation, saved messages and browser-local persistence. It is an offline-first prototype. It does not yet provide shared accounts, server persistence, real-time delivery, media uploads, end-to-end encryption or federation.

## Existing TDLib foundation

The repository's TDLib-related C++ and browser-worker sources are preserved. The Next.js application is isolated under apps/web to avoid disrupting those sources. A supported WebAssembly build and a reviewed adapter are required before the web client can use TDLib. Existing TDLib source files alone do not establish a working Telegram network connection.

## Architecture and security

See docs/Build.md for the existing product brief. The web workspace includes architecture, roadmap and security notes under apps/web/docs/.

Privacy boundaries must be explicit. Never claim end-to-end encryption, decentralization, federation or production security until the corresponding implementation is complete and independently reviewed.

## Status

Experimental. The web application is a local prototype, not a production hosted messaging service.
