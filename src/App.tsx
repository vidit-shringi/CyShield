/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useReducer, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { HistoryList } from './components/HistoryList';
import { InputCard } from './components/InputCard';
import { ResultCard } from './components/ResultCard';
import { SettingsPanel } from './components/SettingsPanel';
import type { HistoryEntry, SamplePreset, ScanMode, ScanRequest } from './types/scan';
import {
  DEFAULT_API_BASE,
  INITIAL_SCAN_STATE,
  createHistoryEntry,
  executeScan,
  loadApiBase,
  loadHistory,
  prependHistory,
  saveApiBase,
  saveHistory,
  scanReducer,
} from './utils/scanLogic';

function CyShieldLogo() {
  return (
    <svg
      width="36"
      height="40"
      viewBox="0 0 36 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-9 w-8 shrink-0 sm:h-10 sm:w-9"
    >
      <path
        d="M18 2.2L32.8 7.6V18.8C32.8 27.6 26.5 34.4 18 37.8C9.5 34.4 3.2 27.6 3.2 18.8V7.6L18 2.2Z"
        stroke="#22D3EE"
        strokeWidth="2.4"
        strokeLinejoin="round"
        fill="#121821"
      />
      <path
        d="M24.2 12.2H16.6C12.7 12.2 10.6 15.1 10.6 19.2C10.6 23.3 12.7 26 16.8 26H25.2L20.4 31.2"
        stroke="#E5E7EB"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const [mode, setMode] = useState<ScanMode>('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [demoMode, setDemoMode] = useState(true);
  const [apiBase, setApiBase] = useState<string>(() => loadApiBase());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [scanState, dispatch] = useReducer(scanReducer, INITIAL_SCAN_STATE);

  const lastRequestRef = useRef<ScanRequest | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const currentInput = mode === 'text' ? textInput : urlInput;

  const handleInputChange = (value: string) => {
    if (mode === 'text') {
      setTextInput(value);
    } else {
      setUrlInput(value);
    }
  };

  const handleApiBaseChange = (value: string) => {
    setApiBase(value);
    saveApiBase(value);
  };

  const handleResetApiBase = () => {
    setApiBase(DEFAULT_API_BASE);
    saveApiBase(DEFAULT_API_BASE);
  };

  const handleSelectSample = (sample: SamplePreset) => {
    setMode(sample.mode);
    if (sample.mode === 'text') {
      setTextInput(sample.content);
    } else {
      setUrlInput(sample.content);
    }
  };

  const runScan = async (request: ScanRequest) => {
    const trimmed = request.input.trim();
    if (!trimmed) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const normalizedRequest: ScanRequest = {
      mode: request.mode,
      input: trimmed,
    };
    lastRequestRef.current = normalizedRequest;
    const isDemoAtStart = demoMode;

    dispatch({ type: 'SCAN_START' });

    try {
      const result = await executeScan({
        request: normalizedRequest,
        demoMode: isDemoAtStart,
        apiBase,
        signal: controller.signal,
      });

      const entry = createHistoryEntry({
        mode: normalizedRequest.mode,
        input: normalizedRequest.input,
        result,
        isDemo: isDemoAtStart,
      });

      setHistory((prev) => {
        const next = prependHistory(prev, entry);
        saveHistory(next);
        return next;
      });

      dispatch({
        type: 'SCAN_SUCCESS',
        result,
        isDemo: isDemoAtStart,
        historyId: entry.id,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Scan request failed unexpectedly.';
      dispatch({ type: 'SCAN_ERROR', error: message });
    }
  };

  const handleScan = () => {
    void runScan({ mode, input: currentInput });
  };

  const handleRetry = () => {
    const fallbackRequest: ScanRequest = { mode, input: currentInput };
    void runScan(lastRequestRef.current ?? fallbackRequest);
  };

  const handleSelectHistory = (entry: HistoryEntry) => {
    abortControllerRef.current?.abort();
    setMode(entry.mode);
    if (entry.mode === 'text') {
      setTextInput(entry.input);
    } else {
      setUrlInput(entry.input);
    }
    lastRequestRef.current = { mode: entry.mode, input: entry.input };
    dispatch({ type: 'SELECT_HISTORY', entry });
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#E5E7EB]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[8px] focus:bg-[#22D3EE] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B0F14]"
      >
        Skip to main content
      </a>

      <header className="border-b border-[#1F2A37] bg-[#0B0F14]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <CyShieldLogo />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#E5E7EB] sm:text-xl whitespace-nowrap">
                  CyShield
                </h1>
                {demoMode && (
                  <span
                    data-testid="demo-data-badge"
                    className="rounded-[6px] border border-[#22D3EE]/50 bg-[#22D3EE]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#22D3EE] whitespace-nowrap"
                  >
                    DEMO DATA
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9CA3AF] sm:text-sm">
                Prompt Injection Detector · Llama Prompt Guard 2
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5 rounded-[8px] border border-[#1F2A37] bg-[#121821] px-3 py-1.5 min-h-[40px]">
              <span id="header-demo-label" className="text-xs font-medium text-[#E5E7EB] whitespace-nowrap">
                Demo mode
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                aria-labelledby="header-demo-label"
                onClick={() => setDemoMode((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  demoMode
                    ? 'border-[#22D3EE] bg-[#22D3EE]/20'
                    : 'border-[#1F2A37] bg-[#0B0F14]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    demoMode ? 'translate-x-5 bg-[#22D3EE]' : 'translate-x-1 bg-[#6B7280]'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              aria-controls="settings-panel"
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settingsOpen
                  ? 'border-[#22D3EE] bg-[#22D3EE]/10 text-[#22D3EE]'
                  : 'border-[#1F2A37] bg-[#121821] text-[#E5E7EB] hover:border-[#374151]'
              }`}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SettingsPanel
          isOpen={settingsOpen}
          apiBase={apiBase}
          demoMode={demoMode}
          onApiBaseChange={handleApiBaseChange}
          onResetApiBase={handleResetApiBase}
          onDemoModeChange={setDemoMode}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-8">
            <InputCard
              mode={mode}
              input={currentInput}
              isLoading={scanState.status === 'loading'}
              onModeChange={setMode}
              onInputChange={handleInputChange}
              onSelectSample={handleSelectSample}
              onScan={handleScan}
            />

            <ResultCard
              status={scanState.status}
              result={scanState.result}
              resultIsDemo={scanState.resultIsDemo}
              error={scanState.error}
              onRetry={handleRetry}
            />
          </div>

          <div className="lg:col-span-4">
            <HistoryList
              entries={history}
              activeId={scanState.activeHistoryId}
              onSelect={handleSelectHistory}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
