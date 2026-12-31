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

const DEFAULT_TONE_STYLE =
  "Natural, unscripted conversational delivery matching the speaker's authentic voice and rhythm, sincere with gentle pauses";

const CONSENT_PHRASES = {
  en: "I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model.",
  bn: "আমি এই ভয়েসের মালিক এবং আমি একটি সিন্থেটিক ভয়েস মডেল তৈরি করতে এই ভয়েস ব্যবহার করে Google-এর সাথে সম্মতি দিচ্ছি।",
  ar: "أنا مالك هذا الصوت وأوافق على أن تستخدم Google هذا الصوت لإنشاء نموذج صوتي اصطناعي.",
  hi: "मैं इस आवाज का मालिक हूं और मैं सिंथेटिक आवाज मॉडल बनाने के लिए Google को इस आवाज का उपयोग करने की सहमति देता हूं",
  ta: "நான் இந்த குரலின் உரிமையாளர் மற்றும் செயற்கை குரல் மாதிரியை உருவாக்க இந்த குரலை பயன்படுத்த குகல்க்கு நான் ஒப்புக்கொள்கிறேன்.",
  te: "నేను ఈ వాయిస్ యజమానిని మరియు సింథటిక్ వాయిస్ మోడల్ను రూపొందించడానికి ఈ వాయిస్ను ఉపయోగించడానికి Googleకి నేను సమ్మతిస్తున్నాను.",
  kn: "ನಾನು ಈ ಧ್ವನಿಯ ಮಾಲೀಕನಾಗಿದ್ದು, ಸಂಶ್ಲೇಷಿತ ಧ್ವನಿ ಮಾದರಿಯನ್ನು ರಚಿಸಲು ಈ ಧ್ವನಿಯನ್ನು ಬಳಸಲು Google ಗೆ ನಾನು ಸಮ್ಮತಿಸುತ್ತೇನೆ.",
  ml: "ഈ ശബ്ദത്തിന്റെ ഉടമ ഞാനാണ്, ഒരു സിന്തറ്റിക് വോയ്സ് മോഡൽ സൃഷ്ടിക്കാൻ ഈ ശബ്ദം ഉപയോഗിക്കുന്നതിന് ഞാൻ Google-ന് സമ്മതം നൽകുന്നു.",
  es: "Soy el propietario de esta voz y doy mi consentimiento para que Google la utilice para crear un modelo de voz sintética.",
  fr: "Je suis le propriétaire de cette voix et j'autorise Google à utiliser cette voix pour créer un modèle de voix synthétique.",
  pt: "Eu sou o proprietário desta voz e autorizo o Google a usá-la para criar um modelo de voz sintética.",
  it: "Sono il proprietario di questa voce e acconsento che Google la utilizzi per creare un modello di voce sintetica.",
  nl: "Ik ben de eigenaar van deze stem en ik geef Google toestemming om deze stem te gebruiken om een synthetisch stemmodel te maken.",
  pl: "Jestem właścicielem tego głosu i wyrażam zgodę na wykorzystanie go przez Google w celu utworzenia syntetycznego modelu głosu.",
  ru: "Я являюсь владельцем этого голоса и даю согласие Google на использование этого голоса для создания модели синтетического голоса.",
  tr: "Bu sesin sahibi benim ve Google'ın bu sesi kullanarak sentetik bir ses modeli oluşturmasına izin veriyorum.",
  id: "Saya pemilik suara ini dan saya menyetujui Google menggunakan suara ini untuk membuat model suara sintetis.",
  vi: "Tôi là chủ sở hữu giọng nói này và tôi đồng ý cho Google sử dụng giọng nói này để tạo mô hình giọng nói tổng hợp.",
  ja: "私はこの音声の所有者であり、Googleがこの音声を使用して音声合成モデルを作成することを承認します。",
  ko: "나는 이 음성의 소유자이며 구글이 이 음성을 사용하여 음성 합성 모델을 생성할 것을 허용합니다.",
  zh: "我是此声音的所有者，并授权 Google 使用此声音创建语音合成模型",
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

function base64ToBlob(base64, mimeType = "audio/wav") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function parsePcmWav(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 44) return null;
  const view = new DataView(arrayBuffer);
  const readFourCC = (off) =>
    String.fromCharCode(
      view.getUint8(off),
      view.getUint8(off + 1),
      view.getUint8(off + 2),
      view.getUint8(off + 3)
    );
  if (readFourCC(0) !== "RIFF" || readFourCC(8) !== "WAVE") return null;

  let fmt = null;
  let dataOffset = -1;
  let dataSize = 0;
  let offset = 12;

  while (offset + 8 <= view.byteLength) {
    const id = readFourCC(offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;
    if (bodyStart > view.byteLength) break;

    if (id === "fmt " && chunkSize >= 16 && bodyStart + 16 <= view.byteLength) {
      fmt = {
        audioFormat: view.getUint16(bodyStart, true),
        numChannels: view.getUint16(bodyStart + 2, true),
        sampleRate: view.getUint32(bodyStart + 4, true),
        bitsPerSample: view.getUint16(bodyStart + 14, true),
      };
    } else if (id === "data") {
      dataOffset = bodyStart;
      dataSize = Math.min(chunkSize, view.byteLength - bodyStart);
      if (fmt) break;
    }

    const padded = chunkSize + (chunkSize & 1);
    if (padded <= 0 || bodyStart + padded <= offset) break;
    offset = bodyStart + padded;
  }

  if (
    !fmt ||
    dataOffset < 0 ||
    fmt.audioFormat !== 1 ||
    fmt.bitsPerSample !== 16 ||
    fmt.numChannels < 1 ||
    fmt.sampleRate <= 0
  ) {
    return null;
  }

  const bytesPerFrame = fmt.numChannels * 2;
  const frames = Math.floor(dataSize / bytesPerFrame);
  if (frames <= 0) return null;

  const samples = new Float32Array(frames);
  if (fmt.numChannels === 1) {
    for (let i = 0; i < frames; i++) {
      samples[i] = view.getInt16(dataOffset + i * 2, true) / 32768;
    }
  } else {
    for (let i = 0; i < frames; i++) {
      let sum = 0;
      const frameBase = dataOffset + i * bytesPerFrame;
      for (let ch = 0; ch < fmt.numChannels; ch++) {
        sum += view.getInt16(frameBase + ch * 2, true) / 32768;
      }
      samples[i] = sum / fmt.numChannels;
    }
  }

  return {
    samples,
    sampleRate: fmt.sampleRate,
    duration: frames / fmt.sampleRate,
  };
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
    this.geminiCreateMode = "clone"; // "clone" | "design"
    this.geminiReplicatedVoices = [];
    this.geminiDesignedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.geminiPrebuiltNextToken = "";
    this.voiceFilterQuery = "";
    this.voiceFilterLang = "";
    this.voiceFilterGender = "";
    this.voiceSearchTimer = null;
    this.isLoadingPrebuilt = false;
    this.geminiRefWavBlob = null;
    this.geminiRefDuration = 0;
    this.geminiConsentWavBlob = null;
    this.geminiConsentDuration = 0;
    this.geminiAuthRequired = false;
    this.geminiQuota = null;
    this.accessCode = localStorage.getItem(ACCESS_CODE_STORAGE_KEY) || "";
    this.selectedToneStyle = DEFAULT_TONE_STYLE;
    this.customStyleEdited = false;

    // Wizard state
    this.wizardOpen = false;
    this.wizardStep = "consent"; // "consent" | "sample" | "save"
    this.discardRecordingOnStop = false;
    this.consentAudioUrl = null;
    this.lastFocusedBeforeWizard = null;
    this.localSampleReady = false;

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

      btnCreateVoice: document.getElementById("btn-create-voice"),
      cloneFeedback: document.getElementById("clone-feedback"),
      cloneStatus: document.getElementById("clone-status"),
      cloneNote: document.getElementById("clone-note"),

      voiceWizardModal: document.getElementById("voice-wizard-modal"),
      wizardSubtitle: document.getElementById("wizard-subtitle"),
      wizardClose: document.getElementById("wizard-close"),
      geminiCreateTabs: document.getElementById("gemini-create-tabs"),
      tabModeClone: document.getElementById("tab-mode-clone"),
      tabModeDesign: document.getElementById("tab-mode-design"),
      wizardStepper: document.getElementById("wizard-stepper"),
      stepperStepConsent: document.getElementById("stepper-step-consent"),
      stepperStepSample: document.getElementById("stepper-step-sample"),
      stepperStepSave: document.getElementById("stepper-step-save"),
      stepperSampleNum: document.getElementById("stepper-sample-num"),
      stepperSaveNum: document.getElementById("stepper-save-num"),
      wizardBody: document.getElementById("wizard-body"),
      wizardStepConsent: document.getElementById("wizard-step-consent"),
      wizardStepSample: document.getElementById("wizard-step-sample"),
      wizardStepSave: document.getElementById("wizard-step-save"),
      wizardSaveDesc: document.getElementById("wizard-save-desc"),
      wizardSummaryConsent: document.getElementById("wizard-summary-consent"),
      wizardSummaryConsentDur: document.getElementById("wizard-summary-consent-dur"),
      wizardSummarySample: document.getElementById("wizard-summary-sample"),
      wizardSummarySampleDur: document.getElementById("wizard-summary-sample-dur"),
      btnEditConsent: document.getElementById("btn-edit-consent"),
      btnEditSample: document.getElementById("btn-edit-sample"),
      wizardFeedback: document.getElementById("wizard-feedback"),
      wizardStatus: document.getElementById("wizard-status"),
      wizardStepHint: document.getElementById("wizard-step-hint"),
      wizardBtnCancel: document.getElementById("wizard-btn-cancel"),
      wizardBtnBack: document.getElementById("wizard-btn-back"),
      wizardBtnNext: document.getElementById("wizard-btn-next"),

      sampleLangToggleFallback: document.getElementById("sample-lang-toggle-fallback"),

      consentLangSelect: document.getElementById("consent-lang-select"),
      consentControls: document.getElementById("consent-controls"),
      consentDropzone: document.getElementById("consent-dropzone"),
      btnCopyConsent: document.getElementById("btn-copy-consent"),
      consentPhraseText: document.getElementById("consent-phrase-text"),
      btnRecordConsent: document.getElementById("btn-record-consent"),
      btnRecordConsentLabel: document.getElementById("btn-record-consent-label"),
      btnUploadConsentLabel: document.getElementById("btn-upload-consent-label"),
      consentFileUpload: document.getElementById("consent-file-upload"),
      geminiConsentStatus: document.getElementById("gemini-consent-status"),
      consentConfirmCard: document.getElementById("consent-confirm-card"),
      consentPreviewDuration: document.getElementById("consent-preview-duration"),
      btnPlayConsentPreview: document.getElementById("btn-play-consent-preview"),
      playConsentIcon: document.getElementById("play-consent-icon"),
      consentAudio: document.getElementById("consent-audio"),

      sampleScriptDetails: document.getElementById("sample-script-details"),
      step1Meta: document.getElementById("step1-meta"),
      geminiRefStatus: document.getElementById("gemini-ref-status"),
      btnCopyPrompt: document.getElementById("btn-copy-prompt"),
      inputControls: document.getElementById("input-controls"),
      btnRecord: document.getElementById("btn-record"),
      btnRecordLabel: document.getElementById("btn-record-label"),
      btnUploadSampleLabel: document.getElementById("btn-upload-sample-label"),
      dropzone: document.getElementById("dropzone"),
      fileUpload: document.getElementById("file-upload"),
      sampleConfirmCard: document.getElementById("sample-confirm-card"),
      samplePreviewDuration: document.getElementById("sample-preview-duration"),
      samplePreviewLabel: document.getElementById("sample-preview-label"),
      wizardSampleNote: document.getElementById("wizard-sample-note"),
      btnPlaySamplePreview: document.getElementById("btn-play-sample-preview"),
      playSampleIcon: document.getElementById("play-sample-icon"),
      refAudio: document.getElementById("ref-audio"),

      recordingPanel: document.getElementById("recording-panel"),
      recStatusLabel: document.getElementById("rec-status-label"),
      recTimer: document.getElementById("rec-timer"),
      recPromptBox: document.getElementById("rec-prompt-box"),
      recPromptText: document.getElementById("rec-prompt-text"),
      liveMeter: document.getElementById("live-meter"),
      btnStopRecord: document.getElementById("btn-stop-record"),
      btnStopRecordLabel: document.getElementById("btn-stop-record-label"),

      geminiVoiceName: document.getElementById("gemini-voice-name"),
      btnGeminiReplicate: document.getElementById("btn-gemini-replicate"),

      geminiDesignPanel: document.getElementById("gemini-design-panel"),
      designVoicePrompt: document.getElementById("design-voice-prompt"),
      designPromptCount: document.getElementById("design-prompt-count"),
      designGenderSelect: document.getElementById("design-gender-select"),
      designRemixSelect: document.getElementById("design-remix-select"),
      designVoiceName: document.getElementById("design-voice-name"),
      btnGeminiDesign: document.getElementById("btn-gemini-design"),

      voiceList: document.getElementById("voice-list"),
      voicesCount: document.getElementById("voices-count"),
      prebuiltVoicesDetails: document.getElementById("prebuilt-voices-details"),
      prebuiltVoicesSummary: document.getElementById("prebuilt-voices-summary"),
      voiceSearch: document.getElementById("voice-search"),
      voiceLangFilter: document.getElementById("voice-lang-filter"),
      voiceGenderFilter: document.getElementById("voice-gender-filter"),
      prebuiltVoiceList: document.getElementById("prebuilt-voice-list"),
      btnLoadMoreVoices: document.getElementById("btn-load-more-voices"),

      activeVoiceChip: document.getElementById("active-voice-chip"),
      activeVoiceLabel: document.getElementById("active-voice-label"),
      langSelectWrap: document.getElementById("lang-select-wrap"),
      langSelect: document.getElementById("language-select"),

      styleRow: document.getElementById("style-row"),
      accentSelect: document.getElementById("accent-select"),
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
        const isRecording = Boolean(this.mediaRecorder && this.mediaRecorder.state === "recording");
        if (this.wizardOpen && !this.isEncoding && !isRecording) this.closeVoiceWizard();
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
      this.geminiDesignedVoices = [];
      this.geminiPrebuiltVoices = [];
      this.geminiPrebuiltNextToken = "";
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

    // Calibration language toggle (EN / বাংলা — non-Gemini fallback)
    this.el.sampleLangToggleFallback?.querySelectorAll(".cal-lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.setCalibrationLanguage(btn.dataset.calLang === "bn" ? "bn" : "en");
      });
    });

    // Gemini Clone / Design mode tabs
    this.el.tabModeClone?.addEventListener("click", () => this.setGeminiCreateMode("clone"));
    this.el.tabModeDesign?.addEventListener("click", () => this.setGeminiCreateMode("design"));

    // 21-language Gemini consent selector
    this.el.consentLangSelect?.addEventListener("change", () => {
      this.setCalibrationLanguage(this.el.consentLangSelect.value);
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
        this.setWizardStatus("Voice engine is still loading — please wait.", "");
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
    this.el.btnGeminiReplicate.addEventListener("click", () => this.submitWizardSave());

    // Voice Design panel quick chips & create button
    this.el.geminiDesignPanel?.querySelectorAll(".design-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        this.el.geminiDesignPanel.querySelectorAll(".design-chip").forEach((c) => {
          c.classList.toggle("is-selected", c === chip);
        });
        this.el.designVoicePrompt.value = chip.dataset.prompt || "";
        this.updateDesignPromptCount();
        if (!this.el.designVoiceName.value.trim()) {
          this.el.designVoiceName.value = chip.textContent.trim();
        }
      });
    });
    this.el.designVoicePrompt?.addEventListener("input", () => this.updateDesignPromptCount());
    this.el.btnGeminiDesign?.addEventListener("click", () => this.createGeminiDesignedVoice());

    // Searchable 2,150+ Studio Voice Library filters (stable DOM)
    this.el.voiceSearch?.addEventListener("input", () => {
      this.voiceFilterQuery = this.el.voiceSearch.value.trim();
      clearTimeout(this.voiceSearchTimer);
      this.voiceSearchTimer = setTimeout(() => {
        this.fetchPrebuiltVoices({ append: false });
      }, 280);
    });
    this.el.voiceLangFilter?.addEventListener("change", () => {
      this.voiceFilterLang = this.el.voiceLangFilter.value;
      this.fetchPrebuiltVoices({ append: false });
    });
    this.el.voiceGenderFilter?.addEventListener("change", () => {
      this.voiceFilterGender = this.el.voiceGenderFilter.value;
      this.fetchPrebuiltVoices({ append: false });
    });
    this.el.btnLoadMoreVoices?.addEventListener("click", () => {
      this.fetchPrebuiltVoices({ append: true });
    });

    // Record & upload (Voice sample)
    this.el.btnRecord.addEventListener("click", () => this.startRecording("reference"));
    this.el.btnStopRecord.addEventListener("click", () => this.stopRecording());
    this.el.fileUpload.addEventListener("change", (e) => this.handleFileInput(e));

    this.el.dropzone.addEventListener("click", (e) => {
      if (!this.isEngineReady() || this.isGenerating || this.isEncoding) {
        e.preventDefault();
        if (!this.isEngineReady()) {
          this.setWizardStatus("Voice engine is still loading — please wait.", "");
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

    // Language switch (local worker reloads model; colab just stores selected language)
    this.el.langSelect.addEventListener("change", () => {
      if (this.engineMode !== "local") return;
      if (this.isGenerating || !this.isWorkerReady) return;
      this.setBanner("Switching language model…", "Downloading ONNX weights for the selected language.");
      this.setBusyControls(true);
      this.worker.postMessage({ type: "set_language", data: { language: this.el.langSelect.value } });
    });

    // Style preset chips, Accent dropdown & custom toggle (Gemini mode)
    this.el.styleRow?.querySelectorAll(".style-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        this.el.styleRow.querySelectorAll(".style-chip").forEach((c) => {
          c.classList.toggle("is-selected", c === chip);
        });
        this.selectedToneStyle = chip.dataset.style || "";
        this.syncComposedStyle();
      });
    });
    this.el.accentSelect?.addEventListener("change", () => {
      if (this.el.accentSelect.value === "__custom__") {
        this.el.styleInput.hidden = false;
        this.el.btnToggleCustomStyle.setAttribute("aria-expanded", "true");
        this.el.styleInput.focus();
      } else {
        this.syncComposedStyle();
      }
    });
    this.el.styleInput?.addEventListener("input", () => {
      this.customStyleEdited = true;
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

    // Guided Create New Voice Wizard
    this.el.btnCreateVoice.addEventListener("click", () => this.openVoiceWizard());
    this.el.wizardClose.addEventListener("click", () => this.closeVoiceWizard());
    this.el.wizardBtnCancel.addEventListener("click", () => this.closeVoiceWizard());
    this.el.voiceWizardModal.addEventListener("click", (e) => {
      const isRecording = Boolean(this.mediaRecorder && this.mediaRecorder.state === "recording");
      if (e.target === this.el.voiceWizardModal && !this.isEncoding && !isRecording) {
        this.closeVoiceWizard();
      }
    });
    this.el.wizardBtnBack.addEventListener("click", () => {
      if (this.wizardStep === "save") this.goToWizardStep("sample");
      else if (this.wizardStep === "sample" && this.engineMode === "gemini") this.goToWizardStep("consent");
    });
    this.el.wizardBtnNext.addEventListener("click", () => {
      if (this.wizardStep === "consent") this.goToWizardStep("sample");
      else if (this.wizardStep === "sample") this.goToWizardStep("save");
    });
    this.el.wizardStepper.querySelectorAll(".wizard-stepper__btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.step;
        if (target) this.goToWizardStep(target);
      });
    });
    this.el.btnEditConsent.addEventListener("click", () => this.goToWizardStep("consent"));
    this.el.btnEditSample.addEventListener("click", () => this.goToWizardStep("sample"));
    this.el.geminiVoiceName.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.submitWizardSave();
      }
    });

    // Wizard consent clip preview
    this.el.btnPlayConsentPreview.addEventListener("click", () => {
      if (!this.el.consentAudio.src) return;
      if (this.el.consentAudio.paused) {
        if (this.el.refAudio && !this.el.refAudio.paused) this.el.refAudio.pause();
        this.el.consentAudio.play().catch(() => {});
      } else {
        this.el.consentAudio.pause();
      }
    });
    this.el.consentAudio.addEventListener("play", () => {
      this.el.playConsentIcon.innerHTML = PAUSE_SVG;
    });
    this.el.consentAudio.addEventListener("pause", () => {
      this.el.playConsentIcon.innerHTML = PLAY_SVG;
    });
    this.el.consentAudio.addEventListener("ended", () => {
      this.el.playConsentIcon.innerHTML = PLAY_SVG;
    });

    // Wizard voice sample preview
    this.el.btnPlaySamplePreview.addEventListener("click", () => {
      if (!this.el.refAudio.src) return;
      if (this.el.refAudio.paused) {
        if (this.el.consentAudio && !this.el.consentAudio.paused) this.el.consentAudio.pause();
        this.el.refAudio.play().catch(() => {});
      } else {
        this.el.refAudio.pause();
      }
    });
    this.el.refAudio.addEventListener("play", () => {
      this.el.playSampleIcon.innerHTML = PAUSE_SVG;
    });
    this.el.refAudio.addEventListener("pause", () => {
      this.el.playSampleIcon.innerHTML = PLAY_SVG;
    });
    this.el.refAudio.addEventListener("ended", () => {
      this.el.playSampleIcon.innerHTML = PLAY_SVG;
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

    // Probe same-origin /api/gemini/health only on non-static hosts (e.g. Cloud Run / local server)
    const isStaticHost = /(?:^|\.)github\.io$/i.test(window.location.hostname);
    if (!isStaticHost) {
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
        // Fallback to Cloud Run Gemini backend below
      }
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

    this.el.sampleLangToggleFallback.hidden = m === "gemini";
    this.el.prebuiltVoicesDetails.hidden = m !== "gemini";
    this.el.styleRow.hidden = m !== "gemini";
    this.el.langSelectWrap.hidden = m === "gemini";

    if (m === "gemini") {
      this.el.step1Meta.textContent = "10–25s";
      this.el.footerPrivacyText.textContent = "API key stays server-side";
      this.el.footerEngineText.textContent = "Gemini 3.8 Flash TTS";
    } else if (m === "colab") {
      this.el.step1Meta.textContent = "10–25s";
      this.el.footerPrivacyText.textContent = this.colabInfo?.drive_saved
        ? "Voices saved in your Drive"
        : "Private Colab GPU";
      this.el.footerEngineText.textContent = this.colabInfo?.engine || "Qwen3-TTS 1.7B";
    } else {
      this.el.step1Meta.textContent = "10–15s";
      this.el.footerPrivacyText.textContent = "Runs in your browser";
      this.el.footerEngineText.textContent = "Kyutai Pocket TTS";
    }

    if (this.wizardOpen) {
      this.renderWizardState();
    }
  }

  setGeminiCreateMode(mode) {
    this.geminiCreateMode = mode === "design" ? "design" : "clone";
    if (this.geminiCreateMode === "design") {
      this.cancelActiveRecording();
      this.pauseWizardPreviews();
      this.el.recordingPanel.hidden = true;
      this.el.recPromptBox.hidden = true;
      this.el.consentControls.hidden = false;
      this.el.inputControls.hidden = false;
    }
    this.setWizardStatus("", "");
    this.renderWizardState();
    if (this.el.wizardBody) this.el.wizardBody.scrollTop = 0;
  }

  syncComposedStyle() {
    const accent = this.el.accentSelect?.value || "";
    if (accent === "__custom__") return;
    const tone = this.selectedToneStyle || DEFAULT_TONE_STYLE;
    this.el.styleInput.value = accent
      ? `Speak with a natural ${accent} accent. ${tone}`
      : tone;
    this.customStyleEdited = false;
  }

  setCalibrationLanguage(lang) {
    const consentLang = CONSENT_PHRASES[lang] ? lang : "en";
    this.consentLang = consentLang;
    this.calLang = consentLang === "bn" ? "bn" : "en";

    this.el.sampleLangToggleFallback?.querySelectorAll(".cal-lang-btn").forEach((btn) => {
      const active = btn.dataset.calLang === this.calLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    if (this.el.consentLangSelect && this.el.consentLangSelect.value !== consentLang) {
      this.el.consentLangSelect.value = consentLang;
    }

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
      this.el.consentPhraseText.textContent = CONSENT_PHRASES[consentLang];
      this.el.consentPhraseText.setAttribute("dir", consentLang === "ar" ? "rtl" : "ltr");
      this.el.consentPhraseText.setAttribute("lang", consentLang);
    }
  }

  colabHeaders(url, extra = {}) {
    const headers = { ...extra };
    if (/\.pinggy(?:-free)?\.link\b/i.test(String(url || ""))) {
      headers["X-Pinggy-No-Screen"] = "1";
    }
    return headers;
  }

  async connectColab(url, { silentFallback = false } = {}) {
    const cleanUrl = normalizeUrl(url);
    this.updateStatus("Connecting Colab GPU…", "loading");
    this.setEngineOptionStatus("colab", "Checking tunnel…", "");

    const maxAttempts = 3;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (attempt > 1) {
        this.setEngineOptionStatus("colab", `Checking tunnel (attempt ${attempt}/${maxAttempts})…`, "");
      }
      try {
        const res = await fetch(`${cleanUrl}/health`, {
          headers: this.colabHeaders(cleanUrl),
          signal: AbortSignal.timeout(8000),
        });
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
        lastErr = err;
        const msg = String(err?.message || "");
        const isTransient =
          err?.name === "TypeError" ||
          err?.name === "AbortError" ||
          err?.name === "TimeoutError" ||
          /failed to fetch|networkerror|load failed|aborted|timeout/i.test(msg);
        if (isTransient && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        break;
      }
    }

    const errMsg = String(lastErr?.message || "Unknown error");
    const isNetworkErr =
      lastErr?.name === "TypeError" ||
      lastErr?.name === "AbortError" ||
      lastErr?.name === "TimeoutError" ||
      /failed to fetch|networkerror|load failed|aborted|timeout/i.test(errMsg);
    this.setEngineOptionStatus(
      "colab",
      isNetworkErr
        ? "Could not reach Colab tunnel — make sure the Colab cell is still running (keep that tab open) and tap Connect again."
        : `Could not reach tunnel: ${errMsg}`,
      "error"
    );
    if (!silentFallback) {
      this.updateStatus(
        this.isEngineReady() ? this.el.statusText.textContent : "Connection failed",
        this.isEngineReady() ? "ready" : "error"
      );
    }
    return false;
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
          this.geminiDesignedVoices = [];
          this.geminiPrebuiltVoices = [];
          this.geminiPrebuiltNextToken = "";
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
    this.geminiDesignedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.geminiPrebuiltNextToken = "";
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
    this.geminiDesignedVoices = [];
    this.geminiPrebuiltVoices = [];
    this.geminiPrebuiltNextToken = "";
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
        } else {
          this.localSampleReady = true;
          this.activeSavedVoiceId = null;
          this.activeCustomLabel = "Cloned Voice";
          this.el.geminiRefStatus.textContent = `Ready · ${this.lastClonedDuration.toFixed(1)}s`;
          this.el.geminiRefStatus.className = "step-pill-status is-ready";
          this.setWizardStatus("", "");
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
        } else if (this.wizardOpen) {
          this.setWizardStatus(`Error: ${msg.error}`, "error");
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

  async ensureAudioContext({ resume = true } = {}) {
    if (!this.audioContext) {
      if (resume && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
        try {
          const silence = new Audio(
            "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRwLRAAAAAAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRwLRAAAAAAAAAAAAAAAAAAAA"
          );
          silence.volume = 0.01;
          await Promise.race([
            silence.play().catch(() => {}),
            new Promise((r) => setTimeout(r, 300)),
          ]);
          silence.pause();
          silence.remove();
        } catch {
          // Ignore unlock failure
        }
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      try {
        this.audioContext = new AudioCtx({
          sampleRate: SAMPLE_RATE,
          latencyHint: "interactive",
        });
      } catch {
        this.audioContext = new AudioCtx();
      }
      this.player = new PCMPlayer(this.audioContext);
      this.player.addEventListener("audioEnded", () => {
        if (this.deferStreamEnd) {
          this.deferStreamEnd = false;
          clearTimeout(this.finalizeTimer);
          this.finalizePlayback();
        }
      });
    }

    if (resume && this.audioContext.state === "suspended") {
      try {
        await Promise.race([
          this.audioContext.resume().catch(() => {}),
          new Promise((r) => setTimeout(r, 300)),
        ]);
      } catch {
        // Autoplay policy may block live playback; exported WAV still works.
      }
    }
  }

  async encodeBlobTo24kWav(blob, maxSeconds) {
    await this.ensureAudioContext({ resume: false });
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
      const lang = this.consentLang || "en";
      this.el.recStatusLabel.textContent = "Recording permission…";
      this.el.recPromptBox.hidden = false;
      this.el.recPromptText.textContent = CONSENT_PHRASES[lang] || CONSENT_PHRASES.en;
      this.el.recPromptText.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      this.el.btnStopRecordLabel.textContent = "Stop Recording";
    } else {
      this.el.recStatusLabel.textContent = "Recording voice sample…";
      this.el.recPromptBox.hidden = false;
      this.el.recPromptText.textContent = this.el.sampleScriptDetails?.open
        ? this.getActiveCalibrationScript()
        : "Speak naturally about anything for 10–25s — no script needed.";
      this.el.recPromptText.setAttribute("dir", "ltr");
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
      const shouldDiscard = this.discardRecordingOnStop;
      this.discardRecordingOnStop = false;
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
      if (this.wizardOpen) this.renderWizardState();

      if (shouldDiscard) return;

      if (blob.size === 0) {
        this.setWizardStatus("Recording was empty — please try again.", "error");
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

    this.pauseWizardPreviews();
    this.setWizardStatus("", "");
    this.discardRecordingOnStop = false;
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
      if (this.wizardOpen) this.renderWizardState();
    } catch (err) {
      this.el.consentControls.hidden = false;
      this.el.inputControls.hidden = false;
      this.setWizardStatus(`Microphone unavailable: ${err.message}`, "error");
    }
  }

  stopRecording() {
    if (!this.mediaRecorder || this.mediaRecorder.state !== "recording") return;
    this.mediaRecorder.stop();
  }

  cancelActiveRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
      this.discardRecordingOnStop = true;
      this.mediaRecorder.stop();
    } else {
      clearInterval(this.recordingTimer);
      this.teardownMicMeter();
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      this.recordedChunks = [];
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
    if (!this.isEngineReady()) {
      this.setWizardStatus("Voice engine is still loading — please wait.", "");
      return;
    }
    await this.processVoiceClip(file, file.name);
  }

  async processVoiceClip(blob, label) {
    this.isEncoding = true;
    this.setBusyControls(true);
    if (this.el.wizardSampleNote) {
      this.el.wizardSampleNote.hidden = true;
      this.el.wizardSampleNote.textContent = "";
    }
    this.setWizardStatus(`Preparing ${label}…`, "");

    try {
      const maxSec = this.getMaxCloneSeconds();
      const { wavBlob, pcm, duration, originalDuration } = await this.encodeBlobTo24kWav(blob, maxSec);
      this.lastClonedDuration = duration;

      if (this.el.wizardSampleNote) {
        if (originalDuration > maxSec + 0.25) {
          this.el.wizardSampleNote.textContent = `Clip was ${originalDuration.toFixed(1)}s — trimmed to the first ${maxSec}s.`;
          this.el.wizardSampleNote.hidden = false;
        } else if (originalDuration < 3) {
          this.el.wizardSampleNote.textContent = `Short clip (${originalDuration.toFixed(1)}s) — 10–15 seconds of clear speech gives the best likeness.`;
          this.el.wizardSampleNote.hidden = false;
        }
      }

      if (this.refAudioUrl) URL.revokeObjectURL(this.refAudioUrl);
      this.refAudioUrl = URL.createObjectURL(wavBlob);
      this.el.refAudio.src = this.refAudioUrl;
      this.el.refAudio.load();
      this.el.samplePreviewLabel.textContent =
        label === "recorded clip" ? "Recorded voice sample" : label;
      this.el.samplePreviewDuration.textContent = formatTimecode(duration);

      if (this.engineMode === "colab") {
        this.pendingColabWavBlob = wavBlob;
        this.isEncoding = false;
        this.el.geminiRefStatus.textContent = `Ready · ${duration.toFixed(1)}s`;
        this.el.geminiRefStatus.className = "step-pill-status is-ready";
        this.setWizardStatus("", "");
        this.setBusyControls(false);
        this.renderWizardState();
        this.syncButtons();
        return;
      }

      if (this.engineMode === "gemini") {
        this.geminiRefWavBlob = wavBlob;
        this.geminiRefDuration = duration;
        this.isEncoding = false;
        this.el.geminiRefStatus.textContent = `Ready · ${duration.toFixed(1)}s`;
        this.el.geminiRefStatus.className = "step-pill-status is-ready";
        this.setWizardStatus("", "");
        this.syncGeminiReplicateButton();
        this.setBusyControls(false);
        this.renderWizardState();
        this.syncButtons();
        return;
      }

      // Local Pocket TTS worker
      this.localSampleReady = false;
      this.lastClonedPCM = new Float32Array(pcm);
      this.isLoadingSavedVoice = false;
      this.setWizardStatus("Analyzing voice sample…", "");
      this.worker.postMessage({ type: "encode_voice", data: { audio: pcm } }, [pcm.buffer]);
    } catch (err) {
      this.isEncoding = false;
      this.el.geminiRefStatus.textContent = "Error";
      this.el.geminiRefStatus.className = "step-pill-status is-error";
      this.setWizardStatus(`Could not read audio clip: ${err.message}`, "error");
      this.setBusyControls(false);
      this.renderWizardState();
      this.syncButtons();
    }
  }

  async processGeminiConsentClip(blob, label) {
    this.isEncoding = true;
    this.setBusyControls(true);
    this.setWizardStatus("", "");
    try {
      this.el.geminiConsentStatus.textContent = "Converting…";
      this.el.geminiConsentStatus.className = "step-pill-status";
      const { wavBlob, duration } = await this.encodeBlobTo24kWav(blob, CONSENT_MAX_SECONDS);
      this.geminiConsentWavBlob = wavBlob;
      this.geminiConsentDuration = duration;
      if (this.consentAudioUrl) URL.revokeObjectURL(this.consentAudioUrl);
      this.consentAudioUrl = URL.createObjectURL(wavBlob);
      this.el.consentAudio.src = this.consentAudioUrl;
      this.el.consentAudio.load();
      this.el.consentPreviewDuration.textContent = formatTimecode(duration);
      this.el.geminiConsentStatus.textContent = `Ready · ${duration.toFixed(1)}s`;
      this.el.geminiConsentStatus.className = "step-pill-status is-ready";
      this.setWizardStatus("", "");
    } catch (err) {
      this.el.geminiConsentStatus.textContent = "Error";
      this.el.geminiConsentStatus.className = "step-pill-status is-error";
      this.setWizardStatus(`Could not read ${label}: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      this.setBusyControls(false);
      this.syncGeminiReplicateButton();
      this.renderWizardState();
      this.syncButtons();
    }
  }

  syncGeminiReplicateButton() {
    if (!this.el.btnGeminiReplicate) return;
    const ready =
      this.engineMode === "gemini"
        ? Boolean(this.geminiRefWavBlob && this.geminiConsentWavBlob)
        : this.hasWizardSampleClip();
    this.el.btnGeminiReplicate.disabled = !ready || this.isEncoding || this.isGenerating;
  }

  // ── Colab GPU Voices API ──

  async loadColabVoices() {
    if (!this.colabUrl) return;
    try {
      const res = await fetch(`${this.colabUrl}/voices`, {
        headers: this.colabHeaders(this.colabUrl),
        signal: AbortSignal.timeout(10000),
      });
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
    if (this.el.btnGeminiReplicate) {
      this.el.btnGeminiReplicate.textContent = "Saving…";
    }
    this.setWizardStatus("Uploading, transcribing & cloning on Colab GPU…", "");

    try {
      const form = new FormData();
      form.append("audio", this.pendingColabWavBlob, "reference.wav");
      form.append("name", name);
      form.append("transcript", "");

      const res = await fetch(`${this.colabUrl}/voices`, {
        method: "POST",
        headers: this.colabHeaders(this.colabUrl),
        body: form,
        signal: AbortSignal.timeout(120000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || data.error || `HTTP ${res.status}`);

      const newVoice = data.voice;
      if (newVoice?.id) {
        this.activeVoice = newVoice.id;
      }
      this.resetWizardClips();
      this.closeVoiceWizard({ force: true });
      this.setCloneStatus(
        `Cloned "${newVoice?.name || name}" on Colab GPU${this.colabInfo?.drive_saved ? " & saved to Drive" : ""}!`,
        "ready"
      );
      await this.loadColabVoices();
    } catch (err) {
      this.setWizardStatus(`Colab cloning failed: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      if (this.el.btnGeminiReplicate) {
        this.el.btnGeminiReplicate.textContent = "Save Voice";
      }
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async deleteColabVoice(id) {
    if (!this.colabUrl) return;
    try {
      const res = await fetch(`${this.colabUrl}/voices/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: this.colabHeaders(this.colabUrl),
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
    if (!this.geminiUrl) return false;
    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const params = new URLSearchParams({ page_size: "24" });
      if (this.voiceFilterQuery) params.set("search", this.voiceFilterQuery);
      if (this.voiceFilterLang) params.set("language_code", this.voiceFilterLang);
      if (this.voiceFilterGender) params.set("gender", this.voiceFilterGender);

      const res = await fetch(`${this.geminiUrl}/api/gemini/voices?${params.toString()}`, {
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
      this.geminiDesignedVoices = Array.isArray(data.designed) ? data.designed : [];
      this.geminiPrebuiltVoices = Array.isArray(data.prebuilt) ? data.prebuilt : [];
      this.geminiPrebuiltNextToken = data.nextPageToken || "";

      const all = [
        ...this.geminiReplicatedVoices,
        ...this.geminiDesignedVoices,
        ...this.geminiPrebuiltVoices,
      ];
      if (!all.some((v) => v.id === this.activeVoice)) {
        this.activeVoice = all[0]?.id || "Kore";
      }
      if (
        this.geminiReplicatedVoices.length === 0 &&
        this.geminiDesignedVoices.length === 0 &&
        this.el.prebuiltVoicesDetails
      ) {
        this.el.prebuiltVoicesDetails.open = true;
      }
      this.populateRemixDropdown();
      this.renderVoiceList();
      this.updateActiveVoiceChip();
      this.syncButtons();
      return true;
    } catch (err) {
      this.setCloneStatus(`Could not load Gemini voices: ${err.message}`, "error");
      return false;
    }
  }

  async fetchPrebuiltVoices({ append = false } = {}) {
    if (!this.geminiUrl || this.engineMode !== "gemini" || this.isLoadingPrebuilt) return;
    this.isLoadingPrebuilt = true;
    if (this.el.btnLoadMoreVoices) {
      this.el.btnLoadMoreVoices.disabled = true;
      this.el.btnLoadMoreVoices.textContent = "Loading…";
    }
    if (!append && this.el.prebuiltVoiceList) {
      this.el.prebuiltVoiceList.innerHTML = `<div class="voice-list__empty">Searching voices…</div>`;
    }

    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const params = new URLSearchParams({
        prebuiltOnly: "1",
        page_size: "24",
      });
      if (this.voiceFilterQuery) params.set("search", this.voiceFilterQuery);
      if (this.voiceFilterLang) params.set("language_code", this.voiceFilterLang);
      if (this.voiceFilterGender) params.set("gender", this.voiceFilterGender);
      if (append && this.geminiPrebuiltNextToken) params.set("page_token", this.geminiPrebuiltNextToken);

      const res = await fetch(`${this.geminiUrl}/api/gemini/voices?${params.toString()}`, {
        headers: authHeaders,
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => ({}));
      if (data.quota) this.renderGeminiQuota(data.quota);
      if (res.status === 401 || data.code === "AUTH_REQUIRED" || data.code === "INVALID_CODE") {
        this.handleGeminiAuthFailure(data.error || "Please enter the access code.");
        return;
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const incoming = Array.isArray(data.prebuilt) ? data.prebuilt : [];
      if (append) {
        const seen = new Set(this.geminiPrebuiltVoices.map((v) => v.id));
        for (const v of incoming) {
          if (!seen.has(v.id)) this.geminiPrebuiltVoices.push(v);
        }
      } else {
        this.geminiPrebuiltVoices = incoming;
      }
      this.geminiPrebuiltNextToken = data.nextPageToken || "";
      this.populateRemixDropdown();
      this.renderPrebuiltVoiceList();
      this.updateActiveVoiceChip();
    } catch (err) {
      if (this.el.prebuiltVoiceList) {
        this.el.prebuiltVoiceList.innerHTML = "";
        const empty = document.createElement("div");
        empty.className = "voice-list__empty";
        empty.textContent = `Could not load studio voices: ${err.message}`;
        this.el.prebuiltVoiceList.appendChild(empty);
      }
    } finally {
      this.isLoadingPrebuilt = false;
      if (this.el.btnLoadMoreVoices) {
        this.el.btnLoadMoreVoices.disabled = false;
        this.el.btnLoadMoreVoices.textContent = "Load more voices";
      }
    }
  }

  populateRemixDropdown() {
    const sel = this.el.designRemixSelect;
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = "";
    const noneOpt = document.createElement("option");
    noneOpt.value = "";
    noneOpt.textContent = "Brand new voice";
    sel.appendChild(noneOpt);

    const addGroup = (label, voices) => {
      if (!voices.length) return;
      const group = document.createElement("optgroup");
      group.label = label;
      for (const v of voices) {
        const opt = document.createElement("option");
        opt.value = v.id;
        const suffix = v.accent ? ` (${v.accent})` : "";
        opt.textContent = `Remix: ${v.display_name || v.id}${suffix}`;
        group.appendChild(opt);
      }
      sel.appendChild(group);
    };

    addGroup("Your saved voices", [...this.geminiReplicatedVoices, ...this.geminiDesignedVoices]);
    addGroup("Loaded studio voices", this.geminiPrebuiltVoices.slice(0, 24));
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
      sel.value = prev;
    }
  }

  updateDesignPromptCount() {
    if (!this.el.designVoicePrompt || !this.el.designPromptCount) return;
    const len = this.el.designVoicePrompt.value.length;
    const max = Number(this.el.designVoicePrompt.getAttribute("maxlength")) || 2000;
    this.el.designPromptCount.textContent = `${len.toLocaleString()} / ${max.toLocaleString()}`;
  }

  async createGeminiDesignedVoice() {
    if (!this.geminiUrl) return;
    const prompt = this.el.designVoicePrompt.value.trim();
    if (prompt.length < 6) {
      this.setWizardStatus("Describe the voice and accent in a few words first.", "error");
      this.el.designVoicePrompt.focus();
      return;
    }
    const displayName = this.el.designVoiceName.value.trim() || "Designed Voice";
    const gender = this.el.designGenderSelect.value;
    const baseVoice = this.el.designRemixSelect.value;

    this.isEncoding = true;
    this.setBusyControls(true);
    if (this.el.btnGeminiDesign) {
      this.el.btnGeminiDesign.disabled = true;
      this.el.btnGeminiDesign.textContent = "Creating…";
    }
    this.setWizardStatus(
      baseVoice ? "Remixing voice… (~10–20s)" : "Designing voice from description… (~15–25s)",
      ""
    );

    try {
      const authHeaders = await this.getGeminiAuthHeaders();
      const res = await fetch(`${this.geminiUrl}/api/gemini/voices/design`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          displayName,
          prompt,
          gender,
          baseVoice,
        }),
        signal: AbortSignal.timeout(90000),
      });

      const data = await res.json().catch(() => ({}));
      if (data.quota) this.renderGeminiQuota(data.quota);
      if (res.status === 401 || data.code === "AUTH_REQUIRED" || data.code === "INVALID_CODE") {
        this.closeVoiceWizard({ force: true });
        this.handleGeminiAuthFailure(data.error || "Please enter the access code.");
        throw new Error(data.error || "Unauthorized");
      }
      if (!res.ok) {
        throw new Error(data.error || `Voice design failed (HTTP ${res.status})`);
      }

      const newVoice = data.voice;
      if (newVoice?.id) {
        this.activeVoice = newVoice.id;
      }
      this.el.designVoiceName.value = "";
      this.el.designVoicePrompt.value = "";
      this.updateDesignPromptCount();
      this.el.designRemixSelect.value = "";
      this.el.geminiDesignPanel?.querySelectorAll(".design-chip").forEach((c) => {
        c.classList.remove("is-selected");
      });
      this.setWizardStatus("", "");
      this.closeVoiceWizard({ force: true });
      this.setCloneStatus(`Created "${newVoice?.display_name || displayName}"`, "ready");

      if (data.sampleAudioBase64) {
        try {
          const previewBlob = base64ToBlob(data.sampleAudioBase64, data.sampleMimeType || "audio/wav");
          await this.loadGeneratedWavBlob(previewBlob, `${newVoice?.display_name || displayName} preview`);
        } catch {
          // Ignore preview decode issue; voice is still created
        }
      }
      await this.loadGeminiVoices();
    } catch (err) {
      this.setWizardStatus(`Design failed: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      if (this.el.btnGeminiDesign) {
        this.el.btnGeminiDesign.textContent = "Create Voice";
      }
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async createGeminiReplicatedVoice() {
    if (!this.geminiUrl || !this.geminiRefWavBlob || !this.geminiConsentWavBlob) return;
    const displayName = this.el.geminiVoiceName.value.trim() || "Replicated Voice";
    this.isEncoding = true;
    this.setBusyControls(true);
    this.syncGeminiReplicateButton();
    if (this.el.btnGeminiReplicate) {
      this.el.btnGeminiReplicate.textContent = "Saving…";
    }
    this.setWizardStatus("Verifying permission clip & saving voice… (~10s)", "");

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
        this.closeVoiceWizard({ force: true });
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
      this.resetWizardClips();
      this.closeVoiceWizard({ force: true });
      this.setCloneStatus(`Saved "${newVoice?.display_name || displayName}"`, "ready");
      await this.loadGeminiVoices();
    } catch (err) {
      this.setWizardStatus(`Could not save voice: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      if (this.el.btnGeminiReplicate) {
        this.el.btnGeminiReplicate.textContent = "Save Voice";
      }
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
        empty.textContent = "Tap Create New Voice above to clone a voice on Colab GPU.";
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
      const customVoices = [
        ...this.geminiReplicatedVoices.map((v) => ({ ...v, _kind: "Saved voice" })),
        ...this.geminiDesignedVoices.map((v) => ({ ...v, _kind: "Designed voice" })),
      ];
      this.el.voicesCount.textContent =
        customVoices.length > 0
          ? `${customVoices.length} saved · 2,150+ studio`
          : "2,150+ studio";

      if (customVoices.length === 0) {
        const empty = document.createElement("div");
        empty.className = "voice-list__empty";
        empty.textContent = "Tap Create New Voice above, or pick from 2,150+ studio voices below.";
        list.appendChild(empty);
      } else {
        for (const v of customVoices) {
          const row = this.createVoiceRow({
            icon: ICON_CUSTOM,
            name: v.display_name || v.id,
            meta: v._kind,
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
      }
      this.renderPrebuiltVoiceList();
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

  renderPrebuiltVoiceList() {
    const container = this.el.prebuiltVoiceList;
    if (!container) return;
    container.innerHTML = "";

    const hasFilter = Boolean(this.voiceFilterQuery || this.voiceFilterLang || this.voiceFilterGender);
    if (this.el.prebuiltVoicesSummary) {
      const count = this.geminiPrebuiltVoices.length;
      this.el.prebuiltVoicesSummary.textContent = hasFilter
        ? `Studio voices (${count} shown)`
        : "Browse 2,150+ studio voices";
    }

    if (this.geminiPrebuiltVoices.length === 0) {
      const empty = document.createElement("div");
      empty.className = "voice-list__empty";
      empty.textContent = hasFilter
        ? "No voices match those filters. Try clearing search or language."
        : "No studio voices loaded yet.";
      container.appendChild(empty);
    } else {
      for (const v of this.geminiPrebuiltVoices) {
        const parts = [];
        if (v.accent) parts.push(v.accent);
        else if (v.language_code) parts.push(v.language_code);
        if (v.gender) parts.push(v.gender);
        const role = v.persona ? String(v.persona).split(" / ").pop() : "";
        if (role && parts.length < 3) parts.push(role);
        const meta = parts.join(" · ") || "Studio";

        const row = this.createVoiceRow({
          icon: ICON_BUILTIN,
          name: v.display_name || v.id,
          meta,
          isActive: this.activeVoice === v.id,
          onSelect: () => {
            if (this.isGenerating || this.isEncoding) return;
            this.activeVoice = v.id;
            this.renderVoiceList();
            this.updateActiveVoiceChip();
            this.syncButtons();
          },
        });
        container.appendChild(row);
      }
    }

    if (this.el.btnLoadMoreVoices) {
      this.el.btnLoadMoreVoices.hidden = !this.geminiPrebuiltNextToken;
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
      const all = [
        ...this.geminiReplicatedVoices,
        ...this.geminiDesignedVoices,
        ...this.geminiPrebuiltVoices,
      ];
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

  hasWizardSampleClip() {
    if (this.engineMode === "gemini") return Boolean(this.geminiRefWavBlob);
    if (this.engineMode === "colab") return Boolean(this.pendingColabWavBlob);
    return Boolean(this.localSampleReady && this.lastClonedPCM);
  }

  getWizardSampleDuration() {
    if (this.engineMode === "gemini") return this.geminiRefDuration || 0;
    return this.lastClonedDuration || 0;
  }

  pauseWizardPreviews() {
    if (this.el.consentAudio && !this.el.consentAudio.paused) {
      this.el.consentAudio.pause();
    }
    if (this.el.refAudio && !this.el.refAudio.paused) {
      this.el.refAudio.pause();
    }
  }

  openVoiceWizard(initialMode = null) {
    if (!this.isEngineReady() || this.isGenerating || this.isEncoding) return;
    this.lastFocusedBeforeWizard = document.activeElement;
    this.wizardOpen = true;

    if (this.engineMode === "gemini") {
      this.geminiCreateMode =
        initialMode === "design" ? "design" : initialMode === "clone" ? "clone" : this.geminiCreateMode || "clone";
      if (this.geminiConsentWavBlob && !this.hasWizardSampleClip()) {
        this.wizardStep = "sample";
      } else if (this.geminiConsentWavBlob && this.hasWizardSampleClip()) {
        this.wizardStep = "save";
      } else {
        this.wizardStep = "consent";
      }
    } else {
      this.geminiCreateMode = "clone";
      this.wizardStep = this.hasWizardSampleClip() ? "save" : "sample";
    }

    this.setWizardStatus("", "");
    this.el.voiceWizardModal.hidden = false;
    document.body.classList.add("has-modal");
    this.renderWizardState();
    if (this.el.wizardBody) this.el.wizardBody.scrollTop = 0;
    setTimeout(() => this.el.wizardClose?.focus(), 40);
  }

  closeVoiceWizard({ force = false } = {}) {
    if (this.isEncoding && !force) return;
    this.cancelActiveRecording();
    this.pauseWizardPreviews();
    this.el.recordingPanel.hidden = true;
    this.el.recPromptBox.hidden = true;
    this.el.consentControls.hidden = false;
    this.el.inputControls.hidden = false;
    this.el.voiceWizardModal.hidden = true;
    document.body.classList.remove("has-modal");
    this.wizardOpen = false;
    const targetFocus = this.lastFocusedBeforeWizard || this.el.btnCreateVoice;
    this.lastFocusedBeforeWizard = null;
    if (targetFocus && typeof targetFocus.focus === "function") {
      setTimeout(() => targetFocus.focus(), 20);
    }
  }

  resetWizardClips() {
    this.pauseWizardPreviews();
    this.geminiConsentWavBlob = null;
    this.geminiConsentDuration = 0;
    this.geminiRefWavBlob = null;
    this.geminiRefDuration = 0;
    this.pendingColabWavBlob = null;
    this.localSampleReady = false;
    if (this.consentAudioUrl) {
      URL.revokeObjectURL(this.consentAudioUrl);
      this.consentAudioUrl = null;
    }
    if (this.el.consentAudio) {
      this.el.consentAudio.removeAttribute("src");
      this.el.consentAudio.load();
    }
    if (this.refAudioUrl) {
      URL.revokeObjectURL(this.refAudioUrl);
      this.refAudioUrl = null;
    }
    if (this.el.refAudio) {
      this.el.refAudio.removeAttribute("src");
      this.el.refAudio.load();
    }
    if (this.el.geminiVoiceName) this.el.geminiVoiceName.value = "";
    if (this.el.geminiConsentStatus) {
      this.el.geminiConsentStatus.textContent = "Not recorded";
      this.el.geminiConsentStatus.className = "step-pill-status";
    }
    if (this.el.geminiRefStatus) {
      this.el.geminiRefStatus.textContent = "Not recorded";
      this.el.geminiRefStatus.className = "step-pill-status";
    }
    if (this.el.wizardSampleNote) {
      this.el.wizardSampleNote.textContent = "";
      this.el.wizardSampleNote.hidden = true;
    }
    if (this.el.sampleScriptDetails) {
      this.el.sampleScriptDetails.open = false;
    }
    this.setWizardStatus("", "");
    this.wizardStep = this.engineMode === "gemini" ? "consent" : "sample";
    if (this.wizardOpen) this.renderWizardState();
  }

  goToWizardStep(step) {
    const isGemini = this.engineMode === "gemini";
    if (step === "consent" && !isGemini) return;
    if (step === "sample" && isGemini && !this.geminiConsentWavBlob) return;
    if (step === "save" && (!this.hasWizardSampleClip() || (isGemini && !this.geminiConsentWavBlob))) return;

    this.cancelActiveRecording();
    this.pauseWizardPreviews();
    this.wizardStep = step;
    this.setWizardStatus("", "");
    this.renderWizardState();
    if (this.el.wizardBody) this.el.wizardBody.scrollTop = 0;
    if (step === "save") {
      setTimeout(() => this.el.geminiVoiceName?.focus(), 60);
    }
  }

  renderWizardState() {
    if (!this.el.voiceWizardModal) return;
    const isGemini = this.engineMode === "gemini";
    const isDesign = isGemini && this.geminiCreateMode === "design";
    const hasConsent = Boolean(this.geminiConsentWavBlob);
    const hasSample = this.hasWizardSampleClip();
    const isBusy = this.isEncoding || this.isGenerating;
    const isRecording = Boolean(this.mediaRecorder && this.mediaRecorder.state === "recording");

    if (!isGemini && this.wizardStep === "consent") {
      this.wizardStep = "sample";
    }

    // Mode tabs (Gemini only)
    this.el.geminiCreateTabs.hidden = !isGemini;
    this.el.tabModeClone?.classList.toggle("is-active", !isDesign);
    this.el.tabModeClone?.setAttribute("aria-selected", String(!isDesign));
    this.el.tabModeDesign?.classList.toggle("is-active", isDesign);
    this.el.tabModeDesign?.setAttribute("aria-selected", String(isDesign));

    // Stepper visibility & states
    this.el.wizardStepper.hidden = isDesign;
    this.el.stepperStepConsent.hidden = !isGemini;
    this.el.stepperSampleNum.textContent = isGemini ? "2" : "1";
    this.el.stepperSaveNum.textContent = isGemini ? "3" : "2";

    const updateStepperItem = (li, stepName, { done, unlocked }) => {
      const btn = li.querySelector(".wizard-stepper__btn");
      const numEl = li.querySelector(".wizard-stepper__num");
      const current = !isDesign && this.wizardStep === stepName;
      li.classList.toggle("is-current", current);
      li.classList.toggle("is-done", !current && done);
      btn.disabled = !unlocked || isBusy;
      if (current) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
      if (!current && done) {
        numEl.textContent = "✓";
      } else if (stepName === "consent") {
        numEl.textContent = "1";
      } else if (stepName === "sample") {
        numEl.textContent = isGemini ? "2" : "1";
      } else {
        numEl.textContent = isGemini ? "3" : "2";
      }
    };

    if (isGemini) {
      updateStepperItem(this.el.stepperStepConsent, "consent", { done: hasConsent, unlocked: true });
    }
    updateStepperItem(this.el.stepperStepSample, "sample", {
      done: hasSample,
      unlocked: !isGemini || hasConsent,
    });
    updateStepperItem(this.el.stepperStepSave, "save", {
      done: false,
      unlocked: hasSample && (!isGemini || hasConsent),
    });

    // Subtitle
    if (isDesign) {
      this.el.wizardSubtitle.textContent = "Design a custom voice";
    } else if (isGemini) {
      const stepLabels = {
        consent: "Step 1 of 3 · Permission clip",
        sample: "Step 2 of 3 · Voice sample",
        save: "Step 3 of 3 · Name & save",
      };
      this.el.wizardSubtitle.textContent = stepLabels[this.wizardStep] || stepLabels.consent;
    } else {
      this.el.wizardSubtitle.textContent =
        this.wizardStep === "save" ? "Step 2 of 2 · Name & save" : "Step 1 of 2 · Voice sample";
    }

    // Active panel
    this.el.wizardStepConsent.hidden = isDesign || this.wizardStep !== "consent";
    this.el.wizardStepSample.hidden = isDesign || this.wizardStep !== "sample";
    this.el.wizardStepSave.hidden = isDesign || this.wizardStep !== "save";
    this.el.geminiDesignPanel.hidden = !isDesign;
    if (isDesign) {
      this.populateRemixDropdown();
    }

    // Recording controls & confirmation cards
    this.el.consentConfirmCard.hidden = !hasConsent;
    this.el.consentPreviewDuration.textContent = formatTimecode(this.geminiConsentDuration);
    this.el.btnRecordConsentLabel.textContent = hasConsent ? "Re-record" : "Record";
    this.el.btnUploadConsentLabel.textContent = hasConsent ? "Replace" : "Upload";

    this.el.sampleConfirmCard.hidden = !hasSample;
    this.el.samplePreviewDuration.textContent = formatTimecode(this.getWizardSampleDuration());
    this.el.btnRecordLabel.textContent = hasSample ? "Re-record" : "Record";
    this.el.btnUploadSampleLabel.textContent = hasSample ? "Replace" : "Upload";

    // Summary rows in Save step
    this.el.wizardSummaryConsent.hidden = !isGemini;
    this.el.wizardSummaryConsentDur.textContent = `${(this.geminiConsentDuration || 0).toFixed(1)}s`;
    this.el.wizardSummarySampleDur.textContent = `${this.getWizardSampleDuration().toFixed(1)}s`;
    if (isGemini) {
      this.el.wizardSaveDesc.textContent = "Saved to your Gemini voice studio.";
    } else if (this.engineMode === "colab") {
      this.el.wizardSaveDesc.textContent = this.colabInfo?.drive_saved
        ? "Saved to your Google Drive."
        : "Saved for this Colab session.";
    } else {
      this.el.wizardSaveDesc.textContent = "Stored locally in your browser.";
    }

    // Close / Cancel disabled while saving
    this.el.wizardClose.disabled = this.isEncoding;
    this.el.wizardBtnCancel.disabled = this.isEncoding;

    // Footer buttons & guidance hint
    this.el.wizardStepHint.className = "wizard-step-hint";
    if (isDesign) {
      this.el.wizardBtnCancel.hidden = false;
      this.el.wizardBtnBack.hidden = true;
      this.el.wizardBtnNext.hidden = true;
      this.el.btnGeminiReplicate.hidden = true;
      this.el.btnGeminiDesign.hidden = false;
      this.el.btnGeminiDesign.disabled = isBusy || !this.isEngineReady();
      this.el.wizardStepHint.textContent = "";
      this.el.wizardStepHint.hidden = true;
    } else if (this.wizardStep === "consent") {
      this.el.wizardBtnCancel.hidden = false;
      this.el.wizardBtnBack.hidden = true;
      this.el.wizardBtnNext.hidden = false;
      this.el.wizardBtnNext.textContent = "Confirm & Next →";
      this.el.wizardBtnNext.disabled = !hasConsent || isBusy || isRecording;
      this.el.btnGeminiReplicate.hidden = true;
      this.el.btnGeminiDesign.hidden = true;
      this.el.wizardStepHint.hidden = false;
      if (hasConsent) {
        this.el.wizardStepHint.textContent = "Sound good? Tap Confirm & Next to continue.";
        this.el.wizardStepHint.classList.add("is-ready");
      } else {
        this.el.wizardStepHint.textContent = "Record or upload the permission sentence above to continue.";
      }
    } else if (this.wizardStep === "sample") {
      this.el.wizardBtnCancel.hidden = isGemini;
      this.el.wizardBtnBack.hidden = !isGemini;
      this.el.wizardBtnBack.disabled = isBusy || isRecording;
      this.el.wizardBtnNext.hidden = false;
      this.el.wizardBtnNext.textContent = "Next: Name & Save →";
      this.el.wizardBtnNext.disabled = !hasSample || isBusy || isRecording;
      this.el.btnGeminiReplicate.hidden = true;
      this.el.btnGeminiDesign.hidden = true;
      this.el.wizardStepHint.hidden = false;
      if (hasSample) {
        this.el.wizardStepHint.textContent = "Sample ready! Tap Next to name and save this voice.";
        this.el.wizardStepHint.classList.add("is-ready");
      } else {
        this.el.wizardStepHint.textContent = "Record or upload 10–25 seconds of clear speech to continue.";
      }
    } else {
      this.el.wizardBtnCancel.hidden = true;
      this.el.wizardBtnBack.hidden = false;
      this.el.wizardBtnBack.disabled = isBusy;
      this.el.wizardBtnNext.hidden = true;
      this.el.btnGeminiReplicate.hidden = false;
      this.el.btnGeminiReplicate.disabled = !hasSample || (isGemini && !hasConsent) || isBusy;
      this.el.btnGeminiDesign.hidden = true;
      this.el.wizardStepHint.textContent = "";
      this.el.wizardStepHint.hidden = true;
    }
  }

  async submitWizardSave() {
    if (this.isEncoding || this.isGenerating) return;
    if (this.engineMode === "gemini") {
      await this.createGeminiReplicatedVoice();
      return;
    }
    const name = this.el.geminiVoiceName.value.trim() || "My Cloned Voice";
    if (this.engineMode === "colab") {
      await this.uploadColabVoice(name);
      return;
    }
    this.isEncoding = true;
    this.setBusyControls(true);
    this.setWizardStatus("Saving voice…", "");
    try {
      await this.saveVoice(name);
      this.resetWizardClips();
      this.closeVoiceWizard({ force: true });
      this.setCloneStatus(`Saved "${name}"`, "ready");
    } catch (err) {
      this.setWizardStatus(`Could not save voice: ${err.message}`, "error");
    } finally {
      this.isEncoding = false;
      this.setBusyControls(false);
      this.syncButtons();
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
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      this.activeAbortController?.abort();
    }, 95000);
    try {
      const res = await fetch(`${this.colabUrl}/generate`, {
        method: "POST",
        headers: this.colabHeaders(this.colabUrl, { "Content-Type": "application/json" }),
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
      if (timedOut) {
        this.el.outputNote.textContent = "Generation timed out — please try again.";
      } else if (err.name === "AbortError") {
        this.el.outputNote.textContent = "Generation stopped.";
      } else {
        this.el.outputNote.textContent = `Colab generation error: ${err.message}`;
      }
    } finally {
      clearTimeout(timeoutId);
      this.activeAbortController = null;
      this.isGenerating = false;
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async generateViaGemini(text) {
    this.activeAbortController = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      this.activeAbortController?.abort();
    }, 95000);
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
      if (timedOut) {
        this.el.outputNote.textContent = "Generation timed out — please try again.";
      } else if (err.name === "AbortError") {
        this.el.outputNote.textContent = "Generation stopped.";
      } else {
        this.el.outputNote.textContent = `Gemini generation error: ${err.message}`;
      }
    } finally {
      clearTimeout(timeoutId);
      this.activeAbortController = null;
      this.isGenerating = false;
      this.setBusyControls(false);
      this.syncButtons();
    }
  }

  async loadGeneratedWavBlob(wavBlob, notePrefix) {
    const arrayBuffer = await wavBlob.arrayBuffer();
    let peaks = null;
    let duration = 0;

    const parsed = parsePcmWav(arrayBuffer);
    if (parsed) {
      peaks = this.computePeaks(parsed.samples, WAVE_BAR_COUNT);
      duration = parsed.duration;
    } else {
      try {
        await this.ensureAudioContext({ resume: false });
        const audioBuffer = await Promise.race([
          this.audioContext.decodeAudioData(arrayBuffer.slice(0)),
          new Promise((_, rej) => setTimeout(() => rej(new Error("decode timeout")), 5000)),
        ]);
        peaks = this.computePeaks(audioBuffer.getChannelData(0), WAVE_BAR_COUNT);
        duration = audioBuffer.duration;
      } catch {
        peaks = new Array(WAVE_BAR_COUNT).fill(0.35);
        duration = 0;
      }
    }

    this.buildWaveformBars(peaks);
    this.lastAudioDuration = duration;
    if (this.lastAudioUrl) URL.revokeObjectURL(this.lastAudioUrl);
    this.lastAudioUrl = URL.createObjectURL(wavBlob);

    this.el.waveformCanvas.hidden = true;
    this.el.waveformBars.hidden = false;
    this.el.outputAudio.src = this.lastAudioUrl;
    this.el.outputAudio.load();
    this.el.btnPlayOutput.disabled = false;
    this.el.btnDownload.disabled = false;
    this.el.deckStatusIcon.classList.add("is-ready");
    this.el.playerTime.textContent = `00:00 / ${formatTimecode(this.lastAudioDuration)}`;
    this.el.scrubberFill.style.width = "0%";
    const elapsedSec = ((performance.now() - this.generationStartTime) / 1000).toFixed(1);
    this.el.outputNote.textContent =
      duration > 0
        ? `Ready · ${notePrefix} (${duration.toFixed(1)}s audio in ${elapsedSec}s)`
        : `Ready · ${notePrefix} (in ${elapsedSec}s)`;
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
    this.el.btnStop.hidden = true;
    this.el.outputNote.textContent = "Generation stopped.";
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
    if (this.el.btnCreateVoice) {
      this.el.btnCreateVoice.disabled = disabled;
    }
    this.el.btnRecord.disabled = disabled;
    this.el.btnRecordConsent.disabled = disabled;
    if (this.el.btnGeminiDesign) {
      this.el.btnGeminiDesign.disabled = disabled || this.engineMode !== "gemini";
    }
    this.el.langSelect.disabled = disabled || this.engineMode === "gemini";
    this.el.dropzone.classList.toggle("is-disabled", disabled);
    this.el.consentDropzone.classList.toggle("is-disabled", disabled);
    this.el.voiceList.classList.toggle("is-disabled", disabled);
    this.el.prebuiltVoiceList?.classList.toggle("is-disabled", disabled);
    this.syncGeminiReplicateButton();
    if (this.wizardOpen) {
      this.renderWizardState();
    }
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

  setWizardStatus(text, state) {
    if (!this.el.wizardFeedback || !this.el.wizardStatus) return;
    if (!text) {
      this.el.wizardFeedback.hidden = true;
      this.el.wizardStatus.textContent = "";
      this.el.wizardStatus.className = "clone-status";
      return;
    }
    this.el.wizardFeedback.hidden = false;
    this.el.wizardStatus.textContent = text;
    this.el.wizardStatus.className = "clone-status";
    if (state === "ready") this.el.wizardStatus.classList.add("is-ready");
    else if (state === "error") this.el.wizardStatus.classList.add("is-error");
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
