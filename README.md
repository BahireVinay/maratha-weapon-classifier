# Maratha Warfield Weapon Classifier

Digital heritage preservation and artifact intelligence web app for classifying 15 Maratha-era historical weapon categories using server-side Gemini multimodal intelligence (`@google/genai`).

## Features
- **Gemini Multimodal Classification**: Identifies all 15 Maratha weapon categories (`Barchi`, `Bhala`, `Bichwa`, `Cannon`, `Dand Patta`, `Dhal`, `Firangi`, `Indian Bow`, `Jambia`, `Katyar`, `Khanda`, `Khanjar`, `Musket`, `Talwar`, `Wagh Nakhe`) and flags out-of-distribution inputs as `NON WEAPON`.
- **Feedback & Telemetry**: Records classification timings, confidence distributions, and user `Correct` / `Incorrect` verification in session logs.
- **Project Research Page**: Includes the ICT4SD 2026 research paper viewer and link to the Mendeley Maratha Weaponry Dataset.
- **Mobile-Responsive Experience**: Optimized for phones, tablets, and desktop screens with full-screen entrance animation and looping dhal-and-talwar classifying loader.

## Run Locally
```bash
npm install
npm run dev
```

Set `GEMINI_API_KEY` in your environment (or **Settings > Secrets** in AI Studio) before starting the server.