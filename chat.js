import { apiFetch, nativeMediaUrl } from "./api-caller-contract.mjs";
import { downloadVerifiedArtifact } from "./chat-three-d.mjs?v=caller-3.0";
import { mediaResult, privateResultUrl, resultFile } from "./chat-media-results.mjs?v=caller-3.0";
import { sourceReadingLabel, publicWebNotices, webSearchStatus } from "./chat-web-presentation.mjs?v=20261012-1";
import { normalizeWebRouteOptions } from "./chat-web-options.mjs";
import { requestChatStream, deliverChatReply, UnconfirmedReply } from "./chat-transport-options.mjs?v=history-20261224";
import {
  pendingReplyId, hasHistoryGap, checkConversation, savedReplyTarget, reconcileReply, historyConflictPatch,
} from "./chat-history-replies.mjs?v=20261224";
import {
  mergeAgentActivity,
  resolveAgentContract,
  withAgentRequest,
} from "./chat-agent-options.mjs?v=20261204-decider";
import {
  buildChatClientErrorEvent,
  createChatRequestId,
  reportChatClientError,
} from "./chat-error-telemetry.mjs?v=resume-20261223";
import {
  DEFAULT_PROJECT_VIDEO_CONTRACT,
  formatVideoBytes,
  projectVideoFileProblem,
  projectVideoUploadPresentation,
  resolveProjectVideoContract,
  retryProjectVideoAnalysis,
  uploadProjectVideo,
} from "./chat-project-video.mjs?v=token-chat-private-video-20260816-1";
import { announceVision } from "./chat-vision-announcements.mjs";
import { stageVisionAttachments } from "./chat-attachment-staging.mjs?v=token-chat-final-audit-20260816-1";
import {
  applySavedConversationResult,
  awaitCurrentSendStep,
  beginHistoryViewAction,
  beginOwnedOperation,
  beginScannedPdfUpload,
  captureHistoryViewAction,
  captureLoadedProjectScope,
  captureProjectSelection,
  captureProjectView,
  clearStagedScannedPdf,
  createScannedPdfHandoffState,
  finishOwnedOperation,
  finishScannedPdfUpload,
  historyViewActionIsCurrent,
  loadedActiveProject,
  prepareCurrentProjectScope,
  projectSelectionIsCurrent,
  projectScopeIsCurrent,
  projectViewIsCurrent,
  scannedPdfUploadAppliesToProject,
  stageScannedPdf,
} from "./chat-scanned-pdf-handoff.mjs?v=token-chat-final-audit-20260816-8";
import {
  moveVisionImage,
  orderedVisionImages,
  selectEditTarget,
  visionContentParts,
} from "./chat-multimodal-options.mjs";
import {
  apiErrorMessage,
  backgroundJobLifecycle,
  contextPayloadParts,
  DEFAULT_CONTEXT_WINDOW,
  generationControlState,
  projectFileAccepted,
  projectFileProcessingState,
  projectHistoryMetadata,
  projectJobPresentation,
  projectMediaForChat,
  projectPassageLocation,
  projectContextPassages,
  projectRetrievalOptions,
  projectUploadAnalysisMode,
  reconcileBackgroundJobList,
  reasoningCapacity,
  webContextSources,
  webContextForHistory,
  withOptionalGenerationLimit,
} from "./chat-context-options.mjs?v=token-chat-follow-up-context-20261013-1";

const API_BASE = "https://token-gen-api.owenonthenet.com";

const $ = (selector) => document.querySelector(selector);
const els = {
  status: $("#chatStatus"),
  mode: $("#chatMode"),
  model: $("#chatModel"),
  system: $("#chatSystem"),
  temperature: $("#chatTemperature"),
  maxTokens: $("#chatMaxTokens"),
  contextCapacity: $("#chatContextCapacity"),
  reasoning: $("#chatReasoning"),
  documents: $("#chatDocuments"),
  visionImages: $("#chatVisionImages"),
  visionPreview: $("#chatVisionPreview"),
  visionStatus: $("#chatVisionStatus"),
  visionActionStatus: $("#chatVisionActionStatus"),
  docStatus: $("#chatDocStatus"),
  docList: $("#chatDocList"),
  docClear: $("#chatDocClear"),
  webSearch: $("#chatWebSearch"),
  webApiKey: $("#chatWebApiKey"),
  webFetchMode: $("#chatWebFetchMode"),
  webResults: $("#chatWebResults"),
  webBudget: $("#chatWebBudget"),
  webStatus: $("#chatWebStatus"),
  imageSourceMode: $("#chatImageSourceMode"),
  imageSize: $("#chatImageSize"),
  imageQuality: $("#chatImageQuality"),
  imageSamples: $("#chatImageSamples"),
  imageStyle: $("#chatImageStyle"),
  imageCreativity: $("#chatImageCreativity"),
  imageOrientation: $("#chatImageOrientation"),
  imageSizingHint: $("#chatImageSizingHint"),
  imageContentFilter: $("#chatImageContentFilter"),
  imageEditPreservation: $("#chatImageEditPreservation"),
  imageEditStrength: $("#chatImageEditStrength"),
  imageEditStrengthValue: $("#chatImageEditStrengthValue"),
  imageSampler: $("#chatImageSampler"),
  imageScheduler: $("#chatImageScheduler"),
  imageUpscaleScale: $("#chatImageUpscaleScale"),
  imageUpscaleMethod: $("#chatImageUpscaleMethod"),
  documentsButton: $("#chatDocumentsButton"),
  imageUploadButton: $("#chatImageUploadButton"),
  imageMaskUploadButton: $("#chatImageMaskUploadButton"),
  imageUpload: $("#chatImageUpload"),
  imageMaskUpload: $("#chatImageMaskUpload"),
  imageSourcePreview: $("#chatImageSourcePreview"),
  imageMaskPreview: $("#chatImageMaskPreview"),
  imageEditorOpen: $("#chatImageEditorOpen"),
  imageEditorBackdrop: $("#chatImageEditorBackdrop"),
  imageEditor: $("#chatImageEditor"),
  imageEditorClose: $("#chatImageEditorClose"),
  imageEditorCancel: $("#chatImageEditorCancel"),
  imageEditorApply: $("#chatImageEditorApply"),
  imageEditorSourceName: $("#chatImageEditorSourceName"),
  imageEditorStatus: $("#chatImageEditorStatus"),
  imageEditorStage: $("#chatImageEditorStage"),
  imageEditorCanvas: $("#chatImageEditorCanvas"),
  imageEditorBase: $("#chatImageEditorBase"),
  imageEditorMask: $("#chatImageEditorMask"),
  imageEditorBrush: $("#chatImageEditorBrush"),
  imageEditorEraser: $("#chatImageEditorEraser"),
  imageEditorSize: $("#chatImageEditorSize"),
  imageEditorSizeValue: $("#chatImageEditorSizeValue"),
  imageEditorUndo: $("#chatImageEditorUndo"),
  imageEditorRedo: $("#chatImageEditorRedo"),
  imageEditorClear: $("#chatImageEditorClear"),
  imageStatus: $("#chatImageStatus"),
  clear: $("#chatClear"),
  thread: $("#chatThread"),
  form: $("#chatForm"),
  input: $("#chatInput"),
  send: $("#chatSend"),
  activeModel: $("#chatActiveModel"),
  runtimeDot: $("#chatRuntimeDot"),
  modeButtons: Array.from(document.querySelectorAll("[data-chat-mode]")),
  modeHint: $("#chatModeHint"),
  settingsOpen: $("#chatSettingsOpen"),
  settingsClose: $("#chatSettingsClose"),
  settingsDrawer: $("#chatSettingsDrawer"),
  settingsBackdrop: $("#chatSettingsBackdrop"),
  rail: $("#chatRail"),
  railOpen: $("#chatRailOpen"),
  railClose: $("#chatRailClose"),
  attachMenu: $("#chatAttachMenu"),
  attachDocument: $("#chatAttachDocument"),
  attachImage: $("#chatAttachImage"),
  attachMask: $("#chatAttachMask"),
  webQuickToggle: $("#chatWebQuickToggle"),
  historyList: $("#chatHistoryList"),
  historyCount: $("#chatHistoryCount"),
  historyStatus: $("#chatHistoryStatus"),
  historyRetention: $("#chatHistoryRetention"),
  privacyStatus: $("#chatPrivacyStatus"),
  historyExport: $("#chatHistoryExport"),
  historyDelete: $("#chatHistoryDelete"),
  projectSelect: $("#chatProjectSelect"),
  projectRailStatus: $("#chatProjectRailStatus"),
  projectManage: $("#chatProjectManage"),
  projectSettings: $("#chatProjectSettings"),
  projectSettingsSelect: $("#chatProjectSettingsSelect"),
  projectCreateName: $("#chatProjectCreateName"),
  projectCreate: $("#chatProjectCreate"),
  projectEditor: $("#chatProjectEditor"),
  projectName: $("#chatProjectName"),
  projectInstructions: $("#chatProjectInstructions"),
  projectSave: $("#chatProjectSave"),
  projectDelete: $("#chatProjectDelete"),
  projectUpload: $("#chatProjectUpload"),
  projectDocuments: $("#chatProjectDocuments"),
  projectVideoUpload: $("#chatProjectVideoUpload"),
  projectVideos: $("#chatProjectVideos"),
  projectVideoHint: $("#chatProjectVideoHint"),
  projectVideoUploadState: $("#chatProjectVideoUploadState"),
  projectVideoUploadLabel: $("#chatProjectVideoUploadLabel"),
  projectVideoUploadError: $("#chatProjectVideoUploadError"),
  projectVideoUploadProgress: $("#chatProjectVideoUploadProgress"),
  projectVideoResume: $("#chatProjectVideoResume"),
  projectVideoAbort: $("#chatProjectVideoAbort"),
  projectAnalysisMode: $("#chatProjectAnalysisMode"),
  projectDocumentList: $("#chatProjectDocumentList"),
  projectDocumentCount: $("#chatProjectDocumentCount"),
  projectStatus: $("#chatProjectStatus"),
  attachProjectDocument: $("#chatAttachProjectDocument"),
  attachProjectHint: $("#chatAttachProjectHint"),
  jobsOpen: $("#chatJobsOpen"),
  jobsClose: $("#chatJobsClose"),
  jobsRefresh: $("#chatJobsRefresh"),
  jobsDrawer: $("#chatJobsDrawer"),
  jobsBackdrop: $("#chatJobsBackdrop"),
  jobsBadge: $("#chatJobsBadge"),
  jobsStatus: $("#chatJobsStatus"),
  jobsList: $("#chatJobsList"),
};

function welcomeMessage() {
  return { role: "assistant", content: "", isWelcome: true };
}

function createMessage(role, content, extra = {}) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `message-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
    ...extra,
  };
}

let messages = [welcomeMessage()];
let webSearchSupported = false;
let researchSupported = false;
let webFetchModes = { direct: true, tor: false, proxy: false };
let agentModeContract = resolveAgentContract({});
let imageGenerationSupported = false;
let imageModelCatalog = null;
let visionSupported = false;
let visionCapabilities = {};
let reasoningCapabilities = {};
let availableModels = [];
let uploadedDocuments = [];
let scannedPdfHandoff = createScannedPdfHandoffState();
let attachedVisionImages = [];
let activeImageSource = null;
let activeImageMask = null;
let imageEditorState = {
  tool: "paint",
  drawing: false,
  lastPoint: null,
  undo: [],
  redo: [],
  hasMask: false,
  returnFocus: null,
};
let activeImageAbortController = null;
let mammothLoader = null;
let chatReady = false;
let chatResumeSupported = false;
let chatHistoryCompletion = false;
let activeChat = null;
let chatUserIdPromise = null;
let historyState = {
  available: false,
  loading: false,
  conversations: [],
  currentId: null,
  currentVersion: null,
  defaultRetention: "30_days",
  currentRetention: "30_days",
  retentionChanged: false,
  saveTimer: null,
  saving: false,
  saveQueued: null,
  viewGeneration: 0,
  historyActionToken: null,
  nextHistoryActionToken: 0,
};
let projectState = {
  available: false,
  loading: true,
  projects: [],
  activeId: null,
  active: null,
  documents: [],
  etag: null,
  busy: false,
  busyToken: null,
  nextOperationToken: 0,
  viewGeneration: 0,
  filesRefreshPromise: null,
  filesRefreshProjectId: null,
  queuedFilesRefreshProjectId: null,
};
let jobState = {
  available: false,
  loading: true,
  loadingRequest: false,
  refreshing: false,
  jobs: [],
  pendingJobs: [],
  listRequestGeneration: 0,
  refreshTimer: null,
};
let projectVideoContract = { ...DEFAULT_PROJECT_VIDEO_CONTRACT, available: false };
let projectVideoCapabilityLoaded = false;
let projectVideoUploadState = {
  file: null,
  projectId: null,
  session: null,
  phase: "idle",
  percent: 0,
  error: "",
  controller: null,
  cancelRequested: false,
};

const IMAGE_POLL_INTERVAL_MS = 2200;
const IMAGE_EDITOR_MAX_DIMENSION = 2048;
const IMAGE_EDITOR_HISTORY_LIMIT = 12;
const HISTORY_API_PATH = "/api/private/conversations";
const PROJECTS_API_PATH = "/api/private/projects";
const JOBS_API_PATH = "/api/private/jobs";
const HISTORY_SAVE_DELAY_MS = 450;
const JOB_REFRESH_INTERVAL_MS = 2800;
const PROJECT_MAX_FILE_BYTES = 30 * 1024 * 1024;
const PROJECT_SCOPE_RETRY_MESSAGE = "Project changed while preparing this request. Please retry.";
const DEFAULT_VISION_MAX_IMAGES = 4;
const DEFAULT_VISION_MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const DEFAULT_VISION_MAX_TOTAL_BYTES = 24 * 1024 * 1024;
const IMAGE_QUALITY_SETTINGS = {
  draft: { label: "Draft", prompt: "quick clean preview" },
  standard: { label: "Standard", prompt: "balanced detail and prompt fidelity" },
  high: { label: "High", prompt: "high detail, clean texture, polished rendering" },
  max: { label: "Max", prompt: "maximum detail, refined texture, polished final image" },
  ultra: { label: "Highest", prompt: "maximum detail, refined texture, polished final image" },
};
const IMAGE_STYLE_PROMPTS = {
  none: "",
  photorealistic: "photorealistic, natural lighting, realistic materials, believable detail",
  pencil: "pencil drawing, graphite linework, sketch texture, tonal shading",
  "van-gogh": "Van Gogh inspired post-impressionist painting, expressive brushwork, swirling movement, rich color",
  comic: "comic art, bold inking, crisp shapes, dynamic contrast, graphic color",
  manga: "manga art, clean linework, expressive composition, polished screentone shading",
  futuristic: "futuristic science-fiction aesthetic, advanced materials, sleek lighting, high-tech visual language",
};
const IMAGE_STYLE_LABELS = {
  none: "No style",
  photorealistic: "Photorealistic",
  pencil: "Pencil drawing",
  "van-gogh": "Van Gogh",
  comic: "Comic",
  manga: "Manga",
  futuristic: "Futuristic",
};
const IMAGE_CONTENT_FILTER_PROMPTS = {
  none: "",
  kid: "child-safe content, no adult themes, no graphic violence",
  teen: "teen-appropriate content, no explicit or graphic content",
  standard: "general audience content, no explicit or graphic content",
  adult_ok: "adult themes only if clearly requested, no illegal abusive or non-consensual sexual content",
};
const IMAGE_CONTENT_FILTER_LABELS = {
  none: "No preset",
  kid: "Kid friendly",
  teen: "Teen",
  standard: "Standard",
  adult_ok: "Adult 18+ ok",
};
const IMAGE_CREATIVITY_SETTINGS = {
  "0.25": {
    label: "Conservative",
    value: 0.25,
    prompt: "literal interpretation, no unrequested subjects, outfits, props, scenery, or composition changes",
  },
  "0.50": {
    label: "Balanced",
    value: 0.5,
    prompt: "faithful interpretation with natural visual polish",
  },
  "0.80": {
    label: "Exploratory",
    value: 0.8,
    prompt: "more imaginative interpretation while respecting requested subjects and constraints",
  },
};
const IMAGE_EDIT_PRESERVATION_SETTINGS = {
  strict: {
    label: "Strict",
    value: "strict",
    strength: 0.2,
    prompt: "smallest localized change, source identity clothing pose hands face camera crop lighting and background preserved",
  },
  balanced: {
    label: "Balanced",
    value: "balanced",
    strength: 0.38,
    prompt: "moderate requested edit, no unrelated redesign of people clothing poses relationships objects or composition",
  },
  flexible: {
    label: "Flexible",
    value: "flexible",
    strength: 0.58,
    prompt: "broader requested variation, recognizable source image, no contradiction of the user request",
  },
};
const IMAGE_ORIENTATION_LABELS = {
  square: "Square",
  portrait: "Portrait",
  landscape: "Landscape",
};
const SUPPORTED_TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "csv", "json", "jsonl", "html", "htm", "xml", "yaml", "yml", "log",
  "js", "ts", "tsx", "jsx", "py", "ps1", "sh", "sql", "css", "rtf",
]);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function modelLabel(id) {
  return String(id || "").split("/").filter(Boolean).pop() || id || "model";
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function getSelectedModel() {
  return availableModels.find((model) => model.id === els.model.value) || availableModels[0] || {};
}

function getVisionCapabilities(model = getSelectedModel()) {
  // A legacy top-level contract can describe the sole active model. A model
  // without its own contract must not inherit another catalog entry's support.
  return model.capabilities?.vision || (availableModels.length === 1 ? visionCapabilities : {}) || {};
}

function getVisionLimits() {
  const capability = getVisionCapabilities();
  return {
    maxImages: Math.max(1, Math.min(4, Number(capability.max_images || DEFAULT_VISION_MAX_IMAGES))),
    maxImageBytes: Number(capability.max_image_bytes || DEFAULT_VISION_MAX_IMAGE_BYTES),
    maxTotalBytes: Number(capability.max_total_bytes || DEFAULT_VISION_MAX_TOTAL_BYTES),
  };
}

function getModelContextWindow(model = getSelectedModel()) {
  const candidates = [
    model.max_model_len,
    model.maxModelLen,
    model.max_context_length,
    model.max_context_tokens,
    model.context_length,
    model.context_window,
    model.max_sequence_length,
  ];
  const nested = model.metadata || model.config || model.extra || {};
  candidates.push(
    nested.max_model_len,
    nested.max_context_length,
    nested.context_length,
    nested.context_window,
  );
  const detected = candidates.find((value) => Number.isFinite(Number(value)) && Number(value) > 0);
  return Number(detected || DEFAULT_CONTEXT_WINDOW);
}

function syncMaxOutputControl(model = getSelectedModel()) {
  const contextWindow = getModelContextWindow(model);
  const control = generationControlState(els.maxTokens.value, contextWindow);
  const capacity = reasoningCapacity(model, { reasoning: reasoningCapabilities });
  els.maxTokens.max = String(control.maximum);
  els.maxTokens.value = control.value;
  if (els.contextCapacity) {
    els.contextCapacity.textContent = capacity.dynamicAllocation
      ? `Automatic fits up to ${formatNumber(capacity.defaultCombinedCompletionTokens)} combined generation tokens inside the discovered ${formatNumber(contextWindow)}-token model window: up to ${formatNumber(capacity.maxThinkingTokens)} hidden reasoning tokens plus up to ${formatNumber(capacity.maxVisibleAnswerTokens)} visible-answer tokens.`
      : `The discovered model window is ${formatNumber(contextWindow)} tokens, with up to ${formatNumber(capacity.maxThinkingTokens)} hidden reasoning tokens plus up to ${formatNumber(capacity.maxVisibleAnswerTokens)} visible-answer tokens within a ${formatNumber(capacity.defaultCombinedCompletionTokens)}-token combined generation allowance.`;
  }
}

function getDocumentBudgetTokens() {
  return getModelContextWindow();
}

function getMode() {
  return els.mode?.value || "chat";
}

function automaticMediaOptions() {
  const image = {};
  if (els.imageSize.dataset.selected || els.imageOrientation.dataset.selected) {
    const {width, height} = imageDimensions();
    Object.assign(image, {width, height});
  }
  if (els.imageQuality.dataset.selected) image.quality = els.imageQuality.value;
  if (els.imageSamples.dataset.selected) image.n = Number(els.imageSamples.value);
  const options = {};
  if (Object.keys(image).length) {
    options.generate_image = image;
    options.edit_image = image;
  }
  if (els.imageUpscaleScale.dataset.selected) options.upscale_image = {scale: Number(els.imageUpscaleScale.value)};
  return Object.keys(options).length ? options : undefined;
}

function routeRequest() {
  const mode = getMode();
  const image = mode === "image";
  const research = mode === "research";
  return {
    kind: image ? "image" : "chat",
    mode,
    agent: mode === "agent",
    toolOptions: mode === "auto" ? automaticMediaOptions() : undefined,
    web: research || els.webSearch.value === "on",
    webDisabled: els.webSearch.value === "off",
    research,
    project: !image && Boolean(loadedActiveProject(projectState)),
    vision: !image && attachedVisionImages.length > 0,
    enableThinking: els.reasoning.value === "auto" ? undefined : els.reasoning.value === "on",
    ...normalizeWebRouteOptions({
      maxResults: els.webResults.value,
      contextTokenBudget: els.webBudget.value,
    }),
  };
}

function canSendCurrentMode() {
  const mode = getMode();
  if (mode === "image") return imageGenerationSupported;
  if (mode === "research") return chatReady && webSearchSupported && researchSupported;
  if (mode === "agent") return chatReady && agentModeContract.available;
  return chatReady;
}

function isImageGenerationRunning() {
  return Boolean(activeImageAbortController);
}

function syncModeUI() {
  const mode = getMode();
  els.webApiKey.disabled = mode === "auto";
  els.modeButtons.forEach((button) => {
    if (button.dataset.chatMode === "agent") button.disabled = !agentModeContract.available;
    button.setAttribute("aria-pressed", String(button.dataset.chatMode === mode));
  });
  document.body.classList.toggle("chat-image-active", mode === "image" || Boolean(activeImageSource));
  if (els.modeHint) {
    els.modeHint.textContent = mode === "auto"
      ? "Token Gen chooses how to answer and which tools to use"
      : mode === "image"
        ? "Create, edit, restyle, or enhance an image"
        : mode === "agent"
          ? "Let Qwen choose and chain the available Token Gen tools"
        : mode === "research"
          ? "Search, extract, rank, and answer locally with citations"
          : "Answer with the active local language model";
  }
}

function syncWebUI() {
  if (!els.webQuickToggle) return;
  const enabled = els.webSearch.value === "on";
  els.webQuickToggle.setAttribute("aria-pressed", String(enabled));
  els.webQuickToggle.disabled = !webSearchSupported && !enabled;
  els.webQuickToggle.title = enabled ? "Always use web is on" : "Always use web for this chat";
}

function syncVisionCapability() {
  const capability = getVisionCapabilities();
  visionSupported = capability.available === true;
  if (els.visionStatus) {
    els.visionStatus.textContent = visionSupported
      ? `Image understanding runs locally with up to ${getVisionLimits().maxImages} images per message.`
      : capability.model_supports_vision
        ? "Image understanding is currently unavailable."
        : "The active language model does not advertise image understanding.";
    els.visionStatus.dataset.state = visionSupported ? "good" : "neutral";
  }
  renderVisionPreview();
}

function setAttachMenu(open) {
  if (!els.attachMenu) return;
  els.attachMenu.hidden = !open;
  els.documentsButton.setAttribute("aria-expanded", String(open));
}

function setSettingsOpen(open) {
  if (open) setJobsOpen(false);
  els.settingsDrawer?.classList.toggle("is-open", open);
  els.settingsDrawer?.setAttribute("aria-hidden", String(!open));
  if (els.settingsBackdrop) els.settingsBackdrop.hidden = !open;
  document.body.classList.toggle("chat-settings-open", open);
}

function setJobsOpen(open) {
  if (open && els.settingsDrawer?.classList.contains("is-open")) setSettingsOpen(false);
  els.jobsDrawer?.classList.toggle("is-open", open);
  els.jobsDrawer?.setAttribute("aria-hidden", String(!open));
  if (els.jobsBackdrop) els.jobsBackdrop.hidden = !open;
  document.body.classList.toggle("chat-jobs-open", open);
  if (open && jobState.available) refreshActiveJobs({ immediate: true });
}

function setRailOpen(open) {
  els.rail?.classList.toggle("is-open", open);
  document.body.classList.toggle("chat-rail-opened", open);
}

function syncSendButtonState() {
  if (activeChat?.requestId || isImageGenerationRunning()) {
    const label = activeChat ? "Stop reply" : "Stop image generation";
    els.send.title = label;
    els.send.setAttribute("aria-label", label);
    els.send.classList.add("chat-stop-button");
    return;
  }
  els.send.title = "Send message";
  els.send.setAttribute("aria-label", "Send message");
  els.send.classList.remove("chat-stop-button");
}

function updateSendState() {
  syncSendButtonState();
  if (activeChat) {
    els.send.disabled = !activeChat.requestId || activeChat.stopping;
    els.input.disabled = true;
    return;
  }
  syncImageSizeControls();
  if (isImageGenerationRunning()) {
    els.send.disabled = false;
    return;
  }
  if (!chatReady) els.input.disabled = getMode() !== "image";
  els.send.disabled = !canSendCurrentMode();
}

function absoluteImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("/api/private/")) return url;
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

function absolutePrivateUrl(url) {
  if (!url || url.startsWith("http")) return url || "";
  return url.startsWith("/api/conversations")
    ? url.replace("/api/conversations", HISTORY_API_PATH)
    : url;
}

function outputImageReference(output) {
  const filename = output?.filename || output?.image?.filename;
  if (!filename) return null;
  return {
    filename,
    subfolder: output?.subfolder || output?.image?.subfolder || "",
    type: output?.type || output?.image?.type || "output",
  };
}

function isH3ImageModel() {
  return imageModelCatalog?.current?.id === "minimax-h3-image";
}

function isFlux3ImageModel() {
  return imageModelCatalog?.current?.id === "flux3-image-klein";
}

function imageDimensions() {
  const defaults = imageModelCatalog?.current?.recommended_defaults || {};
  const preset = imageModelCatalog?.controls?.quality_presets?.[els.imageQuality.value];
  const nativeSize = Number(preset?.size || defaults.width || 2048);
  const size = clampNumber(els.imageSize.value, nativeSize, 512, isFlux3ImageModel() || isH3ImageModel() ? 4096 : 2048);
  const shortSide = Math.max(384, Math.round(size * 0.75));
  if (els.imageOrientation.value === "portrait") return { width: shortSide, height: size };
  if (els.imageOrientation.value === "landscape") return { width: size, height: shortSide };
  return { width: size, height: size };
}

function imageModeInstruction(sourceMode, settings) {
  if (isFlux3ImageModel()) {
    if (sourceMode === "style") return "Use the reference for visual style only. Follow the requested subject and composition.";
    if (sourceMode === "restyle") return "Restyle the reference. Retain the subject and layout unless the request changes them.";
    if (sourceMode !== "edit") return "";
    if (settings.preservation === "flexible") return "Keep the source recognizable. Adjust supporting details as needed for the requested changes.";
    if (settings.preservation === "balanced") return "Preserve details unrelated to the requested changes.";
    return "Apply every requested change. Keep everything else as in the reference.";
  }
  if (sourceMode === "edit") {
    return [
      "source image edit",
      `${settings.preservationLabel.toLowerCase()} preservation, ${settings.editStrength.toFixed(2)} change strength`,
      settings.preservationPrompt,
      "unmentioned people identity clothing pose hands expression objects camera crop lighting composition and background preserved",
      "existing relationships and physical interactions preserved unless explicitly changed by the user",
    ].join(", ");
  }
  if (sourceMode === "restyle") {
    return [
      "source image restyle",
      "source composition preserved, visual medium transformed",
      `${settings.editStrength.toFixed(2)} style change strength`,
      settings.preservationPrompt,
      "recognizable subject identity pose hands relationships object layout camera crop and composition preserved",
      "visual medium linework brushwork color texture and rendering technique changed to the selected style",
      "no unrelated objects, clothing replacement, identity change, character change, or scene redesign",
    ].join(", ");
  }
  if (sourceMode === "style") {
    return [
      "source image style reference",
      "borrow palette texture medium lighting and mood only",
      `${settings.editStrength.toFixed(2)} style reference strength`,
      "new composition matching the requested subject, no copied identity or exact composition unless requested",
    ].join(", ");
  }
  if (sourceMode === "upscale") {
    return [
      "source image enhancement",
      "exact source content preserved",
      "no creative redraw redesign restyle clothing replacement identity change hand change pose change relationship change or background change",
      "composition preserved, technical clarity improved",
    ].join(", ");
  }
  return "original generated scene";
}

function buildStyledImagePrompt(prompt, sourceMode = els.imageSourceMode.value, settings = imageSettings()) {
  if (isH3ImageModel()) return prompt;
  const style = IMAGE_STYLE_PROMPTS[settings.styleKey] || "";
  const contentFilter = Object.hasOwn(IMAGE_CONTENT_FILTER_PROMPTS, settings.contentFilterKey)
    ? IMAGE_CONTENT_FILTER_PROMPTS[settings.contentFilterKey] : "";
  if (isFlux3ImageModel()) {
    // Canvas, quality and masking are graph inputs. Preserve the user's exact layout.
    const creativity = settings.creativity === 0.5 ? "" : settings.creativityPrompt;
    return [prompt, imageModeInstruction(sourceMode, settings), style, creativity, contentFilter].filter(Boolean).join("\n");
  }
  return [
    prompt,
    imageModeInstruction(sourceMode, settings),
    ["edit", "restyle", "style"].includes(sourceMode)
      ? "original source aspect ratio"
      : `${settings.width} by ${settings.height} ${settings.orientationLabel.toLowerCase()} image`,
    sourceMode === "edit" && activeImageMask
      ? "edit mask provided, white or light masked regions regenerated, black or dark unmasked regions preserved"
      : "",
    settings.qualityPrompt,
    "consistent subject and composition, natural rendering variation only",
    style,
    settings.creativityPrompt,
    contentFilter,
  ].filter(Boolean).join(". ").replace(/\s+/g, " ").trim();
}

function releaseImagePreviewUrl(source) {
  if (source?.previewObjectUrl) URL.revokeObjectURL(source.previewObjectUrl);
}

function syncImageEditorAvailability() {
  if (els.imageEditorOpen) els.imageEditorOpen.disabled = !activeImageSource;
}

function setActiveImageSource(source) {
  releaseImagePreviewUrl(activeImageSource);
  if (activeImageMask) clearActiveImageMask();
  activeImageSource = source;
  renderImageSourcePreview();
  syncImageEditorAvailability();
  syncModeUI();
}

function clearActiveImageSource() {
  releaseImagePreviewUrl(activeImageSource);
  activeImageSource = null;
  renderImageSourcePreview();
  syncImageEditorAvailability();
  syncModeUI();
}

function setActiveImageMask(mask) {
  releaseImagePreviewUrl(activeImageMask);
  activeImageMask = mask;
  renderImageMaskPreview();
}

function clearActiveImageMask() {
  releaseImagePreviewUrl(activeImageMask);
  activeImageMask = null;
  renderImageMaskPreview();
}

function renderImageSourcePreview() {
  syncImageSizeControls();
  if (!els.imageSourcePreview) return;
  if (!activeImageSource) {
    els.imageSourcePreview.innerHTML = "";
    return;
  }
  const src = nativeMediaUrl(activeImageSource.previewUrl || activeImageSource.url || "");
  els.imageSourcePreview.innerHTML = `
    <div class="chat-image-source-card">
      ${src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(activeImageSource.name || "Selected source image")}" />` : ""}
      <div>
        <strong>${escapeHtml(activeImageSource.name || "Source image")}</strong>
        <span>${escapeHtml(activeImageSource.kind === "url" ? "Generated image" : "Uploaded image")}</span>
      </div>
      <div class="chat-image-source-actions">
        <button class="chat-icon-button" type="button" data-image-source-edit title="Open image editor" aria-label="Open image editor">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" /><path d="m14.8 6.7 2.5 2.5" /></svg>
        </button>
        <button class="chat-doc-remove" type="button" data-image-source-clear aria-label="Clear source image">x</button>
      </div>
    </div>
  `;
}

function renderImageMaskPreview() {
  if (!els.imageMaskPreview) return;
  if (!activeImageMask) {
    els.imageMaskPreview.innerHTML = "";
    return;
  }
  const src = nativeMediaUrl(activeImageMask.previewUrl || activeImageMask.url || "");
  els.imageMaskPreview.innerHTML = `
    <div class="chat-image-source-card">
      ${src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(activeImageMask.name || "Selected edit mask")}" />` : ""}
      <div>
        <strong>${escapeHtml(activeImageMask.name || "Edit mask")}</strong>
        <span>Mask: light changes, dark preserves</span>
      </div>
      <button class="chat-doc-remove" type="button" data-image-mask-clear aria-label="Clear edit mask">x</button>
    </div>
  `;
}

function setImageEditorVisible(open) {
  if (!els.imageEditor || !els.imageEditorBackdrop) return;
  els.imageEditor.hidden = !open;
  els.imageEditorBackdrop.hidden = !open;
  els.imageEditor.setAttribute("aria-hidden", String(!open));
  document.body.classList.toggle("chat-image-editor-open", open);
  if (open) {
    requestAnimationFrame(fitImageEditorCanvas);
    els.imageEditorClose.focus();
  } else {
    imageEditorState.drawing = false;
    imageEditorState.lastPoint = null;
    imageEditorState.returnFocus?.focus?.();
    imageEditorState.returnFocus = null;
  }
}

function keepImageEditorFocus(event) {
  if (event.key !== "Tab" || els.imageEditor.hidden) return false;
  const focusable = [...els.imageEditor.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
  )].filter((element) => !element.hidden && element.getClientRects().length > 0);
  if (!focusable.length) return false;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

function fitImageEditorCanvas() {
  if (els.imageEditor?.hidden || !els.imageEditorBase.width || !els.imageEditorStage) return;
  const bounds = els.imageEditorStage.getBoundingClientRect();
  const availableWidth = Math.max(1, bounds.width - 32);
  const availableHeight = Math.max(1, bounds.height - 32);
  const ratio = els.imageEditorBase.width / els.imageEditorBase.height;
  let width = Math.min(availableWidth, availableHeight * ratio);
  let height = width / ratio;
  if (height > availableHeight) {
    height = availableHeight;
    width = height * ratio;
  }
  els.imageEditorCanvas.style.width = `${Math.max(1, Math.round(width))}px`;
  els.imageEditorCanvas.style.height = `${Math.max(1, Math.round(height))}px`;
}

function imageEditorMaskContext() {
  return els.imageEditorMask.getContext("2d", { willReadFrequently: true });
}

function imageEditorHasSelection() {
  const data = imageEditorMaskContext().getImageData(0, 0, els.imageEditorMask.width, els.imageEditorMask.height).data;
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] > 8) return true;
  }
  return false;
}

function updateImageEditorControls(status) {
  if (els.imageEditorSizeValue) els.imageEditorSizeValue.value = els.imageEditorSize.value;
  els.imageEditorUndo.disabled = imageEditorState.undo.length === 0;
  els.imageEditorRedo.disabled = imageEditorState.redo.length === 0;
  els.imageEditorClear.disabled = !imageEditorState.hasMask;
  els.imageEditorApply.disabled = !imageEditorState.hasMask;
  els.imageEditorBrush.classList.toggle("is-active", imageEditorState.tool === "paint");
  els.imageEditorEraser.classList.toggle("is-active", imageEditorState.tool === "erase");
  els.imageEditorBrush.setAttribute("aria-pressed", String(imageEditorState.tool === "paint"));
  els.imageEditorEraser.setAttribute("aria-pressed", String(imageEditorState.tool === "erase"));
  els.imageEditorStatus.textContent = status || (imageEditorState.hasMask ? "Mask ready" : "No areas selected");
}

function setImageEditorTool(tool) {
  imageEditorState.tool = tool === "erase" ? "erase" : "paint";
  updateImageEditorControls();
}

function rememberImageEditorMask() {
  imageEditorState.undo.push(els.imageEditorMask.toDataURL("image/png"));
  if (imageEditorState.undo.length > IMAGE_EDITOR_HISTORY_LIMIT) imageEditorState.undo.shift();
  imageEditorState.redo = [];
}

async function restoreImageEditorMask(snapshot) {
  const context = imageEditorMaskContext();
  context.clearRect(0, 0, els.imageEditorMask.width, els.imageEditorMask.height);
  if (snapshot) {
    const image = await loadImageElement(snapshot);
    context.drawImage(image, 0, 0, els.imageEditorMask.width, els.imageEditorMask.height);
  }
  imageEditorState.hasMask = imageEditorHasSelection();
  updateImageEditorControls();
}

async function loadImageEditorMask(mask) {
  const maskDataUrl = await sourceImageDataUrl(mask);
  const image = await loadImageElement(maskDataUrl);
  const work = document.createElement("canvas");
  work.width = els.imageEditorMask.width;
  work.height = els.imageEditorMask.height;
  const workContext = work.getContext("2d", { willReadFrequently: true });
  workContext.drawImage(image, 0, 0, work.width, work.height);
  const source = workContext.getImageData(0, 0, work.width, work.height);
  const overlay = imageEditorMaskContext().createImageData(work.width, work.height);
  let hasMask = false;
  for (let index = 0; index < source.data.length; index += 4) {
    const luminance = Math.round((source.data[index] * 0.2126 + source.data[index + 1] * 0.7152 + source.data[index + 2] * 0.0722) * (source.data[index + 3] / 255));
    overlay.data[index] = 255;
    overlay.data[index + 1] = 72;
    overlay.data[index + 2] = 104;
    overlay.data[index + 3] = luminance;
    if (luminance > 8) hasMask = true;
  }
  imageEditorMaskContext().putImageData(overlay, 0, 0);
  imageEditorState.hasMask = hasMask;
}

async function openImageEditor() {
  if (!activeImageSource) {
    setStatus("Choose a source image before opening the editor", "bad");
    return;
  }
  setSettingsOpen(false);
  setJobsOpen(false);
  imageEditorState.returnFocus = document.activeElement;
  imageEditorState.undo = [];
  imageEditorState.redo = [];
  imageEditorState.hasMask = false;
  setImageEditorTool("paint");
  els.imageEditorSourceName.textContent = activeImageSource.name || "Source image";
  setImageEditorVisible(true);
  updateImageEditorControls("Loading image...");
  try {
    const dataUrl = await sourceImageDataUrl(activeImageSource);
    const image = await loadImageElement(dataUrl);
    const scale = Math.min(1, IMAGE_EDITOR_MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    [els.imageEditorBase, els.imageEditorMask].forEach((canvas) => {
      canvas.width = width;
      canvas.height = height;
    });
    const baseContext = els.imageEditorBase.getContext("2d");
    baseContext.clearRect(0, 0, width, height);
    baseContext.drawImage(image, 0, 0, width, height);
    imageEditorMaskContext().clearRect(0, 0, width, height);
    if (activeImageMask) await loadImageEditorMask(activeImageMask);
    fitImageEditorCanvas();
    updateImageEditorControls();
  } catch (error) {
    setImageEditorVisible(false);
    setStatus(`Image editor could not load the source: ${error.message}`, "bad");
  }
}

function imageEditorPoint(event) {
  const bounds = els.imageEditorMask.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * (els.imageEditorMask.width / bounds.width),
    y: (event.clientY - bounds.top) * (els.imageEditorMask.height / bounds.height),
  };
}

function drawImageEditorStroke(from, to) {
  const context = imageEditorMaskContext();
  const brushSize = Number(els.imageEditorSize.value) * (els.imageEditorMask.width / 1024);
  context.save();
  context.globalCompositeOperation = imageEditorState.tool === "erase" ? "destination-out" : "source-over";
  context.strokeStyle = "#ff4868";
  context.fillStyle = "#ff4868";
  context.lineWidth = Math.max(2, brushSize);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
  if (from.x === to.x && from.y === to.y) {
    context.beginPath();
    context.arc(to.x, to.y, Math.max(1, brushSize / 2), 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function beginImageEditorStroke(event) {
  if (imageEditorState.tool === "erase" && !imageEditorState.hasMask) return;
  event.preventDefault();
  rememberImageEditorMask();
  imageEditorState.drawing = true;
  imageEditorState.lastPoint = imageEditorPoint(event);
  els.imageEditorMask.setPointerCapture?.(event.pointerId);
  drawImageEditorStroke(imageEditorState.lastPoint, imageEditorState.lastPoint);
  if (imageEditorState.tool === "paint") imageEditorState.hasMask = true;
  updateImageEditorControls();
}

function continueImageEditorStroke(event) {
  if (!imageEditorState.drawing) return;
  event.preventDefault();
  const point = imageEditorPoint(event);
  drawImageEditorStroke(imageEditorState.lastPoint, point);
  imageEditorState.lastPoint = point;
}

function endImageEditorStroke(event) {
  if (!imageEditorState.drawing) return;
  event.preventDefault();
  imageEditorState.drawing = false;
  imageEditorState.lastPoint = null;
  imageEditorState.hasMask = imageEditorHasSelection();
  updateImageEditorControls();
}

async function undoImageEditorMask() {
  if (!imageEditorState.undo.length) return;
  imageEditorState.redo.push(els.imageEditorMask.toDataURL("image/png"));
  await restoreImageEditorMask(imageEditorState.undo.pop());
}

async function redoImageEditorMask() {
  if (!imageEditorState.redo.length) return;
  imageEditorState.undo.push(els.imageEditorMask.toDataURL("image/png"));
  await restoreImageEditorMask(imageEditorState.redo.pop());
}

function clearImageEditorMask() {
  if (!imageEditorState.hasMask) return;
  rememberImageEditorMask();
  imageEditorMaskContext().clearRect(0, 0, els.imageEditorMask.width, els.imageEditorMask.height);
  imageEditorState.hasMask = false;
  updateImageEditorControls();
}

function applyImageEditorMask() {
  if (!imageEditorState.hasMask) return;
  const overlay = imageEditorMaskContext().getImageData(0, 0, els.imageEditorMask.width, els.imageEditorMask.height);
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = els.imageEditorMask.width;
  maskCanvas.height = els.imageEditorMask.height;
  const maskContext = maskCanvas.getContext("2d");
  const mask = maskContext.createImageData(maskCanvas.width, maskCanvas.height);
  for (let index = 0; index < overlay.data.length; index += 4) {
    const value = overlay.data[index + 3];
    mask.data[index] = value;
    mask.data[index + 1] = value;
    mask.data[index + 2] = value;
    mask.data[index + 3] = 255;
  }
  maskContext.putImageData(mask, 0, 0);
  const dataUrl = maskCanvas.toDataURL("image/png");
  const stem = String(activeImageSource?.name || "source-image").replace(/\.[^.]+$/, "");
  setActiveImageMask({
    kind: "base64",
    name: `${stem}-mask.png`,
    mimeType: "image/png",
    image_base64: dataUrl,
    previewUrl: dataUrl,
  });
  els.mode.value = "image";
  els.imageSourceMode.value = "edit";
  syncModeUI();
  setImageEditorVisible(false);
  setStatus("Edit mask ready", "good");
  updateSendState();
  els.input.focus();
}

function readUploadedImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !["image/png", "image/jpeg"].includes(file.type)) {
      reject(new Error("Upload a PNG or JPG image."));
      return;
    }
    const previewObjectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.split(",")[1] || "";
      if (!base64) {
        URL.revokeObjectURL(previewObjectUrl);
        reject(new Error("Could not read the uploaded image."));
        return;
      }
      resolve({
        kind: "base64",
        name: file.name,
        mimeType: file.type,
        image_base64: dataUrl,
        previewUrl: previewObjectUrl,
        previewObjectUrl,
      });
    };
    reader.onerror = () => {
      URL.revokeObjectURL(previewObjectUrl);
      reject(new Error("Could not read the uploaded image."));
    };
    reader.readAsDataURL(file);
  });
}

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the source image."));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load the source image."));
    image.src = src;
  });
}

async function readVisionImage(file) {
  const limits = getVisionLimits();
  if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Upload a PNG, JPG, or WebP image.");
  }
  if (file.size > limits.maxImageBytes) {
    throw new Error(`${file.name} is larger than ${Math.floor(limits.maxImageBytes / 1024 / 1024)} MB.`);
  }
  const previewObjectUrl = URL.createObjectURL(file);
  try {
    // Preserve encoded input; the server-owned model processor prepares it.
    const originalDataUrl = await readBlobAsDataUrl(file);
    const image = await loadImageElement(previewObjectUrl);
    return {
      id: globalThis.crypto?.randomUUID?.() || `vision-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      kind: "upload",
      name: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      width: image.naturalWidth,
      height: image.naturalHeight,
      dataUrl: originalDataUrl,
      originalDataUrl,
      originalMimeType: file.type,
      originalSizeBytes: file.size,
      originalWidth: image.naturalWidth,
      originalHeight: image.naturalHeight,
      previewUrl: previewObjectUrl,
      previewObjectUrl,
    };
  } catch (error) {
    URL.revokeObjectURL(previewObjectUrl);
    throw error;
  }
}

function renderVisionPreview({ focus = null, announcement = "" } = {}) {
  if (!els.visionPreview) return;
  const images = orderedVisionImages(
    attachedVisionImages,
    attachedVisionImages.map((image) => image.id),
    getVisionLimits().maxImages,
  );
  els.visionPreview.replaceChildren(...images.map((image, index) => {
    const chip = document.createElement("div");
    chip.className = "chat-vision-chip";

    const preview = document.createElement("img");
    preview.src = nativeMediaUrl(image.previewUrl || image.url || image.dataUrl || "");
    preview.alt = "";

    const details = document.createElement("div");
    const order = document.createElement("span");
    order.className = "chat-vision-order";
    order.textContent = `Image ${index + 1}`;
    const name = document.createElement("strong");
    name.textContent = image.name || "Image";
    const status = document.createElement("span");
    status.textContent = visionSupported ? "Ready for local image understanding" : "Ready for image tools";
    details.append(order, name, status);

    const actions = document.createElement("div");
    actions.className = "chat-vision-actions";
    for (const [direction, label] of [["up", "Move image up"], ["down", "Move image down"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.visionMove = direction;
      button.dataset.visionId = image.id;
      button.dataset.visionFocus = `move-${direction}`;
      button.textContent = direction === "up" ? "↑" : "↓";
      button.title = `${label}: ${image.name || "image"}`;
      button.setAttribute("aria-label", `Move ${image.name || "image"} ${direction}`);
      button.disabled = direction === "up" ? index === 0 : index === images.length - 1;
      actions.append(button);
    }
    const target = document.createElement("label");
    target.className = "chat-vision-edit-target";
    target.dataset.visionEditTarget = image.id;
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "chatVisionEditTarget";
    radio.dataset.visionEditTarget = image.id;
    radio.dataset.visionFocus = "edit-target";
    radio.setAttribute("aria-label", `Set ${image.name || "image"} as edit target`);
    radio.checked = Boolean(image.editTarget);
    const targetText = document.createElement("span");
    targetText.textContent = "Edit target";
    target.append(radio, targetText);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.visionRemove = image.id;
    remove.dataset.visionFocus = "remove";
    remove.textContent = "×";
    remove.title = "Remove image";
    remove.setAttribute("aria-label", `Remove ${image.name || "image"}`);
    actions.append(target, remove);
    chip.append(preview, details, actions);
    return chip;
  }));
  if (announcement && els.visionActionStatus) announceVision(els.visionActionStatus, announcement);
  if (focus?.id) {
    const controls = Array.from(els.visionPreview.querySelectorAll("[data-vision-id], [data-vision-edit-target], [data-vision-remove]"));
    const target = controls.find((control) => (
      (control.dataset.visionId === focus.id || control.dataset.visionEditTarget === focus.id || control.dataset.visionRemove === focus.id)
      && control.dataset.visionFocus === focus.control
      && !control.disabled
    )) || controls.find((control) => (
      (control.dataset.visionEditTarget === focus.id || control.dataset.visionId === focus.id)
      && !control.disabled
    ));
    target?.focus();
  }
}

function clearAttachedVisionImages({ release = true, preserveId = "" } = {}) {
  if (release) attachedVisionImages
    .filter((image) => image.id !== preserveId)
    .forEach(releaseImagePreviewUrl);
  attachedVisionImages = [];
  renderVisionPreview();
}

function withVisionEditTarget(images) {
  const target = images.find((image) => image.editTarget)?.id || images[0]?.id;
  return selectEditTarget(images, target);
}

function releaseConversationVisionPreviews(conversationMessages = messages) {
  conversationMessages.forEach((message) => {
    if (!Array.isArray(message.visionImages)) return;
    message.visionImages.forEach(releaseImagePreviewUrl);
  });
}

async function uploadVisionAsset(image) {
  if (image.url || !image.dataUrl || !historyState.available || historyState.currentRetention === "none") return image;
  const blob = await (await fetch(image.originalDataUrl || image.dataUrl)).blob();
  const form = new FormData();
  form.append("file", blob, image.name || "image");
  const { json } = await historyRequest("/assets", { method: "POST", body: form });
  if (!json.ok || !json.asset?.url) throw new Error("Private image storage returned an invalid response.");
  return {
    ...image,
    assetId: json.asset.asset_id,
    url: absolutePrivateUrl(json.asset.url),
    originalMimeType: json.asset.mime_type || image.originalMimeType || image.mimeType,
    originalSizeBytes: json.asset.size_bytes || image.originalSizeBytes || image.sizeBytes,
  };
}

async function prepareVisionImagesForSend(images) {
  const prepared = [];
  let storageFailed = false;
  for (const image of images) {
    try {
      prepared.push(await uploadVisionAsset(image));
    } catch {
      storageFailed = true;
      prepared.push(image);
    }
  }
  if (storageFailed) {
    setHistoryStatus("Image not saved", "bad", "The image is available to this local turn, but private image storage could not be reached.");
  }
  return prepared;
}

async function visionImageDataUrl(image) {
  if (image.originalDataUrl || image.dataUrl) return image.originalDataUrl || image.dataUrl;
  const url = image.assetId
    ? `${HISTORY_API_PATH}/assets/${encodeURIComponent(image.assetId)}`
    : absoluteImageUrl(image.url || image.previewUrl);
  if (!url) throw new Error("An attached image is no longer available.");
  const response = await apiFetch(nativeMediaUrl(url), { cache: "no-store", credentials: "include" });
  if (!response.ok) throw new Error(`Attached image could not be loaded: HTTP ${response.status}`);
  const file = new File([await response.blob()], image.name || "image", { type: image.mimeType || "image/png" });
  const prepared = await readVisionImage(file);
  try {
    return prepared.dataUrl;
  } finally {
    releaseImagePreviewUrl(prepared);
  }
}

async function sourceImageDataUrl(source) {
  if (source?.image_base64) return source.image_base64;
  const url = absoluteImageUrl(source?.previewUrl || source?.url);
  if (!url) throw new Error("Source image URL is unavailable.");
  const response = await apiFetch(nativeMediaUrl(url), { cache: "no-store" });
  if (!response.ok) throw new Error(`Source image fetch failed: HTTP ${response.status}`);
  return readBlobAsDataUrl(await response.blob());
}

async function prepareImageSourceForEdit(source) {
  const dataUrl = await sourceImageDataUrl(source);
  // The API validates native upload limits and the worker prepares model input.
  // Keep the original encoded source and alpha intact through this transport.
  return {
    ...source,
    kind: "base64",
    image_base64: dataUrl,
    previewUrl: dataUrl,
  };
}

function setStatus(text, state = "neutral") {
  els.status.textContent = text;
  els.status.dataset.state = state;
  if (els.runtimeDot) els.runtimeDot.dataset.state = state;
  const progress = els.thread.querySelector("[data-response-progress]");
  if (state === "busy" && progress && progress.textContent !== text) progress.textContent = text;
}

function formatNumber(value) {
  return Math.round(Number(value || 0)).toLocaleString("en-AU");
}

function isLoopbackHost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

async function resolveChatUserId() {
  if (isLoopbackHost()) return "local-browser";
  try {
    const res = await fetch("/cdn-cgi/access/get-identity", { cache: "no-store", credentials: "include" });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const email = data.email || data.user_email || data.identity?.email;
      if (email) return String(email).trim();
    }
    throw new Error("Cloudflare Access identity is unavailable for this session.");
  } catch {
    throw new Error("Cloudflare Access identity is unavailable for this session.");
  }
}

function getChatUserId() {
  if (!chatUserIdPromise) chatUserIdPromise = resolveChatUserId();
  return chatUserIdPromise;
}

function setHistoryStatus(text, state = "neutral", privacyText = text) {
  if (els.historyStatus) {
    els.historyStatus.textContent = text;
    els.historyStatus.dataset.state = state;
  }
  if (els.privacyStatus) {
    els.privacyStatus.textContent = privacyText;
    els.privacyStatus.dataset.state = state;
  }
}

function historyTimeLabel(value) {
  const timestamp = Date.parse(value || "");
  if (!Number.isFinite(timestamp)) return "Saved chat";
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.round(seconds / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

function renderConversationHistory() {
  if (!els.historyList) return;
  const items = historyState.conversations;
  els.historyCount.textContent = items.length ? String(items.length) : "";
  if (historyState.loading) {
    els.historyList.innerHTML = '<p class="chat-history-empty">Loading chats...</p>';
    return;
  }
  if (!historyState.available) {
    els.historyList.innerHTML = `
      <p class="chat-history-empty">We couldn’t load your saved chats.</p>
      <button class="chat-secondary-button" type="button" data-history-retry>Retry loading chats</button>
    `;
    return;
  }
  if (!items.length) {
    els.historyList.innerHTML = '<p class="chat-history-empty">Your saved chats will appear here.</p>';
    return;
  }
  els.historyList.innerHTML = items.map((conversation) => `
    <div class="chat-history-item${conversation.id === historyState.currentId ? " is-current" : ""}">
      <button class="chat-history-open" type="button" data-history-open="${escapeHtml(conversation.id)}">
        <strong>${escapeHtml(conversation.title || "Untitled chat")}</strong>
        <small>${conversation.project_name ? `${escapeHtml(conversation.project_name)} / ` : ""}${escapeHtml(historyTimeLabel(conversation.updated_at))}</small>
      </button>
      <button class="chat-history-remove" type="button" data-history-delete="${escapeHtml(conversation.id)}" title="Delete saved chat" aria-label="Delete ${escapeHtml(conversation.title || "saved chat")}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg>
      </button>
    </div>
  `).join("");
}

async function historyRequest(path = "", options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  let response;
  try {
    response = await apiFetch(`${HISTORY_API_PATH}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (cause) {
    const error = new Error("Private history could not be reached.");
    error.cause = cause;
    error.status = 0;
    throw error;
  }
  const raw = response.status === 204 ? "" : await response.text();
  let json = {};
  if (raw) {
    try { json = JSON.parse(raw); } catch { json = {}; }
  }
  if (!response.ok) {
    const error = new Error(json.error?.message || "Private history request failed.");
    error.status = response.status;
    error.code = json.error?.code;
    throw error;
  }
  return { response, json, etag: response.headers.get("etag") };
}

function jobStatusLabel(status) {
  if (status === "completed") return "Complete";
  if (status === "failed") return "Failed";
  if (status === "queued") return "Queued";
  if (status === "processing" || status === "running") return "Processing";
  if (status === "submitting") return "Submitting";
  return "Running";
}

function backgroundJobIsActive(job) {
  return ["submitting", "queued_or_running", "queued", "running", "processing"].includes(job?.status);
}

function renderBackgroundJobs() {
  if (!els.jobsList) return;
  const jobs = jobState.jobs;
  const activeCount = jobs.filter(backgroundJobIsActive).length;
  if (els.jobsBadge) {
    els.jobsBadge.textContent = String(activeCount);
    els.jobsBadge.hidden = activeCount === 0;
  }
  if (els.jobsOpen) els.jobsOpen.classList.toggle("has-active-jobs", activeCount > 0);
  if (els.jobsStatus) {
    els.jobsStatus.textContent = jobState.loading
      ? "Refreshing jobs..."
      : !jobState.available
        ? "Background jobs are unavailable. Image tools still work in this tab."
        : activeCount
          ? `${activeCount} background job${activeCount === 1 ? "" : "s"} active`
          : jobs.length ? "All background jobs are complete" : "No background jobs yet";
    els.jobsStatus.dataset.state = !jobState.available && !jobState.loading ? "bad" : activeCount ? "busy" : "good";
  }
  if (jobState.loading) {
    els.jobsList.innerHTML = '<p class="chat-jobs-empty">Loading jobs...</p>';
    return;
  }
  if (!jobState.available || !jobs.length) {
    els.jobsList.innerHTML = `<p class="chat-jobs-empty">${jobState.available ? "Long-running private work will appear here." : "The current image routes remain available."}</p>`;
    return;
  }
  els.jobsList.innerHTML = jobs.map((job) => {
    const projectAnalysis = ["project_visual_analysis", "project_video_analysis"].includes(job.kind);
    const videoAnalysis = job.kind === "project_video_analysis";
    const visualPresentation = projectAnalysis ? projectJobPresentation(job) : null;
    const output = Array.isArray(job.outputs) ? job.outputs[0] : null;
    const outputUrl = output?.url ? absoluteImageUrl(output.url) : "";
    const isActive = backgroundJobIsActive(job);
    const isComplete = !projectAnalysis && job.status === "completed" && outputUrl;
    const title = visualPresentation?.label || job.title || job.prompt || "Background job";
    const status = visualPresentation?.status || job.status;
    const statusLabel = visualPresentation?.statusLabel || jobStatusLabel(job.status);
    const sample = Number(job.sample_total || 1) > 1 ? ` / sample ${job.sample_index} of ${job.sample_total}` : "";
    const visualDetails = visualPresentation
      ? videoAnalysis
        ? `${formatNumber(job.segment_count || 0)} segment${Number(job.segment_count || 0) === 1 ? "" : "s"} / ${visualPresentation.progress}%`
        : `${formatNumber(job.page_count || 0)} page${Number(job.page_count || 0) === 1 ? "" : "s"} / ${visualPresentation.progress}%`
      : `${escapeHtml(job.kind || "image")}${escapeHtml(sample)} / ${escapeHtml(historyTimeLabel(job.updated_at))}`;
    return `
      <article class="chat-job-item" data-job-id="${escapeHtml(job.id)}">
        ${isComplete ? `<img class="chat-job-thumbnail" src="${escapeHtml(nativeMediaUrl(outputUrl))}" alt="" loading="lazy" />` : `<div class="chat-job-placeholder${isActive ? " is-running" : ""}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 4h16v16H4Z" /><path d="m4 16 5-5 4 4 3-3 4 4" /></svg></div>`}
        <div class="chat-job-copy">
          <div class="chat-job-heading">
            <strong>${escapeHtml(title)}</strong>
            <span data-state="${escapeHtml(status)}">${escapeHtml(statusLabel)}</span>
          </div>
          <small>${visualDetails}</small>
          ${visualPresentation && isActive ? `<progress class="chat-job-progress" value="${visualPresentation.progress}" max="100" aria-label="${videoAnalysis ? "Video" : "Visual"} analysis progress ${visualPresentation.progress}%"></progress>` : ""}
          ${job.error ? `<p>${escapeHtml(visualPresentation ? `${videoAnalysis ? "Video" : "Visual"} analysis needs attention. Retry from Project files.` : job.error)}</p>` : ""}
          <div class="chat-job-actions">
            ${isComplete ? `
              <button class="chat-secondary-button" type="button" data-job-add="${escapeHtml(job.id)}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                Add to chat
              </button>
              <button class="chat-icon-button" type="button" data-job-download="${escapeHtml(job.id)}" title="Download result" aria-label="Download result">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
              </button>
              <a class="chat-icon-button" href="${escapeHtml(nativeMediaUrl(outputUrl))}" target="_blank" rel="noopener noreferrer" title="Open result in new tab" aria-label="Open result in new tab">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></svg>
              </a>` : ""}
            ${!isActive ? `<button class="chat-icon-button chat-job-dismiss" type="button" data-job-dismiss="${escapeHtml(job.id)}" title="Dismiss job" aria-label="Dismiss ${escapeHtml(title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg></button>` : ""}
          </div>
        </div>
      </article>`;
  }).join("");
}

async function jobRequest(path = "", options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  let response;
  try {
    response = await apiFetch(`${JOBS_API_PATH}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (cause) {
    if (cause?.name === "AbortError") throw cause;
    const error = new Error("The private job queue could not be reached.");
    error.cause = cause;
    error.status = 0;
    throw error;
  }
  const raw = response.status === 204 ? "" : await response.text();
  let json = {};
  if (raw) {
    try { json = JSON.parse(raw); } catch { json = {}; }
  }
  if (!response.ok) {
    const error = new Error(json.error?.message || `Background job request failed: HTTP ${response.status}`);
    error.status = response.status;
    error.code = json.error?.code;
    error.job = json.job;
    throw error;
  }
  return { response, json };
}

function upsertBackgroundJob(job) {
  if (!job?.id) return;
  if (!backgroundJobIsActive(job)) {
    jobState.pendingJobs = jobState.pendingJobs.filter((entry) => entry.job?.id !== job.id);
  }
  const lifecycle = backgroundJobLifecycle(jobState.jobs, job);
  jobState.jobs = lifecycle.jobs;
  renderBackgroundJobs();
  if (lifecycle.refreshProjectId) void refreshActiveProjectFiles(lifecycle.refreshProjectId);
  scheduleActiveJobRefresh();
  return lifecycle;
}

function trackBackgroundJob(job) {
  if (!job?.id) return;
  if (backgroundJobIsActive(job)) {
    jobState.pendingJobs = [{
      job,
      insertedGeneration: jobState.listRequestGeneration,
      insertedAt: Date.now(),
    }, ...jobState.pendingJobs.filter((entry) => entry.job?.id !== job.id)];
  }
  const lifecycle = upsertBackgroundJob(job);
  if (!lifecycle) return;
  if (!jobState.available) void loadBackgroundJobs();
}

function scheduleActiveJobRefresh() {
  if (jobState.refreshTimer) clearTimeout(jobState.refreshTimer);
  jobState.refreshTimer = null;
  if (!jobState.available || !jobState.jobs.some(backgroundJobIsActive)) return;
  jobState.refreshTimer = setTimeout(() => refreshActiveJobs(), JOB_REFRESH_INTERVAL_MS);
}

async function refreshActiveJobs({ immediate = false } = {}) {
  if (!jobState.available || jobState.refreshing) return;
  if (jobState.refreshTimer) clearTimeout(jobState.refreshTimer);
  jobState.refreshTimer = null;
  if (!immediate) await new Promise((resolve) => setTimeout(resolve, 0));
  const active = jobState.jobs.filter(backgroundJobIsActive).slice(0, 4);
  if (!active.length) {
    renderBackgroundJobs();
    return;
  }
  jobState.refreshing = true;
  try {
    const results = await Promise.allSettled(active.map((job) => jobRequest(`/${encodeURIComponent(job.id)}`)));
    results.forEach((result) => {
      if (result.status === "fulfilled" && result.value.json?.job) upsertBackgroundJob(result.value.json.job);
    });
  } finally {
    jobState.refreshing = false;
    scheduleActiveJobRefresh();
  }
}

async function loadBackgroundJobs() {
  if (jobState.loadingRequest) return;
  const requestGeneration = ++jobState.listRequestGeneration;
  jobState.loadingRequest = true;
  jobState.loading = true;
  renderBackgroundJobs();
  try {
    const { json } = await jobRequest();
    if (!json.ok || !Array.isArray(json.jobs)) throw new Error("The private job queue returned an invalid response.");
    jobState.available = true;
    const reconciliation = reconcileBackgroundJobList({
      serverJobs: json.jobs,
      previousJobs: jobState.jobs,
      pendingJobs: jobState.pendingJobs,
      requestGeneration,
    });
    jobState.jobs = reconciliation.jobs;
    jobState.pendingJobs = reconciliation.pendingJobs;
    new Set(reconciliation.terminalProjectIds).forEach((projectId) => {
      void refreshActiveProjectFiles(projectId);
    });
  } catch {
    jobState.available = false;
    jobState.jobs = jobState.pendingJobs.map((entry) => entry.job);
  } finally {
    jobState.loadingRequest = false;
    jobState.loading = false;
    renderBackgroundJobs();
    scheduleActiveJobRefresh();
  }
}

async function createBackgroundJob(kind, request, title, sampleIndex, sampleTotal, signal) {
  if (!jobState.available) return null;
  try {
    const { json } = await jobRequest("", {
      method: "POST",
      body: JSON.stringify({
        kind,
        request,
        title,
        sample_index: sampleIndex + 1,
        sample_total: sampleTotal,
      }),
      signal,
    });
    if (!json.job?.id) throw new Error("The background job queue returned an invalid response.");
    upsertBackgroundJob(json.job);
    scheduleActiveJobRefresh();
    return json.job;
  } catch (error) {
    if (error.job) upsertBackgroundJob(error.job);
    throw error;
  }
}

async function projectRequest(path = "", options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  let response;
  try {
    response = await apiFetch(`${PROJECTS_API_PATH}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (cause) {
    const error = new Error("The private project library could not be reached.");
    error.cause = cause;
    error.status = 0;
    throw error;
  }
  const raw = response.status === 204 ? "" : await response.text();
  let json = {};
  if (raw) {
    try { json = JSON.parse(raw); } catch { json = {}; }
  }
  if (!response.ok) {
    const error = new Error(json.error?.message || `Project request failed: HTTP ${response.status}`);
    error.status = response.status;
    error.code = json.error?.code;
    throw error;
  }
  return { response, json, etag: response.headers.get("etag") };
}

function setProjectStatus(text, state = "neutral") {
  [els.projectRailStatus, els.projectStatus].forEach((element) => {
    if (!element) return;
    element.textContent = text;
    element.dataset.state = state;
  });
}

function projectOptionsMarkup() {
  return [
    '<option value="">No project</option>',
    ...projectState.projects.map((project) => (
      `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`
    )),
  ].join("");
}

function formatProjectBytes(value) {
  const bytes = Number(value || 0);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

function formatProjectDuration(value) {
  const seconds = Math.max(0, Math.round(Number(value) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const remainder = seconds % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function renderProjectVideoUpload() {
  if (!els.projectVideoUploadState) return;
  const active = loadedActiveProject(projectState);
  const state = projectVideoUploadState;
  const belongsToActiveProject = Boolean(state.file && active?.id === state.projectId);
  els.projectVideoUploadState.hidden = !belongsToActiveProject;
  if (belongsToActiveProject) {
    const presentation = projectVideoUploadPresentation({
      fileName: state.file.name,
      phase: state.phase,
      percent: state.percent,
    });
    els.projectVideoUploadLabel.textContent = presentation.label;
    els.projectVideoUploadLabel.dataset.state = presentation.state;
    els.projectVideoUploadError.textContent = state.error || "Video stays in this tab while encrypted chunks are sent to Token Gen.";
    els.projectVideoUploadError.dataset.state = state.error ? "bad" : "neutral";
    els.projectVideoUploadProgress.value = presentation.progress;
    els.projectVideoResume.hidden = !presentation.canResume;
    els.projectVideoResume.disabled = Boolean(state.controller);
    els.projectVideoAbort.hidden = !presentation.canAbort;
    els.projectVideoAbort.disabled = false;
  }
  const durationMinutes = Math.round(projectVideoContract.maxDurationSeconds / 60);
  els.projectVideoHint.textContent = projectVideoContract.available
    ? `MP4, WebM, MOV, or MKV. One private video up to ${durationMinutes} minutes and ${formatVideoBytes(projectVideoContract.maxFileBytes)}.`
    : projectVideoCapabilityLoaded ? "Private project-video analysis is unavailable." : "Checking private video capability...";
  els.projectVideoUpload.disabled = !active
    || !projectState.available
    || projectState.busy
    || !projectVideoContract.available
    || Boolean(state.file);
}

function renderProjectDocuments() {
  if (!els.projectDocumentList) return;
  const documents = projectState.documents;
  els.projectDocumentCount.textContent = String(documents.length);
  if (!documents.length) {
    els.projectDocumentList.innerHTML = '<p class="chat-project-empty">No reusable project files yet.</p>';
    return;
  }
  els.projectDocumentList.innerHTML = documents.map((document) => {
    const processing = projectFileProcessingState(document);
    const video = document.media_class === "video";
    const visual = video || document.media_class === "image" || document.extension === "pdf";
    const activeVisualJob = jobState.jobs.some((job) => (
      job.kind === (video ? "project_video_analysis" : "project_visual_analysis")
      && job.project_id === projectState.active?.id
      && job.document_id === document.id
      && backgroundJobIsActive(job)
    ));
    return `
    <div class="chat-project-document">
      <div class="chat-project-document-icon" aria-hidden="true">${escapeHtml((document.extension || "file").slice(0, 4).toUpperCase())}</div>
      <div class="chat-project-document-copy">
        <strong title="${escapeHtml(document.name)}">${escapeHtml(document.name)}</strong>
        <small>${video
          ? `${formatVideoBytes(document.original_bytes)} / ${formatProjectDuration(document.duration_seconds)} / ${formatNumber(document.scene_count || 0)} scenes`
          : `${formatProjectBytes(document.original_bytes)} / ${formatNumber(document.estimated_token_count || 0)} tokens / ${formatNumber(document.chunk_count || 0)} passages`}</small>
        ${visual ? `
          <span class="chat-project-processing" data-state="${escapeHtml(processing.status)}">${escapeHtml(processing.label)}${processing.status === "processing" || processing.status === "queued" ? ` / ${processing.progress}%` : ""}</span>
          <progress class="chat-project-progress" value="${processing.progress}" max="100" aria-label="${escapeHtml(processing.label)} ${processing.progress}%"></progress>
        ` : ""}
      </div>
      <div class="chat-project-document-actions">
        <button type="button" data-project-document-download="${escapeHtml(document.id)}" title="Download project file" aria-label="Download ${escapeHtml(document.name)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
        </button>
        ${visual && !activeVisualJob && ["failed", "ready_with_warnings"].includes(processing.status) ? `<button type="button" data-project-document-retry="${escapeHtml(document.id)}" title="Retry ${video ? "video" : "visual"} analysis" aria-label="Retry ${video ? "video" : "visual"} analysis for ${escapeHtml(document.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg></button>` : ""}
        <button type="button" data-project-document-delete="${escapeHtml(document.id)}" title="Delete document" aria-label="Delete ${escapeHtml(document.name)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" /></svg>
        </button>
      </div>
    </div>
  `;
  }).join("");
}

function renderProjectState() {
  const options = projectOptionsMarkup();
  [els.projectSelect, els.projectSettingsSelect].forEach((select) => {
    if (!select) return;
    select.innerHTML = options;
    select.value = projectState.activeId || "";
    select.disabled = !projectState.available || projectState.loading || projectState.busy;
  });
  const active = loadedActiveProject(projectState);
  els.projectEditor.hidden = !active;
  els.projectName.value = active?.name || "";
  els.projectInstructions.value = active?.instructions || "";
  els.projectSave.disabled = !active || !projectState.available || projectState.busy;
  els.projectDelete.disabled = !active || !projectState.available || projectState.busy;
  els.projectUpload.disabled = !active || !projectState.available || projectState.busy;
  els.projectAnalysisMode.disabled = !active || !projectState.available || projectState.busy;
  els.projectCreate.disabled = !projectState.available || projectState.busy;
  els.attachProjectDocument.hidden = !active || !projectState.available;
  els.attachProjectDocument.disabled = !active || !projectState.available || projectState.busy;
  if (active) els.attachProjectHint.textContent = `Add to ${active.name}`;
  renderProjectDocuments();
  renderProjectVideoUpload();
  renderDocuments();
}

function beginProjectBusy() {
  Object.assign(projectState, beginOwnedOperation(projectState));
  return projectState.busyToken;
}

function finishProjectBusy(busyToken) {
  const ownsBusyState = projectState.busyToken === busyToken;
  Object.assign(projectState, finishOwnedOperation(projectState, busyToken));
  return ownsBusyState;
}

function captureActiveProjectView(projectId) {
  return captureProjectView(projectState, historyState.viewGeneration, projectId);
}

async function setActiveProject(id, { quiet = false } = {}) {
  const nextId = String(id || "");
  projectState.viewGeneration += 1;
  if (!nextId) {
    projectState.activeId = null;
    projectState.active = null;
    projectState.documents = [];
    projectState.etag = null;
    renderProjectState();
    setProjectStatus(projectState.available ? "No project selected" : "Project library unavailable", projectState.available ? "neutral" : "bad");
    if (!quiet) {
      historyState.openedProject = null;
      scheduleConversationSave(0);
    }
    return;
  }
  const selection = captureProjectSelection(projectState, historyState.viewGeneration, nextId);
  const busyToken = beginProjectBusy();
  projectState.activeId = nextId;
  renderProjectState();
  setProjectStatus("Opening project...", "neutral");
  try {
    const [projectResult, documentsResult] = await Promise.all([
      projectRequest(`/${encodeURIComponent(nextId)}`),
      projectRequest(`/${encodeURIComponent(nextId)}/documents`),
    ]);
    if (!projectSelectionIsCurrent(projectState, historyState.viewGeneration, selection)) return;
    const project = projectResult.json.project;
    if (!project?.id || !Array.isArray(documentsResult.json.documents)) throw new Error("Project library returned an invalid response.");
    projectState.active = project;
    projectState.documents = documentsResult.json.documents;
    projectState.etag = projectResult.etag || project.version;
    projectState.projects = [
      { ...projectState.projects.find((item) => item.id === project.id), ...project },
      ...projectState.projects.filter((item) => item.id !== project.id),
    ].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
    setProjectStatus(`${project.name} / ${projectState.documents.length} project file${projectState.documents.length === 1 ? "" : "s"}`, "good");
    if (!quiet) {
      historyState.openedProject = null;
      scheduleConversationSave(0);
    }
  } catch (error) {
    if (!projectSelectionIsCurrent(projectState, historyState.viewGeneration, selection)) return;
    projectState.activeId = null;
    projectState.active = null;
    projectState.documents = [];
    projectState.etag = null;
    setProjectStatus(error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

async function loadProjects() {
  projectState.loading = true;
  renderProjectState();
  try {
    const { json } = await projectRequest();
    if (!json.ok || !Array.isArray(json.projects)) throw new Error("Project library returned an invalid response.");
    projectState.available = true;
    projectState.projects = json.projects;
    if (projectState.activeId && !projectState.projects.some((project) => project.id === projectState.activeId)) {
      projectState.activeId = null;
      projectState.active = null;
      projectState.documents = [];
      projectState.etag = null;
    }
    setProjectStatus(projectState.projects.length ? "Choose a project or continue without one" : "Create a project for reusable project files", "good");
  } catch (error) {
    projectState.available = false;
    projectState.projects = [];
    setProjectStatus(error.message, "bad");
  } finally {
    projectState.loading = false;
    renderProjectState();
  }
}

function upsertProjectFile(document) {
  const active = loadedActiveProject(projectState);
  if (!document?.id || !active) return;
  projectState.documents = [...projectState.documents.filter((item) => item.id !== document.id), document];
  projectState.active = {
    ...active,
    document_count: projectState.documents.length,
  };
  renderProjectState();
}

async function refreshActiveProjectFiles(projectId) {
  if (!projectId || projectState.activeId !== projectId || projectState.active?.id !== projectId) return;
  if (projectState.filesRefreshPromise) {
    projectState.queuedFilesRefreshProjectId = projectId;
    return projectState.filesRefreshPromise;
  }
  projectState.filesRefreshProjectId = projectId;
  const view = captureActiveProjectView(projectId);
  const refresh = (async () => {
    try {
      const { json } = await projectRequest(`/${encodeURIComponent(projectId)}/documents`);
      if (!projectViewIsCurrent(projectState, historyState.viewGeneration, view)) return;
      if (!Array.isArray(json.documents)) throw new Error("Project library returned an invalid response.");
      projectState.documents = json.documents;
      projectState.active = { ...projectState.active, document_count: json.documents.length };
      renderProjectState();
    } catch {
      // Job polling must not replace the active project view with a transient refresh error.
    }
  })();
  projectState.filesRefreshPromise = refresh;
  try {
    await refresh;
  } finally {
    if (projectState.filesRefreshPromise === refresh) {
      projectState.filesRefreshPromise = null;
      projectState.filesRefreshProjectId = null;
    }
    const queuedProjectId = projectState.queuedFilesRefreshProjectId;
    projectState.queuedFilesRefreshProjectId = null;
    if (queuedProjectId && projectState.activeId === queuedProjectId && projectState.active?.id === queuedProjectId) {
      void refreshActiveProjectFiles(queuedProjectId);
    }
  }
}

async function createProject() {
  const name = els.projectCreateName.value.trim();
  if (!name) {
    setProjectStatus("Enter a project name first", "bad");
    els.projectCreateName.focus();
    return;
  }
  const busyToken = beginProjectBusy();
  renderProjectState();
  setProjectStatus("Creating project...", "neutral");
  try {
    const { json } = await projectRequest("", { method: "POST", body: JSON.stringify({ name }) });
    const project = json.project;
    if (!project?.id) throw new Error("Project library returned an invalid response.");
    projectState.projects = [project, ...projectState.projects];
    els.projectCreateName.value = "";
    finishProjectBusy(busyToken);
    await setActiveProject(project.id);
  } catch (error) {
    setProjectStatus(error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

async function saveProjectDetails() {
  const active = loadedActiveProject(projectState);
  if (!active) return;
  const projectIsCurrent = () => loadedActiveProject(projectState)?.id === active.id;
  const body = { name: els.projectName.value.trim(), instructions: els.projectInstructions.value.trim() };
  if (!body.name) {
    setProjectStatus("Project name cannot be empty", "bad");
    return;
  }
  const busyToken = beginProjectBusy();
  renderProjectState();
  setProjectStatus("Saving project...", "neutral");
  try {
    const result = await projectRequest(`/${encodeURIComponent(active.id)}`, {
      method: "PUT",
      headers: { "if-match": projectState.etag || active.version },
      body: JSON.stringify(body),
    });
    if (!projectIsCurrent()) return;
    projectState.active = result.json.project;
    projectState.etag = result.etag || projectState.active.version;
    projectState.projects = projectState.projects.map((project) => (
      project.id === projectState.active.id ? { ...project, ...projectState.active } : project
    ));
    setProjectStatus("Project details saved", "good");
    scheduleConversationSave(0);
  } catch (error) {
    if (projectIsCurrent()) setProjectStatus(error.status === 412 ? "Project changed elsewhere. Reopen it and try again." : error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

async function deleteActiveProject() {
  const project = loadedActiveProject(projectState);
  if (!project || !window.confirm(`Delete "${project.name}" and all its stored project files? This cannot be undone.`)) return;
  const view = captureActiveProjectView(project.id);
  const projectIsCurrent = () => projectViewIsCurrent(projectState, historyState.viewGeneration, view);
  const busyToken = beginProjectBusy();
  renderProjectState();
  setProjectStatus("Deleting project...", "neutral");
  try {
    await projectRequest(`/${encodeURIComponent(project.id)}`, { method: "DELETE" });
    if (!projectIsCurrent()) return;
    projectState.projects = projectState.projects.filter((item) => item.id !== project.id);
    projectState.activeId = null;
    projectState.active = null;
    projectState.documents = [];
    projectState.etag = null;
    historyState.openedProject = null;
    setProjectStatus("Project deleted", "good");
    scheduleConversationSave(0);
  } catch (error) {
    if (projectIsCurrent()) setProjectStatus(error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

async function uploadProjectDocuments(files, { projectId = loadedActiveProject(projectState)?.id } = {}) {
  const active = loadedActiveProject(projectState);
  const destinationId = String(projectId || "");
  if (!active || active.id !== destinationId || !files.length) return false;
  const destination = active;
  const view = captureActiveProjectView(destinationId);
  const destinationIsCurrent = () => projectViewIsCurrent(projectState, historyState.viewGeneration, view);
  const busyToken = beginProjectBusy();
  renderProjectState();
  try {
    const analysisMode = projectUploadAnalysisMode(els.projectAnalysisMode.value);
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      if (!projectFileAccepted(file.name)) throw new Error(`${file.name} is not a supported project file.`);
      if (file.size > PROJECT_MAX_FILE_BYTES) throw new Error(`${file.name} is larger than the 30 MB project limit.`);
      if (destinationIsCurrent()) {
        setProjectStatus(`Adding ${file.name} (${index + 1} of ${files.length}) to the project...`, "neutral");
      }
      const form = new FormData();
      form.append("file", file, file.name);
      form.append("analysis_mode", analysisMode);
      const { json } = await projectRequest(`/${encodeURIComponent(destinationId)}/documents`, { method: "POST", body: form });
      if (destinationIsCurrent() && json.document) upsertProjectFile(json.document);
      if (destinationIsCurrent() && json.job) trackBackgroundJob(json.job);
    }
    if (destinationIsCurrent()) {
      await refreshActiveProjectFiles(destinationId);
      if (destinationIsCurrent()) {
        setProjectStatus(`${files.length} project file${files.length === 1 ? "" : "s"} added to ${destination.name}`, "good");
      }
    }
    return true;
  } catch (error) {
    if (destinationIsCurrent()) setProjectStatus(error.message, "bad");
    return false;
  } finally {
    finishProjectBusy(busyToken);
    els.projectDocuments.value = "";
    renderProjectState();
  }
}

function clearProjectVideoUploadState() {
  projectVideoUploadState = {
    file: null,
    projectId: null,
    session: null,
    phase: "idle",
    percent: 0,
    error: "",
    controller: null,
    cancelRequested: false,
  };
  if (els.projectVideos) els.projectVideos.value = "";
  renderProjectVideoUpload();
}

async function discardProjectVideoUpload() {
  const { projectId, session } = projectVideoUploadState;
  if (session?.id && projectId) {
    try {
      await projectRequest(`/${encodeURIComponent(projectId)}/video-uploads/${encodeURIComponent(session.id)}`, { method: "DELETE" });
    } catch {
      // The server may already have consumed the upload into its encrypted project document.
    }
  }
  clearProjectVideoUploadState();
  if (projectId && loadedActiveProject(projectState)?.id === projectId) {
    await refreshActiveProjectFiles(projectId);
    setProjectStatus("Private video upload stopped", "neutral");
  }
}

async function startProjectVideoUpload() {
  const active = loadedActiveProject(projectState);
  const state = projectVideoUploadState;
  if (!active || !state.file || state.projectId !== active.id || state.controller) return;
  const problem = projectVideoFileProblem(state.file, projectVideoContract);
  if (problem) {
    state.phase = "failed";
    state.error = problem;
    renderProjectVideoUpload();
    return;
  }
  const projectGeneration = projectState.viewGeneration;
  const destinationIsCurrent = () => (
    projectState.viewGeneration === projectGeneration
    && loadedActiveProject(projectState)?.id === active.id
  );
  const controller = new AbortController();
  state.controller = controller;
  state.cancelRequested = false;
  state.phase = state.session ? "uploading" : "hashing";
  state.error = "";
  const busyToken = beginProjectBusy();
  renderProjectState();
  try {
    const result = await uploadProjectVideo({
      file: state.file,
      projectId: active.id,
      request: projectRequest,
      contract: projectVideoContract,
      session: state.session,
      signal: controller.signal,
      onSession: (session) => {
        if (projectVideoUploadState.controller === controller) projectVideoUploadState.session = session;
      },
      onProgress: (progress) => {
        if (projectVideoUploadState.controller !== controller) return;
        projectVideoUploadState.phase = progress.phase;
        projectVideoUploadState.percent = progress.percent;
        renderProjectVideoUpload();
      },
    });
    if (!destinationIsCurrent()) return;
    if (result.document) upsertProjectFile(result.document);
    if (result.job) trackBackgroundJob(result.job);
    clearProjectVideoUploadState();
    await refreshActiveProjectFiles(active.id);
    if (destinationIsCurrent()) setProjectStatus(`${state.file.name} queued for private video analysis`, "good");
  } catch (error) {
    if (state.cancelRequested) {
      await discardProjectVideoUpload();
    } else if (destinationIsCurrent()) {
      state.phase = "failed";
      state.error = error.message || "Private video upload paused.";
      setProjectStatus(state.error, "bad");
    }
  } finally {
    if (projectVideoUploadState.controller === controller) projectVideoUploadState.controller = null;
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

function selectProjectVideo(file) {
  const active = loadedActiveProject(projectState);
  if (!active || !file || projectVideoUploadState.file) return;
  const problem = projectVideoFileProblem(file, projectVideoContract);
  if (problem) {
    setProjectStatus(problem, "bad");
    els.projectVideos.value = "";
    return;
  }
  projectVideoUploadState = {
    file,
    projectId: active.id,
    session: null,
    phase: "hashing",
    percent: 0,
    error: "",
    controller: null,
    cancelRequested: false,
  };
  renderProjectVideoUpload();
  void startProjectVideoUpload();
}

function abortProjectVideoUpload() {
  if (!projectVideoUploadState.file) return;
  projectVideoUploadState.cancelRequested = true;
  if (projectVideoUploadState.controller) {
    projectVideoUploadState.controller.abort();
  } else {
    void discardProjectVideoUpload();
  }
}

async function downloadProjectDocument(documentId) {
  const active = loadedActiveProject(projectState);
  const storedDocument = projectState.documents.find((item) => item.id === documentId);
  if (!storedDocument || !active) return;
  setProjectStatus(`Preparing ${storedDocument.name}...`, "neutral");
  try {
    const response = await apiFetch(`${PROJECTS_API_PATH}/${encodeURIComponent(active.id)}/documents/${encodeURIComponent(storedDocument.id)}/download`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = storedDocument.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setProjectStatus(`${storedDocument.name} download started`, "good");
  } catch (error) {
    setProjectStatus(error.message, "bad");
  }
}

async function deleteProjectDocument(documentId) {
  const active = loadedActiveProject(projectState);
  const document = projectState.documents.find((item) => item.id === documentId);
  if (!document || !active || !window.confirm(`Delete "${document.name}" from this project?`)) return;
  const destinationId = active.id;
  const view = captureActiveProjectView(destinationId);
  const destinationIsCurrent = () => projectViewIsCurrent(projectState, historyState.viewGeneration, view);
  const busyToken = beginProjectBusy();
  renderProjectState();
  setProjectStatus(`Deleting ${document.name}...`, "neutral");
  try {
    await projectRequest(`/${encodeURIComponent(destinationId)}/documents/${encodeURIComponent(document.id)}`, { method: "DELETE" });
    if (destinationIsCurrent()) {
      await refreshActiveProjectFiles(destinationId);
      if (destinationIsCurrent()) setProjectStatus(`${document.name} deleted`, "good");
    }
  } catch (error) {
    if (destinationIsCurrent()) setProjectStatus(error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

async function retryProjectVisualAnalysis(documentId) {
  const active = loadedActiveProject(projectState);
  const document = projectState.documents.find((item) => item.id === documentId);
  if (!document || !active) return;
  const mediaLabel = document.media_class === "video" ? "video" : "visual";
  const destinationId = active.id;
  const view = captureActiveProjectView(destinationId);
  const destinationIsCurrent = () => projectViewIsCurrent(projectState, historyState.viewGeneration, view);
  const busyToken = beginProjectBusy();
  renderProjectState();
  setProjectStatus(`Retrying ${mediaLabel} analysis for ${document.name}...`, "neutral");
  try {
    const json = document.media_class === "video"
      ? await retryProjectVideoAnalysis({ projectId: destinationId, documentId: document.id, request: projectRequest })
      : (await projectRequest(`/${encodeURIComponent(destinationId)}/documents/${encodeURIComponent(document.id)}/retry`, { method: "POST" })).json;
    if (destinationIsCurrent() && json.document) upsertProjectFile(json.document);
    if (destinationIsCurrent() && json.job) trackBackgroundJob(json.job);
    else if (destinationIsCurrent()) void loadBackgroundJobs();
    if (destinationIsCurrent()) setProjectStatus(`${mediaLabel === "video" ? "Video" : "Visual"} analysis queued for ${document.name}`, "good");
  } catch (error) {
    if (destinationIsCurrent()) setProjectStatus(error.message, "bad");
  } finally {
    if (finishProjectBusy(busyToken)) renderProjectState();
  }
}

function currentMessages() {
  return messages.filter((message) => !message.isWelcome && (message.role === "user" || message.role === "assistant"));
}

function assistantReasoningContent(message) {
  return message?.role === "assistant" && typeof message.reasoningContent === "string"
    ? message.reasoningContent
    : "";
}

function restoredAssistantReasoning(message) {
  if (message.role !== "assistant") return "";
  if (typeof message.reasoning_content === "string") return message.reasoning_content;
  if (typeof message.reasoning === "string") return message.reasoning;
  return "";
}

function historyImageMetadata(output) {
  return {
    url: output.url,
    filename: output.filename,
    subfolder: output.subfolder || "",
    type: output.type || "output",
    prompt: output.prompt,
    model: output.model,
    quality: output.quality,
    size: output.size,
  };
}

function storedHistoryMessages() {
  return currentMessages().filter((message) => !message.excludeFromHistory).map((message) => {
    if (!message.id) message.id = createMessage(message.role, "").id;
    if (!message.createdAt) message.createdAt = new Date().toISOString();
    const item = {
      id: message.id,
      role: message.role,
      // Never save a fragment as a finished answer. An empty reply with
      // its stable ID is a recoverable placeholder after a page reload.
      content: message.id.startsWith("reply-") && (message.awaitingReply || message.retryReply)
        ? "" : String(message.content || ""),
      created_at: message.createdAt,
    };
    const reasoningContent = assistantReasoningContent(message);
    if (message.role === "assistant" && reasoningContent) item.reasoning_content = reasoningContent;
    const images = Array.isArray(message.imageOutputs)
      ? message.imageOutputs.slice(0, 4).map(historyImageMetadata)
      : [];
    if (images.length) {
      item.image = images[0];
      item.images = images;
    }
    const visionImages = Array.isArray(message.visionImages)
      ? message.visionImages.slice(0, getVisionLimits().maxImages).filter((image) => image.url).map((image) => ({
          asset_id: image.assetId,
          name: image.name,
          mime_type: image.originalMimeType || image.mimeType || "image/png",
          url: image.assetId
            ? `${API_BASE}/api/conversations/assets/${encodeURIComponent(image.assetId)}`
            : image.url,
          width: image.originalWidth || image.width,
          height: image.originalHeight || image.height,
          size_bytes: image.originalSizeBytes || image.sizeBytes,
        }))
      : [];
    if (visionImages.length) item.vision_images = visionImages;
    if (message.webContext) {
      item.web_context = webContextForHistory(message.webContext);
    } else if (message.agentActivity?.citations?.length) {
      item.web_context = webContextForHistory({sources:message.agentActivity.citations});
    }
    if (message.projectContext) {
      item.project_context = {
        project_id: message.projectContext.project_id,
        project_name: message.projectContext.project_name,
        passages: projectContextPassages(message.projectContext).map((passage) => ({
          citation: passage.citation,
          document_id: passage.document_id,
          document_name: passage.document_name,
          page: passage.page,
          section: passage.section,
          lines: passage.lines,
        })),
      };
    }
    return item;
  });
}

function restoredHistoryMessage(message, index, list) {
  const images = Array.isArray(message.images) && message.images.length
    ? message.images
    : message.image ? [message.image] : [];
  return createMessage(message.role, message.content || "", {
    id: message.id,
    createdAt: message.created_at,
    reasoningContent: restoredAssistantReasoning(message),
    webContext: message.web_context,
    ...(message.citations?.length ? { agentActivity: mergeAgentActivity(undefined, {citations: message.citations}) } : {}),
    projectContext: message.project_context,
    savedArtifacts: message.artifacts || [],
    historyGap: hasHistoryGap(message, list[index + 1]),
    excludeFromContext: message.role === "assistant" && !message.content,
    imageOutputs: images.map((image) => ({ ...image, url: absoluteImageUrl(image.url) })),
    imagePrompt: images[0]?.prompt || "",
    visionImages: (Array.isArray(message.vision_images) ? message.vision_images : []).map((image) => ({
      id: image.asset_id || globalThis.crypto?.randomUUID?.() || `vision-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      assetId: image.asset_id,
      name: image.name || "Image",
      mimeType: image.mime_type || "image/png",
      url: absoluteImageUrl(image.url),
      previewUrl: image.asset_id
        ? `${HISTORY_API_PATH}/assets/${encodeURIComponent(image.asset_id)}`
        : absoluteImageUrl(image.url),
      width: image.width,
      height: image.height,
      sizeBytes: image.size_bytes,
    })),
  });
}

function currentConversationTitle() {
  const firstUserMessage = currentMessages().find((message) => message.role === "user")?.content || "";
  const cleaned = firstUserMessage.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  if (cleaned.length <= 72) return cleaned;
  const shortened = cleaned.slice(0, 69).replace(/\s+\S*$/, "").trim();
  return `${shortened || cleaned.slice(0, 69).trim()}...`;
}

function historySummary(conversation) {
  return {
    id: conversation.id,
    title: conversation.title,
    created_at: conversation.created_at,
    updated_at: conversation.updated_at,
    retention: conversation.retention,
    message_count: conversation.message_count,
    version: conversation.version,
    project_id: conversation.project_id,
    project_name: conversation.project_name,
  };
}

function upsertHistorySummary(conversation) {
  historyState.conversations = [
    historySummary(conversation),
    ...historyState.conversations.filter((item) => item.id !== conversation.id),
  ].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  renderConversationHistory();
}

function updateHistoryControls() {
  const hasMessages = currentMessages().length > 0;
  if (els.historyExport) els.historyExport.disabled = !hasMessages;
  if (els.historyDelete) els.historyDelete.disabled = !historyState.currentId;
}

// Limit only interactive reads, including time spent waiting for the response body.
async function readHistory(path = "") {
  const signal = AbortSignal.timeout(20_000);
  try {
    return await historyRequest(path, { signal });
  } catch (error) {
    if (signal.aborted) throw new Error("The request timed out. Please try again.");
    throw error;
  }
}

async function loadConversationHistory() {
  if (historyState.loading) return;
  historyState.loading = true;
  setHistoryStatus("Connecting private history...", "neutral", "Checking whether this chat can be saved.");
  renderConversationHistory();
  try {
    const { json } = await readHistory();
    if (!json.ok || !Array.isArray(json.conversations)) throw new Error("Private history returned an invalid response.");
    historyState.available = true;
    historyState.conversations = json.conversations;
    historyState.defaultRetention = json.preferences?.retention || "30_days";
    if (!historyState.currentId && !historyState.retentionChanged) {
      // A conversation started while offline stays local when the list recovers.
      historyState.currentRetention = currentMessages().length ? "none" : historyState.defaultRetention;
      els.historyRetention.value = historyState.currentRetention;
    }
    setHistoryStatus(
      historyState.currentRetention === "none" ? "Not saved" : "Private history ready",
      "good",
      historyState.currentRetention === "none"
        ? "This chat stays only in this browser tab."
        : "Saved chats are encrypted and private to your signed-in account.",
    );
  } catch {
    historyState.available = false;
    historyState.conversations = [];
    setHistoryStatus("New messages won’t be saved", "bad", "History is unavailable. New messages won’t be saved while you’re disconnected.");
  } finally {
    historyState.loading = false;
    renderConversationHistory();
    updateHistoryControls();
  }
}

// The encrypted conversation owns the placeholder. Session storage contains
// only the saved conversation ID for returning to this tab after an OS reload.
const PENDING_CHAT_KEY = "tg.pendingChat.v1";

function rememberPendingChat(id) {
  try {
    if (id) sessionStorage.setItem(PENDING_CHAT_KEY, id);
    else sessionStorage.removeItem(PENDING_CHAT_KEY);
  } catch { /* Recent can still reopen a conversation without session storage. */ }
}

function reopenPendingChat() {
  let id;
  try { id = sessionStorage.getItem(PENDING_CHAT_KEY); } catch { return; }
  if (!id || historyState.viewGeneration || currentMessages().length || els.input.value || activeChat) return;
  if (historyState.conversations.some(chat => chat.id === id)) void openStoredConversation(id);
}

function detachChatReader() {
  rememberPendingChat(null);
  if (!activeChat) return;
  const partial = messages[activeChat.assistantIndex];
  if (partial && activeChat.requestId) {
    partial.awaitingReply = false;
    partial.retryReply = "Check for the original reply.";
    partial.excludeFromContext = true;
    renderMessages(false);
  }
  activeChat.controller.abort();
  activeChat = null;
  els.input.disabled = !chatReady && getMode() !== "image";
  updateSendState();
}

// A saved reply can outlive its stream cache. Only accept the same account's
// signed conversation detail and the same question/reply IDs, including any
// later turns already committed by another client.
function useSavedReply(conversation, etag, replyId, submitted = null) {
  const local = currentMessages();
  // A follow-up can start while the previous PUT is in flight. Accept the
  // saved prefix only if it covers every turn included in that PUT.
  const tail = submitted && local.length > submitted.length;
  if (tail && conversation.messages.length !== submitted.length) return false;
  const matching = tail ? local.slice(0, submitted.length) : local;
  if (conversation.id !== historyState.currentId || historyState.currentRetention === "none"
      || !reconcileReply(conversation, matching, replyId)?.complete) return false;
  const restored = conversation.messages.map(restoredHistoryMessage);
  const current = local.find(m => m.id === replyId);
  const item = restored.find(m => m.id === replyId);
  Object.assign(current, {
    ...item, awaitingReply: false, retryReply: null, completingReply: false,
    reasoningContent: item.reasoningContent || current.reasoningContent,
    webContext: item.webContext || current.webContext,
    projectContext: item.projectContext || current.projectContext,
    agentActivity: mergeAgentActivity(current.agentActivity, item.agentActivity),
  });
  messages.push(...restored.slice(local.length));
  historyState.currentVersion = etag || conversation.version;
  if (historyState.currentRetention === historyState.savedBaseline?.retention) {
    historyState.currentRetention = conversation.retention;
    els.historyRetention.value = conversation.retention;
  }
  historyState.savedBaseline = historySummary(conversation);
  upsertHistorySummary(conversation);
  renderMessages(false);
  if (tail) return true;
  rememberPendingChat(null);
  setHistoryStatus("Saved", "good", "The saved conversation includes this reply.");
  setStatus("Opened the saved reply", "good");
  return true;
}

async function saveConversation(expectedAction = captureHistoryViewAction(historyState), signal = AbortSignal.timeout(20_000)) {
  const actionIsCurrent = () => historyViewActionIsCurrent(historyState, expectedAction);
  if (!actionIsCurrent() || !historyState.available || historyState.currentRetention === "none") return false;
  const storedMessages = storedHistoryMessages();
  if (!storedMessages.some((message) => message.role === "user")) return false;
  if (signal.aborted) {
    setHistoryStatus("Save unavailable", "bad", "The previous save is still pending. Keep this tab open for your reply.");
    return false;
  }
  if (historyState.saving) {
    historyState.saveQueued = expectedAction;
    return false;
  }
  historyState.saving = true;
  setHistoryStatus("Saving...", "neutral", "Saving this chat privately...");
  const retention = historyState.currentRetention;
  const currentId = historyState.currentId;
  const currentVersion = historyState.currentVersion;
  const savedProject = historyState.openedProject;
  const baseline = historyState.savedBaseline;
  const completing = currentMessages().find(m => m.completingReply);
  const activeProject = loadedActiveProject(projectState);
  const body = {
    title: currentConversationTitle(),
    retention,
    messages: storedMessages,
    project_id: activeProject?.id || savedProject?.id || null,
    project_name: activeProject?.name || savedProject?.name || null,
  };
  // A single deadline covers headers, body and any conflict reconciliation.
  const request = (path, options) => historyRequest(path, { ...options, signal });
  try {
    let result;
    if (currentId) {
      try {
        result = await request(`/${encodeURIComponent(currentId)}`, {
          method: "PUT",
          headers: { "if-match": currentVersion },
          body: JSON.stringify(body),
        });
        if (!actionIsCurrent()) return false;
      } catch (error) {
        if (error.status !== 409) throw error;
        const latest = await request(`/${encodeURIComponent(currentId)}`);
        if (!actionIsCurrent()) return false;
        const remoteConversation = checkConversation(latest.json.conversation, currentId);
        const replyId = completing?.id || storedMessages.at(-1)?.id;
        const patch = historyConflictPatch(baseline, remoteConversation, body, replyId);
        if (!patch || historyState.currentRetention === "none" || historyState.currentId !== currentId) {
          setHistoryStatus("Chat changed elsewhere", "bad", "This tab has unsaved changes. Reopen the chat to see the saved version.");
          return false;
        }
        result = Object.keys(patch).length ? await request(`/${encodeURIComponent(currentId)}`, {
          method: "PUT",
          headers: { "if-match": latest.etag || remoteConversation.version },
          body: JSON.stringify(patch),
        }) : latest;
        if (!actionIsCurrent() || historyState.currentId !== currentId) return false;
        const committed = checkConversation(result.json.conversation, currentId);
        const adopted = useSavedReply(committed, result.etag, replyId, storedMessages);
        if (!adopted && committed.messages.length > storedMessages.length) {
          setHistoryStatus("Chat changed elsewhere", "bad", "Reopen this chat to see the latest saved turns.");
          return false;
        }
      }
    } else {
      result = await request("", { method: "POST", body: JSON.stringify(body) });
      if (!actionIsCurrent()) return false;
    }
    const conversation = checkConversation(result.json.conversation, currentId || result.json.conversation?.id);
    if (completing && conversation.messages.some(m => m.id === completing.id && m.content === completing.content)) {
      delete completing.completingReply;
    }
    const saved = applySavedConversationResult(historyState, expectedAction, conversation, result.etag || conversation.version);
    if (!saved.applied) return false;
    Object.assign(historyState, saved.state);
    historyState.savedBaseline = historySummary(conversation);
    upsertHistorySummary(conversation);
    if (historyState.currentRetention !== "none") {
      rememberPendingChat(activeChat && pendingReplyId(storedMessages.at(-1)) ? conversation.id : null);
    }
    setHistoryStatus("Saved", "good", conversation.retention === "forever"
      ? "This chat is encrypted and kept until you delete it."
      : "This chat is encrypted and kept for 30 days after its latest update.");
    return conversation;
  } catch (error) {
    if (!actionIsCurrent()) return false;
    if (signal.aborted || error.status === 401 || error.status === 403 || error.status === 0) historyState.available = false;
    if (error.status === 404 && currentId) {
      setHistoryStatus("Chat no longer available", "bad", "This saved chat was removed or expired. Your messages remain in this tab.");
      return false;
    }
    const rejected = error.status === 400 || error.status === 413;
    setHistoryStatus(
      rejected ? "Not saved" : "Save unavailable",
      "bad",
      rejected ? error.message
        : signal.aborted ? "Save timed out. Check Recent before leaving this tab."
        : [401, 403].includes(error.status) ? "Sign in again before saving this chat."
        : "This chat is still available in this tab, but could not be saved right now.",
    );
    renderConversationHistory();
    return false;
  } finally {
    historyState.saving = false;
    if (actionIsCurrent()) updateHistoryControls();
    const queuedAction = historyState.saveQueued;
    historyState.saveQueued = null;
    if (queuedAction) scheduleConversationSave(0, queuedAction);
  }
}

function scheduleConversationSave(delay = HISTORY_SAVE_DELAY_MS, scheduledAction = null) {
  if (!historyState.available || historyState.currentRetention === "none") return;
  if (scheduledAction && !historyViewActionIsCurrent(historyState, scheduledAction)) return;
  if (historyState.saveTimer) clearTimeout(historyState.saveTimer);
  historyState.saveTimer = setTimeout(() => {
    historyState.saveTimer = null;
    const action = scheduledAction || captureHistoryViewAction(historyState);
    void saveConversation(action);
  }, delay);
}

async function saveHistoryPreference(retention) {
  if (!historyState.available) return false;
  try {
    await historyRequest("/preferences", {
      method: "PUT",
      body: JSON.stringify({ retention }),
    });
    return true;
  } catch {
    setHistoryStatus("Preference not saved", "bad", "Your history preference could not be saved right now.");
    return false;
  }
}

async function waitForConversationSave(signal) {
  while (historyState.saving && !signal?.aborted) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

async function flushConversationSave(expectedAction = captureHistoryViewAction(historyState)) {
  const actionIsCurrent = () => historyViewActionIsCurrent(historyState, expectedAction);
  if (!actionIsCurrent()) return false;
  if (historyState.saveTimer) {
    clearTimeout(historyState.saveTimer);
    historyState.saveTimer = null;
  }
  await waitForConversationSave();
  if (!actionIsCurrent()) return false;
  await saveConversation(expectedAction);
  if (!actionIsCurrent()) return false;
  await waitForConversationSave();
  return actionIsCurrent();
}

async function openStoredConversation(id) {
  const canRefreshGap = !activeChat && !isImageGenerationRunning() && !historyState.saving
    && !historyState.saveTimer && !els.input.value && !attachedVisionImages.length && !uploadedDocuments.length
    && messages.some(message => message.historyGap || message.retryReply);
  if (!historyState.available || (id === historyState.currentId && !canRefreshGap)) {
    setRailOpen(false);
    return;
  }
  detachChatReader();
  const openingAction = beginHistoryViewAction(historyState);
  Object.assign(historyState, openingAction.state);
  const conversationAction = openingAction.action;
  if (historyState.saveTimer) {
    await flushConversationSave(conversationAction);
  }
  if (!historyViewActionIsCurrent(historyState, conversationAction)) return;
  setHistoryStatus("Opening...", "neutral", "Opening your saved chat...");
  try {
    const { json, etag } = await readHistory(`/${encodeURIComponent(id)}`);
    if (!historyViewActionIsCurrent(historyState, conversationAction)) return;
    const conversation = checkConversation(json.conversation, id, historyState.conversations.find(item => item.id === id));
    detachImageDelivery();
    releaseConversationVisionPreviews();
    messages = conversation.messages?.length
      ? conversation.messages.map(restoredHistoryMessage)
      : [welcomeMessage()];
    historyState.currentId = conversation.id;
    historyState.savedBaseline = historySummary(conversation);
    historyState.currentVersion = etag || conversation.version;
    historyState.currentRetention = conversation.retention;
    els.historyRetention.value = historyState.currentRetention;
    // Display the saved turns independently of project file discovery.
    // A temporarily unavailable library must not unlink the project on save.
    historyState.openedProject = conversation.project_id
      ? { id: conversation.project_id, name: conversation.project_name } : null;
    const projectReady = setActiveProject(conversation.project_id || "", { quiet: true });
    uploadedDocuments = [];
    clearPendingScannedPdf();
    clearAttachedVisionImages();
    clearActiveImageSource();
    clearActiveImageMask();
    renderMessages(false);
    renderConversationHistory();
    updateHistoryControls();
    setRailOpen(false);
    setHistoryStatus("Saved", "good", "This saved chat is private to your signed-in account.");
    setStatus(`Opened ${conversation.title || "saved chat"}`, "good");
    await projectReady;
    if (!historyViewActionIsCurrent(historyState, conversationAction)) return;
    updateSendState();
    for (const message of messages.slice(0, -1)) {
      if (pendingReplyId(message)) {
        message.retryReply = "This reply was interrupted.";
        message.excludeFromContext = true;
      }
    }
    if (pendingReplyId(messages.at(-1))) {
      rememberPendingChat(conversation.id);
      void sendMessage("", {}, messages.length - 1);
    } else {
      if (messages.some(message => message.retryReply)) renderMessages(false);
      void resumeImageDelivery();
      els.input.focus();
    }
  } catch (error) {
    if (historyViewActionIsCurrent(historyState, conversationAction)) setHistoryStatus("Could not open chat", "bad", error.message);
  }
}

async function deleteStoredConversation(id, ask = true) {
  const conversation = historyState.conversations.find((item) => item.id === id);
  if (ask && !window.confirm(`Delete "${conversation?.title || "this saved chat"}"? This cannot be undone.`)) return false;
  try {
    await historyRequest(`/${encodeURIComponent(id)}`, { method: "DELETE" });
    historyState.conversations = historyState.conversations.filter((item) => item.id !== id);
    if (historyState.currentId === id) {
      rememberPendingChat(null);
      historyState.currentId = null;
      historyState.currentVersion = null;
      historyState.openedProject = null;
      historyState.savedBaseline = null;
      historyState.currentRetention = "none";
      els.historyRetention.value = "none";
    }
    renderConversationHistory();
    updateHistoryControls();
    setHistoryStatus("Deleted", "good", historyState.currentId
      ? "The saved chat was deleted."
      : "This chat remains in this tab but is no longer saved.");
    return true;
  } catch (error) {
    setHistoryStatus("Delete failed", "bad", error.message);
    return false;
  }
}

function exportCurrentConversation() {
  const visibleMessages = currentMessages();
  if (!visibleMessages.length) return;
  const lines = [`# ${currentConversationTitle()}`, "", `Exported ${new Date().toLocaleString("en-AU")}`, ""];
  visibleMessages.forEach((message) => {
    lines.push(`## ${message.role === "user" ? "You" : "Token Gen"}`, "", message.content || "", "");
    (message.imageOutputs || []).forEach((image, index) => {
      lines.push(`- [Image ${index + 1}](${image.url})${image.size ? ` - ${image.size}` : ""}`);
    });
    const sources = message.webContext?.sources || [];
    if (sources.length) {
      lines.push("", "Sources:");
      sources.forEach((source) => lines.push(`- [${source.title || source.url}](${source.url})`));
    }
    const projectPassages = message.projectContext?.passages || [];
    if (projectPassages.length) {
      lines.push("", `Project: ${message.projectContext.project_name || "Project"}`);
      projectPassages.forEach((passage) => {
        const location = passage.page ? `, page ${passage.page}` : passage.section ? `, ${passage.section}` : "";
        lines.push(`- ${passage.citation || "[Project]"} ${passage.document_name || "Document"}${location}`);
      });
    }
    lines.push("");
  });
  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${currentConversationTitle().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "token-gen-chat"}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setHistoryStatus("Exported", "good", "A Markdown copy of this chat was downloaded.");
}

function fileExtension(name) {
  return String(name || "").split(".").pop()?.toLowerCase() || "";
}

function stripHtml(text) {
  const doc = new DOMParser().parseFromString(String(text || ""), "text/html");
  doc.querySelectorAll("script,style,noscript,template").forEach((node) => node.remove());
  return doc.body?.textContent?.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim() || "";
}

function stripRtf(text) {
  return String(text || "")
    .replace(/\\'[0-9a-fA-F]{2}/g, " ")
    .replace(/\\[a-zA-Z]+\d* ?/g, " ")
    .replace(/[{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeDocumentText(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

async function readTextFile(file) {
  const text = await file.text();
  const extension = fileExtension(file.name);
  if (extension === "html" || extension === "htm" || file.type === "text/html") return stripHtml(text);
  if (extension === "rtf" || file.type === "application/rtf") return stripRtf(text);
  return text;
}

async function loadPdfJs() {
  const pdfjs = await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
  return pdfjs;
}

async function readPdfFile(file) {
  const pdfjs = await loadPdfJs();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str).join(" "));
  }
  return pages.join("\n\n");
}

function loadMammoth() {
  if (window.mammoth) return Promise.resolve(window.mammoth);
  if (mammothLoader) return mammothLoader;
  mammothLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js";
    script.async = true;
    script.onload = () => window.mammoth ? resolve(window.mammoth) : reject(new Error("DOCX parser did not load."));
    script.onerror = () => reject(new Error("Could not load DOCX parser."));
    document.head.appendChild(script);
  });
  return mammothLoader;
}

async function readDocxFile(file) {
  const mammoth = await loadMammoth();
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value || "";
}

async function extractDocument(file) {
  const extension = fileExtension(file.name);
  let text = "";
  if (extension === "pdf" || file.type === "application/pdf") {
    text = await readPdfFile(file);
  } else if (extension === "docx" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    text = await readDocxFile(file);
  } else if (SUPPORTED_TEXT_EXTENSIONS.has(extension) || file.type.startsWith("text/")) {
    text = await readTextFile(file);
  } else {
    throw new Error("Unsupported file type. Use PDF, DOCX, TXT, Markdown, CSV, JSON, HTML, XML, YAML, code, log, or RTF files.");
  }
  const normalized = normalizeDocumentText(text);
  if (!normalized && (extension === "pdf" || file.type === "application/pdf")) {
    const error = new Error("This scanned PDF needs project visual analysis.");
    error.code = "scanned_pdf_requires_project";
    error.file = file;
    throw error;
  }
  if (!normalized) throw new Error("No readable text was found in this file.");
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: file.name,
    type: file.type || extension.toUpperCase(),
    chars: normalized.length,
    text: normalized,
  };
}

function documentCharacterTotal(docs = uploadedDocuments) {
  return docs.reduce((total, doc) => total + doc.chars, 0);
}

function documentBadge(name) {
  const extension = fileExtension(name);
  if (!extension) return "DOC";
  if (extension === "markdown") return "MD";
  if (extension === "yaml") return "YML";
  return extension.slice(0, 4).toUpperCase();
}

function renderDocuments() {
  const total = documentCharacterTotal();
  els.docStatus.textContent = uploadedDocuments.length
    ? `${uploadedDocuments.length} document${uploadedDocuments.length === 1 ? "" : "s"} with ${formatNumber(total)} characters. Token Gen fits the context on the server.`
    : "No documents attached. Token Gen fits attached context on the server.";
  els.docStatus.dataset.state = total ? "good" : "neutral";
  const documents = uploadedDocuments.map((doc) => `
    <div class="chat-doc-item">
      <div class="chat-doc-badge">${escapeHtml(documentBadge(doc.name))}</div>
      <div>
        <strong title="${escapeHtml(doc.name)}">${escapeHtml(doc.name)}</strong>
        <span>${formatNumber(doc.chars)} characters</span>
      </div>
      <button class="chat-doc-remove" type="button" data-doc-id="${escapeHtml(doc.id)}" aria-label="Remove ${escapeHtml(doc.name)}">x</button>
    </div>
  `).join("");
  const scannedPdfAction = scannedPdfHandoff.pending ? (() => {
    const file = scannedPdfHandoff.pending.file;
    const selectionLoading = Boolean(projectState.activeId) && !loadedActiveProject(projectState);
    const disabled = scannedPdfHandoff.activeAction || selectionLoading ? " disabled" : "";
    return `
    <div class="chat-doc-item">
      <div class="chat-doc-badge">PDF</div>
      <div>
        <strong title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</strong>
        <span>Scanned PDF ready for project visual analysis</span>
      </div>
      <button class="chat-doc-remove" type="button" data-scanned-pdf-cancel${disabled} aria-label="Cancel ${escapeHtml(file.name)}">x</button>
      <button class="chat-button chat-button--small" type="button" data-scanned-pdf-add${disabled}>Add to project for visual analysis</button>
    </div>
  `;
  })() : "";
  els.docList.innerHTML = `${documents}${scannedPdfAction}`;
  updateSendState();
}

function clearPendingScannedPdf() {
  scannedPdfHandoff = clearStagedScannedPdf(scannedPdfHandoff);
  renderDocuments();
}

async function addPendingScannedPdfToProject() {
  const started = beginScannedPdfUpload(scannedPdfHandoff, loadedActiveProject(projectState));
  const action = started.action;
  if (action.kind === "none") return;
  if (action.kind === "busy") return;
  if (action.kind === "choose_project") {
    setSettingsOpen(true);
    setProjectStatus("Choose or create a project, then add this scanned PDF for visual analysis.", "neutral");
    els.projectSettingsSelect?.focus();
    return;
  }
  scannedPdfHandoff = started.state;
  renderDocuments();
  let uploaded = false;
  try {
    uploaded = await uploadProjectDocuments(action.files, { projectId: action.projectId });
  } finally {
    const capturedDestinationIsCurrent = scannedPdfUploadAppliesToProject(action, loadedActiveProject(projectState));
    scannedPdfHandoff = finishScannedPdfUpload(
      scannedPdfHandoff, action, uploaded, capturedDestinationIsCurrent,
    );
    renderDocuments();
  }
}

function renderInlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
    .replace(/`([^`\n]+)`/g, "<code>$1</code>");
}

// Split only structural pipes. Keep literal pipes and code spans inside cells.
function tableCells(line) {
  if (!line.includes("|")) return [];
  const cells = [];
  let cell = "";
  let ticks = 0;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === "\\" && (line[i + 1] === "|" || line[i + 1] === "\\")) {
      cell += line[++i];
    } else if (char === "`") {
      let count = 1;
      while (line[i + count] === char) count++;
      if (!ticks || count === ticks) ticks = ticks ? 0 : count;
      cell += char.repeat(count);
      i += count - 1;
    } else if (!ticks && char === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cells.length === 0) return [];
  if (cell.trim()) cells.push(cell.trim());
  if (line.startsWith("|")) cells.shift();
  return cells;
}

function renderTable(lines, start) {
  const first = lines[start].trim();
  if (!first.includes("|")) return null;
  let headers = tableCells(first);
  let separators = tableCells((lines[start + 1] || "").trim());
  let next = start + 2;
  const rows = [];
  const valid = () => headers.length > 0 && headers.length === separators.length
    && separators.every(cell => /^:?-+:?$/.test(cell));

  if (!valid()) {
    // Collapsed newlines leave two facing outer pipes. Require the same
    // boundary and width for every row, plus a complete separator row.
    if (!first.startsWith("|") || !first.endsWith("|")) return null;
    const cells = headers;
    const width = cells.indexOf("");
    if (width < 2) return null;
    headers = cells.slice(0, width);
    separators = cells.slice(width + 1, 2 * width + 1);
    if (!valid()) return null;
    for (let pos = 2 * width + 1; pos < cells.length; pos += width + 1) {
      if (cells[pos] !== "" || pos + width >= cells.length) return null;
      rows.push(cells.slice(pos + 1, pos + 1 + width));
    }
    if (!rows.length) return null;
    next = start + 1;
  }
  while (next < lines.length) {
    const cells = tableCells(lines[next].trim());
    if (cells.length !== headers.length) break;
    rows.push(cells);
    next++;
  }

  const alignment = separators.map(cell => {
    if (cell.endsWith(":")) return cell.startsWith(":") ? "center" : "right";
    return "";
  });
  const row = (cells, tag) => "<tr>" + cells.map((value, index) => {
    const scope = tag === "th" ? ' scope="col"' : "";
    const align = alignment[index] ? ' class="align-' + alignment[index] + '"' : "";
    return "<" + tag + scope + align + ">" + renderInlineMarkdown(value) + "</" + tag + ">";
  }).join("") + "</tr>";
  return {
    next,
    html: '<div class="chat-table-scroll" role="region" aria-label="Response table" tabindex="0">'
      + "<table><thead>" + row(headers, "th") + "</thead><tbody>"
      + rows.map(cells => row(cells, "td")).join("") + "</tbody></table></div>",
  };
}

function renderProseMarkdown(value) {
  const lines = String(value || "").split("\n");
  const output = [];
  let listType = "";
  let paragraph = [];

  const closeList = () => {
    if (!listType) return;
    output.push(`</${listType}>`);
    listType = "";
  };
  const closeParagraph = () => {
    if (!paragraph.length) return;
    output.push(`<p>${renderInlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed) {
      closeParagraph();
      closeList();
      continue;
    }
    const table = renderTable(lines, index);
    if (table) {
      closeParagraph();
      closeList();
      output.push(table.html);
      index = table.next - 1;
      continue;
    }
    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      closeParagraph();
      closeList();
      const level = heading[1].length + 1;
      output.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    const unordered = trimmed.match(/^[-*]\s+(.+)$/);
    const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      closeParagraph();
      const nextType = unordered ? "ul" : "ol";
      if (listType !== nextType) {
        closeList();
        listType = nextType;
        output.push(`<${listType}>`);
      }
      output.push(`<li>${renderInlineMarkdown((unordered || ordered)[1])}</li>`);
      continue;
    }
    if (trimmed.startsWith("> ")) {
      closeParagraph();
      closeList();
      output.push(`<blockquote>${renderInlineMarkdown(trimmed.slice(2))}</blockquote>`);
      continue;
    }
    closeList();
    paragraph.push(trimmed);
  }

  closeParagraph();
  closeList();
  return output.join("");
}

function renderMarkdown(value) {
  const text = String(value || "");
  const output = [];
  const fence = /(`{3,}|~{3,})([^\n]*)\n?([\s\S]*?)(?:\1|$)/g;
  let cursor = 0;
  let match;
  while ((match = fence.exec(text))) {
    output.push(renderProseMarkdown(text.slice(cursor, match.index)));
    const language = match[2].trim() || "code";
    output.push(`
      <div class="chat-code-block">
        <div class="chat-code-head">
          <span>${escapeHtml(language)}</span>
          <button class="chat-code-copy" type="button" data-code-copy>Copy</button>
        </div>
        <pre><code>${escapeHtml(match[3].replace(/\n$/, ""))}</code></pre>
      </div>
    `);
    cursor = fence.lastIndex;
  }
  output.push(renderProseMarkdown(text.slice(cursor)));
  return output.join("");
}

function renderWelcome() {
  return `
    <section class="chat-welcome">
      <div class="chat-welcome-visual">
        <img src="./assets/token-gen-server.png" alt="" />
        <div class="chat-welcome-copy">
          <span class="chat-welcome-kicker">Private local intelligence</span>
          <h1>What can Token Gen help with?</h1>
          <p>Ask a question, work with a document, search current information, or create and refine images.</p>
        </div>
      </div>
      <div class="chat-suggestions">
        <button class="chat-suggestion" type="button" data-chat-suggestion="Help me think through a complex decision. Start by asking for the context that matters.">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 18h5M10 22h4M8.7 15.5A7 7 0 1 1 15.3 15.5C14.5 16.1 14 17 14 18h-4c0-1-.5-1.9-1.3-2.5Z" /></svg>
          <span><strong>Think something through</strong><small>Reason, compare, and plan</small></span>
        </button>
        <button class="chat-suggestion" type="button" data-chat-action="attach-document">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h6" /></svg>
          <span><strong>Work with a document</strong><small>PDF, Word, text, or code</small></span>
        </button>
        <button class="chat-suggestion" type="button" data-chat-suggestion="Create an image of " data-suggestion-mode="image">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>
          <span><strong>Create an image</strong><small>Generate, edit, or restyle</small></span>
        </button>
        <button class="chat-suggestion" type="button" data-chat-suggestion="Research the latest information about " data-suggestion-web="true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></svg>
          <span><strong>Research the web</strong><small>Find current information and sources</small></span>
        </button>
      </div>
    </section>
  `;
}

function renderVisionMessage(message) {
  const images = Array.isArray(message.visionImages) ? message.visionImages.slice(0, getVisionLimits().maxImages) : [];
  if (!images.length) return "";
  return `
    <div class="chat-vision-message${images.length > 1 ? " is-multiple" : ""}">
      ${images.map((image, index) => `
        <figure>
          <img src="${escapeHtml(nativeMediaUrl(image.previewUrl || image.url || image.dataUrl || ""))}" alt="${escapeHtml(image.name || `Attached image ${index + 1}`)}" loading="lazy" />
          <figcaption>${escapeHtml(image.name || `Image ${index + 1}`)}</figcaption>
        </figure>
      `).join("")}
    </div>
  `;
}

function renderResultFiles(files) {
  return files.map(({href, label, kind, bytes, sha256}) => {
    const url = escapeHtml(href);
    const name = escapeHtml(label || "file");
    if (label === "glb" || label === "stl") {
      return `<button type="button" class="chat-text-button" data-model-download="${url}" data-format="${name}" data-bytes="${escapeHtml(String(bytes ?? ""))}" data-sha256="${escapeHtml(sha256 || "")}">Download ${name.toUpperCase()}</button><span role="status" data-model-download-status></span>`;
    }
    const preview = kind === "image" ? `<img loading="lazy" src="${url}" alt="Generated image">` : "";
    const reuse = kind === "image" ? `<button type="button" class="chat-text-button" data-image-analyze="${url}">Use in next message</button>` : "";
    return `<a href="${url}" target="_blank" rel="noreferrer">${preview}Open ${name}</a>${reuse}`;
  }).join("");
}

function renderMediaJob(artifact, result, messageId) {
  const title = escapeHtml(artifact.tool.replaceAll("_", " "));
  let body = result?.files.length ? renderResultFiles(result.files) : `<span>${escapeHtml(result?.status || "Checking job…")}</span>`;
  if (result?.retry) {
    body += `<button type="button" class="chat-text-button" data-media-retry="${escapeHtml(artifact.pollUrl)}" data-message-id="${escapeHtml(messageId)}">Check again</button>`;
  }
  return `<strong>${title}</strong>${body}`;
}

async function refreshMediaResult(messageId, artifact) {
  const url = privateResultUrl(artifact.pollUrl);
  if (!url) return;
  const current = () => messages.find(item => item.id === messageId);
  while (current()) {
    let result;
    try {
      const res = await apiFetch(url, { credentials: "include", cache: "no-store" });
      const json = await res.json();
      if (!res.ok || json.ok === false) throw new Error(apiErrorMessage(json.error, `HTTP ${res.status}`));
      result = mediaResult(json);
    } catch (error) {
      result = { status: `Could not check result: ${error.message}`, files: [], retry: true };
    }
    const message = current();
    if (!message) return;
    message.mediaResults ||= new Map();
    message.mediaResults.set(artifact.pollUrl, result);
    const row = els.thread.querySelector(`[data-media-job="${CSS.escape(artifact.pollUrl)}"][data-message-id="${CSS.escape(messageId)}"]`);
    if (row) row.innerHTML = renderMediaJob(artifact, result, messageId);
    if (result.done || result.retry) return;
    await new Promise(resolve => setTimeout(resolve, 4000));
  }
}

function renderAgentActivity(activity, results, messageId) {
  const steps = Array.isArray(activity?.steps) ? activity.steps : [];
  const tools = Array.isArray(activity?.tools) ? activity.tools : [];
  const artifacts = Array.isArray(activity?.artifacts) ? activity.artifacts : [];
  const citations = Array.isArray(activity?.citations) ? activity.citations : [];
  if (!steps.length && !tools.length && !artifacts.length && !citations.length) return "";
  const toolCount = tools.length;
  const citationsOnly = !toolCount && !steps.length && !artifacts.length;
  const summary = citationsOnly ? String(citations.length) : toolCount
    ? `${toolCount} tool${toolCount === 1 ? "" : "s"} / ${steps.length} model step${steps.length === 1 ? "" : "s"}`
    : `${steps.length} model step${steps.length === 1 ? "" : "s"}`;
  return `
    <details class="chat-web-context chat-agent-activity" open>
      <summary>
        <span>${citationsOnly ? "Sources" : "Agent activity"}</span>
        <span class="chat-web-mode">${escapeHtml(summary)}</span>
      </summary>
      <div class="chat-web-context-body chat-agent-activity-body">
        ${tools.length ? `
          <div class="chat-agent-tools">
            ${tools.map((tool) => `
              <div class="chat-agent-tool">
                <strong>${escapeHtml(tool.tool.replaceAll("_", " "))}</strong>
                <span>${escapeHtml(tool.status)}${Number.isFinite(tool.elapsedMs) ? ` / ${escapeHtml(tool.elapsedMs)} ms` : ""}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${artifacts.length ? `
          <div class="chat-agent-artifacts">
            ${artifacts.map(artifact => `
              <div class="chat-agent-artifact" data-media-job="${escapeHtml(artifact.pollUrl)}" data-message-id="${escapeHtml(messageId)}">
                ${renderMediaJob(artifact, results?.get(artifact.pollUrl), messageId)}
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${citations.length ? `
          <div class="chat-agent-citations">
            ${citations.map((citation) => `
              <a href="${escapeHtml(citation.url)}" target="_blank" rel="noreferrer">
                ${citation.index ? `[${escapeHtml(citation.index)}] ` : ""}${escapeHtml(citation.title)}
              </a>
            `).join("")}
          </div>
        ` : ""}
      </div>
    </details>
  `;
}

function renderMessages(pending = false) {
  const visibleMessages = messages.filter((message) => !message.isWelcome);
  if (!visibleMessages.length && !pending) {
    els.thread.innerHTML = renderWelcome();
    els.thread.scrollTop = 0;
    updateHistoryControls();
    return;
  }

  const progressText = els.status.dataset.state === "busy" ? els.status.textContent : "Preparing your response…";
  const progress = `<span class="chat-response-progress" data-response-progress>${escapeHtml(progressText)}</span>`;
  els.thread.innerHTML = visibleMessages.map((message) => {
    const originalIndex = messages.indexOf(message);
    const missing = message.historyGap && (message.role === "user"
      || (!message.content?.trim() && !message.imageProgress && !message.imageOutputs?.length));
    const content = message.role === "assistant"
      ? renderMarkdown(message.content)
      : `<p>${escapeHtml(message.content).replace(/\n/g, "<br>")}</p>`;
    return `
      <article class="chat-message chat-message-${message.role}">
        <div class="chat-avatar">${message.role === "user" ? "You" : "TG"}</div>
        <div class="chat-bubble">
          <div class="chat-role">${message.role === "user" ? "You" : "Token Gen"}</div>
          ${renderVisionMessage(message)}
          ${renderAgentActivity(message.agentActivity, message.mediaResults, message.id)}
          ${renderResultFiles((message.savedArtifacts || []).map(item => resultFile(item)).filter(item => item.href))}
          ${renderProjectContext(message.projectContext)}
          ${renderWebContext(message.webContext)}
          ${renderImageOutputs(message)}
          <div class="chat-content">${message.awaitingReply && !message.content ? progress : content}</div>
          ${missing ? '<p class="chat-history-status" data-history-gap>No reply was saved with this question.</p>' : ""}
          ${message.retryReply ? `<p>${escapeHtml(message.retryReply)}</p>
            <button type="button" class="chat-secondary-button" data-check-reply="${originalIndex}">Check for reply</button>` : ""}
          ${message.role === "assistant" && message.content ? `
            <div class="chat-message-actions">
              <button class="chat-message-copy" type="button" data-message-copy="${originalIndex}" title="Copy response" aria-label="Copy response">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>
              </button>
            </div>
          ` : ""}
        </div>
      </article>
    `;
  }).join("") + (pending ? `
    <article class="chat-message chat-message-assistant">
      <div class="chat-avatar">TG</div>
      <div class="chat-bubble">
        <div class="chat-role">Token Gen</div>
        <div class="chat-content">${progress}</div>
      </div>
    </article>
  ` : "");
  els.thread.scrollTop = els.thread.scrollHeight;
  updateHistoryControls();
}

function renderImageOutputs(message) {
  const outputs = Array.isArray(message.imageOutputs) ? message.imageOutputs : [];
  if (!outputs.length && !message.imageProgress) return "";
  return `
    <section class="chat-image-results">
      ${message.imagePrompt ? `<p class="chat-image-prompt">${escapeHtml(message.imagePrompt)}</p>` : ""}
      ${outputs.length ? `
        <div class="chat-image-grid">
          ${outputs.map((output, index) => `
            <figure class="chat-image-card">
              <img src="${escapeHtml(nativeMediaUrl(output.url))}" alt="${escapeHtml(output.alt || `Generated image sample ${index + 1}`)}" loading="lazy" />
              <figcaption>
                <span>Sample ${index + 1}</span>
                <span>${escapeHtml(output.size || "")}${output.quality ? ` / ${escapeHtml(output.quality)}` : ""}</span>
              </figcaption>
              <div class="chat-image-actions">
                <button
                  class="btn"
                  type="button"
                  data-image-download="${escapeHtml(output.url)}"
                  data-image-download-name="${escapeHtml(output.filename || `token-gen-image-${index + 1}.png`)}"
                >Download</button>
                <a
                  class="btn btn-icon"
                  href="${escapeHtml(nativeMediaUrl(output.url))}"
                  target="_blank"
                  rel="noreferrer"
                  title="Open image in a new tab"
                  aria-label="Open image in a new tab"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14 4h6v6h-2V7.41l-8.29 8.3-1.42-1.42 8.3-8.29H14V4Z"></path>
                    <path d="M5 5h6v2H7v10h10v-4h2v6H5V5Z"></path>
                  </svg>
                </a>
                <button
                  class="btn"
                  type="button"
                  data-image-analyze="${escapeHtml(output.url || "")}"
                  data-image-analyze-name="${escapeHtml(output.filename || `Sample ${index + 1}`)}"
                >Ask about</button>
                <button
                  class="btn btn-icon"
                  type="button"
                  data-image-edit="${escapeHtml(output.url || "")}"
                  data-image-edit-prompt="${escapeHtml(output.prompt || message.imagePrompt || "")}"
                  data-image-edit-filename="${escapeHtml(output.filename || `Sample ${index + 1}`)}"
                  data-image-edit-subfolder="${escapeHtml(output.subfolder || "")}"
                  data-image-edit-type="${escapeHtml(output.type || "output")}"
                  title="Open image editor"
                  aria-label="Open image editor"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" /><path d="m14.8 6.7 2.5 2.5" /></svg>
                </button>
                <button
                  class="btn"
                  type="button"
                  data-image-iterate="${escapeHtml(output.prompt || message.imagePrompt || "")}"
                  data-image-url="${escapeHtml(output.url || "")}"
                  data-image-filename="${escapeHtml(output.filename || `Sample ${index + 1}`)}"
                  data-image-subfolder="${escapeHtml(output.subfolder || "")}"
                  data-image-type="${escapeHtml(output.type || "output")}"
                >Iterate</button>
              </div>
            </figure>
          `).join("")}
        </div>
      ` : ""}
      ${message.imageProgress ? `<p class="chat-image-progress">${escapeHtml(message.imageProgress)}</p>` : ""}
    </section>
  `;
}

function renderWebContext(context) {
  if (!context) return "";
  const sources = webContextSources(context);
  const warnings = publicWebNotices(context.warnings);
  return `
    <details class="chat-web-context">
      <summary>
        <span>Sources</span>
        <span class="chat-web-mode">${sources.length} source${sources.length === 1 ? "" : "s"}</span>
      </summary>
      <div class="chat-web-context-body">
      ${context.query ? `<p class="chat-web-query">Query: ${escapeHtml(context.query)}</p>` : ""}
      ${sources.length ? `
        <div class="chat-web-sources">
          ${sources.map((source) => `
            <a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">
              <strong>[${escapeHtml(source.index)}] ${escapeHtml(source.title || "Untitled")}</strong>
              <span>${escapeHtml(sourceReadingLabel(source))}</span>
            </a>
          `).join("")}
        </div>
      ` : ""}
      ${warnings.length ? `<p class="chat-web-query">${escapeHtml(warnings.join(" "))}</p>` : ""}
      </div>
    </details>
  `;
}

function appendAssistantMessage(content = "", extra = {}) {
  messages.push(createMessage("assistant", content, extra));
  renderMessages(false);
  return messages.length - 1;
}

function renderProjectContext(context) {
  if (!context) return "";
  const passages = projectContextPassages(context);
  return `
    <details class="chat-web-context chat-project-context">
      <summary>
        <span>${escapeHtml(context.project_name || "Project context")}</span>
        <span class="chat-web-mode">${passages.length} passage${passages.length === 1 ? "" : "s"}</span>
      </summary>
      ${passages.length ? `
        <div class="chat-web-context-body">
          <div class="chat-project-sources">
            ${passages.map((passage) => {
              const location = projectPassageLocation(passage);
              return `
                <div>
                  <strong>${escapeHtml(passage.citation || "[Project]")} ${escapeHtml(passage.document_name || "Document")}</strong>
                  <span>${escapeHtml(location)}</span>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : ""}
    </details>
  `;
}

function updateAssistantMessage(index, content, extra = {}) {
  messages[index] = { ...messages[index], content, ...extra };
  renderMessages(false);
}

function updateAssistantImageMessage(index, updates) {
  messages[index] = { ...messages[index], ...updates };
  renderMessages(false);
}

function attachWebContext(index, context) {
  messages[index].webContext = context;
  renderMessages(false);
}

function chatHistoryForPayload() {
  return messages
    .filter((message) => !message.isWelcome && !message.excludeFromContext && (message.role === "user" || message.role === "assistant"))
    .map((message) => ({
      role: message.role,
      content: String(message.content || ""),
      reasoningContent: assistantReasoningContent(message),
      webContext: message.role === "assistant" ? webContextForHistory(message.webContext) : undefined,
      visionImages: orderedVisionImages(
        message.visionImages,
        Array.isArray(message.visionImages) ? message.visionImages.map((image) => image.id) : [],
        getVisionLimits().maxImages,
      ),
    }));
}

function chatIncludesVisionImages() {
  return attachedVisionImages.length > 0
    || chatHistoryForPayload().some((message) => message.role === "user" && message.visionImages.length > 0);
}

async function chatPayloadMessage(message, includeReasoning) {
  const images = orderedVisionImages(
    message.visionImages,
    Array.isArray(message.visionImages) ? message.visionImages.map((image) => image.id) : [],
    getVisionLimits().maxImages,
  );
  const reasoningContent = assistantReasoningContent(message);
  if (!images.length || message.role !== "user") {
    const payload = { role: message.role, content: message.content };
    if (message.role === "assistant" && message.webContext) {
      payload.web_context = message.webContext;
    }
    if (includeReasoning && reasoningContent) {
      payload.reasoning_content = reasoningContent;
    }
    return payload;
  }
  if (!visionSupported) throw new Error("The active local model is not running with image understanding");
  const resolvedImages = await Promise.all(images.map(async (image) => ({
    ...image,
    dataUrl: await visionImageDataUrl(image),
  })));
  const content = [{ type: "text", text: message.content }, ...visionContentParts(resolvedImages)];
  const editTarget = resolvedImages.findIndex(image => image.editTarget);
  if (resolvedImages.length > 1 && editTarget >= 0) {
    content.push({type: "text", text: `Selected edit target: Image ${editTarget + 1}.`});
  }
  return { role: message.role, content };
}

async function retrieveActiveProjectContext(query, projectScope) {
  const project = projectScope?.project;
  if (!project || !projectScopeIsCurrent(projectState, historyState.viewGeneration, projectScope)) return null;
  let retrieval = { project, passages: [], context: "" };
  if (projectState.documents.length) {
    const retrievalOptions = projectRetrievalOptions(getDocumentBudgetTokens());
    const { json } = await projectRequest(`/${encodeURIComponent(project.id)}/retrieve`, {
      method: "POST",
      body: JSON.stringify({ query, ...retrievalOptions }),
    });
    if (!projectScopeIsCurrent(projectState, historyState.viewGeneration, projectScope)) return null;
    if (!json.ok || !json.project || !Array.isArray(json.passages)) {
      throw new Error("Project retrieval returned an invalid response.");
    }
    retrieval = json;
  }
  const contextParts = contextPayloadParts([], retrieval);
  return {
    trustedSystem: contextParts.trustedSystem,
    evidenceMessages: contextParts.evidenceMessages,
    projectMedia: projectMediaForChat(retrieval),
    metadata: projectHistoryMetadata(retrieval),
  };
}

async function buildPayload(userId, projectContext = null, route = routeRequest(), projectScope = null) {
  const system = els.system.value.trim();
  const documentContext = contextPayloadParts(uploadedDocuments);
  const systemParts = [
    ...(system ? [system] : []),
    ...(projectContext?.trustedSystem ? [projectContext.trustedSystem] : []),
  ];
  const contextWindow = getModelContextWindow();
  const history = await Promise.all(chatHistoryForPayload().map((message) => chatPayloadMessage(message, route.enableThinking !== false)));
  const projectMedia = Array.isArray(projectContext?.projectMedia) ? [...projectContext.projectMedia] : [];
  if (projectContext) projectContext.projectMedia = [];

  const payload = {
    model: els.model.value || undefined,
    routing: {
      mode: "auto",
      capabilities: route.mode === "auto" ? undefined : ["text"],
      tool_options: route.toolOptions,
    },
    ...(route.mode === "chat" || route.research ? { agent: { enabled: false } } : {}),
    messages: [
      ...(systemParts.length ? [{ role: "system", content: systemParts.join("\n\n") }] : []),
      ...documentContext.evidenceMessages,
      ...(projectContext?.evidenceMessages || []),
      ...history,
    ],
    temperature: Number(els.temperature.value || 1.0),
    enable_thinking: route.enableThinking,
    web_search: {
      enabled: route.web || (route.webDisabled ? false : undefined),
      research: route.mode === "auto" ? undefined : route.research,
      tavily_api_key: route.mode === "auto" ? undefined : els.webApiKey.value.trim() || undefined,
      fetch_mode: els.webFetchMode.value,
      max_results: route.maxResults,
      context_token_budget: route.contextTokenBudget,
    },
    metadata: {
      source: "token_gen_chat",
      user_id: userId,
      project_id: projectScope?.project?.id || undefined,
      requested_mode: route.mode,
      context_window: contextWindow,
      history_truncated: false,
    },
    ...(projectMedia.length ? { project_media: projectMedia } : {}),
  };
  return withAgentRequest(
    withOptionalGenerationLimit(payload, els.maxTokens.value, contextWindow),
    route.mode,
    agentModeContract,
  );
}

function extractAssistantMessage(data) {
  const message = data?.choices?.[0]?.message || {};
  if (typeof message.content === "string" && message.content.trim()) return message.content.trim();
  return JSON.stringify(data, null, 2);
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const json = await res.json().catch(() => ({}));
    return { res, json };
  } finally {
    clearTimeout(timeout);
  }
}

async function loadProjectVideoCapability() {
  try {
    const { res, json } = await fetchJsonWithTimeout(`${API_BASE}/api/agent.json`, { cache: "no-store" });
    chatResumeSupported = res.ok && json.capabilities?.chat_resume === true;
    chatHistoryCompletion = chatResumeSupported && json.capabilities.chat_history_completion === true;
    agentModeContract = resolveAgentContract(res.ok ? json : {});
    projectVideoContract = res.ok
      ? resolveProjectVideoContract(json)
      : { ...DEFAULT_PROJECT_VIDEO_CONTRACT };
  } catch {
    agentModeContract = resolveAgentContract({});
    projectVideoContract = { ...DEFAULT_PROJECT_VIDEO_CONTRACT };
  }
  projectVideoCapabilityLoaded = true;
  renderProjectVideoUpload();
  syncModeUI();
  syncWebUI();
  updateSendState();
}

function disableChat(reason = "Token Gen API model discovery failed") {
  chatReady = false;
  availableModels = [];
  visionCapabilities = {};
  reasoningCapabilities = {};
  els.model.innerHTML = `<option value="">API unavailable</option>`;
  if (els.activeModel) els.activeModel.textContent = "API unavailable";
  syncMaxOutputControl({ max_model_len: DEFAULT_CONTEXT_WINDOW });
  syncVisionCapability();
  updateSendState();
  if (getMode() !== "image") setStatus(reason, "bad");
  renderDocuments();
}

async function loadModels() {
  let res;
  let json;
  try {
    ({ res, json } = await fetchJsonWithTimeout(`${API_BASE}/api/chat/models`, { cache: "no-store" }));
  } catch (error) {
    disableChat(error.name === "AbortError" ? "Token Gen API model discovery timed out" : `Token Gen API model discovery failed: ${error.message}`);
    return;
  }
  if (!res.ok || !json.ok) {
    disableChat(json.error || `Token Gen API model discovery failed: HTTP ${res.status}`);
    return;
  }
  const models = Array.isArray(json.data?.data) ? json.data.data : [];
  if (!models.length) {
    disableChat("Token Gen API model discovery returned no models");
    return;
  }
  availableModels = models;
  visionCapabilities = json.capabilities?.vision || models[0]?.capabilities?.vision || {};
  reasoningCapabilities = json.capabilities?.reasoning || models[0]?.capabilities?.reasoning || {};
  els.model.innerHTML = '<option value="">Automatic</option>' + models.map((model) => `<option value="${escapeHtml(model.id)}">${escapeHtml(modelLabel(model.id))}</option>`).join("");
  if (els.activeModel) els.activeModel.textContent = modelLabel(models[0].id);
  syncMaxOutputControl(models[0]);
  els.input.disabled = Boolean(activeChat) || isImageGenerationRunning();
  chatReady = true;
  syncVisionCapability();
  if (getMode() !== "image") setStatus(`Connected to ${modelLabel(models[0].id)}`, "good");
  renderDocuments();
}

async function loadImageCapability() {
  try {
    const { res, json } = await fetchJsonWithTimeout(`${API_BASE}/api/image/models`, { cache: "no-store" });
    imageModelCatalog = json;
    imageGenerationSupported = Boolean(res.ok && json.ok !== false && json.current?.id && json.current.available !== false);
    const verbatim = isH3ImageModel();
    const native = isFlux3ImageModel() || verbatim;
    for (const element of [els.imageContentFilter, els.imageCreativity, els.imageStyle, els.imageEditPreservation]) {
      element.closest("label").hidden = verbatim;
      element.disabled = verbatim;
    }
    for (const option of els.imageSourceMode.options) {
      if (["style", "restyle"].includes(option.value)) option.hidden = option.disabled = verbatim;
    }
    if (verbatim && ["style", "restyle"].includes(els.imageSourceMode.value)) els.imageSourceMode.value = "edit";
    for (const element of [els.imageSampler, els.imageScheduler, els.imageEditStrength]) {
      element.closest("label").hidden = native;
      element.disabled = native;
    }
    for (const option of els.imageSize.options) option.disabled = Number(option.value) > (native ? 4096 : 2048);
    syncImageSizeControls();
    if (imageGenerationSupported) {
      els.imageStatus.textContent = verbatim
        ? "MiniMax H3-Image · Your prompt goes to the model unchanged. Include any style and details you want to keep."
        : "Image generation is available.";
      els.imageStatus.dataset.state = "good";
      if (getMode() === "image" && !activeImageAbortController) setStatus("Ready to create an image", "good");
      updateSendState();
      return;
    }
    throw new Error(json.error || "Image service is not available.");
  } catch {
    imageGenerationSupported = false;
    els.imageStatus.textContent = "Image generation is unavailable.";
    els.imageStatus.dataset.state = "bad";
    if (getMode() === "image") setStatus("Image generation is unavailable", "bad");
    updateSendState();
  }
}

async function loadWebSearchCapability() {
  try {
    const res = await fetch(`${API_BASE}/api/web-search/health`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    const health = json.data || json;
    webFetchModes = {
      direct: health.fetch_modes?.direct !== false,
      tor: Boolean(health.fetch_modes?.tor),
      proxy: Boolean(health.fetch_modes?.proxy),
    };
    Array.from(els.webFetchMode.options).forEach((option) => {
      option.disabled = webFetchModes[option.value] === false;
    });
    if (!webFetchModes[els.webFetchMode.value]) {
      els.webFetchMode.value = ["tor", "proxy", "direct"].find((mode) => webFetchModes[mode]) || "direct";
    }
    webSearchSupported = Boolean(res.ok && json.ok !== false && health.available === true);
    researchSupported = Boolean(webSearchSupported && health.research_available);
    if (webSearchSupported) {
      els.webStatus.textContent = webSearchStatus(health);
      els.webStatus.dataset.state = health.degraded ? "warn" : "good";
      els.webSearch.querySelector('option[value="on"]').disabled = false;
      syncWebUI();
      syncModeUI();
      updateSendState();
      return;
    }
    if (res.ok && health.tavily_configured === false && health.searxng_available === false) {
      els.webStatus.textContent = "Web search is currently unavailable.";
      els.webStatus.dataset.state = "bad";
      els.webSearch.querySelector('option[value="on"]').disabled = true;
      researchSupported = false;
      syncWebUI();
      updateSendState();
      return;
    }
    throw new Error(json.error || "Web-search API is not available yet.");
  } catch (error) {
    webSearchSupported = false;
    researchSupported = false;
    webFetchModes = { direct: true, tor: false, proxy: false };
    els.webSearch.querySelector('option[value="on"]').disabled = true;
    els.webStatus.textContent = "Web search is currently unavailable.";
    els.webStatus.dataset.state = "bad";
    syncWebUI();
    syncModeUI();
    updateSendState();
  }
}

async function sendMessage(content, route = routeRequest(), resumeIndex = null) {
  if (activeChat || isImageGenerationRunning()) return;
  const resumeId = resumeIndex === null ? null : pendingReplyId(messages[resumeIndex]);
  if (resumeIndex !== null && !resumeId) return;
  if (!resumeId) {
    if (!chatReady) {
      setStatus("Token Gen API model discovery is unavailable", "bad");
      return;
    }
    if (route.research && !researchSupported) {
      setStatus("Research is currently unavailable", "bad");
      return;
    }
    if (route.web && !webSearchSupported) {
      setStatus("This question needs current web context, but web search is unavailable", "bad");
      return;
    }
    if (chatIncludesVisionImages() && !visionSupported) {
      setStatus("The active local model is not running with image understanding", "bad");
      return;
    }
  }
  const mayCreateArtifacts = Boolean(resumeId) || route.mode === "auto" || route.agent;
  let recoverable = Boolean(resumeId);
  const requestId = resumeId || createChatRequestId();
  const sendViewAction = captureHistoryViewAction(historyState);
  const streamAbortController = new AbortController();
  const turn = { controller: streamAbortController, requestId: null, stopping: false };
  activeChat = turn;
  const sendViewIsCurrent = () => activeChat === turn
    && historyViewActionIsCurrent(historyState, sendViewAction);
  let assistantIndex = resumeIndex;
  let telemetryStage = "payload";
  let telemetryHttpStatus = null;
  let telemetryStreamStarted = false;
  let submit = null;
  let saveAfterStream = !resumeId;

  try {
    if (resumeId) {
      updateSendState();
      updateAssistantMessage(assistantIndex, messages[assistantIndex].content, {
        awaitingReply: true, retryReply: null,
      });
    } else {
      updateSendState();
      let visionImages = [];
      const projectScope = route.project
        ? captureLoadedProjectScope(projectState, historyState.viewGeneration)
        : null;
      if (route.project && !projectScope) route = { ...route, project: false };
      const projectScopeIsValid = () => !route.project
        || projectScopeIsCurrent(projectState, historyState.viewGeneration, projectScope);
      await chatDiscovery;
      if (!sendViewIsCurrent()) return;
      recoverable = chatResumeSupported && !isLoopbackHost();
      if (attachedVisionImages.length) {
        setStatus("Preparing images locally...", "busy");
        const preparedVision = await awaitCurrentSendStep(
          sendViewIsCurrent,
          () => prepareVisionImagesForSend(attachedVisionImages),
          { controller: streamAbortController },
        );
        if (!preparedVision.current) return;
        visionImages = preparedVision.value;
      }
      if (!sendViewIsCurrent()) return;
      if (!projectScopeIsValid()) {
        setStatus(PROJECT_SCOPE_RETRY_MESSAGE, "bad");
        return;
      }
      messages.push(createMessage("user", content, { visionImages }));
      clearAttachedVisionImages({ release: false });
      renderMessages(true);
      if (!mayCreateArtifacts && !recoverable) scheduleConversationSave(0);
      els.send.disabled = true;
      els.input.disabled = true;
      setStatus(
        route.mode === "auto"
          ? "Choosing how to answer..."
          : route.agent
          ? "Agent is planning and choosing tools..."
          : route.research
          ? "Checking sources..."
          : route.web
            ? "Gathering web context..."
            : route.project
              ? `Searching ${projectScope.project.name}...`
              : "Generating response...",
        "busy",
      );

      let chatUserId;
      if (!mayCreateArtifacts && !recoverable) {
        telemetryStage = "identity";
        const userIdentity = await awaitCurrentSendStep(
          sendViewIsCurrent,
          () => getChatUserId(),
          { controller: streamAbortController },
        );
        if (!userIdentity.current) return;
        chatUserId = userIdentity.value;
      }
      if (!projectScopeIsValid()) throw new Error(PROJECT_SCOPE_RETRY_MESSAGE);
      telemetryStage = route.project ? "project_context" : "payload";
      const preparedProjectStep = route.project
        ? await awaitCurrentSendStep(
            sendViewIsCurrent,
            () => prepareCurrentProjectScope(projectState, historyState.viewGeneration, projectScope, async () => {
              setStatus(`Searching ${projectScope.project.name}...`, "busy");
              return retrieveActiveProjectContext(content, projectScope);
            }),
            { controller: streamAbortController },
          )
        : { current: true, value: null };
      if (!preparedProjectStep.current) return;
      const preparedProject = route.project ? preparedProjectStep.value : { current: true, value: null };
      const projectContext = preparedProject.value;
      if (route.project && (!preparedProject.current || !projectContext || !projectScopeIsValid())) {
        throw new Error(PROJECT_SCOPE_RETRY_MESSAGE);
      }
      if (route.research) {
        setStatus("Checking sources...", "busy");
      } else if (route.web) {
        setStatus("Gathering web context...", "busy");
      }
      const preparedPayload = await awaitCurrentSendStep(
        sendViewIsCurrent,
        () => buildPayload(chatUserId, projectContext, route, projectScope),
        { controller: streamAbortController },
      );
      if (!preparedPayload.current) return;
      const payload = preparedPayload.value;
      if (!projectScopeIsValid()) throw new Error(PROJECT_SCOPE_RETRY_MESSAGE);
      assistantIndex = appendAssistantMessage("", {
        awaitingReply: true,
        ...(recoverable ? { id: `reply-${requestId}` } : {}),
        projectContext: projectContext?.metadata,
      });
      const retention = historyState.available ? historyState.currentRetention : "none";
      let conversationId;
      if (mayCreateArtifacts) payload.artifact_context = { retention };
      if ((mayCreateArtifacts || recoverable) && retention !== "none") {
        clearTimeout(historyState.saveTimer);
        historyState.saveTimer = null;
        // A slow history store must not strand a healthy chat. Do not
        // repeat an uncertain write if its acknowledgement never arrives.
        const saveDeadline = AbortSignal.timeout(8_000);
        await waitForConversationSave(saveDeadline);
        if (!sendViewIsCurrent()) return;
        const saved = await saveConversation(sendViewAction, saveDeadline);
        if (!sendViewIsCurrent()) return;
        if (saved && recoverable && chatHistoryCompletion && historyState.currentRetention !== "none") {
          conversationId = savedReplyTarget(saved, historyState.currentId, messages[assistantIndex - 1], requestId);
        }
        if (saved && mayCreateArtifacts) {
          payload.artifact_context.conversation_id = historyState.currentId;
          payload.artifact_context.message_id = messages[assistantIndex].id;
        }
      }
      if (!projectScopeIsValid()) throw new Error(PROJECT_SCOPE_RETRY_MESSAGE);
      telemetryStage = "request";
      submit = async signal => {
        const response = await awaitCurrentSendStep(
          sendViewIsCurrent,
          () => requestChatStream(payload, chatUserId, isLoopbackHost(), fetch, signal, requestId, recoverable, conversationId),
          { controller: streamAbortController },
        );
        return response.current ? response.value : null;
      };
    }
    if (recoverable) {
      turn.requestId = requestId;
      turn.assistantIndex = assistantIndex;
      updateSendState();
    }
    await deliverChatReply({
      requestId: recoverable ? requestId : null,
      submit, signal: streamAbortController.signal,
      onReconnect: () => setStatus("Checking for the original reply…", "busy"),
      consume: consumeStream,
    });
  } catch (error) {
    if (sendViewIsCurrent()) {
      const partial = messages[assistantIndex];
      if (resumeId && partial) {
        // Reading an expired, missing or failed replay must never delete its
        // saved placeholder or trigger a replacement generation.
        const id = historyState.currentId;
        if (id && historyState.available && historyState.currentRetention !== "none") {
          try {
            const latest = await readHistory(`/${encodeURIComponent(id)}`);
            if (!sendViewIsCurrent()) return;
            if (useSavedReply(checkConversation(latest.json.conversation, id), latest.etag, partial.id)) return;
          } catch {
            if (!sendViewIsCurrent()) return;
          }
        }
        rememberPendingChat(null);
        const notice = error instanceof UnconfirmedReply ? error.message
          : `No reply is available in this saved chat. ${error.message}`;
        updateAssistantMessage(assistantIndex, partial.content, {
          awaitingReply: false, excludeFromContext: true, retryReply: notice,
        });
        setStatus(notice, "neutral");
        return;
      }
      if (partial && error instanceof UnconfirmedReply) {
        updateAssistantMessage(assistantIndex, partial.content, {
          awaitingReply: false, excludeFromContext: true, retryReply: error.message,
        });
        setStatus(error.message, "bad");
        return;
      }
      const accepted = partial?.agentActivity?.artifacts || [];
      const failure = createMessage("assistant", `Request failed: ${error.message}`, {
        ...(partial ? {id: partial.id, createdAt: partial.createdAt} : {}),
        excludeFromContext: true,
        excludeFromHistory: !accepted.length,
        isError: true,
        ...(assistantIndex !== null && messages[assistantIndex]?.agentActivity
          ? { agentActivity: messages[assistantIndex]?.agentActivity }
          : {}),
      });
      if (assistantIndex !== null) messages[assistantIndex] = failure;
      else messages.push(failure);
      for (const artifact of accepted) void refreshMediaResult(failure.id, artifact);
      setStatus(`Chat request failed: ${error.message}`, "bad");
      void reportChatClientError(buildChatClientErrorEvent({
        error,
        requestId,
        stage: telemetryStage,
        httpStatus: telemetryHttpStatus,
        streamStarted: telemetryStreamStarted,
        chatMode: route.project
          ? "project"
          : route.research
            ? "research"
            : route.web
              ? "web"
              : route.vision
                ? "vision"
                : "chat",
      }));
    }
  } finally {
    if (sendViewIsCurrent()) {
      activeChat = null;
      updateSendState();
      els.input.disabled = !chatReady;
      if (!resumeId && !document.hidden) els.input.focus();
      renderMessages(false);
      if (saveAfterStream && !messages[assistantIndex]?.retryReply) scheduleConversationSave(0);
    }
  }

  async function consumeStream(res, replay, progress) {
    if (!sendViewIsCurrent()) return;
    telemetryHttpStatus = res.status;
    telemetryStage = "response";
    if (!res.ok || !res.body) {
      const errorResponse = await awaitCurrentSendStep(
        sendViewIsCurrent,
        () => res.text(),
        { controller: streamAbortController },
      );
      if (!errorResponse.current) return;
      const text = errorResponse.value;
      let errorPayload = text;
      try {
        const parsed = JSON.parse(text);
        errorPayload = parsed?.error || parsed;
      } catch {
        // A plain-text gateway error remains a useful message.
      }
      throw new Error(apiErrorMessage(errorPayload, "Chat stream request failed"));
    }

    let assistantText = "";
    let reasoningSeen = false;
    let assistantReasoningContent = "";
    let agentActivity = mergeAgentActivity();
    let buffer = "";
    const decoder = new TextDecoder();
    const reader = res.body.getReader();
    telemetryStage = "stream";
    telemetryStreamStarted = true;

    let complete = false;
    while (!complete) {
      const readResult = await awaitCurrentSendStep(
        sendViewIsCurrent,
        () => reader.read(),
        { reader, controller: streamAbortController },
      );
      if (!readResult.current) return;
      const { value, done } = readResult.value;
      if (done) break;
      progress();
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() || "";

      for (const event of events) {
        const dataLines = event
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim());
        if (!dataLines.length) continue;
        const data = dataLines.join("\n");
        if (data === "[DONE]") {
          complete = true;
          break;
        }
        let chunk;
        try {
          chunk = JSON.parse(data);
        } catch {
          throw new Error("Token Gen returned an invalid stream event.");
        }
        if ((chunk.type === "error" || /^event:\s*error\s*$/m.test(event)) && !chunk.error) {
          throw new Error(apiErrorMessage(chunk, "The chat request failed."));
        }
        const hasAgentActivity = mayCreateArtifacts && (
          chunk.type === "agent_step"
          || chunk.type === "tool_result"
          || Array.isArray(chunk.agent_trace)
          || Array.isArray(chunk.agent_artifacts)
          || Array.isArray(chunk.citations)
        );
        if (hasAgentActivity) {
          agentActivity = mergeAgentActivity(agentActivity, chunk);
          messages[assistantIndex].agentActivity = agentActivity;
          renderMessages(false);
          if (chunk.type === "agent_step") {
            setStatus(`Agent model step ${chunk.step || agentActivity.steps.length}...`, "busy");
            continue;
          }
          if (chunk.type === "tool_result") {
            const toolLabel = String(chunk.tool || "tool").replaceAll("_", " ");
            setStatus(`${toolLabel} ${chunk.status || "complete"}; continuing agent work...`, "busy");
            continue;
          }
        }
        if (chunk.error) throw new Error(apiErrorMessage(chunk.error));
        if (chunk.type === "progress") {
          const workflowStatus = {
            web_lookup: "Looking up sources...",
            research: "Researching your question...",
            agent: "Preparing tools...",
            media: "Preparing your media...",
            compound_media: "Preparing your media workflow...",
            chat: "Preparing your answer...",
          };
          setStatus(chunk.message || workflowStatus[chunk.routing?.workflow] || "Token Gen is working...", "busy");
          continue;
        }
        if (chunk.type === "response_replacement") {
          assistantText = String(chunk.content || "");
          assistantReasoningContent = typeof chunk.reasoning_content === "string" ? chunk.reasoning_content : "";
          if (!assistantText.trim()) throw new Error("Token Gen could not repair the incomplete response.");
          updateAssistantMessage(assistantIndex, assistantText);
          setStatus("A malformed model response was repaired locally.", "busy");
          continue;
        }
        const webContext = chunk.web_context || chunk.webContext || (chunk.type === "web_context" ? chunk.data : null);
        if (webContext) {
          attachWebContext(assistantIndex, webContext);
          setStatus("Writing the answer...", "busy");
          continue;
        }
        const delta = chunk.choices?.[0]?.delta || {};
        const reasoning = delta.reasoning_content || delta.reasoning;
        if (typeof reasoning === "string" && reasoning) {
          reasoningSeen = true;
          assistantReasoningContent += reasoning;
          setStatus("Thinking through the answer...", "busy");
        }
        const token = typeof delta.content === "string" ? delta.content : "";
        if (token) {
          assistantText += token;
          if (!replay && assistantText.trim()) updateAssistantMessage(assistantIndex, assistantText);
        }
      }
    }

    if (!complete && recoverable) return false;
    if (!assistantText.trim() && !agentActivity.artifacts.length) {
      throw new Error(reasoningSeen
        ? "The model reasoned but did not return a usable final answer."
        : "The model returned an empty response.");
    }
    if (!sendViewIsCurrent()) return;
    telemetryStage = "finalize";
    saveAfterStream = true;
    updateAssistantMessage(assistantIndex, assistantText, {
      completingReply: recoverable,
      awaitingReply: false,
      excludeFromContext: false,
      retryReply: null,
      reasoningContent: assistantReasoningContent,
      ...(messages[assistantIndex].agentActivity ? { agentActivity } : {}),
    });
    setStatus(`Response complete at ${new Date().toLocaleTimeString("en-AU")}`, "good");
    for (const artifact of agentActivity.artifacts) {
      void refreshMediaResult(messages[assistantIndex].id, artifact);
    }
    return true;
  }
}

function imageSettings() {
  const dimensions = imageDimensions();
  const samples = Math.round(clampNumber(els.imageSamples.value, 1, 1, 4));
  const qualityKey = Object.hasOwn(IMAGE_QUALITY_SETTINGS, els.imageQuality.value) ? els.imageQuality.value : "ultra";
  const quality = IMAGE_QUALITY_SETTINGS[qualityKey];
  const contentFilterKey = Object.hasOwn(IMAGE_CONTENT_FILTER_PROMPTS, els.imageContentFilter.value)
    ? els.imageContentFilter.value : "none";
  const creativity = IMAGE_CREATIVITY_SETTINGS[els.imageCreativity.value] || IMAGE_CREATIVITY_SETTINGS["0.50"];
  const preservation = IMAGE_EDIT_PRESERVATION_SETTINGS[els.imageEditPreservation.value] || IMAGE_EDIT_PRESERVATION_SETTINGS.strict;
  const editStrength = clampNumber(els.imageEditStrength.value, preservation.strength, 0.05, 0.8);
  const upscaleScale = Math.round(clampNumber(els.imageUpscaleScale.value, 2, 1, 4));
  return {
    ...dimensions,
    sourceAspect: ["edit", "restyle", "style"].includes(els.imageSourceMode.value),
    samples,
    qualityKey,
    qualityLabel: quality.label,
    qualityPrompt: quality.prompt,
    styleKey: els.imageStyle.value,
    styleLabel: IMAGE_STYLE_LABELS[els.imageStyle.value] || "No style",
    creativityKey: els.imageCreativity.value,
    creativity: creativity.value,
    creativityLabel: creativity.label,
    creativityPrompt: creativity.prompt,
    orientationLabel: IMAGE_ORIENTATION_LABELS[els.imageOrientation.value] || "Square",
    contentFilterKey,
    contentRating: contentFilterKey === "none" ? undefined : contentFilterKey,
    contentFilterLabel: IMAGE_CONTENT_FILTER_LABELS[contentFilterKey],
    preservationKey: els.imageEditPreservation.value,
    preservation: preservation.value,
    preservationLabel: preservation.label,
    preservationPrompt: preservation.prompt,
    editStrength,
    upscaleScale,
    upscaleMethod: els.imageUpscaleMethod.value || "lanczos",
    samplerName: els.imageSampler.value || undefined,
    scheduler: els.imageScheduler.value || undefined,
  };
}

function imageSummary(settings) {
  if (isH3ImageModel()) {
    const size = settings.sourceAspect ? "Source aspect" : settings.width + " × " + settings.height;
    return "MiniMax H3-Image / " + size + " / " + settings.qualityLabel;
  }
  if (settings.sourceAspect) return `Source aspect / ${settings.qualityLabel} native quality / ${settings.creativityLabel}`;
  return `${settings.width} x ${settings.height} / ${settings.qualityLabel} / ${settings.orientationLabel} / ${settings.creativityLabel}`;
}

function syncImageSizeControls() {
  const sourceAspect = ["edit", "restyle", "style"].includes(els.imageSourceMode.value);
  const factorUpscale = els.imageSourceMode.value === "upscale" && Number(els.imageUpscaleScale.value) !== 1;
  els.imageSize.disabled = sourceAspect || factorUpscale;
  els.imageOrientation.disabled = sourceAspect || factorUpscale;
  if (els.imageSizingHint) {
    els.imageSizingHint.hidden = !(sourceAspect || factorUpscale);
    els.imageSizingHint.textContent = factorUpscale
      ? "Upscale keeps the source aspect ratio. Choose Fit selected size to set Size and Shape."
      : (isH3ImageModel() || isFlux3ImageModel()) && activeImageMask ? "Masked edits return the original source size and preserve pixels outside the mask." : "Edits keep the source aspect ratio and use the selected native quality.";
  }
}

function imageNegativePrompt(extra = []) {
  return [
    "text",
    "letters",
    "words",
    "numbers",
    "typography",
    "prompt text",
    "instruction text",
    "requirement text",
    "requirements",
    "rendered prompt",
    "visible writing",
    "annotations",
    "watermark",
    "signature",
    "caption",
    "subtitles",
    "signage",
    "browser chrome",
    "web page",
    "screenshot",
    "user interface",
    "settings panel",
    "control panel",
    "labels",
    "blank white rectangle",
    "white box",
    "border",
    "frame",
    "matte",
    "blurry",
    "distorted hands",
    "low quality",
    ...extra,
  ].join(", ");
}

function imageRequestForModel(payload) {
  if (!isFlux3ImageModel() && !isH3ImageModel()) return payload;
  const result = { ...payload, prompt_upsampling: !isH3ImageModel() };
  if (isH3ImageModel()) result.model = "minimax-h3-image";
  for (const key of ["negative_prompt", "creativity", "content_rating", "strength", "denoise", "preservation", "sampler_name", "scheduler"]) delete result[key];
  if (result.mask_base64) result.preserve_unmasked = true;
  return result;
}

function buildImagePayload(prompt, settings, sampleIndex) {
  return imageRequestForModel({
    prompt: buildStyledImagePrompt(prompt, "new", settings),
    negative_prompt: imageNegativePrompt(),
    width: settings.width,
    height: settings.height,
    quality: settings.qualityKey,
    creativity: settings.creativity,
    content_rating: settings.contentRating,
    sampler_name: settings.samplerName,
    scheduler: settings.scheduler,
    seed: Date.now() + sampleIndex,
    n: 1,
    filename_prefix: "token_gen_chat",
  });
}

async function verifyImagePrompt(payload, original) {
  if (payload.prompt !== original) throw new Error("Your image prompt changed before submission. Please reload Chat.");
  const encoded = new TextEncoder().encode(original);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  payload.prompt_sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function submitImageGeneration(prompt, settings, sampleIndex, signal) {
  throwIfImageStopped(signal);
  const payload = buildImagePayload(prompt, settings, sampleIndex);
  if (payload.model === "minimax-h3-image") await verifyImagePrompt(payload, prompt);
  throwIfImageStopped(signal);
  const job = await createBackgroundJob("generation", payload, prompt, sampleIndex, settings.samples, signal);
  if (job) return { jobId: job.id, promptId: job.prompt_id, managed: true };
  const res = await apiFetch(`${API_BASE}/api/image/generations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false || !json.prompt_id) {
    throw new Error(json.error || json.message || `Image generation failed: HTTP ${res.status}`);
  }
  return { promptId: json.prompt_id, managed: false };
}

async function buildImageEditPayload(prompt, settings, sampleIndex, source, sourceMode) {
  if (!source) throw new Error("Select or upload a source image first.");
  const preparedSource = await prepareImageSourceForEdit(source);
  const payload = {
    prompt: buildStyledImagePrompt(prompt, sourceMode, settings),
    negative_prompt: imageNegativePrompt([
      "unrequested clothing changes",
      "unrequested pose changes",
      "changed identity",
      "changed facial features",
      "changed hand positions",
      "changed relationship between people",
      "unrequested background redesign",
    ]),
    strength: settings.editStrength,
    denoise: settings.editStrength,
    quality: settings.qualityKey,
    creativity: settings.creativity,
    content_rating: settings.contentRating,
    preservation: settings.preservation,
    sampler_name: settings.samplerName,
    scheduler: settings.scheduler,
    seed: Date.now() + sampleIndex,
    filename_prefix: "token_gen_chat_edit",
  };
  payload.image_base64 = preparedSource.image_base64;
  payload.source_filename_prefix = preparedSource.name || "token-gen-source";
  if (sourceMode === "edit" && activeImageMask) {
    const preparedMask = await prepareImageSourceForEdit(activeImageMask);
    payload.mask_base64 = preparedMask.image_base64;
  }
  if (isFlux3ImageModel() || isH3ImageModel()) {
    const grid = isH3ImageModel() ? 32 : 16;
    const sourceImage = await loadImageElement(preparedSource.image_base64);
    const longEdge = Number(imageModelCatalog.controls?.quality_presets?.[settings.qualityKey]?.size || 4096);
    const scale = longEdge / Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight);
    payload.width = Math.max(256, Math.round(sourceImage.naturalWidth * scale / grid) * grid);
    payload.height = Math.max(256, Math.round(sourceImage.naturalHeight * scale / grid) * grid);
  }
  return imageRequestForModel(payload);
}

async function buildImageUpscalePayload(settings, sampleIndex, source) {
  if (!source) throw new Error("Upload an image or choose Iterate on a generated image first.");
  const dataUrl = await sourceImageDataUrl(source);
  const payload = {
    image_base64: dataUrl,
    scale: settings.upscaleScale,
    method: settings.upscaleMethod,
    filename_prefix: `token_gen_chat_upscale_${sampleIndex + 1}`,
  };
  if (settings.upscaleScale === 1) {
    payload.width = settings.width;
    payload.height = settings.height;
  }
  return payload;
}

async function downloadImage(url, filename) {
  const absoluteUrl = absoluteImageUrl(url);
  const safeName = filename || "token-gen-image.png";
  if (!absoluteUrl) throw new Error("Image URL is unavailable.");
  const response = await apiFetch(nativeMediaUrl(absoluteUrl), { cache: "no-store" });
  if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = safeName;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
  }
}

function imageStoppedError() {
  const error = new Error("Image generation stopped.");
  error.name = "AbortError";
  return error;
}

function throwIfImageStopped(signal) {
  if (signal?.aborted) throw imageStoppedError();
}

function waitForImagePoll(signal, delay = IMAGE_POLL_INTERVAL_MS) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(imageStoppedError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timeout);
      reject(imageStoppedError());
    };
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, delay);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function submitImageEdit(prompt, settings, sampleIndex, source, sourceMode, signal) {
  const payload = await buildImageEditPayload(prompt, settings, sampleIndex, source, sourceMode);
  throwIfImageStopped(signal);
  if (payload.model === "minimax-h3-image") await verifyImagePrompt(payload, prompt);
  throwIfImageStopped(signal);
  const job = await createBackgroundJob("edit", payload, prompt, sampleIndex, settings.samples, signal);
  if (job) return { jobId: job.id, promptId: job.prompt_id, managed: true };
  const res = await apiFetch(`${API_BASE}/api/image/edits`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false || !json.prompt_id) {
    throw new Error(json.error || json.message || `Image edit failed: HTTP ${res.status}`);
  }
  return { promptId: json.prompt_id, managed: false };
}

async function submitImageUpscale(prompt, settings, sampleIndex, source, signal) {
  const payload = await buildImageUpscalePayload(settings, sampleIndex, source);
  throwIfImageStopped(signal);
  const job = await createBackgroundJob("upscale", payload, prompt, sampleIndex, settings.samples, signal);
  if (job) return { jobId: job.id, promptId: job.prompt_id, managed: true };
  const res = await apiFetch(`${API_BASE}/api/image/upscale`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false || !json.prompt_id) {
    throw new Error(json.error || json.message || `Image upscale failed: HTTP ${res.status}`);
  }
  return { promptId: json.prompt_id, managed: false };
}

function historyExecutionError(json) {
  const records = json?.data && typeof json.data === "object" ? Object.values(json.data) : [];
  for (const record of records) {
    const status = record?.status || {};
    const statusString = status.status_str || record?.status_str || "";
    const messages = Array.isArray(status.messages) ? status.messages : [];
    const executionError = messages
      .map((entry) => Array.isArray(entry) ? entry[1] : null)
      .find((entry) => entry?.exception_message || entry?.exception_type);
    if (statusString === "error" || executionError) {
      const type = executionError?.exception_type ? `${executionError.exception_type}: ` : "";
      return `${type}${executionError?.exception_message || "Image generation failed in ComfyUI."}`.trim();
    }
  }
  return "";
}

async function readImageStatus(handle, signal) {
  if (handle.jobId) {
    const { json } = await jobRequest(`/${encodeURIComponent(handle.jobId)}`, { signal });
    if (json.job?.id !== handle.jobId) throw new SyntaxError("Invalid job status response.");
    return json.job;
  }
  const id = handle.promptId || handle;
  const res = await apiFetch(`${API_BASE}/api/image/history/${encodeURIComponent(id)}`, {
    cache: "no-store", signal,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || body?.ok === false) {
    const message = typeof body?.error === "string" ? body.error : body?.error?.message;
    const error = new Error(message || body?.message || `Image history failed: HTTP ${res.status}`);
    error.status = res.status;
    // The gateway can return 502 with a synthetic "failed" status when
    // it could not read the provider. A real terminal result arrives on 200.
    if (res.ok) error.job = body;
    throw error;
  }
  if (!body || (!body.status && !body.data && !Array.isArray(body.outputs))) {
    throw new SyntaxError("Invalid image status response.");
  }
  return body;
}

function imageJobFailed(job) {
  return ["failed", "error", "cancelled", "canceled", "expired"].includes(job?.status);
}

async function pollImageGeneration(handle, signal) {
  let failures = 0;
  while (true) {
    await waitForImagePoll(signal, Math.min(15_000, IMAGE_POLL_INTERVAL_MS * 2 ** Math.min(failures, 4)));
    throwIfImageStopped(signal);
    // A suspended phone connection may never finish a read. Only GETs are retried.
    const read = new AbortController();
    const abort = () => read.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, 30_000);
    let job;
    try {
      job = await readImageStatus(handle, read.signal);
    } catch (error) {
      throwIfImageStopped(signal);
      const transient = [0, 408, 425, 429].includes(error.status) || error.status >= 500 ||
        ["AbortError", "TypeError", "SyntaxError"].includes(error.name);
      if (imageJobFailed(error.job) || !transient) throw error;
      failures += 1;
      continue;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
    throwIfImageStopped(signal);
    failures = 0;
    if (handle.jobId) upsertBackgroundJob(job);
    const failure = historyExecutionError(job);
    if (failure || imageJobFailed(job)) {
      throw new Error(failure || job.error?.message || (typeof job.error === "string" && job.error) || "Image generation failed.");
    }
    if (Array.isArray(job.outputs) && job.outputs.length && (!handle.jobId || job.status === "completed")) return job.outputs;
  }
}

// Keep only accepted IDs in this tab, keyed by the saved assistant message.
// An unsaved chat or a browser that blocks storage can still poll in memory.
const PENDING_IMAGES_KEY = "tg.pendingImages.v1";

function pendingImageDeliveries() {
  try {
    const items = JSON.parse(sessionStorage.getItem(PENDING_IMAGES_KEY) || "[]");
    const current = items.filter(item => item.expires > Date.now() && Array.isArray(item.handles));
    if (items.length !== current.length) storePendingImages(current);
    return current;
  } catch {
    return [];
  }
}

function storePendingImages(items) {
  try {
    if (items.length) sessionStorage.setItem(PENDING_IMAGES_KEY, JSON.stringify(items.slice(-12)));
    else sessionStorage.removeItem(PENDING_IMAGES_KEY);
  } catch { /* Browser storage is optional. */ }
}

function rememberImageHandles(id, handles) {
  if (!historyState.available || historyState.currentRetention === "none") return;
  const items = pendingImageDeliveries().filter(item => item.id !== id);
  items.push({
    id, expires: Date.now() + 60 * 60 * 1000,
    handles: handles.map(handle => handle.jobId ? { jobId: handle.jobId } : { promptId: handle.promptId }),
  });
  storePendingImages(items);
}

function forgetImageHandles(id) {
  storePendingImages(pendingImageDeliveries().filter(item => item.id !== id));
}

async function displayImageSamples(prompt, assistantIndex, handles, signal, details = {}) {
  const outputs = [];
  for (const [index, handle] of handles.entries()) {
    throwIfImageStopped(signal);
    const progress = `Rendering image ${index + 1} of ${handles.length}...`;
    setStatus(progress, "busy");
    updateAssistantImageMessage(assistantIndex, { imageProgress: progress });
    const results = await pollImageGeneration(handle, signal);
    throwIfImageStopped(signal);
    for (const output of results) {
      outputs.push({
        ...output, ...outputImageReference(output), ...details,
        prompt, alt: prompt, url: absoluteImageUrl(output.url),
      });
    }
    const complete = index + 1 === handles.length;
    updateAssistantImageMessage(assistantIndex, {
      imageOutputs: [...outputs],
      imageProgress: "",
      content: complete ? "Image generation complete." : "Choose any completed sample, or wait for the rest.",
    });
  }
}

async function queueImageSamples(prompt, assistantIndex, signal, settings, submit, details) {
  const id = messages[assistantIndex].id;
  const handles = [];
  let submissionFailure;
  for (let index = 0; index < settings.samples; index += 1) {
    throwIfImageStopped(signal);
    updateAssistantImageMessage(assistantIndex, {
      imageProgress: `Queueing sample ${index + 1} of ${settings.samples}...`,
    });
    try {
      handles.push(await submit(index));
    } catch (error) {
      if (!handles.length || signal.aborted) throw error;
      submissionFailure = error;
      break;
    }
    throwIfImageStopped(signal);
    rememberImageHandles(id, handles);
  }
  await displayImageSamples(prompt, assistantIndex, handles, signal, details);
  if (submissionFailure) throw submissionFailure;
}

async function generateImageSamplesSequentially(prompt, assistantIndex, signal) {
  const settings = imageSettings();
  await queueImageSamples(prompt, assistantIndex, signal, settings,
    index => submitImageGeneration(prompt, settings, index, signal),
    { quality: settings.qualityLabel, size: imageSummary(settings) });
}

async function generateImageEditSamplesSequentially(prompt, assistantIndex, sourceMode, signal) {
  const settings = imageSettings();
  const source = activeImageSource;
  await queueImageSamples(prompt, assistantIndex, signal, settings,
    index => submitImageEdit(prompt, settings, index, source, sourceMode, signal),
    { quality: settings.qualityLabel, size: imageSummary(settings) });
}

async function generateImageUpscaleSamplesSequentially(prompt, assistantIndex, signal) {
  const settings = imageSettings();
  const source = activeImageSource;
  const size = settings.upscaleScale === 1
    ? `${settings.width} x ${settings.height} / Fit selected size / ${settings.upscaleMethod}`
    : `${settings.upscaleScale}x / Source aspect / ${settings.upscaleMethod}`;
  await queueImageSamples(prompt, assistantIndex, signal, settings,
    index => submitImageUpscale(prompt, settings, index, source, signal),
    { quality: "Deterministic enhance", size });
}

function detachImageDelivery() {
  if (!activeImageAbortController) return;
  activeImageAbortController.abort();
  activeImageAbortController = null;
  els.input.disabled = false;
}

async function watchImageDelivery(assistantIndex, run) {
  const id = messages[assistantIndex].id;
  const controller = new AbortController();
  activeImageAbortController = controller;
  updateSendState();
  els.input.disabled = true;
  try {
    await run(controller.signal);
    if (activeImageAbortController !== controller) return;
    setStatus(`Image generation complete at ${new Date().toLocaleTimeString("en-AU")}`, "good");
  } catch (error) {
    if (activeImageAbortController !== controller) return;
    const stopped = controller.signal.aborted;
    updateAssistantImageMessage(assistantIndex, {
      content: stopped
        ? jobState.available
          ? "Stopped watching. Submitted images continue in Background jobs."
          : "Image generation stopped."
        : `Image request failed: ${error.message}`,
      imageProgress: "",
    });
    setStatus(stopped ? "Image generation stopped" : "Image request failed", stopped ? "good" : "bad");
  } finally {
    // Switching chats detaches this watcher, leaving its accepted IDs for reopen.
    if (activeImageAbortController === controller) {
      forgetImageHandles(id);
      activeImageAbortController = null;
      els.input.disabled = false;
      updateSendState();
      els.input.focus();
      renderMessages(false);
      scheduleConversationSave(0);
    }
  }
}

async function resumeImageDelivery() {
  if (!historyState.available || historyState.currentRetention === "none" || activeImageAbortController) return;
  const pending = pendingImageDeliveries();
  for (const [index, message] of messages.entries()) {
    if (message.role !== "assistant") continue;
    const item = pending.find(entry => entry.id === message.id);
    if (!item?.handles.length) continue;
    const prompt = messages[index - 1]?.role === "user" ? messages[index - 1].content : "";
    await watchImageDelivery(index, signal => displayImageSamples(prompt, index, item.handles, signal));
    return;
  }
}

async function sendImageMessage(content, sourceVisionImages = []) {
  if (activeImageAbortController) return;
  if (!imageGenerationSupported) await loadImageCapability();
  if (!imageGenerationSupported || activeImageAbortController) {
    if (!imageGenerationSupported) setStatus("Image generation is unavailable", "bad");
    return;
  }
  // Send the original directly to the image service. No separate history upload is needed.
  messages.push(createMessage("user", content, { visionImages: sourceVisionImages }));
  const assistantIndex = appendAssistantMessage("", {
    imagePrompt: content, imageOutputs: [], imageProgress: "Preparing image generation...",
  });
  const sourceMode = els.imageSourceMode.value;
  scheduleConversationSave(0);
  await watchImageDelivery(assistantIndex, async signal => {
    if (sourceMode === "upscale") {
      await generateImageUpscaleSamplesSequentially(content, assistantIndex, signal);
    } else if (["edit", "restyle", "style"].includes(sourceMode)) {
      await generateImageEditSamplesSequentially(content, assistantIndex, sourceMode, signal);
    } else {
      await generateImageSamplesSequentially(content, assistantIndex, signal);
    }
  });
}

function autosizeInput() {
  els.input.style.height = "auto";
  els.input.style.height = `${Math.min(180, els.input.scrollHeight)}px`;
}

function syncImageEditStrengthValue() {
  if (!els.imageEditStrengthValue) return;
  const value = clampNumber(els.imageEditStrength.value, 0.25, 0.05, 0.8).toFixed(2);
  els.imageEditStrengthValue.value = value;
  els.imageEditStrengthValue.textContent = value;
}

function applyRestyleDefaults() {
  els.imageEditPreservation.value = "flexible";
  els.imageEditStrength.value = "0.65";
  if (els.imageCreativity.value === "0.25") els.imageCreativity.value = "0.50";
  syncImageEditStrengthValue();
}

// Only an explicit Stop cancels server work. Navigation detaches the reader.
async function stopChatReply(turn) {
  if (!turn.requestId || turn.stopping) return;
  turn.stopping = true;
  updateSendState();
  try {
    const res = await apiFetch(JOBS_API_PATH + "/chat/" + encodeURIComponent(turn.requestId), {
      method: "DELETE", credentials: "include", signal: AbortSignal.timeout(15000),
    });
    if (activeChat !== turn) return;
    if (res.status === 409) {
      setStatus("Reply already finished. Waiting for delivery…", "busy");
      return;
    }
    if (res.status !== 204 && res.status !== 410) throw new Error();
    turn.controller.abort();
    updateAssistantMessage(turn.assistantIndex, "Reply stopped.", {
      awaitingReply: false, excludeFromContext: true, excludeFromHistory: true,
    });
    setStatus("Reply stopped", "neutral");
  } catch {
    if (activeChat === turn) setStatus("Couldn’t confirm Stop. Still checking for the reply…", "busy");
  } finally {
    if (activeChat === turn) {
      turn.stopping = false;
      updateSendState();
    }
  }
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (activeChat) {
    if (event.submitter === els.send) void stopChatReply(activeChat);
    return;
  }
  if (activeImageAbortController) {
    activeImageAbortController.abort();
    els.send.disabled = true;
    setStatus("Stopping image generation...", "busy");
    return;
  }
  const original = els.input.value;
  const content = getMode() === "image" ? original : original.trim();
  if (!content.trim() || els.send.disabled) return;
  if (getMode() === "auto" && activeImageSource && !attachedVisionImages.length) {
    const source = activeImageSource;
    attachedVisionImages = [{
      id: createChatRequestId(),
      kind: "generated",
      name: source.name || "Selected image",
      mimeType: source.mimeType || "image/png",
      dataUrl: source.image_base64,
      url: source.url,
      previewUrl: source.image_base64 || source.url || source.previewUrl,
      editTarget: true,
    }];
  }
  const route = routeRequest();
  if (route.kind !== "image" && chatIncludesVisionImages() && !visionSupported) {
    setStatus(chatReady
      ? "The active local model is not running with image understanding"
      : "Token Gen API model discovery is unavailable", "bad");
    return;
  }
  els.input.value = "";
  autosizeInput();
  if (route.kind === "image") {
    const sourceVisionImages = orderedVisionImages(
      attachedVisionImages,
      attachedVisionImages.map((image) => image.id),
      getVisionLimits().maxImages,
    );
    const source = sourceVisionImages.find((image) => image.editTarget);
    if (source) {
      setActiveImageSource({
        kind: (source.originalDataUrl || source.dataUrl) ? "base64" : "url",
        name: source.name,
        mimeType: source.originalMimeType || source.mimeType,
        image_base64: source.originalDataUrl || source.dataUrl,
        previewUrl: source.previewUrl || source.url || source.originalDataUrl || source.dataUrl,
        url: source.url,
      });
      if (els.imageSourceMode.value === "new") {
        els.imageSourceMode.value = "edit";
      }
      clearAttachedVisionImages({ preserveId: source.id });
    }
    sendImageMessage(content, source ? [source] : []);
  } else {
    sendMessage(content, route);
  }
});

els.input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    els.form.requestSubmit();
  }
});

els.input.addEventListener("input", autosizeInput);

els.model.addEventListener("change", () => {
  syncMaxOutputControl();
  if (els.activeModel) els.activeModel.textContent = modelLabel(getSelectedModel().id);
  if (chatReady) setStatus(`Connected to ${modelLabel(getSelectedModel().id)}`, "good");
  syncVisionCapability();
  renderDocuments();
});

els.mode.addEventListener("change", () => {
  syncModeUI();
  syncWebUI();
  if (getMode() === "image" && !imageGenerationSupported) void loadImageCapability();
  if (!chatReady && imageGenerationSupported && getMode() === "image" && !activeImageAbortController) setStatus("Ready to create an image", "good");
  updateSendState();
  if (getMode() === "image" && !imageGenerationSupported) {
    setStatus("Image generation is unavailable", "bad");
  } else if (getMode() === "agent" && !agentModeContract.available) {
    setStatus("Agent mode is unavailable from the current API contract", "bad");
  } else if (getMode() === "agent") {
    setStatus("Agent mode can choose and chain Token Gen tools for this request", "good");
  } else if (getMode() === "research" && !researchSupported) {
    setStatus("Research is currently unavailable", "bad");
  } else if (getMode() === "research") {
    setStatus("Research uses web sources to explore your question", "good");
  } else if (getMode() === "chat" && chatReady) {
    setStatus(`Connected to ${modelLabel(getSelectedModel().id)}`, "good");
  }
});

for (const field of [els.imageSize, els.imageOrientation, els.imageQuality, els.imageSamples, els.imageUpscaleScale]) {
  field.addEventListener("change", () => { field.dataset.selected = "true"; });
}

els.imageSourceMode.addEventListener("change", () => {
  if (els.imageSourceMode.value !== "new" && !activeImageSource) {
    setStatus(els.imageSourceMode.value === "style"
      ? "Upload a style reference image"
      : "Upload an image or choose Iterate on a generated image", "busy");
  }
  if (els.imageSourceMode.value === "restyle") {
    applyRestyleDefaults();
    if (els.imageStyle.value === "none") {
      setStatus("Choose a style preset or describe the style change in your prompt", "busy");
    }
  }
  renderImageSourcePreview();
});

els.imageUpscaleScale.addEventListener("change", syncImageSizeControls);

els.imageSamples.addEventListener("input", () => {
  els.imageSamples.value = String(Math.round(clampNumber(els.imageSamples.value, 1, 1, 4)));
});

els.imageEditPreservation.addEventListener("change", () => {
  const preset = IMAGE_EDIT_PRESERVATION_SETTINGS[els.imageEditPreservation.value] || IMAGE_EDIT_PRESERVATION_SETTINGS.strict;
  els.imageEditStrength.value = preset.strength.toFixed(2);
  syncImageEditStrengthValue();
});

els.imageEditStrength.addEventListener("input", () => {
  syncImageEditStrengthValue();
});

els.imageEditStrength.addEventListener("change", () => {
  els.imageEditStrength.value = clampNumber(els.imageEditStrength.value, 0.25, 0.05, 0.8).toFixed(2);
  syncImageEditStrengthValue();
});

els.imageStyle.addEventListener("change", () => {
  if (activeImageSource && els.imageStyle.value !== "none" && els.imageSourceMode.value === "edit") {
    els.imageSourceMode.value = "restyle";
    applyRestyleDefaults();
    setStatus("Restyle mode selected for the uploaded source image", "good");
  }
});

els.imageUploadButton.addEventListener("click", () => {
  els.imageUpload.click();
});

els.imageMaskUploadButton.addEventListener("click", () => {
  els.imageMaskUpload.click();
});

els.imageEditorOpen.addEventListener("click", () => openImageEditor());
els.imageEditorClose.addEventListener("click", () => setImageEditorVisible(false));
els.imageEditorCancel.addEventListener("click", () => setImageEditorVisible(false));
els.imageEditorBackdrop.addEventListener("click", () => setImageEditorVisible(false));
els.imageEditorApply.addEventListener("click", applyImageEditorMask);
els.imageEditorBrush.addEventListener("click", () => setImageEditorTool("paint"));
els.imageEditorEraser.addEventListener("click", () => setImageEditorTool("erase"));
els.imageEditorSize.addEventListener("input", () => updateImageEditorControls());
els.imageEditorUndo.addEventListener("click", () => undoImageEditorMask());
els.imageEditorRedo.addEventListener("click", () => redoImageEditorMask());
els.imageEditorClear.addEventListener("click", clearImageEditorMask);
els.imageEditorMask.addEventListener("pointerdown", beginImageEditorStroke);
els.imageEditorMask.addEventListener("pointermove", continueImageEditorStroke);
els.imageEditorMask.addEventListener("pointerup", endImageEditorStroke);
els.imageEditorMask.addEventListener("pointercancel", endImageEditorStroke);
window.addEventListener("resize", fitImageEditorCanvas);

els.documentsButton.addEventListener("click", () => {
  setAttachMenu(els.attachMenu.hidden);
});

els.attachDocument.addEventListener("click", () => {
  setAttachMenu(false);
  els.documents.click();
});

els.attachProjectDocument.addEventListener("click", () => {
  setAttachMenu(false);
  if (loadedActiveProject(projectState)) els.projectDocuments.click();
});

els.attachImage.addEventListener("click", () => {
  setAttachMenu(false);
  els.visionImages.click();
});

els.attachMask.addEventListener("click", () => {
  setAttachMenu(false);
  els.imageMaskUpload.click();
});

els.modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    els.mode.value = button.dataset.chatMode;
    els.mode.dispatchEvent(new Event("change"));
    els.input.focus();
  });
});

els.settingsOpen.addEventListener("click", () => setSettingsOpen(true));
els.settingsClose.addEventListener("click", () => setSettingsOpen(false));
els.settingsBackdrop.addEventListener("click", () => setSettingsOpen(false));
els.jobsOpen.addEventListener("click", () => setJobsOpen(true));
els.jobsClose.addEventListener("click", () => setJobsOpen(false));
els.jobsBackdrop.addEventListener("click", () => setJobsOpen(false));
els.jobsRefresh.addEventListener("click", () => loadBackgroundJobs());
els.railOpen.addEventListener("click", () => setRailOpen(true));
els.railClose.addEventListener("click", () => setRailOpen(false));

els.projectManage.addEventListener("click", () => {
  setRailOpen(false);
  setSettingsOpen(true);
  requestAnimationFrame(() => els.projectSettings.scrollIntoView({ block: "start", behavior: "smooth" }));
});

[els.projectSelect, els.projectSettingsSelect].forEach((select) => {
  select.addEventListener("change", () => setActiveProject(select.value));
});

els.projectCreate.addEventListener("click", createProject);
els.projectCreateName.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    createProject();
  }
});
els.projectSave.addEventListener("click", saveProjectDetails);
els.projectDelete.addEventListener("click", deleteActiveProject);
els.projectUpload.addEventListener("click", () => {
  if (loadedActiveProject(projectState)) els.projectDocuments.click();
});
els.projectVideoUpload.addEventListener("click", () => {
  if (loadedActiveProject(projectState) && projectVideoContract.available && !projectVideoUploadState.file) {
    els.projectVideos.click();
  }
});
els.projectDocuments.addEventListener("change", () => {
  uploadProjectDocuments(Array.from(els.projectDocuments.files || []));
});
els.projectVideos.addEventListener("change", () => {
  selectProjectVideo(Array.from(els.projectVideos.files || [])[0]);
});
els.projectVideoResume.addEventListener("click", () => {
  void startProjectVideoUpload();
});
els.projectVideoAbort.addEventListener("click", abortProjectVideoUpload);
els.projectDocumentList.addEventListener("click", (event) => {
  const download = event.target.closest("[data-project-document-download]");
  if (download) {
    downloadProjectDocument(download.dataset.projectDocumentDownload);
    return;
  }
  const retry = event.target.closest("[data-project-document-retry]");
  if (retry) {
    retryProjectVisualAnalysis(retry.dataset.projectDocumentRetry);
    return;
  }
  const remove = event.target.closest("[data-project-document-delete]");
  if (remove) deleteProjectDocument(remove.dataset.projectDocumentDelete);
});

els.webQuickToggle.addEventListener("click", () => {
  if (els.webQuickToggle.disabled) return;
  els.webSearch.value = els.webSearch.value === "on" ? "off" : "on";
  syncWebUI();
  setStatus(els.webSearch.value === "on" ? "Web search is on" : "Web search is off", "good");
  els.input.focus();
});

els.webSearch.addEventListener("change", syncWebUI);

els.historyList.addEventListener("click", (event) => {
  if (event.target.closest("[data-history-retry]")) {
    void loadConversationHistory();
    return;
  }
  const openButton = event.target.closest("[data-history-open]");
  if (openButton) {
    openStoredConversation(openButton.dataset.historyOpen);
    return;
  }
  const deleteButton = event.target.closest("[data-history-delete]");
  if (deleteButton) deleteStoredConversation(deleteButton.dataset.historyDelete);
});

els.historyRetention.addEventListener("change", async () => {
  const retention = els.historyRetention.value;
  if (retention === "none") rememberPendingChat(null);
  historyState.retentionChanged = true;
  historyState.defaultRetention = retention;
  historyState.currentRetention = retention;
  if (retention === "none") {
    const ids = new Set(messages.map(message => message.id));
    storePendingImages(pendingImageDeliveries().filter(item => !ids.has(item.id)));
  }
  const preferenceSaved = await saveHistoryPreference(retention);
  if (retention === "none") {
    if (historyState.saveTimer) {
      clearTimeout(historyState.saveTimer);
      historyState.saveTimer = null;
    }
    await waitForConversationSave();
    const existingCopyDeleted = historyState.currentId
      ? await deleteStoredConversation(historyState.currentId, false)
      : true;
    if (existingCopyDeleted && preferenceSaved) {
      setHistoryStatus("Not saved", "good", "This chat stays only in this browser tab.");
    } else if (existingCopyDeleted) {
      setHistoryStatus("Not saved", "bad", "This chat stays in this tab, but the default preference could not be updated.");
    } else {
      setHistoryStatus("Delete failed", "bad", "New messages will not be saved, but the previous saved copy could not be deleted.");
    }
  } else {
    setHistoryStatus("Saving...", "neutral", retention === "forever"
      ? "This chat will be encrypted and kept until you delete it."
      : "This chat will be encrypted and kept for 30 days after its latest update.");
    scheduleConversationSave(0);
  }
  updateHistoryControls();
});

els.historyExport.addEventListener("click", exportCurrentConversation);
els.historyDelete.addEventListener("click", () => {
  if (historyState.currentId) deleteStoredConversation(historyState.currentId);
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".chat-attach-wrap")) setAttachMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (keepImageEditorFocus(event)) return;
  if (event.key !== "Escape") return;
  if (!els.imageEditor.hidden) {
    setImageEditorVisible(false);
    return;
  }
  setAttachMenu(false);
  setSettingsOpen(false);
  setRailOpen(false);
});

els.imageUpload.addEventListener("change", async () => {
  const file = els.imageUpload.files?.[0];
  if (!file) return;
  els.imageUpload.disabled = true;
  setStatus(`Reading ${file.name}...`, "busy");
  try {
    const source = await readUploadedImage(file);
    setActiveImageSource(source);
    els.mode.value = "image";
    syncModeUI();
    if (els.imageSourceMode.value === "new") {
      els.imageSourceMode.value = els.imageStyle.value !== "none" ? "restyle" : "edit";
      if (els.imageSourceMode.value === "restyle") applyRestyleDefaults();
    }
    setStatus(`${file.name} ready for image edits`, "good");
  } catch (error) {
    setStatus(error.message, "bad");
  } finally {
    els.imageUpload.value = "";
    els.imageUpload.disabled = false;
    updateSendState();
  }
});

els.visionImages.addEventListener("change", async () => {
  const files = Array.from(els.visionImages.files || []);
  if (!files.length) return;
  const limits = getVisionLimits();
  els.visionImages.disabled = true;
  setStatus(`Preparing ${files.length === 1 ? files[0].name : `${files.length} images`} locally...`, "busy");
  try {
    const next = await stageVisionAttachments({
      existing: attachedVisionImages,
      files,
      limits,
      readVisionImage,
      releasePreview: releaseImagePreviewUrl,
    });
    attachedVisionImages = withVisionEditTarget(next);
    renderVisionPreview();
    setStatus(visionSupported
      ? `${attachedVisionImages.length} image${attachedVisionImages.length === 1 ? "" : "s"} ready for local understanding or editing`
      : `${attachedVisionImages.length} image${attachedVisionImages.length === 1 ? "" : "s"} ready for image tools`, "good");
  } catch (error) {
    setStatus(error.message, "bad");
  } finally {
    els.visionImages.value = "";
    els.visionImages.disabled = false;
    updateSendState();
  }
});

els.visionPreview.addEventListener("click", (event) => {
  const move = event.target.closest("[data-vision-move]");
  if (move) {
    const image = attachedVisionImages.find((item) => item.id === move.dataset.visionId);
    attachedVisionImages = moveVisionImage(attachedVisionImages, move.dataset.visionId, move.dataset.visionMove);
    const direction = move.dataset.visionMove;
    renderVisionPreview({
      focus: { id: move.dataset.visionId, control: `move-${direction}` },
      announcement: `${image?.name || "Image"} moved ${direction}.`,
    });
    updateSendState();
    return;
  }
  const editTarget = event.target.closest("[data-vision-edit-target]");
  if (editTarget) {
    const image = attachedVisionImages.find((item) => item.id === editTarget.dataset.visionEditTarget);
    attachedVisionImages = selectEditTarget(attachedVisionImages, editTarget.dataset.visionEditTarget);
    renderVisionPreview({
      focus: { id: editTarget.dataset.visionEditTarget, control: "edit-target" },
      announcement: `${image?.name || "Image"} selected as the edit target.`,
    });
    updateSendState();
    return;
  }
  const button = event.target.closest("[data-vision-remove]");
  if (!button) return;
  const image = attachedVisionImages.find((item) => item.id === button.dataset.visionRemove);
  if (image) releaseImagePreviewUrl(image);
  attachedVisionImages = withVisionEditTarget(attachedVisionImages.filter((item) => item.id !== button.dataset.visionRemove));
  renderVisionPreview();
  updateSendState();
});

els.imageMaskUpload.addEventListener("change", async () => {
  const file = els.imageMaskUpload.files?.[0];
  if (!file) return;
  els.imageMaskUpload.disabled = true;
  setStatus(`Reading mask ${file.name}...`, "busy");
  try {
    const mask = await readUploadedImage(file);
    setActiveImageMask(mask);
    els.mode.value = "image";
    syncModeUI();
    if (els.imageSourceMode.value === "new") els.imageSourceMode.value = "edit";
    setStatus(`${file.name} ready as an edit mask`, "good");
  } catch (error) {
    setStatus(error.message, "bad");
  } finally {
    els.imageMaskUpload.value = "";
    els.imageMaskUpload.disabled = false;
    updateSendState();
  }
});

els.documents.addEventListener("change", async () => {
  const files = Array.from(els.documents.files || []);
  if (!files.length) return;
  els.documents.disabled = true;
  setStatus(`Reading ${files.length} document${files.length === 1 ? "" : "s"}...`, "busy");
  try {
    const nextDocuments = [...uploadedDocuments];
    for (const file of files) {
      const doc = await extractDocument(file);
      nextDocuments.push(doc);
    }
    uploadedDocuments = nextDocuments;
    renderDocuments();
    setStatus(`Attached ${uploadedDocuments.length} document${uploadedDocuments.length === 1 ? "" : "s"}`, "good");
  } catch (error) {
    if (error?.code === "scanned_pdf_requires_project" && error.file) {
      scannedPdfHandoff = stageScannedPdf(
        scannedPdfHandoff,
        error.file,
        globalThis.crypto?.randomUUID?.() || `scanned-pdf-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      );
      setStatus("Scanned PDF ready to add to a project for visual analysis.", "neutral");
    } else {
      setStatus(error.message, "bad");
    }
  } finally {
    els.documents.value = "";
    els.documents.disabled = false;
    renderDocuments();
  }
});

els.docList.addEventListener("click", (event) => {
  if (event.target.closest("[data-scanned-pdf-add]")) {
    void addPendingScannedPdfToProject();
    return;
  }
  if (event.target.closest("[data-scanned-pdf-cancel]")) {
    if (!scannedPdfHandoff.activeAction) clearPendingScannedPdf();
    return;
  }
  const button = event.target.closest("[data-doc-id]");
  if (!button) return;
  uploadedDocuments = uploadedDocuments.filter((doc) => doc.id !== button.dataset.docId);
  renderDocuments();
});

els.docClear.addEventListener("click", () => {
  uploadedDocuments = [];
  clearPendingScannedPdf();
});

els.jobsList.addEventListener("click", async (event) => {
  const action = event.target.closest("[data-job-add], [data-job-download], [data-job-dismiss]");
  if (!action) return;
  const jobId = action.dataset.jobAdd || action.dataset.jobDownload || action.dataset.jobDismiss;
  const job = jobState.jobs.find((item) => item.id === jobId);
  if (!job) return;
  const outputs = Array.isArray(job.outputs) ? job.outputs : [];
  try {
    if (action.dataset.jobAdd) {
      if (!outputs.length) throw new Error("This job does not have an image result.");
      const title = job.title || job.prompt || "Generated image";
      messages.push(createMessage("assistant", "Background image complete.", {
        imagePrompt: title,
        imageOutputs: outputs.map((output) => ({
          ...output,
          ...(outputImageReference(output) || {}),
          prompt: title,
          alt: title,
          quality: job.controls?.quality || "Background job",
          size: job.controls?.width && job.controls?.height ? `${job.controls.width} x ${job.controls.height}` : "",
          url: absoluteImageUrl(output.url),
        })),
      }));
      renderMessages();
      scheduleConversationSave(0);
      setJobsOpen(false);
      setStatus("Image added to this chat", "good");
      return;
    }
    if (action.dataset.jobDownload) {
      const output = outputs[0];
      if (!output?.url) throw new Error("This job does not have an image result.");
      action.disabled = true;
      await downloadImage(output.url, output.filename || "token-gen-image.png");
      setStatus("Image download started", "good");
      action.disabled = false;
      return;
    }
    if (action.dataset.jobDismiss) {
      const confirmed = window.confirm("Dismiss this completed job from the list? The generated image file is not deleted.");
      if (!confirmed) return;
      await jobRequest(`/${encodeURIComponent(job.id)}`, { method: "DELETE" });
      jobState.jobs = jobState.jobs.filter((item) => item.id !== job.id);
      renderBackgroundJobs();
    }
  } catch (error) {
    action.disabled = false;
    setStatus(error.message, "bad");
  }
});

els.thread.addEventListener("click", (event) => {
  const check = event.target.closest("[data-check-reply]");
  if (check) {
    const index = Number(check.dataset.checkReply);
    if (messages[index]?.retryReply) void sendMessage("", {}, index);
    return;
  }
  const attachAction = event.target.closest('[data-chat-action="attach-document"]');
  if (attachAction) {
    els.documents.click();
    return;
  }

  const suggestion = event.target.closest("[data-chat-suggestion]");
  if (suggestion) {
    els.input.value = suggestion.dataset.chatSuggestion || "";
    if (suggestion.dataset.suggestionMode) {
      els.mode.value = suggestion.dataset.suggestionMode;
      els.mode.dispatchEvent(new Event("change"));
    }
    if (suggestion.dataset.suggestionWeb === "true" && webSearchSupported) {
      els.webSearch.value = "on";
      syncWebUI();
    }
    autosizeInput();
    els.input.focus();
    return;
  }

  const modelDownload = event.target.closest("[data-model-download]");
  if (modelDownload) {
    const {modelDownload: path, bytes, sha256, format} = modelDownload.dataset;
    const status = modelDownload.nextElementSibling;
    modelDownload.disabled = true;
    status.textContent = "Verifying download…";
    downloadVerifiedArtifact(path, {bytes: Number(bytes), sha256}, `token-gen-model.${format}`)
      .then(() => { status.textContent = `Downloaded and verified ${format.toUpperCase()}.`; })
      .catch(error => { status.textContent = error.message; })
      .finally(() => { modelDownload.disabled = false; });
    return;
  }

  const retry = event.target.closest("[data-media-retry]");
  if (retry) {
    const message = messages.find(item => item.id === retry.dataset.messageId);
    const artifact = message?.agentActivity?.artifacts.find(item => item.pollUrl === retry.dataset.mediaRetry);
    if (artifact) {
      retry.disabled = true;
      void refreshMediaResult(message.id, artifact);
    }
    return;
  }

  const codeCopy = event.target.closest("[data-code-copy]");
  if (codeCopy) {
    const code = codeCopy.closest(".chat-code-block")?.querySelector("code")?.textContent || "";
    navigator.clipboard.writeText(code).then(() => {
      codeCopy.textContent = "Copied";
      setTimeout(() => { codeCopy.textContent = "Copy"; }, 1500);
    }).catch(() => setStatus("Could not copy code", "bad"));
    return;
  }

  const messageCopy = event.target.closest("[data-message-copy]");
  if (messageCopy) {
    const message = messages[Number(messageCopy.dataset.messageCopy)];
    navigator.clipboard.writeText(message?.content || "")
      .then(() => setStatus("Response copied", "good"))
      .catch(() => setStatus("Could not copy response", "bad"));
    return;
  }

  const downloadButton = event.target.closest("[data-image-download]");
  if (downloadButton) {
    event.preventDefault();
    const url = downloadButton.dataset.imageDownload || "";
    const filename = downloadButton.dataset.imageDownloadName || "token-gen-image.png";
    downloadButton.disabled = true;
    setStatus("Preparing image download...", "busy");
    downloadImage(url, filename)
      .then(() => setStatus("Image download started", "good"))
      .catch((error) => {
        setStatus(`Download failed: ${error.message}`, "bad");
        window.open(nativeMediaUrl(absoluteImageUrl(url)), "_blank", "noopener,noreferrer");
      })
      .finally(() => {
        downloadButton.disabled = false;
      });
    return;
  }
  const editButton = event.target.closest("[data-image-edit]");
  if (editButton) {
    const filename = editButton.dataset.imageEditFilename || "Generated image";
    setActiveImageSource({
      kind: "url",
      name: filename,
      prompt: editButton.dataset.imageEditPrompt || "",
      previewUrl: editButton.dataset.imageEdit || "",
      url: editButton.dataset.imageEdit || "",
      image: {
        filename,
        subfolder: editButton.dataset.imageEditSubfolder || "",
        type: editButton.dataset.imageEditType || "output",
      },
    });
    els.mode.value = "image";
    els.imageSourceMode.value = "edit";
    syncModeUI();
    openImageEditor();
    return;
  }
  const analyzeButton = event.target.closest("[data-image-analyze]");
  if (analyzeButton) {
    const limits = getVisionLimits();
    if (!visionSupported) {
      setStatus("The active local model is not running with image understanding", "bad");
      return;
    }
    if (attachedVisionImages.length >= limits.maxImages) {
      setStatus(`Attach up to ${limits.maxImages} images per message`, "bad");
      return;
    }
    const url = analyzeButton.dataset.imageAnalyze || "";
    attachedVisionImages.push({
      id: globalThis.crypto?.randomUUID?.() || `vision-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      kind: "generated",
      name: analyzeButton.dataset.imageAnalyzeName || "Generated image",
      mimeType: "image/png",
      url,
      previewUrl: url,
    });
    attachedVisionImages = withVisionEditTarget(attachedVisionImages);
    els.mode.value = "auto";
    syncModeUI();
    renderVisionPreview();
    setStatus("Image attached. Ask a question about it.", "good");
    els.input.focus();
    return;
  }
  const button = event.target.closest("[data-image-iterate]");
  if (!button) return;
  const prompt = button.dataset.imageIterate || "";
  const url = button.dataset.imageUrl || "";
  const image = button.dataset.imageFilename ? {
    filename: button.dataset.imageFilename,
    subfolder: button.dataset.imageSubfolder || "",
    type: button.dataset.imageType || "output",
  } : null;
  setActiveImageSource({
    kind: "url",
    name: image?.filename || "Generated image",
    prompt,
    previewUrl: url,
    url,
    image,
  });
  els.mode.value = "image";
  els.imageSourceMode.value = "edit";
  syncModeUI();
  autosizeInput();
  updateSendState();
  els.input.focus();
});

els.imageSourcePreview.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-image-source-edit]");
  if (editButton) {
    openImageEditor();
    return;
  }
  const button = event.target.closest("[data-image-source-clear]");
  if (!button) return;
  clearActiveImageSource();
  if (els.imageSourceMode.value !== "new") els.imageSourceMode.value = "new";
  updateSendState();
});

els.imageMaskPreview.addEventListener("click", (event) => {
  const button = event.target.closest("[data-image-mask-clear]");
  if (!button) return;
  clearActiveImageMask();
  updateSendState();
});

els.clear.addEventListener("click", async () => {
  detachChatReader();
  const newChatAction = beginHistoryViewAction(historyState);
  Object.assign(historyState, newChatAction.state);
  if (historyState.saveTimer && historyState.available && historyState.currentRetention !== "none") {
    await flushConversationSave(newChatAction.action);
  }
  if (!historyViewActionIsCurrent(historyState, newChatAction.action)) return;
  detachImageDelivery();
  releaseConversationVisionPreviews();
  messages = [welcomeMessage()];
  historyState.currentId = null;
  historyState.currentVersion = null;
  historyState.retentionChanged = false;
  historyState.openedProject = null;
  historyState.savedBaseline = null;
  historyState.currentRetention = historyState.available ? historyState.defaultRetention : "none";
  els.historyRetention.value = historyState.currentRetention;
  uploadedDocuments = [];
  clearPendingScannedPdf();
  clearAttachedVisionImages();
  clearActiveImageSource();
  clearActiveImageMask();
  els.mode.value = "auto";
  syncModeUI();
  els.input.value = "";
  autosizeInput();
  setRailOpen(false);
  setStatus(chatReady ? `Connected to ${modelLabel(getSelectedModel().id)}` : "Connecting to Token Gen...", chatReady ? "good" : "neutral");
  renderMessages(false);
  renderConversationHistory();
  setHistoryStatus(historyState.currentRetention === "none" ? "Not saved" : "New private chat", "good",
    historyState.currentRetention === "none"
      ? "This chat stays only in this browser tab."
      : "This chat will be saved privately after you send a message.");
  els.input.focus();
});

renderMessages(false);
renderDocuments();
renderVisionPreview();
renderImageSourcePreview();
renderImageMaskPreview();
syncImageEditorAvailability();
updateImageEditorControls();
renderProjectState();
renderBackgroundJobs();
syncImageEditStrengthValue();
syncModeUI();
syncWebUI();
loadConversationHistory().then(reopenPendingChat);
loadProjects();
loadBackgroundJobs();
const chatDiscovery = loadProjectVideoCapability();
loadModels().catch((error) => {
  setStatus(error.message, "bad");
});
loadWebSearchCapability();
loadImageCapability();

window.addEventListener("focus", () => {
  if (!imageGenerationSupported) void loadImageCapability();
  if (!historyState.available && !historyState.loading) loadConversationHistory();
  if (!jobState.available && !jobState.loading) loadBackgroundJobs();
  else refreshActiveJobs({ immediate: true });
});

window.addEventListener("pagehide", () => {
  scannedPdfHandoff = clearStagedScannedPdf(scannedPdfHandoff);
});
