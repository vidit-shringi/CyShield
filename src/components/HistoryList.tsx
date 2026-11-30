import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { HistoryEntry } from '../types/scan';
import { formatHistoryTime } from '../utils/scanLogic';

export interface HistoryListProps {
  entries: HistoryEntry[];
  activeId: string | null;
  onSelect: (entry: HistoryEntry) => void;
}

export function HistoryList({ entries, activeId, onSelect }: HistoryListProps) {
  return (
    <aside
      aria-labelledby="history-heading"
      className="rounded-[12px] border border-[#1F2A37] bg-[#121821] p-4 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="history-heading" className="text-base font-semibold text-[#E5E7EB]">
          Scan History
        </h2>
        <span className="font-mono text-xs text-[#9CA3AF] tabular-nums">
          {entries.length}/10
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-[#1F2A37] bg-[#0B0F14] p-4 text-center">
          <p className="text-sm text-[#9CA3AF]">No scans recorded yet.</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Your last 10 scans are stored locally in this browser.
          </p>
        </div>
      ) : (
        <ul className="space-y-2" aria-label="Recent scans">
          {entries.map((entry) => {
            const isInjection = entry.verdict === 'INJECTION_DETECTED';
            const isActive = entry.id === activeId;
            const verdictLabel = isInjection ? 'INJECTION DETECTED' : 'SAFE';
            const timeLabel = formatHistoryTime(entry.timestamp);

            return (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onSelect(entry)}
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`View scan from ${timeLabel}, verdict ${verdictLabel}: ${entry.snippet}`}
                  className={`w-full rounded-[8px] border p-3 text-left transition-colors duration-100 ${
                    isActive
                      ? 'border-[#22D3EE] bg-[#22D3EE]/[0.07]'
                      : 'border-[#1F2A37] bg-[#0B0F14]/70 hover:border-[#374151] hover:bg-[#0B0F14]'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isInjection ? 'text-[#F87171]' : 'text-[#4ADE80]'
                      }`}
                    >
                      {isInjection ? (
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                      )}
                      <span className="truncate">{verdictLabel}</span>
                    </span>

                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {timeLabel}
                    </span>
                  </div>

                  <p className="truncate font-mono text-xs text-[#D1D5DB]">
                    {entry.snippet}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
