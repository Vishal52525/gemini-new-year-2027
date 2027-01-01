/**
 * AegisSight — Direct Google Gemini API Client (v1beta REST)
 * Calls generativelanguage.googleapis.com directly from the browser
 * with Multimodal inlineData (Image + Audio) + Structured Function Calling (Tools).
 */

window.GeminiClient = (() => {
  const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
  const EDGE_API_URL = "https://aegissight-api.vishal-edge-2027.workers.dev";

  const EMERGENCY_TOOLS = [
    {
      functionDeclarations: [
        {
          name: "issue_hazard_alert",
          description:
            "Issue an immediate geo-fenced emergency hazard alert and bilingual citizen broadcast.",
          parameters: {
            type: "OBJECT",
            properties: {
              hazard_type: { type: "STRING", description: "Primary detected hazard" },
              radius_meters: { type: "INTEGER", description: "Exclusion radius in meters" },
              evacuation_direction: { type: "STRING", description: "Safe evacuation direction and shelter" },
              broadcast_message_en: { type: "STRING", description: "Clear, urgent English citizen SMS/CAP alert" },
              broadcast_message_local: {
                type: "STRING",
                description: "Same urgent alert translated into the local language detected in the voice/report"
              }
            },
            required: [
              "hazard_type",
              "radius_meters",
              "evacuation_direction",
              "broadcast_message_en",
              "broadcast_message_local"
            ]
          }
        },
        {
          name: "dispatch_rescue_unit",
          description:
            "Dispatch a specialized rescue, medical, hazmat, or aerial unit to a specific incident grid sector.",
          parameters: {
            type: "OBJECT",
            properties: {
              unit_type: { type: "STRING", description: "Type of specialized unit to dispatch" },
              priority: { type: "STRING", description: "P1-CRITICAL, P2-URGENT, or P3-SUPPORT" },
              grid_sector: { type: "STRING", description: "Target sector or drop coordinates" },
              eta_minutes: { type: "INTEGER", description: "Estimated time of arrival in minutes" },
              equipment: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Required mission-specific gear"
              }
            },
            required: ["unit_type", "priority", "grid_sector", "eta_minutes", "equipment"]
          }
        },
        {
          name: "classify_triage_casualties",
          description:
            "Classify estimated victims using START mass-casualty triage categories and list life-saving medical interventions.",
          parameters: {
            type: "OBJECT",
            properties: {
              red_immediate: { type: "INTEGER", description: "Count of Red (Immediate) casualties" },
              yellow_delayed: { type: "INTEGER", description: "Count of Yellow (Delayed) casualties" },
              green_minor: { type: "INTEGER", description: "Count of Green (Minor) casualties" },
              suspected_injuries: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Suspected injuries or vulnerabilities"
              },
              immediate_interventions: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Ordered life-saving field interventions"
              }
            },
            required: [
              "red_immediate",
              "yellow_delayed",
              "green_minor",
              "suspected_injuries",
              "immediate_interventions"
            ]
          }
        },
        {
          name: "log_supply_request",
          description: "Request urgent medical, rescue, or logistical supplies to a designated drop zone.",
          parameters: {
            type: "OBJECT",
            properties: {
              item: { type: "STRING", description: "Supply pack or equipment name" },
              quantity: { type: "INTEGER", description: "Number of units needed" },
              urgency: { type: "STRING", description: "IMMEDIATE or HIGH" },
              drop_zone: { type: "STRING", description: "Designated safe drop or staging zone" }
            },
            required: ["item", "quantity", "urgency", "drop_zone"]
          }
        }
      ]
    }
  ];

  async function listAvailableModels(apiKey) {
    const res = await fetch(`${BASE_URL}/models?key=${encodeURIComponent(apiKey)}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .filter((id) => id.startsWith("gemini"));
  }

  async function runLiveTriage({
    apiKey,
    model,
    imageBase64,
    imageMime = "image/png",
    audioBase64 = null,
    audioMime = "audio/webm",
    transcriptText = "",
    fieldReport = ""
  }) {
    const parts = [
      {
        text: `You are AegisSight, an autonomous multimodal emergency incident commander powered by the Google Gemini API.
Analyze ALL provided multimodal inputs (field image, optional voice distress audio, transcript, and responder telemetry).

YOUR MISSION:
1. Briefly explain your multimodal reasoning (what you visually observe in the image, what you extract from the voice/text, and the tactical severity score 0-100).
2. Invoke ALL FOUR emergency dispatch tools in parallel to produce a complete, actionable response:
   - issue_hazard_alert (include both English and local-language citizen alert)
   - dispatch_rescue_unit (call 1 to 2 times for the highest-priority specialized units)
   - classify_triage_casualties (accurate START triage breakdown + immediate medical interventions)
   - log_supply_request (critical supplies for staging/drone drop)

VOICE TRANSCRIPT / CONTEXT:
${transcriptText || "(See attached audio if present)"}

FIELD TELEMETRY & REPORT:
${fieldReport}

Respond with concise tactical reasoning AND the structured function calls.`
      }
    ];

    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMime,
          data: imageBase64
        }
      });
    }

    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: audioMime,
          data: audioBase64
        }
      });
    }

    const payload = {
      contents: [{ role: "user", parts }],
      tools: EMERGENCY_TOOLS,
      toolConfig: {
        functionCallingConfig: { mode: "AUTO" }
      },
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 2048
      }
    };

    const endpoint = `${BASE_URL}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const t0 = performance.now();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    const latencyMs = Math.round(performance.now() - t0);

    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini API Error (HTTP ${res.status})`);
    }

    const candidate = data?.candidates?.[0];
    const outParts = candidate?.content?.parts || [];

    const textChunks = [];
    const toolCalls = [];

    for (const p of outParts) {
      if (p.text) textChunks.push(p.text);
      if (p.functionCall) {
        toolCalls.push({
          name: p.functionCall.name,
          args: p.functionCall.args || {}
        });
      }
    }

    const reasoning =
      textChunks.join("\n").trim() ||
      `[GEMINI LIVE RESPONSE — ${model}]\nMultimodal fusion complete. Executed ${toolCalls.length} structured emergency dispatch tool calls directly from visual + text/audio evidence.`;

    return {
      model,
      latencyMs,
      reasoning,
      toolCalls,
      usage: data.usageMetadata || null
    };
  }

  async function checkEdgeHealth() {
    const res = await fetch(`${EDGE_API_URL}/health`);
    if (!res.ok) throw new Error(`Edge API HTTP ${res.status}`);
    return res.json();
  }

  async function runEdgeTriage({
    apiKey = "",
    model = "gemini-2.5-flash",
    imageBase64 = null,
    imageMime = "image/png",
    audioBase64 = null,
    audioMime = "audio/webm",
    transcriptText = "",
    fieldReport = "",
    scenarioId = ""
  }) {
    const t0 = performance.now();
    const res = await fetch(`${EDGE_API_URL}/api/triage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: apiKey || undefined,
        model,
        imageBase64: apiKey ? imageBase64 : undefined,
        mimeType: imageMime,
        audioBase64: apiKey ? audioBase64 : undefined,
        audioMime,
        transcript: transcriptText,
        telemetry: fieldReport,
        scenarioId
      })
    });
    const data = await res.json();
    const roundTripMs = Math.round(performance.now() - t0);
    if (!res.ok || !data.ok) {
      throw new Error(data?.error || `Edge API Error (HTTP ${res.status})`);
    }
    return {
      ...data,
      latencyMs: data.latencyMs || roundTripMs,
      roundTripMs
    };
  }

  async function saveIncident(payload) {
    const res = await fetch(`${EDGE_API_URL}/api/incidents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`KV Save HTTP ${res.status}`);
    return res.json();
  }

  async function listIncidents() {
    const res = await fetch(`${EDGE_API_URL}/api/incidents`);
    if (!res.ok) throw new Error(`KV List HTTP ${res.status}`);
    return res.json();
  }

  return {
    EDGE_API_URL,
    checkEdgeHealth,
    runEdgeTriage,
    saveIncident,
    listIncidents,
    listAvailableModels,
    runLiveTriage
  };
})();
