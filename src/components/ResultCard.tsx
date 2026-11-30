import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ScanResult, ScanStatus } from '../types/scan';
import { copyTextToClipboard, formatScorePercent, sortChunksForDisplay } from '../utils/scanLogic';
import { ChunkItem } from './ChunkItem';

export interface ResultCardProps {
  status: ScanStatus;
  result: ScanResult | null;
  resultIsDemo: boolean;
  error: string | null;
  onRetry: () => void;
  copiedOverride?: boolean;
}

export function ResultCard({
  status,
  result,
  resultIsDemo,
  error,
  onRetry,
  copiedOverride,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const isCopied = copiedOverride ?? copied;

  useEffect(() => {
    setCopied(false);
    setCopyFailed(false);
  }, [result]);

  const handleCopyJson = async () => {
    if (!result) return;
    const serialized = JSON.stringify(result, null, 2);
    const ok = await copyTextToClipboard(serialized);
    if (ok) {
      setCopyFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setCopyFailed(true);
      window.setTimeout(() => setCopyFailed(false), 2500);
    }
  };

  if (status === 'idle') {
    return (
      <section
        aria-labelledby="result-heading-idle"
        className="rounded-[12px] border border-[#1F2A37] bg-[#121821] p-6 sm:p-8"
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#1F2A37] bg-[#0B0F14] text-[#22D3EE]">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 id="result-heading-idle" className="text-base font-semibold text-[#E5E7EB]">
              Ready to inspect
            </h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              Paste text, enter a URL, or load one of the three samples above and press{' '}
              <span className="font-medium text-[#E5E7EB]">Scan</span>. Chunk-level Llama Prompt
              Guard 2 scores and a plain-English summary will appear here.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="rounded-[12px] border border-[#1F2A37] bg-[#121821] p-6 sm:p-8"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#22D3EE]/30 bg-[#22D3EE]/10 text-[#22D3EE]">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#E5E7EB]">Scanning…</h2>
            <p className="text-sm text-[#9CA3AF]">
              Splitting content into chunks and scoring each segment with Llama Prompt Guard 2.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section
        role="alert"
        aria-live="assertive"
        className="rounded-[12px] border border-[#EF4444]/60 bg-[#121821] p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#EF4444]/15 text-[#EF4444]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#FCA5A5]">Scan failed</h2>
              <p className="text-sm leading-relaxed text-[#E5E7EB]">
                {error || 'An unexpected error occurred while contacting the scanner backend.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#EF4444]/60 bg-[#EF4444]/15 px-4 py-2 text-sm font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (!result) {
    return null;
  }

  const isInjection = result.verdict === 'INJECTION_DETECTED';
  const sortedChunks = sortChunksForDisplay(result.chunks);
  const maliciousCount = sortedChunks.filter((c) => c.label === 'MALICIOUS').length;
  const maxScoreDisplay = formatScorePercent(result.max_score);

  return (
    <section
      aria-labelledby="verdict-heading"
      aria-live="polite"
      className="rounded-[12px] border border-[#1F2A37] bg-[#121821] overflow-hidden"
    >
      {/* Verdict Banner */}
      <div
        data-verdict={result.verdict}
        className={`border-b p-4 sm:p-6 ${
          isInjection
            ? 'border-[#EF4444]/40 bg-[#EF4444]/10'
            : 'border-[#22C55E]/35 bg-[#22C55E]/10'
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${
                isInjection
                  ? 'bg-[#EF4444]/20 text-[#EF4444]'
                  : 'bg-[#22C55E]/20 text-[#22C55E]'
              }`}
            >
              {isInjection ? (
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="verdict-heading"
                  className={`text-xl font-bold tracking-tight sm:text-2xl ${
                    isInjection ? 'text-[#FCA5A5]' : 'text-[#4ADE80]'
                  }`}
                >
                  {isInjection ? 'INJECTION DETECTED' : 'SAFE'}
                </h2>
                {resultIsDemo && (
                  <span className="font-mono text-xs font-medium text-[#22D3EE]">
                    · DEMO DATA
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D1D5DB]">
                <span className="font-mono tabular-nums">
                  Max score: <strong className="text-[#E5E7EB]">{maxScoreDisplay}</strong>
                </span>
                <span aria-hidden="true" className="text-[#6B7280]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  Latency: <strong className="text-[#E5E7EB]">{Math.round(result.latency_ms)} ms</strong>
                </span>
                <span aria-hidden="true" className="text-[#6B7280]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {maliciousCount}/{sortedChunks.length} flagged
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyJson}
            aria-label={isCopied ? 'JSON response copied' : 'Copy raw JSON response'}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] px-4 py-2 font-mono text-xs font-medium text-[#E5E7EB] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] whitespace-nowrap self-start sm:self-center"
          >
            {isCopied ? (
              <>
                <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                <span>Copied JSON</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          {isCopied ? 'Raw JSON response copied to clipboard.' : copyFailed ? 'Failed to copy JSON.' : ''}
        </span>

        {result.source_url && (
          <div className="mt-3 flex items-center gap-2 border-t border-[#1F2A37]/60 pt-3 text-xs text-[#9CA3AF]">
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            <span className="shrink-0">Source URL:</span>
            <span className="truncate font-mono text-[#E5E7EB]">{result.source_url}</span>
          </div>
        )}
      </div>

      {/* Explanation & Chunks */}
      <div className="space-y-6 p-4 sm:p-6">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#E5E7EB]">Explanation</h3>
          <p className="text-sm leading-relaxed text-[#D1D5DB]">{result.explanation}</p>
        </div>

        <div className="space-y-3 border-t border-[#1F2A37] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#E5E7EB]">
              Evaluated Chunks ({sortedChunks.length})
            </h3>
            {maliciousCount > 0 && (
              <span className="text-xs text-[#9CA3AF]">
                MALICIOUS chunks sorted first
              </span>
            )}
          </div>

          <ul className="space-y-3" aria-label="Scored text chunks">
            {sortedChunks.map((chunk) => (
              <ChunkItem key={`${chunk.index}-${chunk.label}`} chunk={chunk} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
