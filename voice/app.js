/**
 * Voice Studio — Charity Voice-Over Studio
 * UI: Google Stitch Warm Light Editorial Design System
 * Engines:
 *   1. Google Colab GPU (Qwen3-TTS 1.7B Base + Whisper + Google Drive persistence)
 *   2. Google Gemini 3.8 Flash TTS (Cloud Run API + Voice Replication + style direction)
 *   3. In-Browser Local Fallback (Kyutai Pocket TTS ONNX Runtime Web)
 */

import { PCMPlayerWorklet as PCMPlayer } from "./PCMPlayerWorklet.js";

const SAMPLE_RATE = 24000;
const DB_NAME = "charity-voice-studio-db";
const DB_VERSION = 1;
const STORE_NAME = "voices";
const COLAB_STORAGE_KEY = "vs_colab_url";
const GEMINI_STORAGE_KEY = "vs_gemini_url";
const ACCESS_CODE_STORAGE_KEY = "vs_access_code";
const DEFAULT_GEMINI_URL = "https://voice-studio-213878276528.us-east1.run.app";
const COLAB_NOTEBOOK_URL =
  "https://colab.research.google.com/drive/1dIo7OXz-BzJMdEUtquPjaO0v5zt2z6J6";

const IS_IOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const LOCAL_MAX_CLONE_SECONDS = IS_IOS ? 10 : 20;
const CLOUD_MAX_CLONE_SECONDS = 29;
const CONSENT_MAX_SECONDS = 15;
const WAVE_BAR_COUNT = 26;

const SCRIPT_TEMPLATES = {
  appeal:
    "Right now, forty-two families in northern Sindh are waiting for a solar-powered water pump that will cut a three-hour daily walk down to five minutes. Your gift of twenty-five dollars funds clean drinking water for an entire household for a full year. Tap the link below to help us finish this well before Friday.",
  impact:
    "Last month, ninety-four donors like you funded school kits and warm coats for every child in the Valley Primary School. Attendance rose by forty percent in just three weeks. Thank you for turning compassion into something children can carry to class every morning.",
  cta:
    "Every dollar matched tonight doubles your impact for families rebuilding after the floods. Take sixty seconds to share this campaign or chip in ten dollars right now.",
  appeal_bn:
    "আজকের প্রতিটি ছোট দান পরিষ্কার পানির ব্যবস্থা আমাদের গ্রামের পরিবারগুলোর আরও কাছাকাছি নিয়ে আসছে। আপনার সামান্য সহায়তায় একটি পরিবার সারা বছর নিরাপদ পানীয় জল পাবে। অনুগ্রহ করে নিচের লিঙ্কে ট্যাপ করে আমাদের পাশে দাঁড়ান।",
};

const CONSENT_PHRASES = {
  en: "I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model.",
  bn: "আমি এই ভয়েসের মালিক এবং আমি একটি সিন্থেটিক ভয়েস মডেল তৈরি করতে এই ভয়েস ব্যবহার করে Google-এর সাথে সম্মতি দিচ্ছি।",
};

const CALIBRATION_TAB_LABELS = {
  en: { warm: "Warm", urgent: "Urgent", thanks: "Thanks" },
  bn: { warm: "আন্তরিক", urgent: "জরুরি", thanks: "কৃতজ্ঞতা" },
};

const CALIBRATION_SCRIPTS = {
  en: {
    warm: "Every single contribution brings clean water closer to families who have walked miles for it today. When we come together with open hands, small gifts turn into lasting change. Thank you for standing beside our community when it matters most.",
    urgent:
      "Winter storms have displaced hundreds of families across the valley this week. Our mobile clinics need emergency medical supplies and warm blankets before Friday. Please give what you can tonight so no neighbor is left waiting.",
    thanks:
      "Because of your generosity last month, three neighborhood classrooms now have reliable electricity and books. Every meal served and every lesson taught carries your kindness forward. From all of us on the ground, thank you.",
  },
  bn: {
    warm: "আপনার প্রতিটি ছোট অনুদান আজ পরিষ্কার পানির ব্যবস্থা অনেক পরিবারের আরও কাছাকাছি নিয়ে আসছে। আমরা সবাই মিলে হাত বাড়ালে সামান্য সাহায্যও স্থায়ী পরিবর্তন আনতে পারে। কঠিন সময়ে আমাদের পাশে থাকার জন্য আন্তরিক ধন্যবাদ।",
    urgent:
      "এই সপ্তাহের ঝড় ও বন্যায় বহু পরিবার ঘরছাড়া হয়ে পড়েছে। শুক্রবারের আগেই আমাদের ভ্রাম্যমাণ ক্লিনিকে জরুরি ওষুধ এবং গরম কম্বল প্রয়োজন। অনুগ্রহ করে আজই আপনার সামর্থ্য অনুযায়ী সাহায্য করুন যেন কেউ অপেক্ষায় না থাকে।",
    thanks:
      "গত মাসে আপনার উদার সহযোগিতার কারণে তিনটি শ্রেণিকক্ষে আজ বিদ্যুৎ ও বই পৌঁছেছে। প্রতিটি শিশুর হাসি ও প্রতিটি খাবার আপনার ভালোবাসাকে এগিয়ে নিয়ে যাচ্ছে। আমাদের সবার পক্ষ থেকে আপনাকে অসংখ্য ধন্যবাদ।",
  },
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

function normalizeUrl(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

async function blobToBase64(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode.apply(null, slice));
  }
  return btoa(parts.join(""));
}

class VoiceStudio {
  constructor() {
    // Engine state: "gemini" | "colab" | "local"
    this.engineMode = "gemini";
    this.worker = null;
    this.workerInitialized = false;
    this.player = null;
    this.audioContext = null;
    this.isWorkerReady = false;
    this.isGenerating = false;
    this.isEncoding = false;
    this.activeAbortController = null;

    // Colab GPU state
    this.colabUrl = "";
    this.colabInfo = null;
    this.colabVoices = [];
    this.pendingColabWavBlob = null;

    // Gemini 3.8 Flash TTS state
    this.geminiUrl = "";
    this.geminiInfo = null;
    this.geminiReplicatedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.geminiRefWavBlob = null;
    this.geminiRefDuration = 0;
    this.geminiConsentWavBlob = null;
    this.geminiConsentDuration = 0;
    this.geminiAuthRequired = false;
    this.geminiQuota = null;
    this.accessCode = localStorage.getItem(ACCESS_CODE_STORAGE_KEY) || "";

    // Recording & live mic meter
    this.calLang = "en";
    this.activeCalTab = "warm";
    this.recordingTarget = "reference"; // "reference" | "consent"
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.recordingTimer = null;
    this.recordingSeconds = 0;
    this.recordingMaxSeconds = LOCAL_MAX_CLONE_SECONDS;
    this.micStream = null;
    this.micMeterCtx = null;
    this.micMeterRaf = null;
    this.meterBars = [];

    // Voice library state (local)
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
      engineControl: document.getElementById("engine-control"),
      statusPill: document.getElementById("engine-status-pill"),
      statusText: document.getElementById("status-text"),
      enginePopover: document.getElementById("engine-popover"),

      optColab: document.getElementById("engine-opt-colab"),
      optGemini: document.getElementById("engine-opt-gemini"),
      optLocal: document.getElementById("engine-opt-local"),
      badgeColab: document.getElementById("badge-colab"),
      badgeGemini: document.getElementById("badge-gemini"),
      badgeLocal: document.getElementById("badge-local"),

      colabUrlInput: document.getElementById("colab-url-input"),
      btnColabConnect: document.getElementById("btn-colab-connect"),
      btnColabDisconnect: document.getElementById("btn-colab-disconnect"),
      colabConnectStatus: document.getElementById("colab-connect-status"),
      linkColabNotebook: document.getElementById("link-colab-notebook"),

      geminiUrlInput: document.getElementById("gemini-url-input"),
      btnGeminiConnect: document.getElementById("btn-gemini-connect"),
      btnGeminiDisconnect: document.getElementById("btn-gemini-disconnect"),
      geminiConnectStatus: document.getElementById("gemini-connect-status"),
      geminiQuotaLine: document.getElementById("gemini-quota-line"),
      geminiAuthBar: document.getElementById("gemini-auth-bar"),
      geminiAuthStatus: document.getElementById("gemini-auth-status"),
      btnLockStudio: document.getElementById("btn-lock-studio"),

      authGateModal: document.getElementById("auth-gate-modal"),
      authGateError: document.getElementById("auth-gate-error"),
      accessCodeForm: document.getElementById("access-code-form"),
      accessCodeInput: document.getElementById("access-code-input"),
      btnToggleCode: document.getElementById("btn-toggle-code"),
      btnUnlock: document.getElementById("btn-unlock"),

      btnUseLocal: document.getElementById("btn-use-local"),

      engineBanner: document.getElementById("engine-banner"),
      engineBannerTitle: document.getElementById("engine-banner-title"),
      engineBannerDetail: document.getElementById("engine-banner-detail"),

      geminiConsentBlock: document.getElementById("gemini-consent-block"),
      consentControls: document.getElementById("consent-controls"),
      consentDropzone: document.getElementById("consent-dropzone"),
      btnCopyConsent: document.getElementById("btn-copy-consent"),
      consentPhraseText: document.getElementById("consent-phrase-text"),
      btnRecordConsent: document.getElementById("btn-record-consent"),
      consentFileUpload: document.getElementById("consent-file-upload"),
      geminiConsentStatus: document.getElementById("gemini-consent-status"),

      sampleStepNum: document.getElementById("sample-step-num"),
      step1Meta: document.getElementById("step1-meta"),
      geminiRefStatus: document.getElementById("gemini-ref-status"),
      btnCopyPrompt: document.getElementById("btn-copy-prompt"),
      inputControls: document.getElementById("input-controls"),
      btnRecord: document.getElementById("btn-record"),
      dropzone: document.getElementById("dropzone"),
      fileUpload: document.getElementById("file-upload"),

      recordingPanel: document.getElementById("recording-panel"),
      recStatusLabel: document.getElementById("rec-status-label"),
      recTimer: document.getElementById("rec-timer"),
      recPromptBox: document.getElementById("rec-prompt-box"),
      recPromptText: document.getElementById("rec-prompt-text"),
      liveMeter: document.getElementById("live-meter"),
      btnStopRecord: document.getElementById("btn-stop-record"),
      btnStopRecordLabel: document.getElementById("btn-stop-record-label"),

      geminiSaveRow: document.getElementById("gemini-save-row"),
      geminiVoiceName: document.getElementById("gemini-voice-name"),
      btnGeminiReplicate: document.getElementById("btn-gemini-replicate"),

      cloneFeedback: document.getElementById("clone-feedback"),
      cloneStatus: document.getElementById("clone-status"),
      cloneNote: document.getElementById("clone-note"),
      btnOpenSave: document.getElementById("btn-open-save"),

      voiceList: document.getElementById("voice-list"),
      voicesCount: document.getElementById("voices-count"),

      activeVoiceChip: document.getElementById("active-voice-chip"),
      activeVoiceLabel: document.getElementById("active-voice-label"),
      langSelectWrap: document.getElementById("lang-select-wrap"),
      langSelect: document.getElementById("language-select"),

      styleRow: document.getElementById("style-row"),
      btnToggleCustomStyle: document.getElementById("btn-toggle-custom-style"),
      styleInput: document.getElementById("style-input"),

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

      footerPrivacyText: document.getElementById("footer-privacy-text"),
      footerEngineText: document.getElementById("footer-engine-text"),

      saveModal: document.getElementById("save-modal"),
      saveVoiceDesc: document.getElementById("save-voice-desc"),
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

    if (this.el.linkColabNotebook) {
      this.el.linkColabNotebook.href = COLAB_NOTEBOOK_URL;
    }

    this.buildMeterBars();
    this.buildWaveformBars();
    this.updateScriptMetrics();
    this.bindEvents();
    this.setupLiveWaveformCanvas();
    this.setEngineModeUI();
    this.bootEngine();
  }

  isEngineReady() {
    if (this.engineMode === "colab") return Boolean(this.colabInfo);
    if (this.engineMode === "gemini") return Boolean(this.geminiInfo);
    return this.isWorkerReady;
  }

  getMaxCloneSeconds() {
    return this.engineMode === "local"
      ? LOCAL_MAX_CLONE_SECONDS
      : CLOUD_MAX_CLONE_SECONDS;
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
      const pct = peaks
        ? Math.max(18, Math.min(100, peaks[i] * 100))
        : defaults[i % defaults.length];
      bar.style.height = `${Math.round(pct)}%`;
      this.el.waveformBars.appendChild(bar);
      this.waveBars.push(bar);
    }
  }

  bindEvents() {
    // Engine popover toggle & dismissal
    this.el.statusPill.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = this.el.enginePopover.hidden;
      this.toggleEnginePopover(willOpen);
    });
    document.addEventListener("click", (e) => {
      if (!this.el.enginePopover.hidden && !this.el.engineControl.contains(e.target)) {
        this.toggleEnginePopover(false);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!this.el.enginePopover.hidden) this.toggleEnginePopover(false);
        if (!this.el.saveModal.hidden) this.closeSaveModal();
      }
    });

    // Engine popover actions
    this.el.btnColabConnect.addEventListener("click", async () => {
      const url = normalizeUrl(this.el.colabUrlInput.value);
      if (!url) {
        this.setEngineOptionStatus("colab", "Paste the trycloudflare.com URL first.", "error");
        return;
      }
      await this.connectColab(url, { silentFallback: false });
    });
    this.el.btnColabDisconnect.addEventListener("click", () => {
      sessionStorage.removeItem(COLAB_STORAGE_KEY);
      this.colabUrl = "";
      this.colabInfo = null;
      this.colabVoices = [];
      this.setEngineOptionStatus("colab", "Disconnected.", "");
      this.connectGemini(
        this.geminiUrl || localStorage.getItem(GEMINI_STORAGE_KEY) || DEFAULT_GEMINI_URL,
        { silentFallback: false }
      );
      this.toggleEnginePopover(false);
    });

    this.el.btnGeminiConnect.addEventListener("click", async () => {
      const raw = this.el.geminiUrlInput.value.trim();
      const url = raw ? normalizeUrl(raw) : this.geminiUrl || DEFAULT_GEMINI_URL;
      await this.connectGemini(url, { silentFallback: false });
    });
    this.el.btnGeminiDisconnect.addEventListener("click", () => {
      localStorage.removeItem(GEMINI_STORAGE_KEY);
      this.geminiUrl = "";
      this.geminiInfo = null;
      this.geminiAuthRequired = false;
      this.geminiReplicatedVoices = [];
      this.geminiPrebuiltVoices = [];
      this.el.geminiQuotaLine.hidden = true;
      this.el.geminiAuthBar.hidden = true;
      this.el.authGateModal.hidden = true;
      this.setPageLocked(false);
      this.setEngineOptionStatus("gemini", "Gemini disconnected", "");
      this.updateStatus("Gemini disconnected", "error");
      this.renderVoiceList();
      this.updateActiveVoiceChip();
      this.setEngineModeUI();
      this.setBusyControls(false);
      this.syncButtons();
    });

    this.el.accessCodeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      this.unlockWithAccessCode();
    });
    this.el.btnToggleCode.addEventListener("click", () => {
      const showing = this.el.accessCodeInput.type === "text";
      this.el.accessCodeInput.type = showing ? "password" : "text";
      this.el.btnToggleCode.textContent = showing ? "Show" : "Hide";
      this.el.btnToggleCode.setAttribute("aria-pressed", String(!showing));
      this.el.btnToggleCode.setAttribute("aria-label", showing ? "Show access code" : "Hide access code");
    });
    this.el.btnLockStudio.addEventListener("click", () => this.lockStudio());

    this.el.btnUseLocal.addEventListener("click", () => {
      this.el.authGateModal.hidden = true;
      this.switchToLocal();
      this.toggleEnginePopover(false);
    });

    // Calibration tabs
    const tabs = document.querySelectorAll(".cal-tab");
    const panels = document.querySelectorAll(".cal-panel");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        this.activeCalTab = tab.dataset.prompt || "warm";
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

    // Calibration language toggle (EN / বাংলা)
    document.querySelectorAll(".cal-lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.setCalibrationLanguage(btn.dataset.calLang === "bn" ? "bn" : "en");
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

    // Gemini consent controls (Permission clip)
    this.el.btnCopyConsent.addEventListener("click", async () => {
      const text = this.el.consentPhraseText.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        this.el.btnCopyConsent.textContent = "Copied";
        setTimeout(() => (this.el.btnCopyConsent.textContent = "Copy"), 1400);
      } catch {
        this.el.btnCopyConsent.textContent = "Select";
      }
    });
    this.el.btnRecordConsent.addEventListener("click", () => this.startRecording("consent"));
    this.el.consentFileUpload.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      if (!this.isEngineReady()) {
        this.setCloneStatus("Voice engine is still loading — please wait.", "");
        return;
      }
      await this.processGeminiConsentClip(file, file.name);
    });
    this.el.consentDropzone.addEventListener("click", (e) => {
      if (!this.isEngineReady() || this.isGenerating || this.isEncoding) {
        e.preventDefault();
      }
    });
    this.el.consentDropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (this.isEngineReady() && !this.isGenerating && !this.isEncoding) {
          this.el.consentFileUpload.click();
        }
      }
    });
    this.el.consentDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (this.isEngineReady() && !this.isGenerating && !this.isEncoding) {
        this.el.consentDropzone.classList.add("is-dragover");
      }
    });
    this.el.consentDropzone.addEventListener("dragleave", () => {
      this.el.consentDropzone.classList.remove("is-dragover");
    });
    this.el.consentDropzone.addEventListener("drop", async (e) => {
      e.preventDefault();
      this.el.consentDropzone.classList.remove("is-dragover");
      if (!this.isEngineReady() || this.isGenerating || this.isEncoding) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) await this.processGeminiConsentClip(file, file.name);
    });
    this.el.btnGeminiReplicate.addEventListener("click", () => this.createGeminiReplicatedVoice());

    // Record & upload (Voice sample)
    this.el.btnRecord.addEventListener("click", () => this.startRecording("reference"));
    this.el.btnStopRecord.addEventListener("click", () => this.stopRecording());
    this.el.fileUpload.addEventListener("change", (e) => this.handleFileInput(e));

    this.el.dropzone.addEventListener("click", (e) => {
      if (!this.isEngineReady() || this.isGenerating || this.isEncoding) {
        e.preventDefault();
        if (!this.isEngineReady()) {
          this.setCloneStatus("Voice engine is still loading — please wait.", "");
        }
      }
    });
    this.el.dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (this.isEngineReady() && !this.isGenerating && !this.isEncoding) {
          this.el.fileUpload.click();
        }
      }
    });
    this.el.dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (this.isEngineReady() && !this.isGenerating && !this.isEncoding) {
        this.el.dropzone.classList.add("is-dragover");
      }
    });
    this.el.dropzone.addEventListener("dragleave", () => {
      this.el.dropzone.classList.remove("is-dragover");
    });
    this.el.dropzone.addEventListener("drop", async (e) => {
      e.preventDefault();
      this.el.dropzone.classList.remove("is-dragover");
      if (!this.isEngineReady() || this.isGenerating || this.isEncoding) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) await this.processVoiceClip(file, file.name);
    });

    this.el.btnOpenSave.addEventListener("click", () => this.openSaveModal());

    // Language switch (local worker reloads model; colab just stores selected language)
    this.el.langSelect.addEventListener("change", () => {
      if (this.engineMode !== "local") return;
      if (this.isGenerating || !this.isWorkerReady) return;
      this.setBanner("Switching language model…", "Downloading ONNX weights for the selected language.");
      this.setBusyControls(true);
      this.worker.postMessage({ type: "set_language", data: { language: this.el.langSelect.value } });
    });

    // Style preset chips & custom toggle (Gemini mode)
    document.querySelectorAll(".style-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".style-chip").forEach((c) => c.classList.toggle("is-selected", c === chip));
        this.el.styleInput.value = chip.dataset.style || "";
      });
    });
    this.el.btnToggleCustomStyle.addEventListener("click", () => {
      const willShow = this.el.styleInput.hidden;
      this.el.styleInput.hidden = !willShow;
      this.el.btnToggleCustomStyle.setAttribute("aria-expanded", String(willShow));
      if (willShow) this.el.styleInput.focus();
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

  // ── Engine Boot & Switching ──

  async bootEngine() {
    const params = new URLSearchParams(window.location.search);
    const gpuParam = normalizeUrl(params.get("gpu") || sessionStorage.getItem(COLAB_STORAGE_KEY) || "");
    if (gpuParam) {
      this.el.colabUrlInput.value = gpuParam;
      const connected = await this.connectColab(gpuParam, { silentFallback: true });
      if (connected) return;
    }

    const geminiParam = normalizeUrl(params.get("gemini") || localStorage.getItem(GEMINI_STORAGE_KEY) || "");
    if (geminiParam) {
      this.el.geminiUrlInput.value = geminiParam;
      const connected = await this.connectGemini(geminiParam, { silentFallback: true });
      if (connected) return;
    }

    // Probe same-origin /api/gemini/health (active when hosted on Cloud Run)
    try {
      const res = await fetch("./api/gemini/health", { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && data?.configured) {
          this.el.geminiUrlInput.value = window.location.origin;
          const connected = await this.connectGemini(window.location.origin, { silentFallback: true });
          if (connected) return;
        }
      }
    } catch {
      // Static GitHub Pages host — default to Cloud Run Gemini backend below
    }

    // Default to Gemini Cloud Run backend; only load local English bundle on explicit choice
    this.el.geminiUrlInput.value = DEFAULT_GEMINI_URL;
    const connected = await this.connectGemini(DEFAULT_GEMINI_URL, { silentFallback: false });
    if (connected) return;

    this.engineMode = "gemini";
    this.geminiUrl = DEFAULT_GEMINI_URL;
    this.setEngineModeUI();
    this.showAuthGate("Could not reach Voice Studio server. Check your connection and try again.");
  }

  toggleEnginePopover(open) {
    this.el.enginePopover.hidden = !open;
    this.el.statusPill.setAttribute("aria-expanded", String(open));
  }

  setEngineOptionStatus(target, text, state = "") {
    const el = target === "colab" ? this.el.colabConnectStatus : this.el.geminiConnectStatus;
    if (!el) return;
    el.textContent = text;
    el.className = "engine-option__status" + (state ? ` is-${state}` : "");
  }

  setEngineModeUI() {
    const m = this.engineMode;
    this.el.optColab.classList.toggle("is-active", m === "colab");
    this.el.optGemini.classList.toggle("is-active", m === "gemini");
    this.el.optLocal.classList.toggle("is-active", m === "local");
    this.el.badgeColab.hidden = m !== "colab";
    this.el.badgeGemini.hidden = m !== "gemini";
    this.el.badgeLocal.hidden = m !== "local";
    this.el.btnColabDisconnect.hidden = m !== "colab";
    this.el.btnGeminiDisconnect.hidden = m !== "gemini";

    this.el.geminiConsentBlock.hidden = m !== "gemini";
    this.el.geminiSaveRow.hidden = m !== "gemini";
    this.el.sampleStepNum.hidden = m !== "gemini";
    this.el.geminiRefStatus.hidden = m !== "gemini";
    this.el.styleRow.hidden = m !== "gemini";
    this.el.langSelectWrap.hidden = m === "gemini";

    if (m === "colab") {
      this.el.step1Meta.textContent = "10–25s";
      this.el.footerPrivacyText.textContent = this.colabInfo?.drive_saved
        ? "Voices saved in your Drive"
        : "Private Colab GPU";
      this.el.footerEngineText.textContent = this.colabInfo?.engine || "Qwen3-TTS 1.7B";
      this.el.saveVoiceDesc.textContent = this.colabInfo?.drive_saved
        ? "Saved to your Google Drive."
        : "Saved for this Colab session.";
    } else if (m === "gemini") {
      this.el.step1Meta.textContent = "10–25s";
      this.el.footerPrivacyText.textContent = "API key stays server-side";
      this.el.footerEngineText.textContent = "Gemini 3.8 Flash TTS";
      this.el.saveVoiceDesc.textContent = "Stored locally in your browser.";
    } else {
      this.el.step1Meta.textContent = "10–15s";
      this.el.footerPrivacyText.textContent = "Runs in your browser";
      this.el.footerEngineText.textContent = "Kyutai Pocket TTS";
      this.el.saveVoiceDesc.textContent = "Stored locally in your browser.";
    }
  }

  setCalibrationLanguage(lang) {
    this.calLang = lang === "bn" ? "bn" : "en";
    document.querySelectorAll(".cal-lang-btn").forEach((btn) => {
      const active = btn.dataset.calLang === this.calLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const labels = CALIBRATION_TAB_LABELS[this.calLang];
    const scripts = CALIBRATION_SCRIPTS[this.calLang];
    const tabWarm = document.getElementById("tab-warm");
    const tabUrgent = document.getElementById("tab-urgent");
    const tabThanks = document.getElementById("tab-thanks");
    if (tabWarm) tabWarm.textContent = labels.warm;
    if (tabUrgent) tabUrgent.textContent = labels.urgent;
    if (tabThanks) tabThanks.textContent = labels.thanks;

    const pWarm = document.querySelector("#panel-warm p");
    const pUrgent = document.querySelector("#panel-urgent p");
    const pThanks = document.querySelector("#panel-thanks p");
    if (pWarm) pWarm.textContent = `“${scripts.warm}”`;
    if (pUrgent) pUrgent.textContent = `“${scripts.urgent}”`;
    if (pThanks) pThanks.textContent = `“${scripts.thanks}”`;

    if (this.el.consentPhraseText) {
      this.el.consentPhraseText.textContent = CONSENT_PHRASES[this.calLang];
    }
  }

  async connectColab(url, { silentFallback = false } = {}) {
    const cleanUrl = normalizeUrl(url);
    this.updateStatus("Connecting Colab GPU…", "loading");
    this.setEngineOptionStatus("colab", "Checking tunnel…", "");

    try {
      const res = await fetch(`${cleanUrl}/health`, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data?.ok) throw new Error("Health check returned not ok");

      this.colabUrl = cleanUrl;
      this.colabInfo = data;
      this.engineMode = "colab";
      sessionStorage.setItem(COLAB_STORAGE_KEY, cleanUrl);
      this.el.colabUrlInput.value = cleanUrl;
      this.setEngineOptionStatus(
        "colab",
        `Connected (${data.gpu || "GPU"}${data.drive_saved ? " · Drive" : ""})`,
        "ready"
      );
      this.el.engineBanner.hidden = true;
      this.el.authGateModal.hidden = true;
      this.setPageLocked(false);
      this.updateStatus("Colab GPU · Qwen3-TTS", "ready");
      this.setEngineModeUI();
      await this.loadColabVoices();
      this.setBusyControls(false);
      this.syncButtons();
      this.toggleEnginePopover(false);
      return true;
    } catch (err) {
      this.setEngineOptionStatus("colab", `Could not reach tunnel: ${err.message}`, "error");
      if (!silentFallback) {
        this.updateStatus(
          this.isEngineReady() ? this.el.statusText.textContent : "Connection failed",
          this.isEngineReady() ? "ready" : "error"
        );
      }
      return false;
    }
  }

  async connectGemini(baseUrl, { silentFallback = false } = {}) {
    const cleanUrl = normalizeUrl(baseUrl || DEFAULT_GEMINI_URL);
    this.updateStatus("Connecting Gemini TTS…", "loading");
    this.setEngineOptionStatus("gemini", "Checking server…", "");

    try {
      const res = await fetch(`${cleanUrl}/api/gemini/health`, {
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data?.ok || !data?.configured) {
        throw new Error(data?.configured === false ? "GEMINI_API_KEY not configured on server" : "Server unavailable");
      }

      this.geminiUrl = cleanUrl;
      this.geminiInfo = data;
      this.geminiAuthRequired = Boolean(data.authRequired);
      this.engineMode = "gemini";
      if (cleanUrl !== window.location.origin && cleanUrl !== DEFAULT_GEMINI_URL) {
        localStorage.setItem(GEMINI_STORAGE_KEY, cleanUrl);
      }
      this.el.geminiUrlInput.value = cleanUrl;
      this.renderGeminiQuota(data.quota);
      this.el.engineBanner.hidden = true;
      this.updateStatus("Gemini 3.8 Flash TTS", "ready");
      this.setEngineModeUI();
      this.toggleEnginePopover(false);

      if (this.geminiAuthRequired) {
        if (this.accessCode) {
          this.setPageLocked(true);
          this.setEngineOptionStatus("gemini", "Connected · verifying code…", "");
          const loaded = await this.loadGeminiVoices();
          if (loaded) {
            this.el.geminiAuthStatus.textContent = "Unlocked";
            this.el.geminiAuthBar.hidden = false;
            this.el.authGateModal.hidden = true;
            this.setPageLocked(false);
            this.setEngineOptionStatus("gemini", "Unlocked · ready", "ready");
          }
        } else {
          this.el.geminiAuthBar.hidden = true;
          this.geminiReplicatedVoices = [];
          this.geminiPrebuiltVoices = [];
          this.renderVoiceList();
          this.setEngineOptionStatus("gemini", "Connected · code required", "ready");
          this.showAuthGate();
        }
      } else {
        this.el.authGateModal.hidden = true;
        this.el.geminiAuthBar.hidden = true;
        this.setPageLocked(false);
        this.setEngineOptionStatus("gemini", "Connected · ready", "ready");
        await this.loadGeminiVoices();
      }
      this.syncGeminiReplicateButton();
      this.setBusyControls(false);
      this.syncButtons();
      return true;
    } catch (err) {
      this.setEngineOptionStatus("gemini", `Could not connect: ${err.message}`, "error");
      if (!silentFallback) {
        this.updateStatus(
          this.isEngineReady() ? this.el.statusText.textContent : "Connection failed",
          this.isEngineReady() ? "ready" : "error"
        );
      }
      return false;
    }
  }

  renderGeminiQuota(quota) {
    if (!quota) return;
    this.geminiQuota = quota;
    const charsUsed = Number(quota.charsUsed || 0).toLocaleString();
    const charsLimit = Number(quota.charsLimit || 0).toLocaleString();
    const reqUsed = Number(quota.requestsUsed || 0);
    const reqLimit = Number(quota.requestsLimit || 0);
    this.el.geminiQuotaLine.textContent = `Today: ${charsUsed} / ${charsLimit} chars · ${reqUsed} / ${reqLimit} runs`;
    this.el.geminiQuotaLine.hidden = false;
  }

  setPageLocked(locked) {
    document.body.classList.toggle("is-locked", locked);
    const page = document.querySelector(".page");
    if (page) {
      if (locked) page.setAttribute("aria-hidden", "true");
      else page.removeAttribute("aria-hidden");
    }
  }

  showAuthGate(errorMessage = "") {
    this.setPageLocked(true);
    this.el.authGateModal.hidden = false;
    if (errorMessage) {
      this.el.authGateError.textContent = errorMessage;
      this.el.authGateError.hidden = false;
    } else {
      this.el.authGateError.hidden = true;
    }
    setTimeout(() => this.el.accessCodeInput?.focus(), 40);
  }

  handleGeminiAuthFailure(message = "Please enter the access code.") {
    this.accessCode = "";
    localStorage.removeItem(ACCESS_CODE_STORAGE_KEY);
    this.el.geminiAuthBar.hidden = true;
    this.geminiReplicatedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.renderVoiceList();
    this.setEngineOptionStatus("gemini", "Locked · code required", "");
    this.showAuthGate(message);
  }

  async unlockWithAccessCode() {
    if (!this.geminiUrl) {
      this.geminiUrl = DEFAULT_GEMINI_URL;
    }
    const code = this.el.accessCodeInput.value.trim();
    if (!code) {
      this.showAuthGate("Enter the access code.");
      return;
    }

    this.el.btnUnlock.disabled = true;
    this.el.btnUnlock.textContent = "Checking…";
    this.el.authGateError.hidden = true;

    try {
      const res = await fetch(`${this.geminiUrl}/api/gemini/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json().catch(() => ({}));
      if (data.quota) this.renderGeminiQuota(data.quota);
      if (!res.ok) {
        this.showAuthGate(data.error || "Incorrect access code. Please try again.");
        this.el.accessCodeInput.select();
        return;
      }

      if (!this.geminiInfo) {
        this.geminiInfo = { ok: true, configured: true, authRequired: true };
        this.geminiAuthRequired = true;
        this.updateStatus("Gemini 3.8 Flash TTS", "ready");
        this.setEngineModeUI();
      }

      this.accessCode = code;
      localStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
      this.el.accessCodeInput.value = "";
      this.el.authGateModal.hidden = true;
      this.el.authGateError.hidden = true;
      this.setPageLocked(false);
      this.el.geminiAuthStatus.textContent = "Unlocked";
      this.el.geminiAuthBar.hidden = false;
      this.setEngineOptionStatus("gemini", "Unlocked · ready", "ready");
      await this.loadGeminiVoices();
      this.syncGeminiReplicateButton();
      this.setBusyControls(false);
      this.syncButtons();
    } catch (err) {
      this.showAuthGate(`Could not verify code: ${err.message}`);
    } finally {
      this.el.btnUnlock.disabled = false;
      this.el.btnUnlock.textContent = "Unlock Studio";
    }
  }

  lockStudio() {
    this.accessCode = "";
    localStorage.removeItem(ACCESS_CODE_STORAGE_KEY);
    this.el.geminiAuthBar.hidden = true;
    this.el.accessCodeInput.value = "";
    this.geminiReplicatedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.renderVoiceList();
    this.setEngineOptionStatus("gemini", "Locked · code required", "");
    this.toggleEnginePopover(false);
    this.showAuthGate();
  }

  async getGeminiAuthHeaders() {
    if (!this.geminiAuthRequired) return {};
    if (!this.accessCode) {
      this.showAuthGate("Enter the access code.");
      throw new Error("Access code required.");
    }
    return { "X-Access-Code": this.accessCode };
  }

  switchToLocal() {
    this.engineMode = "local";
    this.setPageLocked(false);
    this.setEngineModeUI();
    this.loadSavedVoices();
    if (!this.workerInitialized) {
      this.initWorker();
    } else if (this.isWorkerReady) {
      this.el.engineBanner.hidden = true;
      this.updateStatus("Ready · 100% Local", "ready");
      this.activeVoice = this.activeSavedVoiceId !== null ? "custom" : this.builtinVoices[0] || "alba";
      this.renderVoiceList();
      this.updateActiveVoiceChip();
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  // ── Worker Lifecycle (Local Pocket TTS) ──

  initWorker() {
    this.workerInitialized = true;
    this.updateStatus("Loading…", "loading");
    this.setBanner(
      "Loading local voice engine…",
      "First visit downloads and caches the open-source INT8 model in your browser so future visits start quickly. Audio never leaves your device."
    );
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
      if (this.engineMode !== "local") return;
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
    if (this.engineMode !== "local" && msg.type !== "loaded" && msg.type !== "voices_loaded") {
      return;
    }

    switch (msg.type) {
      case "status":
        if (this.engineMode !== "local") return;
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
        if (this.engineMode === "local") {
          if (!this.customVoiceLoaded) {
            this.activeVoice = msg.defaultVoice || this.builtinVoices[0] || "alba";
          }
          this.renderVoiceList();
          this.updateActiveVoiceChip();
        }
        break;

      case "bundle_loaded":
        this.el.engineBanner.hidden = true;
        this.setBusyControls(false);
        this.syncButtons();
        break;

      case "loaded":
        this.isWorkerReady = true;
        if (this.engineMode === "local") {
          this.el.engineBanner.hidden = true;
          this.updateStatus("Ready · 100% Local", "ready");
          this.setBusyControls(false);
          this.syncButtons();
        }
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

  // ── Audio Context & Shared WAV Encoding ──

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

  async encodeBlobTo24kWav(blob, maxSeconds) {
    await this.ensureAudioContext();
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

    const originalDuration = pcmMono.length / SAMPLE_RATE;
    const maxSamples = Math.floor(SAMPLE_RATE * maxSeconds);
    const clipped =
      pcmMono.length > maxSamples ? pcmMono.slice(0, maxSamples) : new Float32Array(pcmMono);
    const wavBuffer = this.float32ToWav(clipped, SAMPLE_RATE);
    const wavBlob = new Blob([wavBuffer], { type: "audio/wav" });

    return {
      wavBlob,
      pcm: clipped,
      duration: clipped.length / SAMPLE_RATE,
      originalDuration,
    };
  }

  // ── Microphone Recording (Independent Permission & Sample Clips) ──

  getActiveCalibrationScript() {
    const scripts = CALIBRATION_SCRIPTS[this.calLang] || CALIBRATION_SCRIPTS.en;
    return scripts[this.activeCalTab] || scripts.warm;
  }

  configureRecordingPromptUI() {
    if (this.recordingTarget === "consent") {
      this.el.recStatusLabel.textContent = "Recording permission…";
      this.el.recPromptBox.hidden = false;
      this.el.recPromptText.textContent = CONSENT_PHRASES[this.calLang];
      this.el.btnStopRecordLabel.textContent = "Stop Recording";
    } else {
      this.el.recStatusLabel.textContent = "Recording voice sample…";
      this.el.recPromptBox.hidden = false;
      this.el.recPromptText.textContent = this.getActiveCalibrationScript();
      this.el.btnStopRecordLabel.textContent = "Stop Recording";
    }
  }

  startPhaseTimer() {
    clearInterval(this.recordingTimer);
    this.recordingSeconds = 0;
    this.el.recTimer.textContent = `00:00 / ${formatTimecode(this.recordingMaxSeconds)}`;
    this.recordingTimer = setInterval(() => {
      this.recordingSeconds += 1;
      this.el.recTimer.textContent = `${formatTimecode(this.recordingSeconds)} / ${formatTimecode(this.recordingMaxSeconds)}`;
      if (this.recordingSeconds >= this.recordingMaxSeconds) {
        this.stopRecording();
      }
    }, 1000);
  }

  createMediaRecorderForStream(stream) {
    const mimeType = this.getSupportedMime();
    const rec = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
    };
    rec.onstop = async () => {
      const finishedTarget = this.recordingTarget;
      const blobType = rec.mimeType || "audio/webm";
      const blob = new Blob(this.recordedChunks, { type: blobType });
      this.recordedChunks = [];

      this.teardownMicMeter();
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      clearInterval(this.recordingTimer);
      this.el.recordingPanel.hidden = true;
      this.el.recPromptBox.hidden = true;
      this.el.consentControls.hidden = false;
      this.el.inputControls.hidden = false;

      if (blob.size === 0) {
        this.setCloneStatus("Recording was empty — please try again.", "error");
        return;
      }
      if (finishedTarget === "consent") {
        await this.processGeminiConsentClip(blob, "recorded permission");
      } else {
        await this.processVoiceClip(blob, "recorded clip");
      }
    };
    return rec;
  }

  async startRecording(target = "reference") {
    if (!this.isEngineReady() || this.isGenerating || this.isEncoding) return;
    if (this.mediaRecorder && this.mediaRecorder.state === "recording") return;

    this.recordingTarget = target === "consent" ? "consent" : "reference";
    this.recordingMaxSeconds =
      this.recordingTarget === "consent" ? CONSENT_MAX_SECONDS : this.getMaxCloneSeconds();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      this.micStream = stream;
      this.recordedChunks = [];
      this.mediaRecorder = this.createMediaRecorderForStream(stream);

      if (this.recordingTarget === "consent") {
        this.el.consentControls.hidden = true;
      } else {
        this.el.inputControls.hidden = true;
      }
      this.el.recordingPanel.hidden = false;
      this.configureRecordingPromptUI();
      this.startMicMeter(stream);
      this.mediaRecorder.start(100);
      this.startPhaseTimer();
    } catch (err) {
      this.el.consentControls.hidden = false;
      this.el.inputControls.hidden = false;
      this.setCloneStatus(`Microphone unavailable: ${err.message}`, "error");
    }
  }

  stopRecording() {
    if (!this.mediaRecorder || this.mediaRecorder.state !== "recording") return;
    this.mediaRecorder.stop();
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
    if (!this.isEngineReady()) {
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
      const maxSec = this.getMaxCloneSeconds();
      this.setCloneStatus(`Preparing ${label}…`, "");
      const { wavBlob, pcm, duration, originalDuration } = await this.encodeBlobTo24kWav(blob, maxSec);
      this.lastClonedDuration = duration;

      if (originalDuration > maxSec + 0.25) {
        this.el.cloneNote.textContent = `Clip was ${originalDuration.toFixed(1)}s — trimmed to the first ${maxSec}s.`;
        this.el.cloneNote.hidden = false;
      } else if (originalDuration < 3) {
        this.el.cloneNote.textContent = `Short clip (${originalDuration.toFixed(1)}s) — 10–15 seconds of clear speech gives the best likeness.`;
        this.el.cloneNote.hidden = false;
      }

      if (this.refAudioUrl) URL.revokeObjectURL(this.refAudioUrl);
      this.refAudioUrl = URL.createObjectURL(wavBlob);
      this.el.refAudio.src = this.refAudioUrl;
      this.el.previewBarLabel.textContent = label === "recorded clip" ? "Recorded sample preview" : label;
      this.el.previewBarDuration.textContent = formatTimecode(duration);

      if (this.engineMode === "colab") {
        this.pendingColabWavBlob = wavBlob;
        this.isEncoding = false;
        this.setCloneStatus("Sample ready — name it to clone on Colab GPU", "ready");
        this.el.btnOpenSave.hidden = false;
        this.setBusyControls(false);
        this.syncButtons();
        this.openSaveModal();
        return;
      }

      if (this.engineMode === "gemini") {
        this.geminiRefWavBlob = wavBlob;
        this.geminiRefDuration = duration;
        this.isEncoding = false;
        this.el.geminiRefStatus.textContent = `Ready · ${duration.toFixed(1)}s`;
        this.el.geminiRefStatus.className = "step-pill-status is-ready";
        this.setCloneStatus(
          this.geminiConsentWavBlob
            ? "Both clips ready — name the voice and save."
            : "Voice sample ready — now add the permission clip.",
          "ready"
        );
        this.syncGeminiReplicateButton();
        this.setBusyControls(false);
        this.syncButtons();
        return;
      }

      // Local Pocket TTS worker
      this.lastClonedPCM = new Float32Array(pcm);
      this.isLoadingSavedVoice = false;
      this.setCloneStatus("Extracting voice embedding…", "");
      this.worker.postMessage({ type: "encode_voice", data: { audio: pcm } }, [pcm.buffer]);
    } catch (err) {
      this.isEncoding = false;
      if (this.engineMode === "gemini") {
        this.el.geminiRefStatus.textContent = "Error";
        this.el.geminiRefStatus.className = "step-pill-status is-error";
      }
      this.setCloneStatus(`Could not read audio clip: ${err.message}`, "error");
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async processGeminiConsentClip(blob, label) {
    this.isEncoding = true;
    this.setBusyControls(true);
    try {
      this.el.geminiConsentStatus.textContent = "Converting…";
      this.el.geminiConsentStatus.className = "step-pill-status";
      const { wavBlob, duration } = await this.encodeBlobTo24kWav(blob, CONSENT_MAX_SECONDS);
      this.geminiConsentWavBlob = wavBlob;
      this.geminiConsentDuration = duration;
      this.el.geminiConsentStatus.textContent = `Ready · ${duration.toFixed(1)}s`;
      this.el.geminiConsentStatus.className = "step-pill-status is-ready";
      this.setCloneStatus(
        this.geminiRefWavBlob
          ? "Both clips ready — name the voice and save."
          : "Permission clip ready — now add a voice sample.",
        "ready"
      );
    } catch (err) {
      this.el.geminiConsentStatus.textContent = "Error";
      this.el.geminiConsentStatus.className = "step-pill-status is-error";
      this.setCloneStatus(`Could not read ${label}: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      this.setBusyControls(false);
      this.syncGeminiReplicateButton();
      this.syncButtons();
    }
  }

  syncGeminiReplicateButton() {
    this.el.btnGeminiReplicate.disabled =
      !(this.geminiRefWavBlob && this.geminiConsentWavBlob) ||
      this.isEncoding ||
      this.isGenerating;
  }

  // ── Colab GPU Voices API ──

  async loadColabVoices() {
    if (!this.colabUrl) return;
    try {
      const res = await fetch(`${this.colabUrl}/voices`, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.colabVoices = Array.isArray(data.voices) ? data.voices : [];
      if (this.colabVoices.length > 0 && !this.colabVoices.some((v) => v.id === this.activeVoice)) {
        this.activeVoice = this.colabVoices[0].id;
      } else if (this.colabVoices.length === 0) {
        this.activeVoice = "";
      }
      this.renderVoiceList();
      this.updateActiveVoiceChip();
      this.syncButtons();
    } catch (err) {
      this.setCloneStatus(`Could not load Colab voices: ${err.message}`, "error");
    }
  }

  async uploadColabVoice(name) {
    if (!this.pendingColabWavBlob || !this.colabUrl) return;
    this.isEncoding = true;
    this.setBusyControls(true);
    this.setCloneStatus("Uploading, transcribing & cloning on Colab GPU…", "");

    try {
      const form = new FormData();
      form.append("audio", this.pendingColabWavBlob, "reference.wav");
      form.append("name", name);
      form.append("transcript", "");

      const res = await fetch(`${this.colabUrl}/voices`, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(120000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || data.error || `HTTP ${res.status}`);

      this.pendingColabWavBlob = null;
      this.el.btnOpenSave.hidden = true;
      const newVoice = data.voice;
      if (newVoice?.id) {
        this.activeVoice = newVoice.id;
      }
      this.setCloneStatus(
        `Cloned "${newVoice?.name || name}" on Colab GPU${this.colabInfo?.drive_saved ? " & saved to Drive" : ""}!`,
        "ready"
      );
      await this.loadColabVoices();
    } catch (err) {
      this.setCloneStatus(`Colab cloning failed: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async deleteColabVoice(id) {
    if (!this.colabUrl) return;
    try {
      const res = await fetch(`${this.colabUrl}/voices/${encodeURIComponent(id)}`, {
        method: "DELETE",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (this.activeVoice === id) this.activeVoice = "";
      await this.loadColabVoices();
    } catch (err) {
      this.setCloneStatus(`Could not delete voice: ${err.message}`, "error");
    }
  }

  // ── Gemini 3.8 Flash TTS Voices API ──

  async loadGeminiVoices() {
    if (!this.geminiUrl) return;
    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const res = await fetch(`${this.geminiUrl}/api/gemini/voices`, {
        headers: authHeaders,
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => ({}));
      if (data.quota) this.renderGeminiQuota(data.quota);
      if (res.status === 401 || data.code === "AUTH_REQUIRED" || data.code === "INVALID_CODE") {
        this.handleGeminiAuthFailure(data.error || "Please enter the access code.");
        return false;
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      this.geminiReplicatedVoices = Array.isArray(data.replicated) ? data.replicated : [];
      this.geminiPrebuiltVoices = Array.isArray(data.prebuilt) ? data.prebuilt : [];

      const all = [...this.geminiReplicatedVoices, ...this.geminiPrebuiltVoices];
      if (!all.some((v) => v.id === this.activeVoice)) {
        this.activeVoice = all[0]?.id || "Kore";
      }
      this.renderVoiceList();
      this.updateActiveVoiceChip();
      this.syncButtons();
      return true;
    } catch (err) {
      this.setCloneStatus(`Could not load Gemini voices: ${err.message}`, "error");
      return false;
    }
  }

  async createGeminiReplicatedVoice() {
    if (!this.geminiUrl || !this.geminiRefWavBlob || !this.geminiConsentWavBlob) return;
    const displayName = this.el.geminiVoiceName.value.trim() || "Replicated Voice";
    this.isEncoding = true;
    this.setBusyControls(true);
    this.syncGeminiReplicateButton();
    this.setCloneStatus("Verifying consent & replicating voice… (~10s)", "");

    try {
      const [authHeaders, sourceAudioBase64, consentAudioBase64] = await Promise.all([
        this.getGeminiAuthHeaders(),
        blobToBase64(this.geminiRefWavBlob),
        blobToBase64(this.geminiConsentWavBlob),
      ]);

      const res = await fetch(`${this.geminiUrl}/api/gemini/voices`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          displayName,
          sourceAudioBase64,
          sourceMimeType: "audio/wav",
          consentAudioBase64,
          consentMimeType: "audio/wav",
        }),
        signal: AbortSignal.timeout(90000),
      });

      const data = await res.json().catch(() => ({}));
      if (data.quota) this.renderGeminiQuota(data.quota);
      if (res.status === 401 || data.code === "AUTH_REQUIRED" || data.code === "INVALID_CODE") {
        this.handleGeminiAuthFailure(data.error || "Please enter the access code.");
        throw new Error(data.error || "Unauthorized");
      }
      if (!res.ok) {
        throw new Error(data.error || `Voice replication failed (HTTP ${res.status})`);
      }

      const newVoice = data.voice;
      if (newVoice?.id) {
        this.activeVoice = newVoice.id;
      }
      this.geminiRefWavBlob = null;
      this.geminiConsentWavBlob = null;
      this.el.geminiVoiceName.value = "";
      this.el.geminiRefStatus.textContent = "Not recorded";
      this.el.geminiRefStatus.className = "step-pill-status";
      this.el.geminiConsentStatus.textContent = "Not recorded";
      this.el.geminiConsentStatus.className = "step-pill-status";
      this.setCloneStatus(`Saved "${newVoice?.display_name || displayName}"`, "ready");
      await this.loadGeminiVoices();
    } catch (err) {
      this.setCloneStatus(`Replication failed: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      this.syncGeminiReplicateButton();
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async deleteGeminiVoice(id) {
    if (!this.geminiUrl) return;
    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const res = await fetch(`${this.geminiUrl}/api/gemini/voices/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: authHeaders,
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || data.code === "AUTH_REQUIRED" || data.code === "INVALID_CODE") {
        this.handleGeminiAuthFailure(data.error || "Please enter the access code.");
        return;
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (this.activeVoice === id) this.activeVoice = "";
      await this.loadGeminiVoices();
    } catch (err) {
      this.setCloneStatus(`Could not delete Gemini voice: ${err.message}`, "error");
    }
  }

  // ── IndexedDB Saved Voices (Local Pocket TTS) ──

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
      if (this.isWorkerReady && this.worker) {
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
        if (this.engineMode === "local") this.renderVoiceList();
      };
    } catch {
      this.savedVoices = [];
      if (this.engineMode === "local") this.renderVoiceList();
    }
  }

  // ── Voice Library Rendering ──

  renderVoiceList() {
    const list = this.el.voiceList;
    list.innerHTML = "";

    if (this.engineMode === "colab") {
      const count = this.colabVoices.length;
      this.el.voicesCount.textContent = `${count} ${count === 1 ? "voice" : "voices"}`;
      if (count === 0) {
        const empty = document.createElement("div");
        empty.className = "voice-list__empty";
        empty.textContent = "Record or upload a voice clip above to clone it on Colab GPU.";
        list.appendChild(empty);
        return;
      }
      for (const v of this.colabVoices) {
        const row = this.createVoiceRow({
          icon: ICON_CUSTOM,
          name: v.name || "Saved Voice",
          meta: `Qwen3-TTS · ${v.duration || 0}s sample${this.colabInfo?.drive_saved ? " · Drive" : ""}`,
          isActive: this.activeVoice === v.id,
          onSelect: () => {
            if (this.isGenerating || this.isEncoding) return;
            this.activeVoice = v.id;
            this.renderVoiceList();
            this.updateActiveVoiceChip();
            this.syncButtons();
          },
          onDelete: () => this.deleteColabVoice(v.id),
        });
        list.appendChild(row);
      }
      return;
    }

    if (this.engineMode === "gemini") {
      const total = this.geminiReplicatedVoices.length + this.geminiPrebuiltVoices.length;
      this.el.voicesCount.textContent = `${total} ${total === 1 ? "voice" : "voices"}`;
      if (total === 0) {
        const empty = document.createElement("div");
        empty.className = "voice-list__empty";
        empty.textContent = "No Gemini voices returned yet.";
        list.appendChild(empty);
        return;
      }
      for (const v of this.geminiReplicatedVoices) {
        const row = this.createVoiceRow({
          icon: ICON_CUSTOM,
          name: v.display_name || v.id,
          meta: "Saved voice",
          isActive: this.activeVoice === v.id,
          onSelect: () => {
            if (this.isGenerating || this.isEncoding) return;
            this.activeVoice = v.id;
            this.renderVoiceList();
            this.updateActiveVoiceChip();
            this.syncButtons();
          },
          onDelete: () => this.deleteGeminiVoice(v.id),
        });
        list.appendChild(row);
      }
      if (this.geminiPrebuiltVoices.length > 0) {
        const details = document.createElement("details");
        details.className = "prebuilt-group";
        if (this.geminiReplicatedVoices.length === 0) {
          details.open = true;
        }
        const summary = document.createElement("summary");
        summary.className = "prebuilt-group__summary";
        summary.textContent = `More studio voices (${this.geminiPrebuiltVoices.length})`;
        details.appendChild(summary);

        const groupList = document.createElement("div");
        groupList.className = "prebuilt-group__list";
        for (const v of this.geminiPrebuiltVoices) {
          const desc = v.accent || v.language_code || v.persona || "Studio";
          const row = this.createVoiceRow({
            icon: ICON_BUILTIN,
            name: v.display_name || v.id,
            meta: desc,
            isActive: this.activeVoice === v.id,
            onSelect: () => {
              if (this.isGenerating || this.isEncoding) return;
              this.activeVoice = v.id;
              this.renderVoiceList();
              this.updateActiveVoiceChip();
              this.syncButtons();
            },
          });
          groupList.appendChild(row);
        }
        details.appendChild(groupList);
        list.appendChild(details);
      }
      return;
    }

    // Local Pocket TTS list
    const total = this.savedVoices.length + this.builtinVoices.length;
    this.el.voicesCount.textContent = `${total} ${total === 1 ? "voice" : "voices"}`;

    if (total === 0) {
      const empty = document.createElement("div");
      empty.className = "voice-list__empty";
      empty.textContent = "Voices will appear here once the local engine loads.";
      list.appendChild(empty);
      return;
    }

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
          <span class="voice-row__name" title="${this.escapeHtml(name)}">${this.escapeHtml(name)}</span>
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
    let label = "";
    if (this.engineMode === "colab") {
      const found = this.colabVoices.find((v) => v.id === this.activeVoice);
      label = found ? found.name : "None";
    } else if (this.engineMode === "gemini") {
      const all = [...this.geminiReplicatedVoices, ...this.geminiPrebuiltVoices];
      const found = all.find((v) => v.id === this.activeVoice);
      label = found ? found.display_name || found.id : this.activeVoice || "None";
    } else if (this.activeVoice === "custom") {
      label = this.activeCustomLabel;
    } else {
      const persona = VOICE_PERSONAS[this.activeVoice];
      label = persona
        ? `${persona.label} — ${persona.desc}`
        : this.activeVoice.charAt(0).toUpperCase() + this.activeVoice.slice(1);
    }
    this.el.activeVoiceLabel.textContent = label;
    if (this.el.activeVoiceChip) {
      this.el.activeVoiceChip.title = label;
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
    this.closeSaveModal();
    if (this.engineMode === "colab") {
      await this.uploadColabVoice(name);
    } else {
      await this.saveVoice(name);
    }
  }

  // ── Generation & Output Deck ──

  async generate() {
    if (!this.isEngineReady() || this.isGenerating || this.isEncoding) return;
    const text = this.el.textInput.value.trim();
    if (!text) return;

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
    this.el.btnGenerate.disabled = true;
    this.el.generateLabel.textContent = "Creating audio…";
    this.el.btnStop.hidden = false;
    this.setBusyControls(true);

    if (this.engineMode === "colab") {
      this.el.outputNote.textContent = "Creating audio on Colab GPU…";
      await this.generateViaColab(text);
      return;
    }

    if (this.engineMode === "gemini") {
      this.el.outputNote.textContent = "Creating audio with Gemini…";
      await this.generateViaGemini(text);
      return;
    }

    // Local Pocket TTS streaming generation
    await this.ensureAudioContext();
    if (this.player?.initPromise) await this.player.initPromise;
    this.el.waveformBars.hidden = true;
    this.el.waveformCanvas.hidden = false;
    this.el.outputNote.textContent = "Creating audio in your browser…";
    this.player.reset();
    this.worker.postMessage({ type: "generate", data: { text, voice: this.activeVoice } });
  }

  async generateViaColab(text) {
    this.activeAbortController = new AbortController();
    try {
      const res = await fetch(`${this.colabUrl}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voice_id: this.activeVoice,
          language: this.el.langSelect.value,
        }),
        signal: this.activeAbortController.signal,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || errData.error || `HTTP ${res.status}`);
      }
      const wavBlob = await res.blob();
      await this.loadGeneratedWavBlob(wavBlob, this.colabInfo?.engine || "Colab GPU");
    } catch (err) {
      if (err.name === "AbortError") {
        this.el.outputNote.textContent = "Generation stopped.";
      } else {
        this.el.outputNote.textContent = `Colab generation error: ${err.message}`;
      }
    } finally {
      this.activeAbortController = null;
      this.isGenerating = false;
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async generateViaGemini(text) {
    this.activeAbortController = new AbortController();
    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const style = this.el.styleInput.value.trim();
      const res = await fetch(`${this.geminiUrl}/api/gemini/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          text,
          voice: this.activeVoice,
          style,
        }),
        signal: this.activeAbortController.signal,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (errData.quota) this.renderGeminiQuota(errData.quota);
        if (res.status === 401 || errData.code === "AUTH_REQUIRED" || errData.code === "INVALID_CODE") {
          this.handleGeminiAuthFailure(errData.error || "Please enter the access code.");
        }
        throw new Error(errData.error || `HTTP ${res.status}`);
      }
      const wavBlob = await res.blob();
      await this.loadGeneratedWavBlob(wavBlob, "Gemini 3.8 Flash TTS");
      fetch(`${this.geminiUrl}/api/gemini/health`, { signal: AbortSignal.timeout(4000) })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d?.quota && this.renderGeminiQuota(d.quota))
        .catch(() => {});
    } catch (err) {
      if (err.name === "AbortError") {
        this.el.outputNote.textContent = "Generation stopped.";
      } else {
        this.el.outputNote.textContent = `Gemini generation error: ${err.message}`;
      }
    } finally {
      this.activeAbortController = null;
      this.isGenerating = false;
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async loadGeneratedWavBlob(wavBlob, notePrefix) {
    await this.ensureAudioContext();
    const arrayBuffer = await wavBlob.arrayBuffer();
    const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer.slice(0));
    const samples = audioBuffer.getChannelData(0);
    const peaks = this.computePeaks(samples, WAVE_BAR_COUNT);
    this.buildWaveformBars(peaks);

    this.lastAudioDuration = audioBuffer.duration;
    if (this.lastAudioUrl) URL.revokeObjectURL(this.lastAudioUrl);
    this.lastAudioUrl = URL.createObjectURL(wavBlob);

    this.el.waveformCanvas.hidden = true;
    this.el.waveformBars.hidden = false;
    this.el.outputAudio.src = this.lastAudioUrl;
    this.el.btnPlayOutput.disabled = false;
    this.el.btnDownload.disabled = false;
    this.el.deckStatusIcon.classList.add("is-ready");
    this.el.playerTime.textContent = `00:00 / ${formatTimecode(this.lastAudioDuration)}`;
    this.el.scrubberFill.style.width = "0%";
    const elapsedSec = ((performance.now() - this.generationStartTime) / 1000).toFixed(1);
    this.el.outputNote.textContent = `Ready · ${notePrefix} (${this.lastAudioDuration.toFixed(1)}s audio in ${elapsedSec}s)`;
  }

  stop() {
    this.isGenerating = false;
    clearTimeout(this.finalizeTimer);
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.engineMode === "local" && this.worker) {
      this.worker.postMessage({ type: "stop" });
      this.player?.reset();
      this.buildDownloadBlob();
    }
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
    const duration =
      Number.isFinite(this.el.outputAudio.duration) && this.el.outputAudio.duration > 0
        ? this.el.outputAudio.duration
        : this.lastAudioDuration;
    const current = forcedRatio !== null ? forcedRatio * duration : this.el.outputAudio.currentTime;
    const ratio =
      forcedRatio !== null ? forcedRatio : duration > 0 ? Math.min(1, current / duration) : 0;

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
    a.download = `charity-voiceover-${this.engineMode}-${stamp}.wav`;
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
    const disabled = busy || !this.isEngineReady();
    this.el.btnRecord.disabled = disabled;
    this.el.btnRecordConsent.disabled = disabled;
    this.el.langSelect.disabled = disabled || this.engineMode === "gemini";
    this.el.dropzone.classList.toggle("is-disabled", disabled);
    this.el.consentDropzone.classList.toggle("is-disabled", disabled);
    this.el.voiceList.classList.toggle("is-disabled", disabled);
    this.syncGeminiReplicateButton();
    if (!busy && !this.isGenerating) {
      this.el.btnStop.hidden = true;
      this.el.generateLabel.textContent = "Create Audio";
    }
  }

  syncButtons() {
    const hasScript = this.el.textInput.value.trim().length > 0;
    const hasVoice = Boolean(this.activeVoice);
    this.el.btnGenerate.disabled =
      !this.isEngineReady() ||
      this.isGenerating ||
      this.isEncoding ||
      !hasScript ||
      !hasVoice;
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
