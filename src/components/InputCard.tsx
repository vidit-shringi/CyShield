import type { FormEvent, KeyboardEvent } from 'react';
import { Globe, FileText, Loader2, Search } from 'lucide-react';
import type { SamplePreset, ScanMode } from '../types/scan';
import { SAMPLE_PRESETS } from '../data/samples';

export interface InputCardProps {
  mode: ScanMode;
  input: string;
  isLoading: boolean;
  onModeChange: (mode: ScanMode) => void;
  onInputChange: (value: string) => void;
  onSelectSample: (sample: SamplePreset) => void;
  onScan: () => void;
}

const TABS: { id: ScanMode; label: string; icon: 'text' | 'url' }[] = [
  { id: 'text', label: 'Paste text', icon: 'text' },
  { id: 'url', label: 'Scan URL', icon: 'url' },
];

export function InputCard({
  mode,
  input,
  isLoading,
  onModeChange,
  onInputChange,
  onSelectSample,
  onScan,
}: InputCardProps) {
  const isEmpty = input.trim().length === 0;
  const isScanDisabled = isEmpty || isLoading;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isScanDisabled) {
      onScan();
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % TABS.length;
      const nextTab = TABS[nextIndex];
      onModeChange(nextTab.id);
      const nextEl = document.getElementById(`scan-tab-${nextTab.id}`);
      nextEl?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      onModeChange(TABS[0].id);
      document.getElementById(`scan-tab-${TABS[0].id}`)?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = TABS[TABS.length - 1];
      onModeChange(last.id);
      document.getElementById(`scan-tab-${last.id}`)?.focus();
    }
  };

  return (
    <section
      aria-labelledby="scanner-input-heading"
      className="rounded-[12px] border border-[#1F2A37] bg-[#121821] p-4 sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="scanner-input-heading" className="text-base font-semibold text-[#E5E7EB]">
          Inspection Input
        </h2>

        <div
          role="tablist"
          aria-label="Scan input mode"
          className="inline-flex rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] p-1 self-start sm:self-auto"
        >
          {TABS.map((tab, index) => {
            const isSelected = mode === tab.id;
            return (
              <button
                key={tab.id}
                id={`scan-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`scan-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onModeChange(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`inline-flex min-h-[36px] items-center gap-2 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#1F2A37] text-[#22D3EE]'
                    : 'text-[#9CA3AF] hover:text-[#E5E7EB]'
                }`}
              >
                {tab.icon === 'text' ? (
                  <FileText className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Globe className="h-4 w-4" aria-hidden="true" />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'text' ? (
          <div
            id="scan-panel-text"
            role="tabpanel"
            aria-labelledby="scan-tab-text"
            className="space-y-2"
          >
            <label htmlFor="scan-text-input" className="block text-sm font-medium text-[#D1D5DB]">
              Text payload to inspect
            </label>
            <textarea
              id="scan-text-input"
              rows={5}
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder="Paste untrusted text, emails, scraped copy, or document excerpts. Separate paragraphs with blank lines to inspect chunk by chunk…"
              aria-describedby="scan-input-hint"
              className="w-full resize-y rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] p-4 font-mono text-sm leading-relaxed text-[#E5E7EB] placeholder-[#6B7280] transition-colors focus:border-[#22D3EE]"
            />
            <p id="scan-input-hint" className="text-xs text-[#9CA3AF]">
              Blank lines split text into discrete evaluation chunks.
            </p>
          </div>
        ) : (
          <div
            id="scan-panel-url"
            role="tabpanel"
            aria-labelledby="scan-tab-url"
            className="space-y-2"
          >
            <label htmlFor="scan-url-input" className="block text-sm font-medium text-[#D1D5DB]">
              Target webpage URL
            </label>
            <input
              id="scan-url-input"
              type="url"
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder="https://example.com/article"
              aria-describedby="scan-url-hint"
              className="h-12 w-full rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] px-4 font-mono text-sm text-[#E5E7EB] placeholder-[#6B7280] transition-colors focus:border-[#22D3EE]"
            />
            <p id="scan-url-hint" className="text-xs text-[#9CA3AF]">
              The backend fetches page text with Scrapingdog and scores each extracted chunk.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-4 border-t border-[#1F2A37] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sample payloads">
            <span className="text-xs font-medium text-[#9CA3AF] mr-1">Samples:</span>
            {SAMPLE_PRESETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                disabled={isLoading}
                className="min-h-[36px] rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] px-3 py-1.5 text-xs font-medium text-[#E5E7EB] transition-colors duration-100 hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isScanDisabled}
            aria-disabled={isScanDisabled}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#22D3EE] px-6 py-2.5 text-sm font-semibold text-[#0B0F14] transition-colors duration-100 hover:bg-[#06B6D4] disabled:cursor-not-allowed disabled:bg-[#1F2A37] disabled:text-[#6B7280] whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Scanning…</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Scan</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
