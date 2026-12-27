import { useCallback, useEffect, useMemo, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { PayloadInspector } from './components/PayloadInspector';
import { SimulatorStage } from './components/SimulatorStage';
import { TopBar } from './components/TopBar';
import { buildAllVendorPayloads, buildExportBundle } from './core/payloads';
import { INITIAL_STATE, LIFECYCLE_STEPS, PRESETS } from './core/presets';
import { autoFitCopyForAllVendors, measureAllVendorTruncations } from './core/truncation';
import type { LiveIslandState, ScenarioKind, SurfaceMode, VendorId } from './core/types';
import { VENDOR_ORDER } from './core/vendors';
import { exportRuleSpecification, validateLiveIsland } from './core/validator';
import './styles/studio.css';

const STORAGE_KEY = 'live_island_studio_v1';

function loadInitialState(): LiveIslandState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<LiveIslandState>;
    return { ...INITIAL_STATE, ...parsed };
  } catch {
    return INITIAL_STATE;
  }
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [state, setState] = useState<LiveIslandState>(loadInitialState);
  const [activePresetId, setActivePresetId] = useState<string>('countdown-standard');
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>('ALL');
  const [inspectorTab, setInspectorTab] = useState<VendorId | 'dto' | 'rules'>('xiaomi');
  const [expandedVendors, setExpandedVendors] = useState<Record<VendorId, boolean>>({
    xiaomi: true,
    vivo: false,
    huawei: false,
    oppo: false,
    ios: true,
  });
  const [isTicking, setIsTicking] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failures
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Optional 1-second live countdown ticker
  useEffect(() => {
    if (!isTicking) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.action === 'END' || prev.phase === 'CANCELED') return prev;
        if (prev.countdownSecondsRemainder > 0) {
          return {
            ...prev,
            countdownSecondsRemainder: prev.countdownSecondsRemainder - 1,
          };
        }
        if (prev.countdownMinutes > 0) {
          return {
            ...prev,
            countdownMinutes: prev.countdownMinutes - 1,
            countdownSecondsRemainder: 59,
          };
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTicking]);

  const truncations = useMemo(() => measureAllVendorTruncations(state), [state]);
  const payloads = useMemo(() => buildAllVendorPayloads(state), [state]);
  const validation = useMemo(() => validateLiveIsland(state), [state]);

  const selectedVendor: VendorId = VENDOR_ORDER.includes(inspectorTab as VendorId)
    ? (inspectorTab as VendorId)
    : 'xiaomi';

  const handlePatch = useCallback((patch: Partial<LiveIslandState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePresetId(presetId);
      setState((prev) => ({ ...prev, ...preset.patch }));
      showToast(`已切换预设：${preset.label}`);
    },
    [showToast],
  );

  const handleSelectScenario = useCallback(
    (scenario: ScenarioKind) => {
      const match = PRESETS.find((p) => p.scenario === scenario);
      if (match) {
        handleSelectPreset(match.id);
      } else {
        handlePatch({ scenario });
      }
    },
    [handlePatch, handleSelectPreset],
  );

  const handleApplyLifecycle = useCallback(
    (stepId: string) => {
      const step = LIFECYCLE_STEPS.find((s) => s.id === stepId);
      if (!step) return;
      setState((prev) => ({
        ...prev,
        ...step.patch,
        checkedInCount:
          step.phase === 'ALL_CHECKED_IN'
            ? prev.totalCount
            : step.phase === 'PARTIAL_CHECKED_IN'
              ? Math.max(1, Math.min(prev.totalCount - 1, Math.ceil(prev.totalCount / 2)))
              : (step.patch.checkedInCount ?? prev.checkedInCount),
        sequence: prev.sequence + 1,
      }));
      showToast(`已推演：${step.label}`);
    },
    [showToast],
  );

  const handleAutoFit = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ...autoFitCopyForAllVendors(prev),
    }));
    showToast('已按五大厂商最严预算精简文案');
  }, [showToast]);

  const handleToggleExpandVendor = useCallback((vendorId: VendorId) => {
    setExpandedVendors((prev) => ({ ...prev, [vendorId]: !prev[vendorId] }));
  }, []);

  const handleExpandAll = useCallback((expanded: boolean) => {
    setExpandedVendors({
      xiaomi: expanded,
      vivo: expanded,
      huawei: expanded,
      oppo: expanded,
      ios: expanded,
    });
  }, []);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`已复制 ${label}`);
      } catch {
        showToast('剪贴板写入失败，请手动复制');
      }
    },
    [showToast],
  );

  const handleExportBundle = useCallback(() => {
    downloadJsonFile(`live-island-payloads-seq${state.sequence}.json`, buildExportBundle(state));
    showToast('已导出 5 厂商 Payload 与统一调度 DTO 合集');
  }, [state, showToast]);

  const handleExportRules = useCallback(() => {
    downloadJsonFile('live-island-rules.json', exportRuleSpecification());
    showToast('已导出 live-island-rules.json');
  }, [showToast]);

  return (
    <div className="studio-shell">
      <TopBar
        scenario={state.scenario}
        activePresetId={activePresetId}
        validation={validation}
        isTicking={isTicking}
        onSelectScenario={handleSelectScenario}
        onSelectPreset={handleSelectPreset}
        onToggleTicking={() => setIsTicking((t) => !t)}
        onExportBundle={handleExportBundle}
        onExportRules={handleExportRules}
      />

      <div className="workspace-grid">
        <ControlPanel
          state={state}
          truncations={truncations}
          onPatch={handlePatch}
          onApplyLifecycle={handleApplyLifecycle}
          onAutoFit={handleAutoFit}
        />

        <SimulatorStage
          state={state}
          truncations={truncations}
          surfaceMode={surfaceMode}
          selectedVendor={selectedVendor}
          expandedVendors={expandedVendors}
          onChangeSurfaceMode={setSurfaceMode}
          onToggleExpandVendor={handleToggleExpandVendor}
          onExpandAll={handleExpandAll}
          onSelectVendor={(vendorId) => setInspectorTab(vendorId)}
        />

        <PayloadInspector
          state={state}
          activeTab={inspectorTab}
          payloads={payloads}
          validation={validation}
          onSelectTab={setInspectorTab}
          onCopy={handleCopy}
          onExportRules={handleExportRules}
        />
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
