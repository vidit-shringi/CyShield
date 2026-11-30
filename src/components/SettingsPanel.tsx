import { RotateCcw } from 'lucide-react';
import { DEFAULT_API_BASE } from '../utils/scanLogic';

export interface SettingsPanelProps {
  isOpen: boolean;
  apiBase: string;
  demoMode: boolean;
  onApiBaseChange: (value: string) => void;
  onResetApiBase: () => void;
  onDemoModeChange: (enabled: boolean) => void;
}

export function SettingsPanel({
  isOpen,
  apiBase,
  demoMode,
  onApiBaseChange,
  onResetApiBase,
  onDemoModeChange,
}: SettingsPanelProps) {
  if (!isOpen) {
    return null;
  }

  const normalizedDisplay = (apiBase.trim() || DEFAULT_API_BASE).replace(/\/+$/, '');

  return (
    <section
      id="settings-panel"
      aria-label="Scanner settings"
      className="rounded-[12px] border border-[#1F2A37] bg-[#121821] p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="api-base-input"
              className="text-sm font-medium text-[#E5E7EB]"
            >
              Backend API Base URL
            </label>
            <span className="font-mono text-xs text-[#9CA3AF]">
              POST {normalizedDisplay}/api/scan
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="api-base-input"
              type="url"
              value={apiBase}
              onChange={(event) => onApiBaseChange(event.target.value)}
              placeholder={DEFAULT_API_BASE}
              aria-describedby="api-base-help"
              className="h-10 w-full rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] px-3 font-mono text-sm text-[#E5E7EB] placeholder-[#6B7280] transition-colors focus:border-[#22D3EE]"
            />
            <button
              type="button"
              onClick={onResetApiBase}
              disabled={apiBase === DEFAULT_API_BASE}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#1F2A37] bg-[#0B0F14] px-4 text-sm font-medium text-[#E5E7EB] transition-colors hover:border-[#374151] hover:bg-[#18212E] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset default
            </button>
          </div>
          <p id="api-base-help" className="text-xs text-[#9CA3AF]">
            Saved automatically in localStorage. Used when Demo mode is switched off.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[#1F2A37] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <div className="space-y-0.5">
            <span id="settings-demo-label" className="block text-sm font-medium text-[#E5E7EB]">
              Demo mode
            </span>
            <span className="block text-xs text-[#9CA3AF]">
              {demoMode ? 'Using local 800 ms mock responses' : 'Sending requests to live backend'}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            aria-labelledby="settings-demo-label"
            onClick={() => onDemoModeChange(!demoMode)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
              demoMode
                ? 'border-[#22D3EE] bg-[#22D3EE]/20'
                : 'border-[#1F2A37] bg-[#0B0F14]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                demoMode ? 'translate-x-6 bg-[#22D3EE]' : 'translate-x-1 bg-[#6B7280]'
              }`}
            />
          </button>
        </div>
      </div>
    </section>
  );
}
