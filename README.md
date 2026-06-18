# Diet Coach

AI-powered nutrition app that tracks diet progress, scans food products, and coaches you through personalized meal plans — built from the [HTML prototype](prototype/nutrition_app_prototype.html).

## Features

- **Home** — daily calories, macros, meal list (long-press to remove), weekly trend, AI tips
- **Log a meal** — manual entry form from Home
- **AI Coach** — OpenAI chat that respects allergies/preferences and can update your meal list
- **Scanner** — barcode scan via camera + [Open Food Facts](https://world.openfoodfacts.org/) API
- **Profile** — weight trend chart, edit goals/allergies in Settings
- **Profile** — weight goals, diet plan, streak, preferences

## Stack

| Layer | Tech |
|-------|------|
| Mobile | Expo / React Native (TypeScript) |
| API | Express + Prisma |
| Database | PostgreSQL |
| AI | OpenAI (`gpt-4o-mini`) |
| Products | Open Food Facts |

## Quick start

### 1. Database

```bash
docker compose up -d
```

### 2. API

```bash
cd api
cp .env.example .env
# Add your OPENAI_API_KEY to .env
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

API runs at `http://localhost:3001`.

### 3. Mobile

```bash
cd mobile
cp .env.example .env
npm install
npx expo install expo-camera react-native-svg @expo/vector-icons
npm start
```

For a physical device, set `EXPO_PUBLIC_API_URL` to your machine's LAN IP (e.g. `http://192.168.1.10:3001`).

## Project structure

```
diet-coach/
├── api/                 # Express backend
├── mobile/              # Expo React Native app
├── prototype/           # Original HTML mockup
└── docker-compose.yml   # PostgreSQL
```

## AI Coach meal updates

Ask things like:
- "Suggest a high-protein dinner and update my meals"
- "Swap my snack for something gluten-free"
- "Change my plan to Mediterranean with more fish"

The coach uses OpenAI function calling to update meals and diet plan in PostgreSQL.

## Demo user

Seeded as **Youssef** with sample meals, scans, and a 2000 kcal / high-protein profile.
