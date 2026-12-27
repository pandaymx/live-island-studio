import { Layers, Maximize2, Minimize2, Smartphone } from 'lucide-react';
import { getPhaseLabel } from '../core/presets';
import type {
  LiveIslandState,
  SlotKey,
  SurfaceMode,
  VendorId,
  VendorTruncationReport,
} from '../core/types';
import { VENDOR_ORDER, VENDOR_SPECS } from '../core/vendors';
import { DeviceSimulatorCard } from './DeviceSimulatorCard';

interface SimulatorStageProps {
  state: LiveIslandState;
  truncations: Record<VendorId, VendorTruncationReport>;
  surfaceMode: SurfaceMode;
  selectedVendor: VendorId;
  expandedVendors: Record<VendorId, boolean>;
  onChangeSurfaceMode: (mode: SurfaceMode) => void;
  onToggleExpandVendor: (vendorId: VendorId) => void;
  onExpandAll: (expanded: boolean) => void;
  onSelectVendor: (vendorId: VendorId) => void;
}

const SURFACE_MODES: Array<{ id: SurfaceMode; label: string; icon: typeof Layers }> = [
  { id: 'ALL', label: '全形态矩阵', icon: Layers },
  { id: 'CAPSULE', label: '胶囊对比', icon: Minimize2 },
  { id: 'EXPANDED', label: '展开态对比', icon: Maximize2 },
  { id: 'LOCKSCREEN', label: '锁屏卡片', icon: Smartphone },
];

const MATRIX_SLOTS: Array<{ key: SlotKey; label: string }> = [
  { key: 'capsule', label: '胶囊摘要' },
  { key: 'expandedTitle', label: '展开标题' },
  { key: 'expandedSubTitle', label: '展开副标题' },
  { key: 'lockTitle', label: '锁屏标题' },
  { key: 'lockSubTitle', label: '锁屏副标题' },
  { key: 'statusBadge', label: '状态角标' },
];

export function SimulatorStage({
  state,
  truncations,
  surfaceMode,
  selectedVendor,
  expandedVendors,
  onChangeSurfaceMode,
  onToggleExpandVendor,
  onExpandAll,
  onSelectVendor,
}: SimulatorStageProps) {
  const totalOverflows = VENDOR_ORDER.reduce((sum, id) => sum + truncations[id].overflowCount, 0);

  return (
    <main className="pane pane-center">
      <div className="stage-toolbar">
        <div className="mode-pills" role="tablist" aria-label="形态切换">
          {SURFACE_MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={surfaceMode === id}
              className={`mode-pill ${surfaceMode === id ? 'active' : ''}`}
              onClick={() => onChangeSurfaceMode(id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Icon size={12} />
                {label}
              </span>
            </button>
          ))}
        </div>

        <div className="stage-meta">
          <span>
            阶段: <strong>{getPhaseLabel(state.phase)}</strong>
          </span>
          <span>seq #{state.sequence}</span>
          {surfaceMode === 'ALL' && (
            <>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => onExpandAll(true)}
              >
                全部展开
              </button>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => onExpandAll(false)}
              >
                全部收起
              </button>
            </>
          )}
        </div>
      </div>

      <div className="pane-scroll">
        <div className={`device-grid ${surfaceMode === 'CAPSULE' ? 'compact-view' : ''}`}>
          {VENDOR_ORDER.map((id) => (
            <DeviceSimulatorCard
              key={id}
              vendorId={id}
              state={state}
              report={truncations[id]}
              surfaceMode={surfaceMode}
              isSelected={selectedVendor === id}
              isExpanded={expandedVendors[id]}
              onToggleExpand={() => onToggleExpandVendor(id)}
              onInspectVendor={() => onSelectVendor(id)}
            />
          ))}
        </div>

        {/* Cross-vendor Truncation Tolerance Matrix */}
        <section className="matrix-card" aria-label="五大厂商截断宽容度矩阵">
          <div className="matrix-head">
            <div style={{ fontWeight: 700, fontSize: 12 }}>
              截断宽容度矩阵（等效全角汉字宽度 u · 缩放系数{' '}
              {truncations.xiaomi.effectiveScaleFactor}）
            </div>
            <span className={`sev-chip ${totalOverflows > 0 ? 'overflow' : 'safe'}`}>
              {totalOverflows > 0 ? `共 ${totalOverflows} 处截断` : '零截断'}
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>槽位</th>
                  {VENDOR_ORDER.map((id) => (
                    <th key={id}>{VENDOR_SPECS[id].shortName}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX_SLOTS.map(({ key, label }) => (
                  <tr key={key}>
                    <td style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</td>
                    {VENDOR_ORDER.map((id) => {
                      const m = truncations[id].slots[key];
                      return (
                        <td
                          key={id}
                          className={`matrix-cell ${m.severity}`}
                          title={`原文: ${m.originalText}\n渲染: ${m.displayText}`}
                        >
                          {m.usedUnits} / {m.effectiveLimit}u
                          {m.truncated ? ' ✂' : m.severity === 'warn' ? ' !' : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
