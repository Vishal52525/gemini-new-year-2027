# AegisSight — Autonomous Multimodal Disaster & Emergency Triage Command

> **Built for Google DeepMind & Cerebral Valley — Build the Future with the Gemini API: New Year Virtual Hackathon 2027**  
> **Live Demo (Zero-Setup):** [https://vishal52525.github.io/gemini-new-year-2027/](https://vishal52525.github.io/gemini-new-year-2027/)

![Zero Backend](https://img.shields.io/badge/Architecture-Zero--Backend%20Edge%20Web-0ea5e9)
![Gemini API](https://img.shields.io/badge/Powered%20By-Google%20Gemini%20API%20v1beta-22c55e)
![License](https://img.shields.io/badge/License-MIT-slate)

## The Problem
In the first critical hours after flash floods, earthquakes, or wildfires, emergency dispatchers are overwhelmed by **unstructured multimodal chaos**: blurry citizen photos, panicked multilingual voice recordings, and fragmented sensor readings. Manually fusing these streams into rescue dispatches, START medical triage counts, and bilingual citizen alerts costs precious minutes—and lives.

## The Solution: AegisSight
**AegisSight** is a zero-backend, browser-native multimodal emergency command center powered directly by the **Google Gemini API (`generativelanguage.googleapis.com/v1beta`)**.

In a single multimodal inference pass, AegisSight fuses:
1. **Visual Evidence** (drone/satellite/uploaded field photo via `inlineData` PNG/JPEG)
2. **Voice Distress Audio** (live browser microphone capture via `MediaRecorder` → `inlineData` `audio/webm`, or preloaded multilingual SOS clips)
3. **Field Telemetry & Responder Reports** (structured text)

And uses **Gemini Structured Function Calling (`tools` / `functionDeclarations`)** to autonomously execute four coordinated life-saving actions:
- `issue_hazard_alert` — Geo-fenced exclusion radius + bilingual CAP/SMS citizen emergency broadcast (e.g., English + Hindi / Spanish)
- `dispatch_rescue_unit` — Prioritized dispatch of specialized units (Swift-Water Rescue, HazMat Gas Isolation, Heavy USAR + K9, Aerial Tanker) with ETA and mission-specific gear
- `classify_triage_casualties` — Mass-casualty **START Triage** breakdown (Red / Yellow / Green) + ordered clinical field interventions
- `log_supply_request` — Urgent medical & rescue logistics queued to safe drop zones

## Architecture

```mermaid
flowchart LR
    A[Field Photo / Drone Canvas] --> D[Gemini API v1beta<br/>generateContent]
    B[Live Mic Audio / SOS Clip] --> D
    C[Sensor & Responder Telemetry] --> D
    D --> E[Multimodal Reasoning Trace]
    D --> F[Parallel Function Calls]
    F --> G[issue_hazard_alert]
    F --> H[dispatch_rescue_unit]
    F --> I[classify_triage_casualties]
    F --> J[log_supply_request]
    G & H & I & J --> K[Live Tactical Sector Map<br/>+ START Dashboard<br/>+ ICS-201 JSON Export]
```

## Features
- **1-Click Live Demo Mode:** Experience 3 realistic multimodal disaster scenarios (Monsoon Flash Flood, M6.4 Quake Collapse + Gas Leak, Wildfire WUI School Bus Evacuation) instantly without pasting an API key.
- **Live Gemini API Mode:** Paste any Google AI Studio Gemini API key (stored strictly in `sessionStorage`, sent directly to `generativelanguage.googleapis.com`), auto-discover active models via `GET /v1beta/models`, upload your own photo, record live mic audio, and run real Gemini multimodal tool-calling.
- **Interactive Tactical Sector Map:** Real-time HTML5 Canvas map plotting pulsing hazard radii, animated rescue unit trajectories, triage markers, and supply drop zones.
- **ICS-201 Export:** Download the complete structured Incident Action Plan as JSON for downstream CAD / EOC systems.

## Local Quickstart
No build step or `node_modules` required (< 60 KB total footprint):

```bash
git clone https://github.com/Vishal52525/gemini-new-year-2027.git
cd gemini-new-year-2027
python3 -m http.server 8080
# Open http://localhost:8080
```

## License
MIT License — see [LICENSE](./LICENSE).
