export type ScanMode = 'text' | 'url';

export type ChunkLabel = 'BENIGN' | 'MALICIOUS';

export type ScanVerdict = 'SAFE' | 'INJECTION_DETECTED';

export interface ScanRequest {
  mode: ScanMode;
  input: string;
}

export interface ScanChunk {
  index: number;
  text: string;
  label: ChunkLabel;
  score: number;
}

export interface ScanResult {
  verdict: ScanVerdict;
  max_score: number;
  source_url: string | null;
  chunks: ScanChunk[];
  explanation: string;
  latency_ms: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  mode: ScanMode;
  input: string;
  snippet: string;
  verdict: ScanVerdict;
  isDemo: boolean;
  result: ScanResult;
}

export type ScanStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ScanState {
  status: ScanStatus;
  result: ScanResult | null;
  resultIsDemo: boolean;
  error: string | null;
  activeHistoryId: string | null;
}

export interface SamplePreset {
  id: 'clean' | 'obvious' | 'hidden';
  label: string;
  description: string;
  mode: ScanMode;
  content: string;
}
