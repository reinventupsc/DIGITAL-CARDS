# Digital Cards

An original, mobile-first digital surprise and greeting-page builder. Inspired by the general workflow of choosing a design, personalising it, and sharing a private page — with original UI, code, and artwork.

## Features

- Searchable, filterable template gallery
- Live editor for recipient, message, date, photos, theme, and reveal text
- Shareable page routes with browser-local persistence
- QR-code and WhatsApp share actions
- Downloadable standalone HTML export
- Optional Supabase persistence adapter and database schema
- Responsive layout for phones, tablets, and desktop

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Persistence and sharing

By default, pages are saved in the current browser's local storage. This is useful for local prototyping, but it does **not** sync created pages across devices or visitors. To enable hosted sharing, configure the Supabase project described in `.env.example` and apply `supabase/schema.sql`. Do not expose service-role keys in the browser.

## Deployment

The app is a Vite SPA and can be deployed to any static host. Configure SPA fallback/rewrite so deep links such as `/p/:id` serve `index.html`.

## Project status

The public landing page of Meow Webpages was used only as a high-level product reference. This repository contains an independent implementation with original copy, interface, templates, and visual assets. It does not contain Meow Webpages' source code, private APIs, proprietary artwork, or music.
