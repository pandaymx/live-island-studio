import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileCode2,
  MapPin,
  Pause,
  Play,
  QrCode,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { PRESETS, SCENARIO_META } from '../core/presets';
import type { ScenarioKind, ValidationSummary } from '../core/types';

interface TopBarProps {
  scenario: ScenarioKind;
  activePresetId: string;
  validation: ValidationSummary;
  isTicking: boolean;
  onSelectScenario: (scenario: ScenarioKind) => void;
  onSelectPreset: (presetId: string) => void;
  onToggleTicking: () => void;
  onExportBundle: () => void;
  onExportRules: () => void;
}

const SCENARIO_ICONS: Record<ScenarioKind, typeof Clock> = {
  ACTIVITY_COUNTDOWN: Clock,
  MEETING_POINT_NAV: MapPin,
  CHECKIN_QUEUE: QrCode,
};

export function TopBar({
  scenario,
  activePresetId,
  validation,
  isTicking,
  onSelectScenario,
  onSelectPreset,
  onToggleTicking,
  onExportBundle,
  onExportRules,
}: TopBarProps) {
  const scenarios: ScenarioKind[] = ['ACTIVITY_COUNTDOWN', 'MEETING_POINT_NAV', 'CHECKIN_QUEUE'];

  return (
    <header className="topbar">
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <Sparkles size={16} />
        </div>
        <div>
          <div className="brand-title">Live Island Studio</div>
          <div className="brand-sub">五端实况通知仿真 · Payload 编排与截断沙盒</div>
        </div>
      </div>

      <nav className="scenario-tabs" aria-label="业务场景切换">
        {scenarios.map((key) => {
          const Icon = SCENARIO_ICONS[key];
          return (
            <button
              key={key}
              type="button"
              className={`scenario-tab ${scenario === key ? 'active' : ''}`}
              onClick={() => onSelectScenario(key)}
            >
              <Icon size={13} />
              <span>{SCENARIO_META[key].label}</span>
            </button>
          );
        })}
      </nav>

      <div className="topbar-actions">
        <select
          className="preset-select"
          value={activePresetId}
          aria-label="选择预设场景"
          onChange={(e) => onSelectPreset(e.target.value)}
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.tag}] {p.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn"
          title={isTicking ? '暂停实时倒计时' : '开启实时倒计时'}
          onClick={onToggleTicking}
        >
          {isTicking ? <Pause size={13} /> : <Play size={13} />}
          <span>{isTicking ? '暂停' : '走表'}</span>
        </button>

        <div className={`health-pill ${validation.overallStatus}`}>
          {validation.overallStatus === 'pass' ? (
            <CheckCircle2 size={13} />
          ) : validation.overallStatus === 'warn' ? (
            <AlertTriangle size={13} />
          ) : (
            <ShieldAlert size={13} />
          )}
          <span>
            {validation.errorCount > 0
              ? `${validation.errorCount} 错误 · ${validation.warnCount} 警告`
              : validation.warnCount > 0
                ? `${validation.warnCount} 警告`
                : `${validation.passCount} 项通过`}
          </span>
        </div>

        <button type="button" className="btn btn-blue" onClick={onExportRules}>
          <FileCode2 size={13} />
          <span>规则 JSON</span>
        </button>

        <button type="button" className="btn btn-primary" onClick={onExportBundle}>
          <Download size={13} />
          <span>导出 5 厂商包</span>
        </button>
      </div>
    </header>
  );
}
