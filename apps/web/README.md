# Spacegram Web

Next.js App Router client workspace. Run with Node.js 20.9 or later:

    npm install
    npm run dev

Open http://localhost:3000.

The prototype supports channel navigation, local message composition, channel creation, saved messages and browser-local persistence. It is not a multi-user messaging service: authentication, backend persistence, server-side authorization, realtime delivery, media, voice/video and federation are not connected. Browser local storage is not encrypted; do not store secrets or sensitive conversations.

The root repository's TDLib and C++ sources are preserved. A verified WebAssembly build and reviewed adapter are required before connecting them to this web app.
