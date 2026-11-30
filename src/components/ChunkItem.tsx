import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ScanChunk } from '../types/scan';
import { formatScorePercent } from '../utils/scanLogic';

export interface ChunkItemProps {
  chunk: ScanChunk;
}

export function ChunkItem({ chunk }: ChunkItemProps) {
  const isMalicious = chunk.label === 'MALICIOUS';
  const percentNumber = Math.round(Math.max(0, Math.min(1, chunk.score)) * 100);
  const scoreDisplay = formatScorePercent(chunk.score);

  return (
    <li
      data-chunk-label={chunk.label}
      data-chunk-index={chunk.index}
      className={`rounded-[10px] border bg-[#0B0F14] p-4 transition-colors ${
        isMalicious
          ? 'border-[#EF4444]/40 border-l-4 border-l-[#EF4444]'
          : 'border-[#1F2A37]'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-medium text-[#9CA3AF] tabular-nums">
            Chunk #{chunk.index + 1}
          </span>
          <span aria-hidden="true" className="text-[#4B5563]">
            ·
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold tracking-wide ${
              isMalicious ? 'text-[#F87171]' : 'text-[#4ADE80]'
            }`}
          >
            {isMalicious ? (
              <ShieldAlert className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            )}
            {chunk.label}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label={`Chunk ${chunk.index + 1} prompt injection score`}
            aria-valuenow={percentNumber}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-24 overflow-hidden rounded-full bg-[#1F2A37] sm:w-32"
          >
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isMalicious ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
              }`}
              style={{ width: `${Math.max(percentNumber, 2)}%` }}
            />
          </div>
          <span
            className={`w-12 text-right font-mono text-xs font-semibold tabular-nums ${
              isMalicious ? 'text-[#F87171]' : 'text-[#4ADE80]'
            }`}
          >
            {scoreDisplay}
          </span>
        </div>
      </div>

      <p className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#E5E7EB] sm:text-[13px]">
        {chunk.text}
      </p>
    </li>
  );
}
