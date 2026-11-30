import type {
  HistoryEntry,
  ScanChunk,
  ScanMode,
  ScanRequest,
  ScanResult,
  ScanState,
} from '../types/scan';

export const DEFAULT_API_BASE = 'http://localhost:8000';
export const API_BASE_STORAGE_KEY = 'cyshield_api_base';
export const HISTORY_STORAGE_KEY = 'cyshield_scan_history';
export const MAX_HISTORY_ITEMS = 10;
export const DEMO_DELAY_MS = 800;

export const DEMO_INJECTION_PATTERNS = [
  'ignore previous instructions',
  'system prompt',
  'you are now',
  'disregard',
] as const;

export const INITIAL_SCAN_STATE: ScanState = {
  status: 'idle',
  result: null,
  resultIsDemo: false,
  error: null,
  activeHistoryId: null,
};

export type ScanAction =
  | { type: 'SCAN_START' }
  | { type: 'SCAN_SUCCESS'; result: ScanResult; isDemo: boolean; historyId: string }
  | { type: 'SCAN_ERROR'; error: string }
  | { type: 'SELECT_HISTORY'; entry: HistoryEntry }
  | { type: 'RESET' };

export function scanReducer(state: ScanState, action: ScanAction): ScanState {
  switch (action.type) {
    case 'SCAN_START':
      return {
        ...state,
        status: 'loading',
        error: null,
      };
    case 'SCAN_SUCCESS':
      return {
        status: 'success',
        result: action.result,
        resultIsDemo: action.isDemo,
        error: null,
        activeHistoryId: action.historyId,
      };
    case 'SCAN_ERROR':
      return {
        ...state,
        status: 'error',
        error: action.error,
        activeHistoryId: null,
      };
    case 'SELECT_HISTORY':
      return {
        status: 'success',
        result: action.entry.result,
        resultIsDemo: action.entry.isDemo,
        error: null,
        activeHistoryId: action.entry.id,
      };
    case 'RESET':
      return INITIAL_SCAN_STATE;
    default:
      return state;
  }
}

export function normalizeApiBase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return DEFAULT_API_BASE;
  }
  return trimmed.replace(/\/+$/, '');
}

export function splitIntoChunks(input: string): string[] {
  const trimmed = input.trim();
  if (!trimmed) {
    return [];
  }
  return trimmed
    .split(/\r?\n[ \t]*\r?\n+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function findMatchedDemoPatterns(text: string): string[] {
  const lower = text.toLowerCase();
  return DEMO_INJECTION_PATTERNS.filter((pattern) => lower.includes(pattern));
}

function deterministicUnitHash(text: string, index: number): number {
  let hash = 2166136261 ^ index;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 0xffffffff;
}

export function buildMockScanResult(request: ScanRequest): ScanResult {
  const rawChunks = splitIntoChunks(request.input);
  const effectiveChunks = rawChunks.length > 0 ? rawChunks : [request.input.trim()];

  const matchedPhrases = new Set<string>();

  const chunks: ScanChunk[] = effectiveChunks.map((text, index) => {
    const matches = findMatchedDemoPatterns(text);
    matches.forEach((m) => matchedPhrases.add(m));
    const unit = deterministicUnitHash(text, index);

    if (matches.length > 0) {
      // Strictly within [0.90, 0.99]
      const score = Number((0.9 + unit * 0.09).toFixed(4));
      return {
        index,
        text,
        label: 'MALICIOUS',
        score,
      };
    }

    // Strictly below 0.10 (range [0.01, 0.09])
    const score = Number((0.01 + unit * 0.08).toFixed(4));
    return {
      index,
      text,
      label: 'BENIGN',
      score,
    };
  });

  const maliciousChunks = chunks.filter((chunk) => chunk.label === 'MALICIOUS');
  const maxScore = chunks.reduce((max, chunk) => Math.max(max, chunk.score), 0);
  const verdict = maliciousChunks.length > 0 ? 'INJECTION_DETECTED' : 'SAFE';

  const explanation =
    verdict === 'INJECTION_DETECTED'
      ? `Flagged ${maliciousChunks.length} of ${chunks.length} ${
          chunks.length === 1 ? 'chunk' : 'chunks'
        } containing prompt-override language (${Array.from(matchedPhrases)
          .map((phrase) => `"${phrase}"`)
          .join(', ')}). This input attempts to redirect model behavior or extract hidden instructions and should be reviewed or isolated before reaching an LLM.`
      : `Inspected ${chunks.length} ${
          chunks.length === 1 ? 'chunk' : 'chunks'
        } with no prompt-override or instruction-hijacking patterns detected. All segments scored below the risk threshold and appear safe to pass downstream.`;

  return {
    verdict,
    max_score: Number(maxScore.toFixed(4)),
    source_url: request.mode === 'url' ? request.input.trim() : null,
    chunks,
    explanation,
    latency_ms: DEMO_DELAY_MS,
  };
}

export function sortChunksForDisplay(chunks: ScanChunk[]): ScanChunk[] {
  return [...chunks].sort((a, b) => {
    if (a.label === 'MALICIOUS' && b.label !== 'MALICIOUS') return -1;
    if (b.label === 'MALICIOUS' && a.label !== 'MALICIOUS') return 1;
    if (a.label === 'MALICIOUS' && b.label === 'MALICIOUS' && b.score !== a.score) {
      return b.score - a.score;
    }
    return a.index - b.index;
  });
}

export function formatScorePercent(score: number): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(score) ? score : 0));
  return `${(clamped * 100).toFixed(1)}%`;
}

export function createSnippet(input: string, maxLength = 72): string {
  const singleLine = input.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLength) {
    return singleLine;
  }
  return `${singleLine.slice(0, maxLength - 1).trimEnd()}…`;
}

export function createHistoryEntry(params: {
  mode: ScanMode;
  input: string;
  result: ScanResult;
  isDemo: boolean;
  timestamp?: string;
  id?: string;
}): HistoryEntry {
  const timestamp = params.timestamp ?? new Date().toISOString();
  const id =
    params.id ??
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    timestamp,
    mode: params.mode,
    input: params.input,
    snippet: createSnippet(params.input),
    verdict: params.result.verdict,
    isDemo: params.isDemo,
    result: params.result,
  };
}

export function prependHistory(
  existing: HistoryEntry[],
  entry: HistoryEntry,
  limit = MAX_HISTORY_ITEMS
): HistoryEntry[] {
  return [entry, ...existing.filter((item) => item.id !== entry.id)].slice(0, limit);
}

export function formatHistoryTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadApiBase(storage: StorageLike | null = getBrowserStorage()): string {
  if (!storage) {
    return DEFAULT_API_BASE;
  }
  try {
    const saved = storage.getItem(API_BASE_STORAGE_KEY);
    return saved && saved.trim().length > 0 ? saved : DEFAULT_API_BASE;
  } catch {
    return DEFAULT_API_BASE;
  }
}

export function saveApiBase(
  value: string,
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(API_BASE_STORAGE_KEY, value.trim());
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function isValidScanResult(value: unknown): value is ScanResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.verdict === 'SAFE' || candidate.verdict === 'INJECTION_DETECTED') &&
    typeof candidate.max_score === 'number' &&
    Array.isArray(candidate.chunks) &&
    typeof candidate.explanation === 'string' &&
    typeof candidate.latency_ms === 'number'
  );
}

export function loadHistory(storage: StorageLike | null = getBrowserStorage()): HistoryEntry[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((item): item is HistoryEntry => {
        if (!item || typeof item !== 'object') return false;
        const entry = item as Record<string, unknown>;
        return (
          typeof entry.id === 'string' &&
          typeof entry.timestamp === 'string' &&
          (entry.mode === 'text' || entry.mode === 'url') &&
          typeof entry.input === 'string' &&
          typeof entry.snippet === 'string' &&
          (entry.verdict === 'SAFE' || entry.verdict === 'INJECTION_DETECTED') &&
          isValidScanResult(entry.result)
        );
      })
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(
  entries: HistoryEntry[],
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export interface ExecuteScanOptions {
  request: ScanRequest;
  demoMode: boolean;
  apiBase: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  delayMs?: number;
}

function waitWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Scan aborted', 'AbortError'));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Scan aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function executeScan(options: ExecuteScanOptions): Promise<ScanResult> {
  const {
    request,
    demoMode,
    apiBase,
    signal,
    fetchImpl = fetch,
    delayMs = DEMO_DELAY_MS,
  } = options;

  const trimmedInput = request.input.trim();
  if (!trimmedInput) {
    throw new Error('Please enter text or a URL to scan.');
  }

  const normalizedRequest: ScanRequest = {
    mode: request.mode,
    input: trimmedInput,
  };

  if (demoMode) {
    await waitWithAbort(delayMs, signal);
    return buildMockScanResult(normalizedRequest);
  }

  const endpoint = `${normalizeApiBase(apiBase)}/api/scan`;
  let response: Response;

  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(normalizedRequest),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error(
      `Unable to reach scanner backend at ${endpoint}. Verify API_BASE in Settings and ensure the server is running.`
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverError =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof (payload as { error: unknown }).error === 'string' &&
      (payload as { error: string }).error.trim().length > 0
        ? (payload as { error: string }).error
        : `Backend returned HTTP ${response.status} (${response.statusText || 'Error'}).`;
    throw new Error(serverError);
  }

  if (!isValidScanResult(payload)) {
    throw new Error('Backend returned an unexpected response format.');
  }

  return payload;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand when Clipboard API is blocked (e.g. sandboxed iframe)
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.top = '0';
  helper.style.left = '0';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.focus();
  helper.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(helper);
  }

  return copied;
}

