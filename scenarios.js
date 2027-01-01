/**
 * AegisSight — Preloaded Multimodal Emergency Scenarios & Procedural Scene Renderer
 * Generates high-contrast optical/thermal visual evidence on HTML5 Canvas
 * so the app has zero external asset dependencies and instant load times.
 */

window.AEGIS_SCENARIOS = {
  flood: {
    id: "flood",
    title: "Monsoon Flash Flood — Sector 4B",
    meta: "DRONE-04 • OPTICAL + THERMAL • 26.8467°N, 80.9462°E",
    severity: 92,
    localLangLabel: "HINDI (CAP / CELL BROADCAST)",
    transcript:
      "\"Hello! Sector 4B bridge toot gaya hai! Paani 2nd floor tak aa gaya — chhat par 9 log phanse hain, do bacche aur ek elderly patient insulin par hain. Pass mein electric pole gir ke spark kar raha hai!\"",
    fieldReport:
      "INCIDENT: Flash flood surge (+2.8m in 35 min) after embankment breach at Sector 4B arterial intersection.\nSENSORS: River gauge 114.6m (Danger +1.9m) | Grid substation feeder #12 fault (live arc detected).\nCALLER: Citizen SOS audio (Hindi/English) + Drone-04 aerial frame attached. Requesting swift-water rescue, medical evacuation, and power isolation.",
    boxes: [
      { x: 0.14, y: 0.30, w: 0.28, h: 0.22, label: "9 SURVIVORS ON ROOFTOP (2 CHILDREN)", color: "#f59e0b" },
      { x: 0.62, y: 0.44, w: 0.24, h: 0.26, label: "LIVE 11KV ARC / ELECTROCUTION RISK", color: "#ef4444" },
      { x: 0.38, y: 0.68, w: 0.30, h: 0.20, label: "WASHED-OUT BRIDGE — IMPASSABLE", color: "#38bdf8" }
    ],
    demoReasoning: `[VISION FUSION — DRONE-04]
• Detected 9 thermal human signatures stranded on flat concrete roof (Grid 4B-NW). Rising floodwater at 2nd-story lintel (~2.8m depth).
• High-luminance electrical arc confirmed near leaning 11kV transformer pole (Grid 4B-E); energized water radius estimated at 60–85m.
• Arterial bridge deck severed — standard wheeled ambulances blocked from south approach.

[AUDIO FUSION — SOS VOICE CLIP (HINDI/ENGLISH)]
• Extracted critical medical vulnerability: 1 elderly insulin-dependent patient + 2 children exhibiting panic/cold exposure.
• Cross-confirmed bridge collapse and live electrical hazard from ground witness.

[AUTONOMOUS DISPATCH PLAN — GEMINI TOOL ORCHESTRATION]
1. Isolate 11kV Feeder #12 immediately and issue 120m energized-water exclusion alert in English + Hindi.
2. Dispatch Swift-Water Rescue Boat Team (NDRF-SW2) via North Canal approach (ETA 7 min) + Utility Line Cut Crew.
3. Stage ALS Trauma Ambulance at North High Ground (Grid 4B-N) with pediatric hypothermia kit & rapid-acting insulin.
4. Queue drone-delivered medical & life-vest drop to rooftop Drop Zone alpha.`,
    demoToolCalls: [
      {
        name: "issue_hazard_alert",
        args: {
          hazard_type: "Energized Floodwater & Bridge Collapse",
          radius_meters: 120,
          evacuation_direction: "NORTH to High Ground Shelter (Sector 4A)",
          broadcast_message_en:
            "EMERGENCY: Sector 4B bridge collapsed & live power lines down in floodwater. DO NOT enter water within 120m of East Transformer. Move to upper floors or evacuate NORTH to Sector 4A School Shelter.",
          broadcast_message_local:
            "आपातकालीन चेतावनी: सेक्टर 4B पुल टूट गया है और पानी में बिजली का करंट है। पानी में न उतरें। ऊपरी मंजिल पर रहें या उत्तर की ओर सेक्टर 4A स्कूल शेल्टर में जाएं। रेस्क्यू बोट 7 मिनट में पहुंच रही है।"
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "Swift-Water Rescue Boat (NDRF-SW2)",
          priority: "P1-CRITICAL",
          grid_sector: "4B-NW Rooftop",
          eta_minutes: 7,
          equipment: ["Inflatable Zodiac", "Insulated Rescue Poles", "Pediatric PFDs", "Thermal Throw-Bags"]
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "Utility Grid Isolation & ALS Medical Unit",
          priority: "P1-CRITICAL",
          grid_sector: "4B-North Staging",
          eta_minutes: 5,
          equipment: ["11kV Feeder Lockout", "Glucometer + Insulin Cold-Pack", "Hypothermia Blankets"]
        }
      },
      {
        name: "classify_triage_casualties",
        args: {
          red_immediate: 2,
          yellow_delayed: 3,
          green_minor: 4,
          suspected_injuries: [
            "Diabetic hyperglycemia / insulin depletion (1 elderly)",
            "Early immersion hypothermia (2 children)",
            "Acute stress & minor abrasions (6 adults)"
          ],
          immediate_interventions: [
            "De-energize 11kV feeder BEFORE boat enters east perimeter",
            "Evacuate elderly diabetic + 2 children on first boat sortie",
            "Check blood glucose & core temp immediately at North Staging"
          ]
        }
      },
      {
        name: "log_supply_request",
        args: {
          item: "Drone Drop: 9x Life Vests + Thermal Foil + Insulin Pack",
          quantity: 1,
          urgency: "IMMEDIATE",
          drop_zone: "Rooftop Alpha (4B-NW)"
        }
      },
      {
        name: "log_supply_request",
        args: {
          item: "Portable Floodlight Tower + High-Water Unimog Transport",
          quantity: 2,
          urgency: "HIGH",
          drop_zone: "Sector 4B North High Ground"
        }
      }
    ],
    mapEntities: {
      hazards: [{ x: 0.66, y: 0.48, r: 58, label: "11kV ARC ZONE" }, { x: 0.48, y: 0.76, r: 34, label: "BRIDGE OUT" }],
      victims: [{ x: 0.28, y: 0.36, label: "9x ROOFTOP (2 RED)" }],
      units: [
        { fromX: 0.10, fromY: 0.14, toX: 0.28, toY: 0.36, label: "NDRF-SW2 (7m)" },
        { fromX: 0.86, fromY: 0.16, toX: 0.66, toY: 0.42, label: "GRID+ALS (5m)" }
      ],
      drops: [{ x: 0.31, y: 0.28, label: "DRONE DROP A" }]
    },
    drawScene(ctx, w, h) {
      // Stormy monsoon twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      sky.addColorStop(0, "#0b1324");
      sky.addColorStop(1, "#1e293b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Rain streaks
      ctx.strokeStyle = "rgba(148,163,184,0.18)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 90; i++) {
        const rx = (i * 47) % w;
        const ry = (i * 29) % h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 22);
        ctx.stroke();
      }

      // Floodwater surface
      const water = ctx.createLinearGradient(0, h * 0.52, 0, h);
      water.addColorStop(0, "#102a38");
      water.addColorStop(1, "#071520");
      ctx.fillStyle = water;
      ctx.fillRect(0, h * 0.52, w, h * 0.48);

      // Water ripples
      ctx.strokeStyle = "rgba(56,189,248,0.18)";
      for (let i = 0; i < 16; i++) {
        const y = h * 0.56 + i * 10;
        ctx.beginPath();
        ctx.moveTo((i * 53) % (w - 140), y);
        ctx.lineTo(((i * 53) % (w - 140)) + 95, y);
        ctx.stroke();
      }

      // Submerged apartment block on left (rooftop survivors)
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(96, 130, 168, 125);
      ctx.fillStyle = "#334155";
      ctx.fillRect(92, 122, 176, 12);
      // Flooded windows
      ctx.fillStyle = "#0f172a";
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillRect(112 + c * 36, 148 + r * 32, 22, 18);
        }
      }

      // Thermal survivor signatures on rooftop
      const peopleX = [115, 132, 148, 162, 176, 192, 206, 220, 238];
      peopleX.forEach((px, idx) => {
        const g = ctx.createRadialGradient(px, 114, 1, px, 114, 10);
        g.addColorStop(0, idx < 2 ? "#fef08a" : "#fb923c");
        g.addColorStop(1, "rgba(251,146,60,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, 114, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff7ed";
        ctx.fillRect(px - 2, 108, 4, 12);
      });

      // Washed-out bridge center-bottom
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(220, 290);
      ctx.lineTo(315, 255);
      ctx.lineTo(330, 275);
      ctx.lineTo(245, 315);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(395, 260);
      ctx.lineTo(500, 295);
      ctx.lineTo(485, 318);
      ctx.lineTo(380, 278);
      ctx.closePath();
      ctx.fill();

      // Leaning 11kV power pole + electrical arc on right
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(485, 255);
      ctx.lineTo(445, 145);
      ctx.stroke();

      // Electric arc glow
      const arc = ctx.createRadialGradient(468, 212, 3, 468, 212, 48);
      arc.addColorStop(0, "#ffffff");
      arc.addColorStop(0.25, "#38bdf8");
      arc.addColorStop(0.6, "rgba(239,68,68,0.45)");
      arc.addColorStop(1, "rgba(239,68,68,0)");
      ctx.fillStyle = arc;
      ctx.beginPath();
      ctx.arc(468, 212, 48, 0, Math.PI * 2);
      ctx.fill();

      // Lightning zig-zag
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(452, 165);
      ctx.lineTo(466, 185);
      ctx.lineTo(458, 198);
      ctx.lineTo(474, 215);
      ctx.stroke();
    }
  },

  quake: {
    id: "quake",
    title: "M6.4 Quake Collapse + Gas Leak",
    meta: "USAR-CAM-02 • STRUCTURAL + GAS SPECTROMETER • GRID 7C",
    severity: 95,
    localLangLabel: "SPANISH (CAP / CELL BROADCAST)",
    transcript:
      "\"¡Ayuda por favor! Edificio Residencial Sol se colapsó en el primer piso. Escuchamos tres personas gritando abajo del concreto y huele muy fuerte a gas natural!\"",
    fieldReport:
      "INCIDENT: M6.4 shallow earthquake (depth 9km). Soft-story pancake collapse of 4-story apartment (Residencial Sol, Grid 7C).\nSENSORS: Portable LEL gas meter reading 38% LEL methane (explosive threshold approaching) | Acoustic seismic sensor detects 3 rhythmic knocks in Void B.\nNEED: USAR Heavy Shoring + K9 + HazMat Gas Shutoff + Crush-Syndrome Trauma Prep.",
    boxes: [
      { x: 0.12, y: 0.42, w: 0.36, h: 0.32, label: "VOID B: 3 ACOUSTIC/THERMAL SIGNATURES", color: "#f59e0b" },
      { x: 0.56, y: 0.48, w: 0.28, h: 0.28, label: "METHANE PLUME 38% LEL — IGNITION RISK", color: "#ef4444" },
      { x: 0.22, y: 0.14, w: 0.42, h: 0.24, label: "UNSTABLE SHEAR WALL (AFTERSHOCK HAZARD)", color: "#38bdf8" }
    ],
    demoReasoning: `[VISION + SPECTROMETER FUSION — USAR-CAM-02]
• Identified soft-story pancake collapse with ~1.1m survivable void on lower-left concrete slab (Void B).
• Upper shear wall exhibits 14° tilt and diagonal X-cracking — high risk of secondary collapse during M4+ aftershocks.
• Methane gas plume confirmed at 38% LEL on east ruptured riser; sparks/flares/non-intrinsically-safe saws strictly prohibited.

[AUDIO FUSION — WITNESS VOICE (SPANISH)]
• Witness confirms 3 audible trapped voices under first-floor slab and strong mercaptan odor.

[AUTONOMOUS DISPATCH PLAN — GEMINI TOOL ORCHESTRATION]
1. Issue 200m No-Ignition & Gas Evacuation Alert (English + Spanish).
2. Dispatch HazMat Gas Shutoff Team (P1, ETA 4 min) BEFORE heavy cutting tools enter hot zone.
3. Dispatch Heavy USAR Shoring + Acoustic/K9 Search Squad (ETA 8 min) with hydraulic spreaders & crush-syndrome IV sodium bicarbonate.`,
    demoToolCalls: [
      {
        name: "issue_hazard_alert",
        args: {
          hazard_type: "Natural Gas Main Rupture (38% LEL) & Unstable Collapse",
          radius_meters: 200,
          evacuation_direction: "UPWIND WEST to Plaza Central Assembly",
          broadcast_message_en:
            "CRITICAL HAZMAT ALERT: Major gas leak & unstable collapsed building at Grid 7C. Extinguish all flames, do NOT start vehicles or use lighters within 200m. Evacuate UPWIND WEST to Plaza Central.",
          broadcast_message_local:
            "ALERTA CRÍTICA DE GAS: Fuga grave de gas y edificio colapsado en Sector 7C. NO encienda vehículos, fósforos ni aparatos eléctricos en 200m. Evacúe hacia el OESTE (Plaza Central) contra el viento."
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "HazMat Gas Isolation & Ventilation Crew",
          priority: "P1-CRITICAL",
          grid_sector: "7C-East Main Valve",
          eta_minutes: 4,
          equipment: ["Non-Sparking Brass Wrenches", "4-Gas LEL Monitors", "Explosion-Proof Blower"]
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "Heavy USAR Task Force + K9 Search",
          priority: "P1-CRITICAL",
          grid_sector: "7C-Void B",
          eta_minutes: 8,
          equipment: ["Pneumatic Shoring Struts", "Fiber-Optic Snake Cam", "Crush-Syndrome Trauma Kit"]
        }
      },
      {
        name: "classify_triage_casualties",
        args: {
          red_immediate: 3,
          yellow_delayed: 4,
          green_minor: 5,
          suspected_injuries: [
            "Suspected crush syndrome / compartment injury (3 trapped in Void B)",
            "Dust inhalation & lacerations (4 self-extricated)",
            "Acute shock / minor contusions (5 bystanders)"
          ],
          immediate_interventions: [
            "Shut off street gas main & verify <10% LEL before powered extrication",
            "Establish IV normal saline BEFORE lifting heavy slab off trapped limbs",
            "Shore tilted upper wall prior to USAR entry into Void B"
          ]
        }
      },
      {
        name: "log_supply_request",
        args: {
          item: "Pneumatic Lifting Bags + Concrete Shoring Cribbing Set",
          quantity: 2,
          urgency: "IMMEDIATE",
          drop_zone: "Grid 7C West Staging (Upwind)"
        }
      }
    ],
    mapEntities: {
      hazards: [{ x: 0.62, y: 0.52, r: 66, label: "GAS 38% LEL" }],
      victims: [{ x: 0.34, y: 0.50, label: "VOID B (3 RED)" }],
      units: [
        { fromX: 0.85, fromY: 0.22, toX: 0.64, toY: 0.48, label: "HAZMAT (4m)" },
        { fromX: 0.12, fromY: 0.78, toX: 0.34, toY: 0.54, label: "USAR-K9 (8m)" }
      ],
      drops: [{ x: 0.22, y: 0.32, label: "SHORING CACHE" }]
    },
    drawScene(ctx, w, h) {
      // Dusty seismic twilight
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1c1917");
      bg.addColorStop(1, "#0c0a09");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Dust haze
      const haze = ctx.createRadialGradient(w * 0.45, h * 0.55, 20, w * 0.45, h * 0.55, 280);
      haze.addColorStop(0, "rgba(214,211,209,0.22)");
      haze.addColorStop(1, "rgba(28,25,23,0)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);

      // Tilted collapsed concrete structure
      ctx.save();
      ctx.translate(150, 70);
      ctx.rotate(0.11);
      ctx.fillStyle = "#44403c";
      ctx.fillRect(0, 0, 260, 120);
      // Cracks
      ctx.strokeStyle = "#0c0a09";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(40, 10);
      ctx.lineTo(125, 95);
      ctx.moveTo(190, 15);
      ctx.lineTo(110, 108);
      ctx.stroke();
      ctx.restore();

      // Pancake rubble slabs
      ctx.fillStyle = "#57534e";
      ctx.beginPath();
      ctx.moveTo(70, 245);
      ctx.lineTo(360, 205);
      ctx.lineTo(385, 275);
      ctx.lineTo(60, 305);
      ctx.closePath();
      ctx.fill();

      // Void B dark cavity + 3 thermal signatures
      ctx.fillStyle = "#09090b";
      ctx.fillRect(105, 222, 145, 36);
      [135, 175, 215].forEach((px) => {
        const g = ctx.createRadialGradient(px, 240, 2, px, 240, 16);
        g.addColorStop(0, "#fde047");
        g.addColorStop(0.5, "rgba(249,115,22,0.7)");
        g.addColorStop(1, "rgba(249,115,22,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, 240, 16, 0, Math.PI * 2);
        ctx.fill();
      });

      // Methane gas plume (false-color spectrometer overlay)
      const gas = ctx.createRadialGradient(445, 230, 8, 445, 215, 86);
      gas.addColorStop(0, "rgba(239,68,68,0.85)");
      gas.addColorStop(0.5, "rgba(245,158,11,0.45)");
      gas.addColorStop(1, "rgba(239,68,68,0)");
      ctx.fillStyle = gas;
      ctx.beginPath();
      ctx.arc(445, 215, 86, 0, Math.PI * 2);
      ctx.fill();

      // Ruptured yellow gas pipe
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(445, 300);
      ctx.lineTo(445, 232);
      ctx.stroke();
    }
  },

  wildfire: {
    id: "wildfire",
    title: "Wildfire WUI & School Bus Evacuation",
    meta: "SAT-IR + HELI-01 • THERMAL FIREFRONT • RIDGE HWY-9",
    severity: 89,
    localLangLabel: "ENGLISH + SPANISH DUAL-ALERT",
    transcript:
      "\"Dispatch, this is Bus 14 driver on Ridge Highway 9! Fallen burning pine blocked the south lane. I have 22 students on board, heavy smoke inversion, visibility under 15 meters!\"",
    fieldReport:
      "INCIDENT: Fast-moving crown wildfire driven by 52 km/h NE Santa Ana gusts jumping Ridge Highway 9.\nTELEMETRY: Firefront rate of spread 1.8 km/h | Ambient PM2.5 > 480 µg/m³ | School Bus 14 (22 students + driver) trapped between fallen timber and advancing ember line.\nNEED: Aerial retardant drop on NE ridge, chainsaw/dozer corridor clearing, and smoke-inhalation triage.",
    boxes: [
      { x: 0.50, y: 0.22, w: 0.42, h: 0.42, label: "CROWN FIREFRONT (52 KM/H NE WIND)", color: "#ef4444" },
      { x: 0.14, y: 0.56, w: 0.28, h: 0.22, label: "SCHOOL BUS 14 — 23 OCCUPANTS", color: "#f59e0b" },
      { x: 0.40, y: 0.66, w: 0.22, h: 0.18, label: "BURNING TIMBER ROADBLOCK", color: "#38bdf8" }
    ],
    demoReasoning: `[VISION + THERMAL FUSION — HELI-01]
• Active crown firefront 340m northeast of Ridge Hwy-9 advancing SW at ~1.8 km/h under 52 km/h gusts.
• School Bus 14 visually verified stationary at Milepost 14.2; south exit blocked by burning pine trunk, north lane currently clear for 9–11 minutes before ember impingement.

[AUDIO FUSION — BUS DRIVER RADIO]
• 22 students + 1 driver aboard; heavy smoke entering cabin (acute pediatric asthma / smoke inhalation risk).

[AUTONOMOUS DISPATCH PLAN — GEMINI TOOL ORCHESTRATION]
1. Direct Bus 14 to reverse/turn NORTH immediately toward Pinecrest Fire Station (clear window ~9 min) while keeping windows sealed & AC on recirculate.
2. Vector Air Tanker-07 for immediate Phos-Chek retardant box drop between NE ridge and Hwy-9 (ETA 4 min).
3. Dispatch Brush Engine + Saw Crew to clear south escape corridor and intercept Bus 14 with pediatric O2 / albuterol.`,
    demoToolCalls: [
      {
        name: "issue_hazard_alert",
        args: {
          hazard_type: "Extreme Wildfire Flame Front & Toxic Smoke",
          radius_meters: 1500,
          evacuation_direction: "NORTHBOUND on Hwy-9 to Pinecrest Fire Station",
          broadcast_message_en:
            "EVACUATE NOW: Crown wildfire crossing Ridge Hwy-9 South. Southbound lane BLOCKED. All vehicles & Bus 14 proceed NORTHBOUND immediately with headlights on & AC on recirculate.",
          broadcast_message_local:
            "EVACUACIÓN INMEDIATA: Incendio forestal cruzando Ridge Hwy-9 Sur. Carril sur BLOQUEADO. Todos los vehículos evacúen hacia el NORTE inmediatamente con luces encendidas y ventanas cerradas."
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "VLAT Air Tanker-07 (Retardant Drop)",
          priority: "P1-CRITICAL",
          grid_sector: "Hwy-9 NE Ridge Buffer",
          eta_minutes: 4,
          equipment: ["Phos-Chek Fire Retardant Line", "IR Spotter Guidance"]
        }
      },
      {
        name: "dispatch_rescue_unit",
        args: {
          unit_type: "Type-3 Brush Engine + Pediatric EMS Escort",
          priority: "P1-CRITICAL",
          grid_sector: "Hwy-9 Milepost 14.2",
          eta_minutes: 6,
          equipment: ["Chainsaw Timber Crew", "Pediatric O2 Nebulizers", "N95 Smoke Masks (30x)"]
        }
      },
      {
        name: "classify_triage_casualties",
        args: {
          red_immediate: 0,
          yellow_delayed: 4,
          green_minor: 19,
          suspected_injuries: [
            "Moderate smoke inhalation / pediatric bronchospasm risk (4 students)",
            "Mild eye/airway irritation & acute anxiety (19 occupants)"
          ],
          immediate_interventions: [
            "Seal bus cabin, switch HVAC to recirculate, distribute damp cloths",
            "Administer humidified O2 & pulse-ox screening at Pinecrest Staging",
            "Maintain aerial retardant flank until bus clears Milepost 11"
          ]
        }
      },
      {
        name: "log_supply_request",
        args: {
          item: "Pediatric O2 Concentrators + N95 Smoke Kits + Bottled Water",
          quantity: 30,
          urgency: "IMMEDIATE",
          drop_zone: "Pinecrest Fire Station (North Staging)"
        }
      }
    ],
    mapEntities: {
      hazards: [{ x: 0.68, y: 0.34, r: 70, label: "FIREFRONT 52km/h" }],
      victims: [{ x: 0.36, y: 0.62, label: "BUS 14 (23 PAX)" }],
      units: [
        { fromX: 0.88, fromY: 0.14, toX: 0.56, toY: 0.42, label: "TANKER-07 (4m)" },
        { fromX: 0.18, fromY: 0.16, toX: 0.36, toY: 0.58, label: "ENGINE+EMS (6m)" }
      ],
      drops: [{ x: 0.22, y: 0.22, label: "PINECREST O2" }]
    },
    drawScene(ctx, w, h) {
      // Smoke-filled orange/crimson sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#2a120a");
      sky.addColorStop(0.55, "#7c2d12");
      sky.addColorStop(1, "#18181b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Ridge silhouette
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.lineTo(180, 175);
      ctx.lineTo(360, 145);
      ctx.lineTo(640, 110);
      ctx.lineTo(640, 360);
      ctx.lineTo(0, 360);
      ctx.closePath();
      ctx.fill();

      // Crown fire glow on right ridge
      const fire = ctx.createRadialGradient(470, 155, 12, 470, 165, 165);
      fire.addColorStop(0, "#fef08a");
      fire.addColorStop(0.35, "#f97316");
      fire.addColorStop(0.7, "rgba(220,38,38,0.65)");
      fire.addColorStop(1, "rgba(220,38,38,0)");
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.arc(470, 165, 165, 0, Math.PI * 2);
      ctx.fill();

      // Embers drifting SW
      ctx.fillStyle = "#fde047";
      for (let i = 0; i < 45; i++) {
        const ex = 220 + ((i * 37) % 400);
        const ey = 60 + ((i * 23) % 210);
        ctx.fillRect(ex, ey, 3, 2);
      }

      // Highway curve
      ctx.fillStyle = "#27272a";
      ctx.beginPath();
      ctx.moveTo(40, 360);
      ctx.lineTo(290, 240);
      ctx.lineTo(440, 250);
      ctx.lineTo(210, 360);
      ctx.closePath();
      ctx.fill();

      // Yellow school bus
      ctx.fillStyle = "#eab308";
      ctx.fillRect(118, 224, 112, 44);
      ctx.fillStyle = "#0f172a";
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(128 + i * 19, 232, 13, 14);
      }
      ctx.fillStyle = "#18181b";
      ctx.beginPath();
      ctx.arc(144, 268, 9, 0, Math.PI * 2);
      ctx.arc(206, 268, 9, 0, Math.PI * 2);
      ctx.fill();

      // Burning fallen pine roadblock
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(265, 285);
      ctx.lineTo(375, 255);
      ctx.stroke();

      const blockFire = ctx.createRadialGradient(320, 268, 4, 320, 268, 34);
      blockFire.addColorStop(0, "#fef08a");
      blockFire.addColorStop(0.5, "rgba(249,115,22,0.8)");
      blockFire.addColorStop(1, "rgba(239,68,68,0)");
      ctx.fillStyle = blockFire;
      ctx.beginPath();
      ctx.arc(320, 268, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
