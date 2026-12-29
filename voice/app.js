/**
 * Voice Studio — Client-side Charity Voice-Over Studio
 * UI: Google Stitch Warm Light Editorial Design System
 * Engine: Kyutai Pocket TTS (ONNX Runtime Web) via hemanth/pocket-voice worker
 */

import { PCMPlayerWorklet as PCMPlayer } from "./PCMPlayerWorklet.js";

const SAMPLE_RATE = 24000;
const DB_NAME = "charity-voice-studio-db";
const DB_VERSION = 1;
const STORE_NAME = "voices";
const IS_IOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const MAX_CLONE_SECONDS = IS_IOS ? 10 : 20;
const WAVE_BAR_COUNT = 26;

const SCRIPT_TEMPLATES = {
  appeal:
    "Right now, forty-two families in northern Sindh are waiting for a solar-powered water pump that will cut a three-hour daily walk down to five minutes. Your gift of twenty-five dollars funds clean drinking water for an entire household for a full year. Tap the link below to help us finish this well before Friday.",
  impact:
    "Last month, ninety-four donors like you funded school kits and warm coats for every child in the Valley Primary School. Attendance rose by forty percent in just three weeks. Thank you for turning compassion into something children can carry to class every morning.",
  cta:
    "Every dollar matched tonight doubles your impact for families rebuilding after the floods. Take sixty seconds to share this campaign or chip in ten dollars right now.",
};

const VOICE_PERSONAS = {
  alba: { label: "Alba", desc: "Warm Narrator" },
  azelma: { label: "Azelma", desc: "Clear & Gentle" },
  cosette: { label: "Cosette", desc: "Calm Storyteller" },
  eponine: { label: "Eponine", desc: "Expressive" },
  fantine: { label: "Fantine", desc: "Soft & Sincere" },
  javert: { label: "Javert", desc: "Deep & Authoritative" },
  jean: { label: "Jean", desc: "Warm Baritone" },
  marius: { label: "Marius", desc: "Clear Appeal" },
};

const PLAY_SVG = `<path d="M8 5v14l11-7z" />`;
const PAUSE_SVG = `<rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" />`;

const ICON_CUSTOM = `<svg class="voice-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M19 8c1.5 1.5 1.5 5 0 6.5"/><path d="M16.5 10c.7.7.7 2.3 0 3"/></svg>`;
const ICON_BUILTIN = `<svg class="voice-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>`;
const ICON_DELETE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;

function formatTimecode(sec) {
  const safe = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

class VoiceStudio {
  constructor() {
    this.worker = null;
    this.player = null;
    this.audioContext = null;
    this.isWorkerReady = false;
    this.isGenerating = false;
    this.isEncoding = false;

    // Recording & live mic meter
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.recordingTimer = null;
    this.recordingSeconds = 0;
    this.micStream = null;
    this.micMeterCtx = null;
    this.micMeterRaf = null;
    this.meterBars = [];

    // Voice library state
    this.customVoiceLoaded = false;
    this.activeVoice = "alba";
    this.activeCustomLabel = "Cloned Voice";
    this.activeSavedVoiceId = null;
    this.lastClonedPCM = null;
    this.lastClonedDuration = 0;
    this.isLoadingSavedVoice = false;
    this.savedVoices = [];
    this.builtinVoices = [];
    this.refAudioUrl = null;

    // Output playback & waveform
    this.generationStartTime = 0;
    this.currentChunks = [];
    this.lastAudioUrl = null;
    this.lastAudioDuration = 0;
    this.rtfMovingAvg = 0;
    this.deferStreamEnd = false;
    this.finalizeTimer = null;
    this.waveBars = [];

    this.el = {
      statusPill: document.getElementById("engine-status-pill"),
      statusText: document.getElementById("status-text"),
      engineBanner: document.getElementById("engine-banner"),
      engineBannerTitle: document.getElementById("engine-banner-title"),
      engineBannerDetail: document.getElementById("engine-banner-detail"),

      btnCopyPrompt: document.getElementById("btn-copy-prompt"),
      inputControls: document.getElementById("input-controls"),
      btnRecord: document.getElementById("btn-record"),
      dropzone: document.getElementById("dropzone"),
      fileUpload: document.getElementById("file-upload"),

      recordingPanel: document.getElementById("recording-panel"),
      recTimer: document.getElementById("rec-timer"),
      liveMeter: document.getElementById("live-meter"),
      btnStopRecord: document.getElementById("btn-stop-record"),

      cloneFeedback: document.getElementById("clone-feedback"),
      cloneStatus: document.getElementById("clone-status"),
      cloneNote: document.getElementById("clone-note"),
      btnOpenSave: document.getElementById("btn-open-save"),

      voiceList: document.getElementById("voice-list"),
      voicesCount: document.getElementById("voices-count"),

      activeVoiceLabel: document.getElementById("active-voice-label"),
      langSelect: document.getElementById("language-select"),

      textInput: document.getElementById("text-input"),
      wordCount: document.getElementById("word-count"),
      readDuration: document.getElementById("read-duration"),

      btnGenerate: document.getElementById("btn-generate"),
      generateLabel: document.getElementById("generate-label"),
      btnStop: document.getElementById("btn-stop"),

      deckStatusIcon: document.getElementById("deck-status-icon"),
      btnPlayOutput: document.getElementById("btn-play-output"),
      playOutputIcon: document.getElementById("play-output-icon"),
      waveformBars: document.getElementById("waveform-bars"),
      waveformCanvas: document.getElementById("waveform"),
      scrubber: document.getElementById("scrubber"),
      scrubberFill: document.getElementById("scrubber-fill"),
      playerTime: document.getElementById("player-time"),
      outputAudio: document.getElementById("output-audio"),
      outputNote: document.getElementById("output-note"),
      btnDownload: document.getElementById("btn-download"),

      saveModal: document.getElementById("save-modal"),
      saveClose: document.getElementById("save-close"),
      saveCancel: document.getElementById("save-cancel"),
      saveConfirm: document.getElementById("save-confirm"),
      saveInput: document.getElementById("save-voice-name"),
      btnPlayPreview: document.getElementById("btn-play-preview"),
      playPreviewIcon: document.getElementById("play-preview-icon"),
      previewBarLabel: document.getElementById("preview-bar-label"),
      previewBarDuration: document.getElementById("preview-bar-duration"),
      refAudio: document.getElementById("ref-audio"),
    };

    this.buildMeterBars();
    this.buildWaveformBars();
    this.updateScriptMetrics();
    this.bindEvents();
    this.setupLiveWaveformCanvas();
    this.loadSavedVoices();
    this.initWorker();
  }

  buildMeterBars() {
    this.el.liveMeter.innerHTML = "";
    this.meterBars = [];
    for (let i = 0; i < 18; i++) {
      const bar = document.createElement("span");
      bar.className = "live-meter__bar" + (i % 3 === 2 ? " is-alt" : "");
      bar.style.height = "8px";
      this.el.liveMeter.appendChild(bar);
      this.meterBars.push(bar);
    }
  }

  buildWaveformBars(peaks = null) {
    this.el.waveformBars.innerHTML = "";
    this.waveBars = [];
    const defaults = [
      30, 50, 75, 42, 65, 92, 55, 34, 68, 44, 78, 52, 32,
      62, 46, 80, 54, 38, 66, 48, 70, 40, 56, 36, 44, 28,
    ];
    for (let i = 0; i < WAVE_BAR_COUNT; i++) {
      const bar = document.createElement("span");
      bar.className = "waveform-bar";
      const pct = peaks ? Math.max(18, Math.min(100, peaks[i] * 100)) : defaults[i % defaults.length];
      bar.style.height = `${Math.round(pct)}%`;
      this.el.waveformBars.appendChild(bar);
      this.waveBars.push(bar);
    }
  }

  bindEvents() {
    // Calibration tabs
    const tabs = document.querySelectorAll(".cal-tab");
    const panels = document.querySelectorAll(".cal-panel");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
          t.setAttribute("tabindex", active ? "0" : "-1");
        });
        panels.forEach((p) => {
          const match = p.id === tab.getAttribute("aria-controls");
          if (match) p.removeAttribute("hidden");
          else p.setAttribute("hidden", "");
        });
      });
    });

    this.el.btnCopyPrompt.addEventListener("click", async () => {
      const activePanel = document.querySelector(".cal-panel:not([hidden]) p");
      if (!activePanel) return;
      const text = activePanel.textContent.replace(/^[“"]|[”"]$/g, "").trim();
      const labelEl = this.el.btnCopyPrompt.querySelector("span");
      try {
        await navigator.clipboard.writeText(text);
        labelEl.textContent = "Copied";
        setTimeout(() => (labelEl.textContent = "Copy"), 1400);
      } catch {
        labelEl.textContent = "Select text";
      }
    });

    // Record & upload
    this.el.btnRecord.addEventListener("click", () => this.startRecording());
    this.el.btnStopRecord.addEventListener("click", () => this.stopRecording());
    this.el.fileUpload.addEventListener("change", (e) => this.handleFileInput(e));

    this.el.dropzone.addEventListener("click", (e) => {
      if (!this.isWorkerReady || this.isGenerating || this.isEncoding) {
        e.preventDefault();
        if (!this.isWorkerReady) {
          this.setCloneStatus("Voice engine is still loading — please wait.", "");
        }
      }
    });
    this.el.dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (this.isWorkerReady && !this.isGenerating && !this.isEncoding) {
          this.el.fileUpload.click();
        }
      }
    });
    this.el.dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (this.isWorkerReady && !this.isGenerating && !this.isEncoding) {
        this.el.dropzone.classList.add("is-dragover");
      }
    });
    this.el.dropzone.addEventListener("dragleave", () => {
      this.el.dropzone.classList.remove("is-dragover");
    });
    this.el.dropzone.addEventListener("drop", async (e) => {
      e.preventDefault();
      this.el.dropzone.classList.remove("is-dragover");
      if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) await this.processVoiceClip(file, file.name);
    });

    this.el.btnOpenSave.addEventListener("click", () => this.openSaveModal());

    // Language switch
    this.el.langSelect.addEventListener("change", () => {
      if (this.isGenerating || !this.isWorkerReady) return;
      this.setBanner("Switching language model…", "Downloading ONNX weights for the selected language.");
      this.setBusyControls(true);
      this.worker.postMessage({ type: "set_language", data: { language: this.el.langSelect.value } });
    });

    // Templates & script input
    document.querySelectorAll(".tpl-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".tpl-chip").forEach((c) => c.classList.toggle("is-selected", c === chip));
        this.el.textInput.value = SCRIPT_TEMPLATES[chip.dataset.template] || "";
        this.updateScriptMetrics();
        this.syncButtons();
      });
    });

    this.el.textInput.addEventListener("input", () => {
      this.updateScriptMetrics();
      this.syncButtons();
    });

    // Generate / Stop / Download
    this.el.btnGenerate.addEventListener("click", () => this.generate());
    this.el.btnStop.addEventListener("click", () => this.stop());
    this.el.btnDownload.addEventListener("click", () => this.downloadAudio());

    // Custom Output Audio Player
    this.el.btnPlayOutput.addEventListener("click", () => this.toggleOutputPlayback());
    this.el.scrubber.addEventListener("click", (e) => this.seekOutput(e));
    this.el.waveformBars.addEventListener("click", (e) => this.seekOutput(e));
    this.el.outputAudio.addEventListener("timeupdate", () => this.updateOutputProgress());
    this.el.outputAudio.addEventListener("ended", () => {
      this.el.playOutputIcon.innerHTML = PLAY_SVG;
      this.updateOutputProgress(0);
    });
    this.el.outputAudio.addEventListener("pause", () => {
      this.el.playOutputIcon.innerHTML = PLAY_SVG;
    });
    this.el.outputAudio.addEventListener("play", () => {
      this.el.playOutputIcon.innerHTML = PAUSE_SVG;
    });

    // Save modal
    this.el.saveClose.addEventListener("click", () => this.closeSaveModal());
    this.el.saveCancel.addEventListener("click", () => this.closeSaveModal());
    this.el.saveConfirm.addEventListener("click", () => this.confirmSaveVoice());
    this.el.saveModal.addEventListener("click", (e) => {
      if (e.target === this.el.saveModal) this.closeSaveModal();
    });
    this.el.saveInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.confirmSaveVoice();
      if (e.key === "Escape") this.closeSaveModal();
    });

    // Modal reference clip preview
    this.el.btnPlayPreview.addEventListener("click", () => {
      if (!this.el.refAudio.src) return;
      if (this.el.refAudio.paused) {
        this.el.refAudio.play().catch(() => {});
      } else {
        this.el.refAudio.pause();
      }
    });
    this.el.refAudio.addEventListener("play", () => {
      this.el.playPreviewIcon.innerHTML = PAUSE_SVG;
    });
    this.el.refAudio.addEventListener("pause", () => {
      this.el.playPreviewIcon.innerHTML = PLAY_SVG;
    });
    this.el.refAudio.addEventListener("ended", () => {
      this.el.playPreviewIcon.innerHTML = PLAY_SVG;
    });
  }

  // ── Worker Lifecycle ──

  initWorker() {
    this.updateStatus("Loading…", "loading");
    this.syncButtons();

    if (IS_IOS && typeof MainThreadWorkerShim !== "undefined") {
      this.worker = new MainThreadWorkerShim("./inference-worker.js");
    } else {
      this.worker = new Worker("./inference-worker.js?v=2.0.6");
    }

    this.worker.onmessage = (e) => this.handleWorkerMessage(e.data);
    if (this.worker._flushPendingOutbound) this.worker._flushPendingOutbound();
    this.worker.onerror = (e) => {
      console.error("Worker error:", e);
      this.updateStatus("Engine Error", "error");
      this.setBanner(
        "Voice engine failed to load",
        "Try refreshing the page in a modern Chrome, Edge, or Safari browser.",
        true
      );
    };
    this.worker.postMessage({ type: "load" });
  }

  handleWorkerMessage(msg) {
    switch (msg.type) {
      case "status":
        if (msg.state === "idle" && this.isWorkerReady && msg.status === "Ready") {
          this.updateStatus("Ready · 100% Local", "ready");
        } else if (msg.state === "idle" && msg.status.startsWith("Finished")) {
          this.updateStatus("Ready · 100% Local", "ready");
        } else {
          this.updateStatus(msg.status, msg.state);
        }
        if (!this.isWorkerReady && msg.state === "loading") {
          this.el.engineBannerTitle.textContent = msg.status;
        }
        break;

      case "voices_loaded":
        this.builtinVoices = msg.voices || [];
        if (!this.customVoiceLoaded) {
          this.activeVoice = msg.defaultVoice || this.builtinVoices[0] || "alba";
        }
        this.renderVoiceList();
        this.updateActiveVoiceChip();
        break;

      case "bundle_loaded":
        this.el.engineBanner.hidden = true;
        this.setBusyControls(false);
        this.syncButtons();
        break;

      case "loaded":
        this.isWorkerReady = true;
        this.el.engineBanner.hidden = true;
        this.updateStatus("Ready · 100% Local", "ready");
        this.setBusyControls(false);
        this.syncButtons();
        break;

      case "voice_encoded":
        this.isEncoding = false;
        this.customVoiceLoaded = true;
        this.activeVoice = "custom";
        if (this.isLoadingSavedVoice) {
          this.setCloneStatus("Saved voice active", "ready");
          this.el.btnOpenSave.hidden = true;
        } else {
          this.activeSavedVoiceId = null;
          this.activeCustomLabel = "Cloned Voice";
          this.setCloneStatus("Voice cloned & ready to save", "ready");
          this.el.btnOpenSave.hidden = false;
          this.openSaveModal();
        }
        this.isLoadingSavedVoice = false;
        this.renderVoiceList();
        this.updateActiveVoiceChip();
        this.setBusyControls(false);
        this.syncButtons();
        break;

      case "voice_set":
        this.activeVoice = msg.voiceName;
        if (msg.voiceName !== "custom") this.activeSavedVoiceId = null;
        this.renderVoiceList();
        this.updateActiveVoiceChip();
        this.setBusyControls(false);
        this.syncButtons();
        break;

      case "audio_chunk":
        this.handleAudioChunk(msg.data, msg.metrics);
        break;

      case "stream_ended":
        this.handleStreamEnd();
        break;

      case "error":
        console.error("Worker error:", msg.error);
        this.isEncoding = false;
        this.isGenerating = false;
        this.updateStatus("Error", "error");
        if (!this.isWorkerReady) {
          this.setBanner("Could not load voice model", String(msg.error), true);
        } else {
          this.setCloneStatus(`Error: ${msg.error}`, "error");
          this.el.outputNote.textContent = `Generation error: ${msg.error}`;
        }
        this.setBusyControls(false);
        this.syncButtons();
        break;
    }
  }

  // ── Audio Context & Streaming Player ──

  async ensureAudioContext() {
    if (!this.audioContext) {
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        try {
          const silence = new Audio(
            "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRwLRAAAAAAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRwLRAAAAAAAAAAAAAAAAAAAA"
          );
          silence.volume = 0.01;
          await silence.play().catch(() => {});
          silence.pause();
          silence.remove();
        } catch {
          // Ignore unlock failure
        }
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioCtx({
        sampleRate: SAMPLE_RATE,
        latencyHint: "interactive",
      });
      this.player = new PCMPlayer(this.audioContext);
      this.player.addEventListener("audioEnded", () => {
        if (this.deferStreamEnd) {
          this.deferStreamEnd = false;
          clearTimeout(this.finalizeTimer);
          this.finalizePlayback();
        }
      });
    }

    if (this.audioContext.state === "suspended") {
      try {
        await this.audioContext.resume();
      } catch {
        // Autoplay policy may block live playback; exported WAV still works.
      }
    }
  }

  // ── Microphone Recording ──

  async startRecording() {
    if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      this.micStream = stream;
      this.recordedChunks = [];
      this.recordingSeconds = 0;

      const mimeType = this.getSupportedMime();
      this.mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
      };

      this.mediaRecorder.onstop = async () => {
        this.teardownMicMeter();
        if (this.micStream) {
          this.micStream.getTracks().forEach((t) => t.stop());
          this.micStream = null;
        }
        clearInterval(this.recordingTimer);
        this.el.recordingPanel.hidden = true;
        this.el.inputControls.hidden = false;

        const blobType = this.mediaRecorder?.mimeType || "audio/webm";
        const blob = new Blob(this.recordedChunks, { type: blobType });
        if (blob.size === 0) {
          this.setCloneStatus("Recording was empty — please try again.", "error");
          return;
        }
        await this.processVoiceClip(blob, "recorded clip");
      };

      this.el.inputControls.hidden = true;
      this.el.recordingPanel.hidden = false;
      this.el.recTimer.textContent = `00:00 / ${formatTimecode(MAX_CLONE_SECONDS)}`;
      this.startMicMeter(stream);
      this.mediaRecorder.start(100);

      this.recordingTimer = setInterval(() => {
        this.recordingSeconds += 1;
        this.el.recTimer.textContent = `${formatTimecode(this.recordingSeconds)} / ${formatTimecode(MAX_CLONE_SECONDS)}`;
        if (this.recordingSeconds >= MAX_CLONE_SECONDS) {
          this.stopRecording();
        }
      }, 1000);
    } catch (err) {
      this.setCloneStatus(`Microphone unavailable: ${err.message}`, "error");
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
      this.mediaRecorder.stop();
    }
  }

  startMicMeter(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.micMeterCtx = new AudioCtx();
      const source = this.micMeterCtx.createMediaStreamSource(stream);
      const analyser = this.micMeterCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!this.micMeterCtx) return;
        analyser.getByteFrequencyData(data);
        const count = this.meterBars.length;
        for (let i = 0; i < count; i++) {
          const val = data[Math.min(data.length - 1, i * 2)] || 0;
          const height = Math.max(6, Math.round((val / 255) * 40));
          this.meterBars[i].style.height = `${height}px`;
        }
        this.micMeterRaf = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Visual meter only
    }
  }

  teardownMicMeter() {
    if (this.micMeterRaf) {
      cancelAnimationFrame(this.micMeterRaf);
      this.micMeterRaf = null;
    }
    if (this.micMeterCtx) {
      this.micMeterCtx.close().catch(() => {});
      this.micMeterCtx = null;
    }
  }

  getSupportedMime() {
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) || IS_IOS;
    const candidates = isSafari
      ? ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]
      : ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    for (const mime of candidates) {
      if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  // ── Upload & Voice Clip Encoding ──

  async handleFileInput(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!this.isWorkerReady) {
      this.setCloneStatus("Voice engine is still loading — please wait.", "");
      return;
    }
    await this.processVoiceClip(file, file.name);
  }

  async processVoiceClip(blob, label) {
    this.isEncoding = true;
    this.setBusyControls(true);
    this.el.cloneNote.hidden = true;
    this.el.btnOpenSave.hidden = true;

    try {
      await this.ensureAudioContext();
      this.setCloneStatus(`Decoding ${label}…`, "");
      const arrayBuffer = await blob.arrayBuffer();
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer.slice(0));

      const targetFrames = Math.max(1, Math.ceil(audioBuffer.duration * SAMPLE_RATE));
      let pcmMono;
      if (audioBuffer.sampleRate !== SAMPLE_RATE || audioBuffer.numberOfChannels > 1) {
        const offline = new OfflineAudioContext(1, targetFrames, SAMPLE_RATE);
        const src = offline.createBufferSource();
        src.buffer = audioBuffer;
        src.connect(offline.destination);
        src.start();
        const rendered = await offline.startRendering();
        pcmMono = rendered.getChannelData(0);
      } else {
        pcmMono = audioBuffer.getChannelData(0);
      }

      const maxSamples = SAMPLE_RATE * MAX_CLONE_SECONDS;
      const originalDuration = pcmMono.length / SAMPLE_RATE;
      const clipped = pcmMono.length > maxSamples ? pcmMono.slice(0, maxSamples) : new Float32Array(pcmMono);
      this.lastClonedDuration = clipped.length / SAMPLE_RATE;

      if (originalDuration > MAX_CLONE_SECONDS + 0.25) {
        this.el.cloneNote.textContent = `Clip was ${originalDuration.toFixed(1)}s — trimmed to the first ${MAX_CLONE_SECONDS}s for clean local cloning.`;
        this.el.cloneNote.hidden = false;
      } else if (originalDuration < 3) {
        this.el.cloneNote.textContent = `Short clip (${originalDuration.toFixed(1)}s) — 10–15 seconds of clear speech gives the best likeness.`;
        this.el.cloneNote.hidden = false;
      }

      if (this.refAudioUrl) URL.revokeObjectURL(this.refAudioUrl);
      this.refAudioUrl = URL.createObjectURL(blob);
      this.el.refAudio.src = this.refAudioUrl;
      this.el.previewBarLabel.textContent = label === "recorded clip" ? "Recorded sample preview" : label;
      this.el.previewBarDuration.textContent = formatTimecode(this.lastClonedDuration);

      this.lastClonedPCM = new Float32Array(clipped);
      this.isLoadingSavedVoice = false;

      this.setCloneStatus("Extracting voice embedding…", "");
      this.worker.postMessage({ type: "encode_voice", data: { audio: clipped } }, [clipped.buffer]);
    } catch (err) {
      this.isEncoding = false;
      this.setCloneStatus(`Could not read audio clip: ${err.message}`, "error");
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  // ── IndexedDB Saved Voices ──

  openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async saveVoice(name) {
    if (!this.lastClonedPCM) return null;
    const db = await this.openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const addReq = tx.objectStore(STORE_NAME).add({
      name,
      pcm: this.lastClonedPCM,
      duration: Math.round(this.lastClonedPCM.length / SAMPLE_RATE),
      date: new Date().toISOString(),
    });
    const newId = await new Promise((resolve, reject) => {
      addReq.onsuccess = () => resolve(addReq.result);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    this.activeSavedVoiceId = newId;
    this.activeCustomLabel = name;
    this.activeVoice = "custom";
    this.el.btnOpenSave.hidden = true;
    await this.loadSavedVoices();
    this.updateActiveVoiceChip();
    return newId;
  }

  async deleteSavedVoice(id) {
    const db = await this.openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = reject;
    });
    db.close();
    if (this.activeSavedVoiceId === id) {
      this.activeSavedVoiceId = null;
      this.activeCustomLabel = "Cloned Voice";
      this.customVoiceLoaded = false;
      this.activeVoice = this.builtinVoices[0] || "alba";
      if (this.isWorkerReady) {
        this.worker.postMessage({ type: "set_voice", data: { voiceName: this.activeVoice } });
      }
      this.updateActiveVoiceChip();
    }
    this.loadSavedVoices();
  }

  async loadSavedVoices() {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        this.savedVoices = (req.result || []).reverse();
        db.close();
        this.renderVoiceList();
      };
    } catch {
      this.savedVoices = [];
      this.renderVoiceList();
    }
  }

  renderVoiceList() {
    const list = this.el.voiceList;
    list.innerHTML = "";
    const total = this.savedVoices.length + this.builtinVoices.length;
    this.el.voicesCount.textContent = `${total} ${total === 1 ? "voice" : "voices"}`;

    if (total === 0) {
      const empty = document.createElement("div");
      empty.className = "voice-list__empty";
      empty.textContent = "Voices will appear here once the local engine loads.";
      list.appendChild(empty);
      return;
    }

    // 1. Unsaved active clone row (if user clicked Cancel on save modal)
    if (this.customVoiceLoaded && this.activeSavedVoiceId === null) {
      const row = this.createVoiceRow({
        icon: ICON_CUSTOM,
        name: this.activeCustomLabel,
        meta: `Unsaved · ${Math.round(this.lastClonedDuration)}s sample`,
        isActive: this.activeVoice === "custom",
        onSelect: () => {
          if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;
          this.activeVoice = "custom";
          this.worker.postMessage({ type: "set_voice", data: { voiceName: "custom" } });
          this.renderVoiceList();
          this.updateActiveVoiceChip();
        },
      });
      list.appendChild(row);
    }

    // 2. Saved custom voices from IndexedDB
    for (const v of this.savedVoices) {
      const isActive = this.activeVoice === "custom" && this.activeSavedVoiceId === v.id;
      const row = this.createVoiceRow({
        icon: ICON_CUSTOM,
        name: v.name,
        meta: `Custom · ${v.duration}s sample`,
        isActive,
        onSelect: () => this.selectSavedVoice(v),
        onDelete: () => this.deleteSavedVoice(v.id),
      });
      list.appendChild(row);
    }

    // 3. Built-in Pocket TTS voices
    for (const id of this.builtinVoices) {
      const persona = VOICE_PERSONAS[id];
      const displayName = persona
        ? `${persona.label} — ${persona.desc}`
        : id.charAt(0).toUpperCase() + id.slice(1);
      const isActive = this.activeVoice === id;
      const row = this.createVoiceRow({
        icon: ICON_BUILTIN,
        name: displayName,
        meta: "Built-in · Pocket TTS",
        isActive,
        onSelect: () => {
          if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;
          this.activeVoice = id;
          this.activeSavedVoiceId = null;
          this.worker.postMessage({ type: "set_voice", data: { voiceName: id } });
          this.renderVoiceList();
          this.updateActiveVoiceChip();
        },
      });
      list.appendChild(row);
    }
  }

  createVoiceRow({ icon, name, meta, isActive, onSelect, onDelete }) {
    const row = document.createElement("div");
    row.className = "voice-row" + (isActive ? " is-active" : "");
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");

    row.innerHTML = `
      <div class="voice-row__main">
        ${icon}
        <div class="voice-row__info">
          <span class="voice-row__name">${this.escapeHtml(name)}</span>
          <span class="voice-row__meta">${this.escapeHtml(meta)}</span>
        </div>
      </div>
      <div class="voice-row__actions">
        ${isActive ? `<span class="active-badge">Active</span>` : ""}
        ${onDelete ? `<button type="button" class="icon-btn is-delete" aria-label="Delete ${this.escapeHtml(name)}">${ICON_DELETE}</button>` : ""}
      </div>
    `;

    row.addEventListener("click", (e) => {
      if (e.target.closest(".is-delete")) return;
      onSelect();
    });
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect();
      }
    });

    if (onDelete) {
      row.querySelector(".is-delete").addEventListener("click", (e) => {
        e.stopPropagation();
        onDelete();
      });
    }
    return row;
  }

  selectSavedVoice(voice) {
    if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;
    this.isEncoding = true;
    this.isLoadingSavedVoice = true;
    this.activeSavedVoiceId = voice.id;
    this.activeCustomLabel = voice.name;
    this.lastClonedDuration = voice.duration;
    this.setBusyControls(true);
    this.setCloneStatus(`Loading "${voice.name}"…`, "");
    this.el.cloneNote.hidden = true;
    this.el.btnOpenSave.hidden = true;
    this.lastClonedPCM = new Float32Array(voice.pcm);
    const copy = new Float32Array(voice.pcm);
    this.worker.postMessage({ type: "encode_voice", data: { audio: copy } }, [copy.buffer]);
  }

  updateActiveVoiceChip() {
    if (this.activeVoice === "custom") {
      this.el.activeVoiceLabel.textContent = this.activeCustomLabel;
    } else {
      const persona = VOICE_PERSONAS[this.activeVoice];
      this.el.activeVoiceLabel.textContent = persona
        ? `${persona.label} — ${persona.desc}`
        : this.activeVoice.charAt(0).toUpperCase() + this.activeVoice.slice(1);
    }
  }

  openSaveModal() {
    this.el.saveModal.hidden = false;
    this.el.saveInput.value = "";
    setTimeout(() => this.el.saveInput.focus(), 60);
  }

  closeSaveModal() {
    this.el.refAudio.pause();
    this.el.saveModal.hidden = true;
  }

  async confirmSaveVoice() {
    const name = this.el.saveInput.value.trim() || "My Cloned Voice";
    await this.saveVoice(name);
    this.closeSaveModal();
  }

  // ── Generation & Output Deck ──

  async generate() {
    if (!this.isWorkerReady || this.isGenerating || this.isEncoding) return;
    const text = this.el.textInput.value.trim();
    if (!text) return;

    await this.ensureAudioContext();
    if (this.player?.initPromise) await this.player.initPromise;

    this.el.outputAudio.pause();
    this.isGenerating = true;
    this.generationStartTime = performance.now();
    this.currentChunks = [];
    this.rtfMovingAvg = 0;
    this.deferStreamEnd = false;
    clearTimeout(this.finalizeTimer);

    if (this.lastAudioUrl) {
      URL.revokeObjectURL(this.lastAudioUrl);
      this.lastAudioUrl = null;
    }
    this.el.outputAudio.removeAttribute("src");
    this.el.btnDownload.disabled = true;
    this.el.btnPlayOutput.disabled = true;
    this.el.deckStatusIcon.classList.remove("is-ready");
    this.el.playerTime.textContent = "00:00 / 00:00";
    this.el.scrubberFill.style.width = "0%";
    this.el.waveformBars.hidden = true;
    this.el.waveformCanvas.hidden = false;
    this.el.outputNote.textContent = "Generating audio locally in your browser…";

    this.player.reset();
    this.el.btnGenerate.disabled = true;
    this.el.generateLabel.textContent = "Generating…";
    this.el.btnStop.hidden = false;
    this.el.btnRecord.disabled = true;
    this.el.dropzone.classList.add("is-disabled");
    this.el.voiceList.classList.add("is-disabled");

    this.worker.postMessage({ type: "generate", data: { text, voice: this.activeVoice } });
  }

  stop() {
    this.isGenerating = false;
    clearTimeout(this.finalizeTimer);
    this.worker.postMessage({ type: "stop" });
    this.player?.reset();
    this.buildDownloadBlob();
    this.el.waveformCanvas.hidden = true;
    this.el.waveformBars.hidden = false;
    this.setBusyControls(false);
    this.syncButtons();
  }

  handleAudioChunk(data, metrics) {
    if (!this.isGenerating) return;
    const pcm = new Float32Array(data);
    this.currentChunks.push(pcm);
    this.player?.playAudio(pcm);

    if (metrics?.genTimeSec > 0 && metrics?.chunkDuration > 0 && !metrics?.isSilence) {
      const rtf = metrics.chunkDuration / metrics.genTimeSec;
      this.rtfMovingAvg = this.rtfMovingAvg === 0 ? rtf : this.rtfMovingAvg * 0.7 + rtf * 0.3;
    }
  }

  handleStreamEnd() {
    this.isGenerating = false;
    this.buildDownloadBlob();
    this.finalizePlayback();

    const isRunning = this.audioContext && this.audioContext.state === "running";
    const status = this.player?.getPlaybackStatus();
    if (isRunning && status && status.worklet.bufferLevelSamples > 0) {
      this.player.notifyStreamEnded();
    }
  }

  finalizePlayback() {
    this.el.waveformCanvas.hidden = true;
    this.el.waveformBars.hidden = false;
    this.setBusyControls(false);
    this.syncButtons();
  }

  computePeaks(samples, numBars) {
    const blockSize = Math.max(1, Math.floor(samples.length / numBars));
    const raw = [];
    let maxPeak = 0.001;
    for (let i = 0; i < numBars; i++) {
      const start = i * blockSize;
      const end = Math.min(samples.length, start + blockSize);
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += Math.abs(samples[j]);
      }
      const avg = end > start ? sum / (end - start) : 0;
      raw.push(avg);
      if (avg > maxPeak) maxPeak = avg;
    }
    return raw.map((v) => v / maxPeak);
  }

  buildDownloadBlob() {
    if (this.currentChunks.length === 0) return;
    const totalSamples = this.currentChunks.reduce((sum, c) => sum + c.length, 0);
    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const chunk of this.currentChunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    this.lastAudioDuration = merged.length / SAMPLE_RATE;
    const peaks = this.computePeaks(merged, WAVE_BAR_COUNT);
    this.buildWaveformBars(peaks);

    const wavBuffer = this.float32ToWav(merged, SAMPLE_RATE);
    if (this.lastAudioUrl) URL.revokeObjectURL(this.lastAudioUrl);
    this.lastAudioUrl = URL.createObjectURL(new Blob([wavBuffer], { type: "audio/wav" }));

    this.el.outputAudio.src = this.lastAudioUrl;
    this.el.btnPlayOutput.disabled = false;
    this.el.btnDownload.disabled = false;
    this.el.deckStatusIcon.classList.add("is-ready");
    this.el.playerTime.textContent = `00:00 / ${formatTimecode(this.lastAudioDuration)}`;
    this.el.scrubberFill.style.width = "0%";
    const speedInfo = this.rtfMovingAvg > 0 ? ` · ${this.rtfMovingAvg.toFixed(1)}x` : "";
    this.el.outputNote.textContent = `Ready to use in campaign reels (${this.lastAudioDuration.toFixed(1)}s${speedInfo})`;
  }

  toggleOutputPlayback() {
    if (!this.el.outputAudio.src) return;
    if (this.el.outputAudio.paused) {
      this.el.outputAudio.play().catch(() => {});
    } else {
      this.el.outputAudio.pause();
    }
  }

  seekOutput(e) {
    const duration = this.el.outputAudio.duration || this.lastAudioDuration;
    if (!duration || !this.el.outputAudio.src) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    this.el.outputAudio.currentTime = ratio * duration;
    this.updateOutputProgress(ratio);
  }

  updateOutputProgress(forcedRatio = null) {
    const duration = Number.isFinite(this.el.outputAudio.duration) && this.el.outputAudio.duration > 0
      ? this.el.outputAudio.duration
      : this.lastAudioDuration;
    const current = forcedRatio !== null ? forcedRatio * duration : this.el.outputAudio.currentTime;
    const ratio = forcedRatio !== null ? forcedRatio : duration > 0 ? Math.min(1, current / duration) : 0;

    this.el.scrubberFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    this.el.scrubber.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    this.el.playerTime.textContent = `${formatTimecode(current)} / ${formatTimecode(duration)}`;

    const playedCount = Math.round(ratio * this.waveBars.length);
    for (let i = 0; i < this.waveBars.length; i++) {
      this.waveBars[i].classList.toggle("is-played", i < playedCount);
    }
  }

  downloadAudio() {
    if (!this.lastAudioUrl) return;
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const a = document.createElement("a");
    a.href = this.lastAudioUrl;
    a.download = `charity-voiceover-${stamp}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  float32ToWav(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const w = (o, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
    };
    w(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    w(8, "WAVE");
    w(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    w(36, "data");
    view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return buffer;
  }

  // ── UI State Helpers ──

  updateScriptMetrics() {
    const text = this.el.textInput.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const secs = words ? Math.max(1, Math.round(words / 2.3)) : 0;
    this.el.wordCount.textContent = `${words} ${words === 1 ? "word" : "words"}`;
    this.el.readDuration.textContent = `~${secs}s`;
  }

  setBusyControls(busy) {
    const disabled = busy || !this.isWorkerReady;
    this.el.btnRecord.disabled = disabled;
    this.el.langSelect.disabled = disabled;
    this.el.dropzone.classList.toggle("is-disabled", disabled);
    this.el.voiceList.classList.toggle("is-disabled", disabled);
    if (!busy && !this.isGenerating) {
      this.el.btnStop.hidden = true;
      this.el.generateLabel.textContent = "Generate Voice-Over";
    }
  }

  syncButtons() {
    const hasScript = this.el.textInput.value.trim().length > 0;
    this.el.btnGenerate.disabled =
      !this.isWorkerReady || this.isGenerating || this.isEncoding || !hasScript;
  }

  updateStatus(text, state) {
    this.el.statusText.textContent = text;
    this.el.statusPill.className = "status-pill";
    if (state === "ready" || state === "idle") this.el.statusPill.classList.add("is-ready");
    else if (state === "running" || state === "loading") this.el.statusPill.classList.add("is-loading");
    else if (state === "error") this.el.statusPill.classList.add("is-error");
  }

  setBanner(title, detail, isError = false) {
    this.el.engineBanner.hidden = false;
    this.el.engineBanner.classList.toggle("is-error", isError);
    this.el.engineBannerTitle.textContent = title;
    this.el.engineBannerDetail.textContent = detail;
  }

  setCloneStatus(text, state) {
    this.el.cloneFeedback.hidden = false;
    this.el.cloneStatus.textContent = text;
    this.el.cloneStatus.className = "clone-status";
    if (state === "ready") this.el.cloneStatus.classList.add("is-ready");
    else if (state === "error") this.el.cloneStatus.classList.add("is-error");
  }

  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Live Streaming Waveform Canvas ──

  setupLiveWaveformCanvas() {
    const canvas = this.el.waveformCanvas;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener("resize", resize);

    const draw = () => {
      requestAnimationFrame(draw);
      if (canvas.hidden) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (canvas.width !== Math.round(rect.width * dpr)) resize();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(24, 24, 27, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      if (!this.player?.analyser || !this.audioContext) return;
      const data = this.player.getTimeDomainData();
      ctx.strokeStyle = "#b84a30";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const slice = w / data.length;
      let x = 0;
      for (let i = 0; i < data.length; i++) {
        const y = (data[i] / 128.0) * (h / 2);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += slice;
      }
      ctx.stroke();
    };
    draw();
  }
}

new VoiceStudio();
