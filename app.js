/**
 * AegisSight — Interactive Command Controller
 * Manages Multimodal Canvas Rendering, Mic Audio Capture, 1-Click Live Demo Mode,
 * Live Gemini API Execution, Tactical Map Animation, and ICS-201 Export.
 */

(() => {
  const state = {
    mode: "demo", // "demo" | "live"
    scenarioId: "flood",
    showBoxes: true,
    triageCompleted: false,
    customImage: null, // HTMLImageElement if user uploaded a photo
    customImageMime: "image/png",
    recordedAudioBase64: null,
    recordedAudioMime: "audio/webm",
    mediaRecorder: null,
    audioChunks: [],
    lastResult: null,
    mapPulseFrame: 0,
    mapAnimId: null,
    running: false
  };

  // DOM refs
  const el = {
    btnModeDemo: document.getElementById("btnModeDemo"),
    btnModeLive: document.getElementById("btnModeLive"),
    edgeStatusBadge: document.getElementById("edgeStatusBadge"),
    btnApiConfig: document.getElementById("btnApiConfig"),
    apiKeyStatusLabel: document.getElementById("apiKeyStatusLabel"),
    apiConfigDrawer: document.getElementById("apiConfigDrawer"),
    inputApiKey: document.getElementById("inputApiKey"),
    btnSaveKey: document.getElementById("btnSaveKey"),
    btnClearKey: document.getElementById("btnClearKey"),
    selectModel: document.getElementById("selectModel"),
    inputCustomModel: document.getElementById("inputCustomModel"),
    btnDiscoverModels: document.getElementById("btnDiscoverModels"),
    apiVerifyMsg: document.getElementById("apiVerifyMsg"),
    btnExportPlan: document.getElementById("btnExportPlan"),
    btnRunTriage: document.getElementById("btnRunTriage"),
    scenarioPills: document.querySelectorAll(".scenario-pill"),
    evidenceCanvas: document.getElementById("evidenceCanvas"),
    evidenceMeta: document.getElementById("evidenceMeta"),
    evidenceBadge: document.getElementById("evidenceBadge"),
    scanBeam: document.getElementById("scanBeam"),
    inputImageUpload: document.getElementById("inputImageUpload"),
    btnToggleOverlay: document.getElementById("btnToggleOverlay"),
    btnRecordAudio: document.getElementById("btnRecordAudio"),
    audioStatus: document.getElementById("audioStatus"),
    waveformCanvas: document.getElementById("waveformCanvas"),
    audioTranscriptBox: document.getElementById("audioTranscriptBox"),
    inputFieldReport: document.getElementById("inputFieldReport"),
    tacticalMapCanvas: document.getElementById("tacticalMapCanvas"),
    runLatencyBadge: document.getElementById("runLatencyBadge"),
    streamStatusTag: document.getElementById("streamStatusTag"),
    reasoningStream: document.getElementById("reasoningStream"),
    toolCountBadge: document.getElementById("toolCountBadge"),
    toolCallsList: document.getElementById("toolCallsList"),
    severityPill: document.getElementById("severityPill"),
    kpiSeverity: document.getElementById("kpiSeverity"),
    severityFill: document.getElementById("severityFill"),
    kpiCasualties: document.getElementById("kpiCasualties"),
    kpiCriticalSub: document.getElementById("kpiCriticalSub"),
    kpiUnits: document.getElementById("kpiUnits"),
    kpiEtaSub: document.getElementById("kpiEtaSub"),
    barRed: document.getElementById("barRed"),
    barYellow: document.getElementById("barYellow"),
    barGreen: document.getElementById("barGreen"),
    valRed: document.getElementById("valRed"),
    valYellow: document.getElementById("valYellow"),
    valGreen: document.getElementById("valGreen"),
    triageInterventions: document.getElementById("triageInterventions"),
    broadcastEn: document.getElementById("broadcastEn"),
    broadcastLocalLang: document.getElementById("broadcastLocalLang"),
    broadcastLocal: document.getElementById("broadcastLocal"),
    btnCopyBroadcast: document.getElementById("btnCopyBroadcast"),
    supplyList: document.getElementById("supplyList")
  };

  function getApiKey() {
    return (sessionStorage.getItem("aegissight_gemini_key") || "").trim();
  }

  function getSelectedModel() {
    if (el.selectModel.value === "custom") {
      return (el.inputCustomModel.value || "gemini-2.5-flash").trim();
    }
    return el.selectModel.value;
  }

  function updateApiStatusUI() {
    const key = getApiKey();
    if (key) {
      el.apiKeyStatusLabel.textContent = `API Key: ••••${key.slice(-4)}`;
      el.inputApiKey.value = key;
    } else {
      el.apiKeyStatusLabel.textContent = "API Key: Not Set";
    }
  }

  function setMode(mode) {
    state.mode = mode;
    el.btnModeDemo.classList.toggle("active", mode === "demo");
    el.btnModeLive.classList.toggle("active", mode === "live");
    if (mode === "live" && !getApiKey()) {
      el.apiConfigDrawer.classList.remove("hidden");
      el.apiVerifyMsg.textContent =
        "Paste your Google AI Studio Gemini API key above, then click 'Save & Verify' to run live multimodal inference.";
    }
  }

  function drawEvidenceCanvas() {
    const ctx = el.evidenceCanvas.getContext("2d");
    const w = el.evidenceCanvas.width;
    const h = el.evidenceCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sc = window.AEGIS_SCENARIOS[state.scenarioId];

    if (state.customImage) {
      // Letterbox-cover uploaded image
      const img = state.customImage;
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      sc.drawScene(ctx, w, h);
    }

    // Subtle HUD crosshair & telemetry watermark
    ctx.strokeStyle = "rgba(56,189,248,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, h / 2);
    ctx.lineTo(w / 2 + 14, h / 2);
    ctx.moveTo(w / 2, h / 2 - 14);
    ctx.lineTo(w / 2, h / 2 + 14);
    ctx.stroke();

    // Draw AI bounding boxes if triage completed and overlay is ON
    if (state.triageCompleted && state.showBoxes && !state.customImage) {
      sc.boxes.forEach((b) => {
        const bx = b.x * w;
        const by = b.y * h;
        const bw = b.w * w;
        const bh = b.h * h;

        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = b.color;
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
        const tw = ctx.measureText(b.label).width + 10;
        ctx.fillRect(bx, Math.max(0, by - 18), tw, 17);
        ctx.fillStyle = "#070b12";
        ctx.fillText(b.label, bx + 5, Math.max(12, by - 6));
      });
    }
  }

  function drawWaveform(isLiveMic = false) {
    const ctx = el.waveformCanvas.getContext("2d");
    const w = el.waveformCanvas.width;
    const h = el.waveformCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a101b";
    ctx.fillRect(0, 0, w, h);

    const bars = 64;
    const gap = w / bars;
    for (let i = 0; i < bars; i++) {
      const amp = isLiveMic
        ? 0.25 + Math.random() * 0.7
        : 0.15 + Math.abs(Math.sin(i * 0.42 + (state.scenarioId.length * 1.3))) * 0.72;
      const bh = amp * (h - 10);
      ctx.fillStyle = isLiveMic ? "#ef4444" : "#38bdf8";
      ctx.fillRect(i * gap + 1, (h - bh) / 2, Math.max(2, gap - 2.5), bh);
    }
  }

  function drawTacticalMap(activeToolCount = 0) {
    const ctx = el.tacticalMapCanvas.getContext("2d");
    const w = el.tacticalMapCanvas.width;
    const h = el.tacticalMapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Tactical grid background
    ctx.fillStyle = "#050912";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(56,189,248,0.09)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Sector coordinate labels
    ctx.fillStyle = "rgba(148,163,184,0.35)";
    ctx.font = "10px ui-monospace, Menlo, monospace";
    ctx.fillText("GRID-NW", 10, 16);
    ctx.fillText("GRID-NE", w - 58, 16);
    ctx.fillText("GRID-SW", 10, h - 8);
    ctx.fillText("GRID-SE", w - 58, h - 8);

    const sc = window.AEGIS_SCENARIOS[state.scenarioId];
    const ent = sc.mapEntities;
    const pulse = (Math.sin(state.mapPulseFrame * 0.08) + 1) / 2;

    if (!state.triageCompleted && activeToolCount === 0) {
      ctx.fillStyle = "rgba(148,163,184,0.65)";
      ctx.font = "12px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText("AWAITING GEMINI DISPATCH TELEMETRY — CLICK 'RUN AUTONOMOUS TRIAGE'", w / 2, h / 2);
      ctx.textAlign = "left";
      return;
    }

    // Hazard zones (pulsing red circles)
    ent.hazards.forEach((hz) => {
      const cx = hz.x * w;
      const cy = hz.y * h;
      const r = hz.r + pulse * 8;
      ctx.fillStyle = "rgba(239,68,68,0.16)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(239,68,68,0.8)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#fca5a5";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.fillText(hz.label, cx - 36, cy + 4);
    });

    // Dispatch unit trajectories
    if (activeToolCount >= 2 || state.triageCompleted) {
      ent.units.forEach((u) => {
        const fx = u.fromX * w;
        const fy = u.fromY * h;
        const tx = u.toX * w;
        const ty = u.toY * h;

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated moving unit marker
        const prog = 0.25 + pulse * 0.55;
        const mx = fx + (tx - fx) * prog;
        const my = fy + (ty - fy) * prog;

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#e0f2fe";
        ctx.font = "bold 10px ui-monospace, Menlo, monospace";
        ctx.fillText(u.label, fx - 12, fy - 8);
      });
    }

    // Victim / Triage markers
    ent.victims.forEach((v) => {
      const vx = v.x * w;
      const vy = v.y * h;
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(vx, vy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(vx, vy, 11 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.fillText(v.label, vx + 14, vy + 4);
    });

    // Supply Drop Zones
    if (activeToolCount >= 4 || state.triageCompleted) {
      ent.drops.forEach((d) => {
        const dx = d.x * w;
        const dy = d.y * h;
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(dx - 5, dy - 5, 10, 10);
        ctx.fillStyle = "#86efac";
        ctx.font = "bold 10px ui-monospace, Menlo, monospace";
        ctx.fillText(d.label, dx + 10, dy + 4);
      });
    }
  }

  function startMapLoop() {
    if (state.mapAnimId) cancelAnimationFrame(state.mapAnimId);
    const tick = () => {
      state.mapPulseFrame++;
      drawTacticalMap(state.lastResult?.toolCalls?.length || 0);
      state.mapAnimId = requestAnimationFrame(tick);
    };
    tick();
  }

  function resetOutputs() {
    state.triageCompleted = false;
    state.lastResult = null;
    el.btnExportPlan.disabled = true;
    el.runLatencyBadge.textContent = "IDLE";
    el.runLatencyBadge.className = "tag tag-slate";
    el.streamStatusTag.textContent = "Standby";
    el.reasoningStream.textContent =
      "Click 'Run Autonomous Triage' to fuse visual evidence, voice distress audio, and field telemetry into live Gemini function calls.";
    el.toolCountBadge.textContent = "0 calls";
    el.toolCallsList.innerHTML =
      '<div class="empty-state">No tools executed yet. Ready to invoke <code>dispatch_rescue_unit</code>, <code>classify_triage_casualties</code>, <code>issue_hazard_alert</code>, and <code>log_supply_request</code>.</div>';
    el.severityPill.textContent = "SEV --/100";
    el.severityPill.className = "tag tag-slate";
    el.kpiSeverity.textContent = "--";
    el.severityFill.style.width = "0%";
    el.kpiCasualties.textContent = "--";
    el.kpiCriticalSub.textContent = "Awaiting triage";
    el.kpiUnits.textContent = "0";
    el.kpiEtaSub.textContent = "ETA --";
    el.barRed.style.width = "0%";
    el.barYellow.style.width = "0%";
    el.barGreen.style.width = "0%";
    el.valRed.textContent = "0";
    el.valYellow.textContent = "0";
    el.valGreen.textContent = "0";
    el.triageInterventions.innerHTML = "";
    el.broadcastEn.textContent = "Generated after triage analysis...";
    el.broadcastLocal.textContent = "Generated in local citizen language for immediate cell broadcast...";
    el.supplyList.innerHTML = '<div class="empty-state">Awaiting logistics tool call...</div>';
    el.evidenceBadge.textContent = "READY";
    drawEvidenceCanvas();
  }

  function loadScenario(id) {
    state.scenarioId = id;
    state.customImage = null;
    state.recordedAudioBase64 = null;
    const sc = window.AEGIS_SCENARIOS[id];

    el.scenarioPills.forEach((p) => p.classList.toggle("active", p.dataset.scenario === id));
    el.evidenceMeta.textContent = sc.meta;
    el.audioTranscriptBox.textContent = sc.transcript;
    el.inputFieldReport.value = sc.fieldReport;
    el.broadcastLocalLang.textContent = sc.localLangLabel;
    el.audioStatus.textContent = "Preloaded SOS Clip";

    drawWaveform(false);
    resetOutputs();
  }

  function renderToolCard(call) {
    const cls =
      call.name === "issue_hazard_alert"
        ? "tool-hazard"
        : call.name === "classify_triage_casualties"
        ? "tool-triage"
        : call.name === "log_supply_request"
        ? "tool-supply"
        : "";

    const card = document.createElement("div");
    card.className = `tool-card ${cls}`;
    card.innerHTML = `
      <div class="tool-card-head">
        <span class="tool-name">${escapeHtml(call.name)}()</span>
        <span class="tag tag-green">EXECUTED</span>
      </div>
      <div class="tool-args">${escapeHtml(JSON.stringify(call.args))}</div>
    `;
    return card;
  }

  function applyToolCallsToDashboard(toolCalls, fallbackSeverity) {
    let units = [];
    let supplies = [];
    let triage = null;
    let alertObj = null;

    toolCalls.forEach((c) => {
      if (c.name === "dispatch_rescue_unit") units.push(c.args);
      if (c.name === "log_supply_request") supplies.push(c.args);
      if (c.name === "classify_triage_casualties") triage = c.args;
      if (c.name === "issue_hazard_alert") alertObj = c.args;
    });

    // Severity KPI
    const sev = fallbackSeverity || 90;
    el.severityPill.textContent = `SEV ${sev}/100`;
    el.severityPill.className = sev >= 85 ? "tag tag-red" : "tag tag-amber";
    el.kpiSeverity.textContent = `${sev}/100`;
    el.severityFill.style.width = `${Math.min(100, sev)}%`;

    // Units KPI
    el.kpiUnits.textContent = String(units.length);
    const minEta = units.length ? Math.min(...units.map((u) => Number(u.eta_minutes) || 6)) : "--";
    el.kpiEtaSub.textContent = `Fastest ETA: ${minEta} min`;

    // START Triage
    if (triage) {
      const r = Number(triage.red_immediate) || 0;
      const y = Number(triage.yellow_delayed) || 0;
      const g = Number(triage.green_minor) || 0;
      const total = Math.max(1, r + y + g);

      el.kpiCasualties.textContent = String(r + y + g);
      el.kpiCriticalSub.textContent = `${r} Immediate (Red)`;
      el.valRed.textContent = String(r);
      el.valYellow.textContent = String(y);
      el.valGreen.textContent = String(g);
      el.barRed.style.width = `${(r / total) * 100}%`;
      el.barYellow.style.width = `${(y / total) * 100}%`;
      el.barGreen.style.width = `${(g / total) * 100}%`;

      el.triageInterventions.innerHTML = "";
      (triage.immediate_interventions || []).forEach((step) => {
        const li = document.createElement("li");
        li.textContent = step;
        el.triageInterventions.appendChild(li);
      });
    }

    // Broadcast
    if (alertObj) {
      el.broadcastEn.textContent = alertObj.broadcast_message_en || "";
      el.broadcastLocal.textContent = alertObj.broadcast_message_local || "";
    }

    // Supplies
    if (supplies.length) {
      el.supplyList.innerHTML = "";
      supplies.forEach((s) => {
        const div = document.createElement("div");
        div.className = "supply-item";
        div.innerHTML = `
          <div><strong>${escapeHtml(s.item)}</strong><div class="mono-xs muted">DZ: ${escapeHtml(s.drop_zone || "Staging")}</div></div>
          <span class="tag tag-amber">x${escapeHtml(String(s.quantity || 1))} • ${escapeHtml(s.urgency || "HIGH")}</span>
        `;
        el.supplyList.appendChild(div);
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runAutonomousTriage() {
    if (state.running) return;
    const sc = window.AEGIS_SCENARIOS[state.scenarioId];

    if (state.mode === "live" && !getApiKey()) {
      el.apiConfigDrawer.classList.remove("hidden");
      el.apiVerifyMsg.textContent = "Please enter and save a Gemini API Key first (or switch to 1-Click Live Demo).";
      return;
    }

    state.running = true;
    el.btnRunTriage.disabled = true;
    el.scanBeam.classList.remove("hidden");
    el.evidenceBadge.textContent = state.mode === "live" ? "GEMINI VISION SCANNING..." : "DEMO SCANNING...";
    el.runLatencyBadge.textContent = "RUNNING";
    el.runLatencyBadge.className = "tag tag-cyan";
    el.streamStatusTag.textContent = state.mode === "live" ? `Calling ${getSelectedModel()}...` : "Streaming Demo Trace...";
    el.reasoningStream.textContent = "";
    el.toolCallsList.innerHTML = "";
    el.toolCountBadge.textContent = "0 calls";

    try {
      if (state.mode === "demo") {
        // Call real live Cloudflare Workers Edge API (/api/triage) with deterministic fallback
        const t0 = performance.now();
        let edgeRes = null;
        try {
          edgeRes = await window.GeminiClient.runEdgeTriage({
            scenarioId: state.scenarioId,
            transcriptText: el.audioTranscriptBox.textContent,
            fieldReport: el.inputFieldReport.value
          });
        } catch (_edgeErr) {
          edgeRes = null;
        }

        const text = edgeRes?.reasoning || sc.demoReasoning;
        const calls = edgeRes?.toolCalls?.length ? edgeRes.toolCalls : sc.demoToolCalls;
        const severityVal = edgeRes?.severity || sc.severity;

        const step = 18;
        for (let i = 0; i < text.length; i += step) {
          el.reasoningStream.textContent += text.slice(i, i + step);
          el.reasoningStream.scrollTop = el.reasoningStream.scrollHeight;
          await sleep(10);
        }

        const executed = [];
        for (const call of calls) {
          executed.push(call);
          el.toolCallsList.appendChild(renderToolCard(call));
          el.toolCountBadge.textContent = `${executed.length} calls`;
          applyToolCallsToDashboard(executed, severityVal);
          await sleep(180);
        }

        const elapsed = edgeRes?.roundTripMs || Math.round(performance.now() - t0);
        state.lastResult = {
          mode: edgeRes ? `Cloudflare Edge API (${edgeRes.colo || "EDGE"})` : "1-Click Live Demo",
          model: edgeRes?.model || "gemini-2.5-flash (simulated)",
          scenario: sc.title,
          severity: severityVal,
          latencyMs: elapsed,
          reasoning: text,
          toolCalls: calls
        };
        el.runLatencyBadge.textContent = edgeRes ? `EDGE ${edgeRes.colo || ""} • ${elapsed}ms` : `DEMO • ${(elapsed / 1000).toFixed(1)}s`;
        el.runLatencyBadge.className = "tag tag-green";
        el.streamStatusTag.textContent = edgeRes
          ? `Live Cloudflare Edge (${edgeRes.colo || "EDGE"}) • Saving ICS-201 to KV...`
          : "Demo Complete (Switch to Live Gemini API anytime)";
      } else {
        // LIVE GEMINI API CALL (via Cloudflare Workers Edge Proxy, fallback to direct)
        // Capture current canvas as clean base64 PNG (without overlay boxes)
        state.triageCompleted = false;
        drawEvidenceCanvas();
        const dataUrl = el.evidenceCanvas.toDataURL("image/png");
        const imageBase64 = dataUrl.split(",")[1];

        let res;
        try {
          res = await window.GeminiClient.runEdgeTriage({
            apiKey: getApiKey(),
            model: getSelectedModel(),
            imageBase64,
            imageMime: "image/png",
            audioBase64: state.recordedAudioBase64,
            audioMime: state.recordedAudioMime,
            transcriptText: el.audioTranscriptBox.textContent,
            fieldReport: el.inputFieldReport.value,
            scenarioId: state.scenarioId
          });
        } catch (_proxyErr) {
          res = await window.GeminiClient.runLiveTriage({
            apiKey: getApiKey(),
            model: getSelectedModel(),
            imageBase64,
            imageMime: "image/png",
            audioBase64: state.recordedAudioBase64,
            audioMime: state.recordedAudioMime,
            transcriptText: el.audioTranscriptBox.textContent,
            fieldReport: el.inputFieldReport.value
          });
        }

        el.reasoningStream.textContent = res.reasoning;
        if (res.toolCalls.length === 0) {
          el.toolCallsList.innerHTML =
            '<div class="empty-state">Model returned text analysis without tool calls. Try <code>gemini-2.5-flash</code> for parallel function calling.</div>';
        } else {
          res.toolCalls.forEach((c) => el.toolCallsList.appendChild(renderToolCard(c)));
          el.toolCountBadge.textContent = `${res.toolCalls.length} calls`;
          applyToolCallsToDashboard(res.toolCalls, sc.severity);
        }

        state.lastResult = {
          mode: res.colo ? `Live Gemini API via Edge (${res.colo})` : "Live Gemini API",
          model: res.model,
          scenario: sc.title,
          severity: sc.severity,
          latencyMs: res.latencyMs,
          reasoning: res.reasoning,
          toolCalls: res.toolCalls,
          usage: res.usage
        };

        el.runLatencyBadge.textContent = `LIVE • ${(res.latencyMs / 1000).toFixed(2)}s`;
        el.runLatencyBadge.className = "tag tag-green";
        el.streamStatusTag.textContent = `Verified Live • ${res.model}`;
      }

      // Persist ICS-201 Incident Action Plan to Cloudflare KV
      if (state.lastResult && window.GeminiClient?.saveIncident) {
        window.GeminiClient.saveIncident(state.lastResult)
          .then((saved) => {
            if (saved?.id) {
              state.lastResult.kvIncidentId = saved.id;
              el.streamStatusTag.textContent = `KV Persisted • ${saved.id} (${saved.colo || "EDGE"})`;
            }
          })
          .catch(() => {});
      }

      state.triageCompleted = true;
      el.evidenceBadge.textContent = "TRIAGE LOCKED";
      el.btnExportPlan.disabled = false;
      drawEvidenceCanvas();
    } catch (err) {
      el.reasoningStream.textContent = `[ERROR] ${err.message}\n\nTip: Verify your Gemini API key has access to ${getSelectedModel()}, or click 'Discover Models' in the API Key drawer.`;
      el.runLatencyBadge.textContent = "ERROR";
      el.runLatencyBadge.className = "tag tag-red";
      el.streamStatusTag.textContent = "Request failed";
      el.evidenceBadge.textContent = "CHECK API KEY";
    } finally {
      state.running = false;
      el.btnRunTriage.disabled = false;
      el.scanBeam.classList.add("hidden");
    }
  }

  function exportICS201() {
    if (!state.lastResult) return;
    const payload = {
      standard: "ICS-201 Incident Action Plan (AegisSight / Gemini API)",
      generated_at: new Date().toISOString(),
      ...state.lastResult
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aegissight-ics201-${state.scenarioId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleMicRecording() {
    if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
      state.mediaRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.audioStatus.textContent = "Mic unavailable in browser";
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.audioChunks = [];
      const mr = new MediaRecorder(stream);
      state.mediaRecorder = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) state.audioChunks.push(e.data);
      };

      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(state.audioChunks, { type: mr.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          state.recordedAudioBase64 = String(reader.result).split(",")[1];
          state.recordedAudioMime = blob.type || "audio/webm";
          el.audioStatus.textContent = `Mic clip ready (${Math.round(blob.size / 1024)} KB)`;
          el.audioTranscriptBox.textContent =
            "[Live microphone audio attached — will be sent natively as inlineData audio to Gemini API]";
          el.btnRecordAudio.classList.remove("recording");
          el.btnRecordAudio.innerHTML = '<span class="rec-dot"></span> Record Mic';
          drawWaveform(false);
        };
        reader.readAsDataURL(blob);
      };

      mr.start();
      el.btnRecordAudio.classList.add("recording");
      el.btnRecordAudio.textContent = "Stop Recording";
      el.audioStatus.textContent = "Recording live SOS...";
      drawWaveform(true);
    } catch (e) {
      el.audioStatus.textContent = "Mic permission denied";
    }
  }

  // Event Bindings
  el.btnModeDemo.addEventListener("click", () => setMode("demo"));
  el.btnModeLive.addEventListener("click", () => setMode("live"));
  el.btnApiConfig.addEventListener("click", () => el.apiConfigDrawer.classList.toggle("hidden"));

  el.selectModel.addEventListener("change", () => {
    el.inputCustomModel.classList.toggle("hidden", el.selectModel.value !== "custom");
  });

  el.btnSaveKey.addEventListener("click", async () => {
    const key = el.inputApiKey.value.trim();
    if (!key) {
      el.apiVerifyMsg.textContent = "Enter a valid Gemini API key (starts with AIza...).";
      return;
    }
    sessionStorage.setItem("aegissight_gemini_key", key);
    updateApiStatusUI();
    el.apiVerifyMsg.textContent = "Verifying key against generativelanguage.googleapis.com...";
    try {
      const models = await window.GeminiClient.listAvailableModels(key);
      el.apiVerifyMsg.textContent = `Verified! ${models.length} Gemini models accessible. Switched to Live Gemini API mode.`;
      setMode("live");
    } catch (err) {
      el.apiVerifyMsg.textContent = `Key saved, but verification returned: ${err.message}`;
    }
  });

  el.btnClearKey.addEventListener("click", () => {
    sessionStorage.removeItem("aegissight_gemini_key");
    el.inputApiKey.value = "";
    updateApiStatusUI();
    el.apiVerifyMsg.textContent = "API key cleared from sessionStorage.";
    setMode("demo");
  });

  el.btnDiscoverModels.addEventListener("click", async () => {
    const key = el.inputApiKey.value.trim() || getApiKey();
    if (!key) {
      el.apiVerifyMsg.textContent = "Paste your API key first to discover available models.";
      return;
    }
    el.apiVerifyMsg.textContent = "Fetching models...";
    try {
      const models = await window.GeminiClient.listAvailableModels(key);
      el.selectModel.innerHTML = "";
      models.slice(0, 15).forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m;
        if (m === "gemini-2.5-flash") opt.selected = true;
        el.selectModel.appendChild(opt);
      });
      const customOpt = document.createElement("option");
      customOpt.value = "custom";
      customOpt.textContent = "Custom Model ID...";
      el.selectModel.appendChild(customOpt);
      el.apiVerifyMsg.textContent = `Loaded ${Math.min(15, models.length)} active models from your Gemini API key.`;
    } catch (err) {
      el.apiVerifyMsg.textContent = `Model discovery failed: ${err.message}`;
    }
  });

  el.scenarioPills.forEach((pill) => {
    pill.addEventListener("click", () => loadScenario(pill.dataset.scenario));
  });

  el.btnRunTriage.addEventListener("click", runAutonomousTriage);
  el.btnExportPlan.addEventListener("click", exportICS201);

  el.btnToggleOverlay.addEventListener("click", () => {
    state.showBoxes = !state.showBoxes;
    el.btnToggleOverlay.classList.toggle("active", state.showBoxes);
    el.btnToggleOverlay.textContent = `AI Boxes: ${state.showBoxes ? "ON" : "OFF"}`;
    drawEvidenceCanvas();
  });

  el.inputImageUpload.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.customImage = img;
        state.customImageMime = file.type || "image/png";
        el.evidenceMeta.textContent = `UPLOADED IMAGE • ${file.name.toUpperCase()}`;
        drawEvidenceCanvas();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  el.btnRecordAudio.addEventListener("click", toggleMicRecording);

  el.btnCopyBroadcast.addEventListener("click", () => {
    const txt = `[EN] ${el.broadcastEn.textContent}\n\n[LOCAL] ${el.broadcastLocal.textContent}`;
    navigator.clipboard?.writeText(txt);
    el.btnCopyBroadcast.textContent = "Copied!";
    setTimeout(() => (el.btnCopyBroadcast.textContent = "Copy Alert"), 1500);
  });

  async function initEdgeStatus() {
    if (!el.edgeStatusBadge || !window.GeminiClient?.checkEdgeHealth) return;
    try {
      const h = await window.GeminiClient.checkEdgeHealth();
      if (h?.ok) {
        el.edgeStatusBadge.textContent = `Edge API Connected (${h.colo || "CF"})`;
        el.edgeStatusBadge.className = "tag tag-green";
      }
    } catch (_err) {
      el.edgeStatusBadge.textContent = "Edge API: Offline";
      el.edgeStatusBadge.className = "tag tag-amber";
    }
  }

  // Boot
  updateApiStatusUI();
  loadScenario("flood");
  startMapLoop();
  initEdgeStatus();
})();
