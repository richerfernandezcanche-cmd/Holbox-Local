# Holbox - PRD

## Overview
Bilingual (ES/EN) mobile app (Expo + FastAPI + MongoDB) listing tourism services in Holbox Island, Mexico. Tourists browse without login and contact businesses directly via WhatsApp / Instagram / Facebook / Google Maps. Admin can manage all listings through a protected panel with image upload from gallery.

## Stack
- Frontend: Expo SDK 54, expo-router (file-based), TypeScript, @expo/vector-icons (Ionicons), expo-image-picker, expo-secure-store, axios
- Backend: FastAPI, Motor (MongoDB), bcrypt, PyJWT
- Storage: MongoDB (`holbox_app`)

## Features
- Home: banner, featured carousel, 8 category buttons (Taxis, Tours, Restaurants, Hotels, Shops & Services, Professional Services, Beauty & Spa, Explore Nearby)
- Category lists with WhatsApp/Instagram/Facebook/Maps actions (Taxis = WhatsApp only)
- Explore Nearby: 4 zones (Chiquilá, Solferino, San Ángel, Kantunilkín) → filtered list
- Bilingual ES/EN with toggle in header (persisted)
- Featured flag (boolean) + manual order, badge & glow border on featured cards
- Admin: JWT auth, full CRUD, image picker from gallery (base64 data URI), featured + order toggle

## Data model: businesses
`id, name, description, category, image, whatsapp, instagram, facebook, maps, zone, type, price, featured, order, created_at`

Categories: taxis | tours | restaurants | hotels | shops | professional | beauty
Zones: holbox | chiquila | solferino | san_angel | kantunilkin

## Seeded
- Admin: `admin@holbox.app` / `Holbox2026!`
- 30 realistic Holbox businesses across all categories

## Smart enhancement
"Featured" tier converts the homepage carousel into ad inventory — businesses pay to appear there with a glowing turquoise badge, generating direct revenue beyond the directory itself.
