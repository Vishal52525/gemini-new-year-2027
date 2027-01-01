/**
 * AegisSight — Live Multimodal Command Controller
 * Manages Real Cloudflare Workers AI (Llama 3.2 11B Vision + Llama 3.3 70B),
 * Live Google Gemini 2.5 API, Interactive Leaflet Dark/Satellite Tactical Map,
 * Live Webcam Capture, Drag-and-Drop Photo Upload, Live Mic Dictation, and ICS-201 Export.
 */

(() => {
  const SCENARIO_COORDS = {
    flood: { name: "Sector 4B, Patna Floodplain, Bihar", lat: 25.5941, lng: 85.1376, radius_meters: 800 },
    quake: { name: "Fatih District, Istanbul", lat: 41.0186, lng: 28.9497, radius_meters: 650 },
    wildfire: { name: "Topanga Canyon WUI, Los Angeles", lat: 34.0900, lng: -118.6020, radius_meters: 1500 }
  };

  const state = {
    mode: "demo", // "demo" = Free Live Cloudflare Workers AI | "live" = Live Google Gemini API
    scenarioId: "flood",
    showBoxes: true,
    triageCompleted: false,
    customImage: null,
    customImageMime: "image/jpeg",
    webcamStream: null,
    recordedAudioBase64: null,
    recordedAudioMime: "audio/webm",
    mediaRecorder: null,
    speechRec: null,
    audioChunks: [],
    lastResult: null,
    running: false,
    map: null,
    mapLayerGroup: null,
    darkTileLayer: null,
    satTileLayer: null,
    isSatellite: false
  };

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
    evidenceDropZone: document.getElementById("evidenceDropZone"),
    evidenceCanvas: document.getElementById("evidenceCanvas"),
    webcamVideo: document.getElementById("webcamVideo"),
    btnWebcam: document.getElementById("btnWebcam"),
    btnSnapWebcam: document.getElementById("btnSnapWebcam"),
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
    btnMapLayer: document.getElementById("btnMapLayer"),
    mapCoordsHud: document.getElementById("mapCoordsHud"),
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
      el.apiKeyStatusLabel.textContent = `Gemini Key: ••••${key.slice(-4)}`;
      el.inputApiKey.value = key;
    } else {
      el.apiKeyStatusLabel.textContent = "Gemini Key: Optional";
    }
  }

  function setMode(mode) {
    state.mode = mode;
    el.btnModeDemo.classList.toggle("active", mode === "demo");
    el.btnModeLive.classList.toggle("active", mode === "live");
    if (mode === "live" && !getApiKey()) {
      el.apiConfigDrawer.classList.remove("hidden");
      el.apiVerifyMsg.textContent =
        "Paste your Google AI Studio Gemini API key above, or switch back to 'Live Edge AI (Free)' to run real Vision + 70B inference with zero key.";
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initLeafletMap() {
    if (typeof window.L === "undefined") return;
    const mapEl = document.getElementById("tacticalMap");
    if (!mapEl) return;

    state.map = window.L.map(mapEl, {
      center: [25.5941, 85.1376],
      zoom: 5,
      zoomControl: true,
      attributionControl: false
    });

    state.darkTileLayer = window.L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19, subdomains: "abcd" }
    );
    state.satTileLayer = window.L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 18 }
    );

    state.darkTileLayer.addTo(state.map);
    state.mapLayerGroup = window.L.layerGroup().addTo(state.map);
  }

  function toggleMapLayer() {
    if (!state.map) return;
    state.isSatellite = !state.isSatellite;
    if (state.isSatellite) {
      state.map.removeLayer(state.darkTileLayer);
      state.satTileLayer.addTo(state.map);
      el.btnMapLayer.textContent = "🗺️ Dark Map";
      el.btnMapLayer.classList.add("active");
    } else {
      state.map.removeLayer(state.satTileLayer);
      state.darkTileLayer.addTo(state.map);
      el.btnMapLayer.textContent = "🛰️ Satellite";
      el.btnMapLayer.classList.remove("active");
    }
  }

  function updateLeafletMap(location, toolCalls = []) {
    if (!state.map || !state.mapLayerGroup) return;
    const fallback = SCENARIO_COORDS[state.scenarioId] || { name: "Incident Sector", lat: 26.8467, lng: 80.9462, radius_meters: 600 };
    const lat = Number.isFinite(Number(location?.lat)) ? Number(location.lat) : fallback.lat;
    const lng = Number.isFinite(Number(location?.lng)) ? Number(location.lng) : fallback.lng;
    const radius = Math.max(150, Math.min(5000, Number(location?.radius_meters) || fallback.radius_meters));
    const locName = location?.name || fallback.name;

    state.mapLayerGroup.clearLayers();

    const hazardCall = toolCalls.find((c) => c.name === "issue_hazard_alert")?.args;
    const units = toolCalls.filter((c) => c.name === "dispatch_rescue_unit").map((c) => c.args);
    const supplies = toolCalls.filter((c) => c.name === "log_supply_request").map((c) => c.args);

    // Hazard Exclusion Radius Circle
    window.L.circle([lat, lng], {
      color: "#ef4444",
      fillColor: "#ef4444",
      fillOpacity: 0.18,
      weight: 2,
      dashArray: "6,5",
      radius
    }).addTo(state.mapLayerGroup);

    // Epicenter Pulsing Pin
    const epiIcon = window.L.divIcon({
      className: "",
      html: '<div class="aegis-pulse-pin"></div>',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
    const epiMarker = window.L.marker([lat, lng], { icon: epiIcon }).bindPopup(
      `<strong>${escapeHtml(hazardCall?.hazard_type || "ACTIVE INCIDENT")}</strong><br/>` +
      `${escapeHtml(locName)}<br/>` +
      `<span style="color:#fca5a5">Exclusion: ${radius}m</span>`
    );
    epiMarker.addTo(state.mapLayerGroup);

    // Dispatched Rescue Unit Staging Pins + Dashed Trajectories
    const offsets = [
      [0.018, -0.022],
      [-0.016, 0.024],
      [0.022, 0.019]
    ];
    units.forEach((u, idx) => {
      const [dLat, dLng] = offsets[idx % offsets.length];
      const uLat = lat + dLat;
      const uLng = lng + dLng;

      window.L.polyline([[uLat, uLng], [lat, lng]], {
        color: "#38bdf8",
        weight: 2.5,
        dashArray: "6,6",
        opacity: 0.9
      }).addTo(state.mapLayerGroup);

      const uIcon = window.L.divIcon({
        className: "",
        html: '<div class="aegis-unit-pin"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      window.L.marker([uLat, uLng], { icon: uIcon })
        .bindPopup(`<strong>${escapeHtml(u.unit_type || "Rescue Unit")}</strong><br/>Priority: ${escapeHtml(u.priority || "P1")}<br/>ETA: ${escapeHtml(String(u.eta_minutes || 6))} min`)
        .addTo(state.mapLayerGroup);
    });

    // Supply Drop Zone Pin
    if (supplies.length > 0) {
      const s = supplies[0];
      const dLat = lat - 0.011;
      const dLng = lng - 0.014;
      const dIcon = window.L.divIcon({
        className: "",
        html: '<div class="aegis-drop-pin"></div>',
        iconSize: [13, 13],
        iconAnchor: [6, 6]
      });
      window.L.marker([dLat, dLng], { icon: dIcon })
        .bindPopup(`<strong>Supply Drop Zone</strong><br/>${escapeHtml(s.item || "Supply Pack")} (x${escapeHtml(String(s.quantity || 1))})<br/>${escapeHtml(s.drop_zone || "Staging")}`)
        .addTo(state.mapLayerGroup);
    }

    state.map.flyTo([lat, lng], 13, { duration: 1.35 });
    setTimeout(() => epiMarker.openPopup(), 950);
    if (el.mapCoordsHud) {
      el.mapCoordsHud.textContent = `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)} • ${locName.slice(0, 28)}`;
    }
  }

  function drawEvidenceCanvas() {
    const ctx = el.evidenceCanvas.getContext("2d");
    const w = el.evidenceCanvas.width;
    const h = el.evidenceCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sc = window.AEGIS_SCENARIOS[state.scenarioId];

    if (state.customImage) {
      const img = state.customImage;
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else if (sc) {
      sc.drawScene(ctx, w, h);
    }

    ctx.strokeStyle = "rgba(56,189,248,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, h / 2);
    ctx.lineTo(w / 2 + 14, h / 2);
    ctx.moveTo(w / 2, h / 2 - 14);
    ctx.lineTo(w / 2, h / 2 + 14);
    ctx.stroke();

    if (state.triageCompleted && state.showBoxes && !state.customImage && sc) {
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
        : 0.15 + Math.abs(Math.sin(i * 0.42 + state.scenarioId.length * 1.3)) * 0.72;
      const bh = amp * (h - 10);
      ctx.fillStyle = isLiveMic ? "#ef4444" : "#38bdf8";
      ctx.fillRect(i * gap + 1, (h - bh) / 2, Math.max(2, gap - 2.5), bh);
    }
  }

  function getCompressedCanvasJpegBase64() {
    const tmp = document.createElement("canvas");
    tmp.width = 512;
    tmp.height = 288;
    const tctx = tmp.getContext("2d");
    tctx.drawImage(el.evidenceCanvas, 0, 0, tmp.width, tmp.height);
    return tmp.toDataURL("image/jpeg", 0.78).split(",")[1];
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    stopWebcam();
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.customImage = img;
        state.customImageMime = "image/jpeg";
        state.triageCompleted = false;
        el.evidenceMeta.textContent = `REAL PHOTO LOADED • ${file.name.toUpperCase().slice(0, 26)}`;
        el.evidenceBadge.textContent = "VISION READY";
        drawEvidenceCanvas();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function toggleWebcam() {
    if (state.webcamStream) {
      stopWebcam();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.evidenceMeta.textContent = "WEBCAM UNAVAILABLE — UPLOAD OR DROP A PHOTO";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      state.webcamStream = stream;
      el.webcamVideo.srcObject = stream;
      el.webcamVideo.classList.remove("hidden");
      el.btnSnapWebcam.classList.remove("hidden");
      el.btnWebcam.textContent = "✕ Close Cam";
      el.evidenceMeta.textContent = "LIVE WEBCAM ACTIVE — CLICK 'SNAP' TO ANALYZE";
      el.evidenceBadge.textContent = "LIVE CAM";
    } catch (_err) {
      el.evidenceMeta.textContent = "WEBCAM PERMISSION DENIED — DROP OR UPLOAD PHOTO";
    }
  }

  function stopWebcam() {
    if (state.webcamStream) {
      state.webcamStream.getTracks().forEach((t) => t.stop());
      state.webcamStream = null;
    }
    el.webcamVideo.srcObject = null;
    el.webcamVideo.classList.add("hidden");
    el.btnSnapWebcam.classList.add("hidden");
    el.btnWebcam.textContent = "📷 Webcam";
  }

  function snapWebcamFrame() {
    if (!state.webcamStream || !el.webcamVideo.videoWidth) return;
    const w = el.evidenceCanvas.width;
    const h = el.evidenceCanvas.height;
    const ctx = el.evidenceCanvas.getContext("2d");
    ctx.drawImage(el.webcamVideo, 0, 0, w, h);
    const dataUrl = el.evidenceCanvas.toDataURL("image/jpeg", 0.85);
    const img = new Image();
    img.onload = () => {
      state.customImage = img;
      state.customImageMime = "image/jpeg";
      stopWebcam();
      el.evidenceMeta.textContent = "WEBCAM SNAP CAPTURED • READY FOR VISION AI";
      el.evidenceBadge.textContent = "VISION READY";
      drawEvidenceCanvas();
    };
    img.src = dataUrl;
  }

  function resetOutputs() {
    state.triageCompleted = false;
    state.lastResult = null;
    el.btnExportPlan.disabled = true;
    el.runLatencyBadge.textContent = "IDLE";
    el.runLatencyBadge.className = "tag tag-slate";
    el.streamStatusTag.textContent = "Standby";
    el.reasoningStream.textContent =
      'Drop ANY photo, snap a webcam frame, or type ANY emergency scenario — then click "Run Live AI Triage" to execute real Vision + 70B / Gemini 2.5 tool calls.';
    el.toolCountBadge.textContent = "0 calls";
    el.toolCallsList.innerHTML =
      '<div class="empty-state">Ready to invoke <code>issue_hazard_alert</code>, <code>dispatch_rescue_unit</code>, <code>classify_triage_casualties</code>, and <code>log_supply_request</code> live from AI.</div>';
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
    el.broadcastEn.textContent = "Generated live after triage analysis...";
    el.broadcastLocal.textContent = "Generated in local citizen language for immediate cell broadcast...";
    el.supplyList.innerHTML = '<div class="empty-state">Awaiting logistics tool call...</div>';
    el.evidenceBadge.textContent = state.customImage ? "VISION READY" : "READY · DROP PHOTO";
    if (state.mapLayerGroup) state.mapLayerGroup.clearLayers();
    drawEvidenceCanvas();
  }

  function loadScenario(id) {
    state.scenarioId = id;
    state.customImage = null;
    state.recordedAudioBase64 = null;
    stopWebcam();
    const sc = window.AEGIS_SCENARIOS[id];
    if (!sc) return;

    el.scenarioPills.forEach((p) => p.classList.toggle("active", p.dataset.scenario === id));
    el.evidenceMeta.textContent = sc.meta;
    el.audioTranscriptBox.value = sc.transcript;
    el.inputFieldReport.value = sc.fieldReport;
    el.broadcastLocalLang.textContent = sc.localLangLabel;
    el.audioStatus.textContent = "Editable SOS Transcript";

    drawWaveform(false);
    resetOutputs();
    const coords = SCENARIO_COORDS[id];
    if (coords && state.map) {
      state.map.flyTo([coords.lat, coords.lng], 11, { duration: 1.0 });
      if (el.mapCoordsHud) el.mapCoordsHud.textContent = `GPS: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)} • ${coords.name}`;
    }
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
        <span class="tag tag-green">LIVE AI</span>
      </div>
      <div class="tool-args">${escapeHtml(JSON.stringify(call.args))}</div>
    `;
    return card;
  }

  function applyToolCallsToDashboard(toolCalls, fallbackSeverity, localLangLabel) {
    const units = [];
    const supplies = [];
    let triage = null;
    let alertObj = null;

    toolCalls.forEach((c) => {
      if (c.name === "dispatch_rescue_unit") units.push(c.args);
      if (c.name === "log_supply_request") supplies.push(c.args);
      if (c.name === "classify_triage_casualties") triage = c.args;
      if (c.name === "issue_hazard_alert") alertObj = c.args;
    });

    const sev = fallbackSeverity || 90;
    el.severityPill.textContent = `SEV ${sev}/100`;
    el.severityPill.className = sev >= 85 ? "tag tag-red" : "tag tag-amber";
    el.kpiSeverity.textContent = `${sev}/100`;
    el.severityFill.style.width = `${Math.min(100, sev)}%`;

    el.kpiUnits.textContent = String(units.length);
    const minEta = units.length ? Math.min(...units.map((u) => Number(u.eta_minutes) || 6)) : "--";
    el.kpiEtaSub.textContent = `Fastest ETA: ${minEta} min`;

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

    if (alertObj) {
      el.broadcastEn.textContent = alertObj.broadcast_message_en || "";
      el.broadcastLocal.textContent = alertObj.broadcast_message_local || "";
      if (localLangLabel) el.broadcastLocalLang.textContent = localLangLabel;
    }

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

  async function runAutonomousTriage() {
    if (state.running) return;
    if (state.mode === "live" && !getApiKey()) {
      el.apiConfigDrawer.classList.remove("hidden");
      el.apiVerifyMsg.textContent = "Enter a Gemini API Key above, or click 'Live Edge AI (Free)' to run real Vision + 70B inference without a key.";
      return;
    }

    state.running = true;
    el.btnRunTriage.disabled = true;
    el.scanBeam.classList.remove("hidden");
    el.evidenceBadge.textContent = state.customImage ? "VISION AI SCANNING..." : "70B AI ANALYZING...";
    el.runLatencyBadge.textContent = "LIVE AI RUNNING";
    el.runLatencyBadge.className = "tag tag-cyan";
    el.streamStatusTag.textContent =
      state.mode === "live"
        ? `Calling Google ${getSelectedModel()}...`
        : state.customImage
        ? "Running Llama 3.2 11B Vision + Llama 3.3 70B on Cloudflare Edge..."
        : "Running Llama 3.3 70B ICS-201 Synthesis on Cloudflare Edge...";
    el.reasoningStream.textContent = "Connecting to real-time AI inference engine...";
    el.toolCallsList.innerHTML = "";
    el.toolCountBadge.textContent = "0 calls";

    try {
      const hasRealPhoto = Boolean(state.customImage);
      let imageBase64 = null;
      if (hasRealPhoto || state.mode === "live") {
        state.triageCompleted = false;
        drawEvidenceCanvas();
        imageBase64 = getCompressedCanvasJpegBase64();
      }

      const transcriptText = (el.audioTranscriptBox.value || "").trim();
      const fieldReport = (el.inputFieldReport.value || "").trim();

      const res = await window.GeminiClient.runEdgeTriage({
        apiKey: state.mode === "live" ? getApiKey() : "",
        model: state.mode === "live" ? getSelectedModel() : "workers-ai",
        imageBase64,
        imageMime: "image/jpeg",
        audioBase64: state.mode === "live" ? state.recordedAudioBase64 : null,
        audioMime: state.recordedAudioMime,
        transcriptText,
        fieldReport,
        scenarioId: state.scenarioId
      });

      const calls = res.toolCalls || [];
      el.reasoningStream.textContent = res.reasoning || "Multimodal triage complete.";
      el.toolCallsList.innerHTML = "";
      calls.forEach((c) => el.toolCallsList.appendChild(renderToolCard(c)));
      el.toolCountBadge.textContent = `${calls.length} calls`;

      applyToolCallsToDashboard(calls, res.severity, res.local_language_label);
      updateLeafletMap(res.location, calls);

      const elapsed = res.roundTripMs || res.latencyMs || 0;
      state.lastResult = {
        engine: res.engine,
        model: res.model,
        colo: res.colo,
        severity: res.severity,
        location: res.location,
        latencyMs: elapsed,
        reasoning: res.reasoning,
        toolCalls: calls,
        kvIncidentId: res.kvIncidentId || null
      };

      el.runLatencyBadge.textContent = `${res.colo || "EDGE"} • ${(elapsed / 1000).toFixed(2)}s`;
      el.runLatencyBadge.className = "tag tag-green";
      el.streamStatusTag.textContent = `Live ${res.model} ${res.kvIncidentId ? "• KV " + res.kvIncidentId : ""}`;
      state.triageCompleted = true;
      el.evidenceBadge.textContent = hasRealPhoto ? "VISION LOCKED" : "TRIAGE LOCKED";
      el.btnExportPlan.disabled = false;
      drawEvidenceCanvas();
    } catch (err) {
      el.reasoningStream.textContent = `[LIVE AI ERROR] ${err.message}\n\nCheck your network connection or Gemini API key.`;
      el.runLatencyBadge.textContent = "ERROR";
      el.runLatencyBadge.className = "tag tag-red";
      el.streamStatusTag.textContent = "Inference failed";
      el.evidenceBadge.textContent = "RETRY";
    } finally {
      state.running = false;
      el.btnRunTriage.disabled = false;
      el.scanBeam.classList.add("hidden");
    }
  }

  function exportICS201() {
    if (!state.lastResult) return;
    const payload = {
      standard: "ICS-201 Incident Action Plan (AegisSight Live AI)",
      generated_at: new Date().toISOString(),
      ...state.lastResult
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aegissight-ics201-${state.lastResult.kvIncidentId || "live"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleMicRecording() {
    if (state.speechRec || (state.mediaRecorder && state.mediaRecorder.state === "recording")) {
      if (state.speechRec) {
        try { state.speechRec.stop(); } catch (_e) { /* noop */ }
        state.speechRec = null;
      }
      if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
        state.mediaRecorder.stop();
      }
      el.btnRecordAudio.classList.remove("recording");
      el.btnRecordAudio.innerHTML = '<span class="rec-dot"></span> Live Mic';
      drawWaveform(false);
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-IN";
      rec.onstart = () => {
        el.btnRecordAudio.classList.add("recording");
        el.btnRecordAudio.textContent = "Stop Mic";
        el.audioStatus.textContent = "Listening live (dictating into SOS box)...";
        drawWaveform(true);
      };
      rec.onresult = (event) => {
        let full = "";
        for (let i = 0; i < event.results.length; i++) {
          full += event.results[i][0].transcript;
        }
        el.audioTranscriptBox.value = full.trim();
      };
      rec.onerror = () => {
        el.audioStatus.textContent = "Mic paused — type SOS directly above";
      };
      rec.onend = () => {
        state.speechRec = null;
        el.btnRecordAudio.classList.remove("recording");
        el.btnRecordAudio.innerHTML = '<span class="rec-dot"></span> Live Mic';
        el.audioStatus.textContent = "Voice SOS ready — click Run Live AI Triage";
        drawWaveform(false);
      };
      try {
        rec.start();
        state.speechRec = rec;
        return;
      } catch (_e) { /* fallback to MediaRecorder below */ }
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.audioStatus.textContent = "Mic unavailable — type SOS directly above";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.audioChunks = [];
      const mr = new MediaRecorder(stream);
      state.mediaRecorder = mr;
      mr.ondataavailable = (e) => { if (e.data.size > 0) state.audioChunks.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(state.audioChunks, { type: mr.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          state.recordedAudioBase64 = String(reader.result).split(",")[1];
          state.recordedAudioMime = blob.type || "audio/webm";
          el.audioStatus.textContent = `Audio ready (${Math.round(blob.size / 1024)} KB)`;
          el.btnRecordAudio.classList.remove("recording");
          el.btnRecordAudio.innerHTML = '<span class="rec-dot"></span> Live Mic';
          drawWaveform(false);
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
      el.btnRecordAudio.classList.add("recording");
      el.btnRecordAudio.textContent = "Stop Mic";
      el.audioStatus.textContent = "Recording live SOS...";
      drawWaveform(true);
    } catch (_e) {
      el.audioStatus.textContent = "Mic permission denied";
    }
  }

  // Drag & Drop Photo Support
  if (el.evidenceDropZone) {
    ["dragenter", "dragover"].forEach((evt) => {
      el.evidenceDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.evidenceDropZone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      el.evidenceDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.evidenceDropZone.classList.remove("drag-over");
      });
    });
    el.evidenceDropZone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleImageFile(file);
    });
  }

  // Event Bindings
  el.btnModeDemo.addEventListener("click", () => setMode("demo"));
  el.btnModeLive.addEventListener("click", () => setMode("live"));
  el.btnApiConfig.addEventListener("click", () => el.apiConfigDrawer.classList.toggle("hidden"));
  el.btnMapLayer.addEventListener("click", toggleMapLayer);
  el.btnWebcam.addEventListener("click", toggleWebcam);
  el.btnSnapWebcam.addEventListener("click", snapWebcamFrame);
  el.btnRecordAudio.addEventListener("click", toggleMicRecording);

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
      el.apiVerifyMsg.textContent = `Verified! ${models.length} Gemini models accessible. Switched to Live Gemini 2.5 API mode.`;
      setMode("live");
    } catch (err) {
      el.apiVerifyMsg.textContent = `Key saved, but verification returned: ${err.message}`;
    }
  });

  el.btnClearKey.addEventListener("click", () => {
    sessionStorage.removeItem("aegissight_gemini_key");
    el.inputApiKey.value = "";
    updateApiStatusUI();
    el.apiVerifyMsg.textContent = "API key cleared. Switched to Free Live Edge AI mode.";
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
    el.btnToggleOverlay.textContent = `Boxes: ${state.showBoxes ? "ON" : "OFF"}`;
    drawEvidenceCanvas();
  });

  el.inputImageUpload.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  });

  el.btnCopyBroadcast.addEventListener("click", () => {
    const txt = `ENGLISH:\n${el.broadcastEn.textContent}\n\nLOCAL:\n${el.broadcastLocal.textContent}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    el.btnCopyBroadcast.textContent = "Copied!";
    setTimeout(() => { el.btnCopyBroadcast.textContent = "Copy Alert"; }, 1400);
  });

  async function initEdgeHealth() {
    if (!el.edgeStatusBadge || !window.GeminiClient?.checkEdgeHealth) return;
    try {
      const h = await window.GeminiClient.checkEdgeHealth();
      if (h.ok) {
        el.edgeStatusBadge.textContent = `Workers AI Live (${h.colo || "CF"})`;
        el.edgeStatusBadge.className = "tag tag-green";
      }
    } catch (_e) {
      el.edgeStatusBadge.textContent = "Edge AI: Offline";
      el.edgeStatusBadge.className = "tag tag-red";
    }
  }

  initLeafletMap();
  updateApiStatusUI();
  loadScenario("flood");
  initEdgeHealth();
})();
