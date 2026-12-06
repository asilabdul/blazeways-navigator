# Blazeways Navigator

A collaborative map-based safe-route navigation web app featuring interactive Mapbox GL JS routing, weather overlays, emergency guidance, and an in-app chat panel.

![Blazeways Navigator Demo](docs/screenshot-placeholder.png)
<!-- Replace with a screenshot or GIF showing the interactive map and safe-route view -->

## Features
- Interactive map and safe-route visualization powered by **Mapbox GL JS**
- Live weather information panel (`WeatherInfo`), emergency panel (`EmergencyPanel`), and chat panel (`ChatPanel`)
- Client-side onboarding flow storing user preferences and Mapbox token locally
- Responsive UI built with **Tailwind CSS** and **shadcn/ui** (Radix UI primitives)

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Maps & Data:** Mapbox GL JS, Zustand, TanStack React Query, React Router, Recharts, React Hook Form + Zod

## Run Locally
```bash
npm install
npm run dev
```
Open the local Vite URL and enter a public Mapbox access token when prompted (stored locally in `localStorage`).

## What I Built & Learned
- Collaborated on a 6-person team to integrate Mapbox GL JS routing with React state management (`Zustand` + `React Query`).
- Structured modular UI panels (map, safe routes, weather, emergency, chat) using typed React components and Radix primitives.
