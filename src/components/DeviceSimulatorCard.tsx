import { Check, Code2, MapPin, Ticket, Watch, Wifi } from 'lucide-react';
import { computeThreeSegmentProgress, resolvePhaseAccent } from '../core/presets';
import type {
  LiveIslandState,
  SurfaceMode,
  TruncationSeverity,
  VendorId,
  VendorTruncationReport,
} from '../core/types';
import { VENDOR_SPECS } from '../core/vendors';

interface DeviceSimulatorCardProps {
  vendorId: VendorId;
  state: LiveIslandState;
  report: VendorTruncationReport;
  surfaceMode: SurfaceMode;
  isSelected: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onInspectVendor: () => void;
}

function ringClass(show: boolean, sev: TruncationSeverity): string {
  if (!show) return '';
  if (sev === 'overflow') return 'slot-overflow-ring';
  if (sev === 'warn') return 'slot-warn-ring';
  return '';
}

function ThreeSegmentBar({ progress, isCanceled }: { progress: number; isCanceled: boolean }) {
  const clamped = isCanceled ? 0 : Math.min(100, Math.max(0, progress));
  const seg1 = (Math.min(34, clamped) / 34) * 100;
  const seg2 = (Math.max(0, Math.min(33, clamped - 34)) / 33) * 100;
  const seg3 = (Math.max(0, Math.min(33, clamped - 67)) / 33) * 100;

  return (
    <div>
      <div className="seg-progress">
        <div className="seg-bar">
          <div style={{ width: `${seg1}%`, background: '#4F8ED6' }} />
        </div>
        <div className="seg-bar">
          <div style={{ width: `${seg2}%`, background: '#22C55E' }} />
        </div>
        <div className="seg-bar">
          <div style={{ width: `${seg3}%`, background: '#10B981' }} />
        </div>
      </div>
      <div className="seg-labels">
        <span>待出发</span>
        <span>检票中</span>
        <span>已入场</span>
      </div>
    </div>
  );
}

function CheckinDots({
  checkedIn,
  total,
  accent,
}: {
  checkedIn: number;
  total: number;
  accent: string;
}) {
  const safeTotal = Math.min(5, Math.max(1, total));
  const safeChecked = Math.min(safeTotal, Math.max(0, checkedIn));
  return (
    <div className="checkin-dots" title={`已签到 ${checkedIn}/${total}`}>
      {Array.from({ length: safeTotal }).map((_, idx) => {
        const done = idx < safeChecked;
        return (
          <span
            key={idx}
            className={`checkin-dot ${done ? 'done' : ''}`}
            style={done ? { background: accent } : undefined}
          >
            {done ? <Check size={8} strokeWidth={3.2} /> : null}
          </span>
        );
      })}
    </div>
  );
}

export function DeviceSimulatorCard({
  vendorId,
  state,
  report,
  surfaceMode,
  isSelected,
  isExpanded,
  onToggleExpand,
  onInspectVendor,
}: DeviceSimulatorCardProps) {
  const spec = VENDOR_SPECS[vendorId];
  const progress = computeThreeSegmentProgress(state);
  const accent = resolvePhaseAccent(state.phase, state.highlightColor);
  const showOverlay = state.showTruncationOverlay;
  const isCanceled = state.phase === 'CANCELED';

  const capSlot = report.slots.capsule;
  const expTitleSlot = report.slots.expandedTitle;
  const expSubSlot = report.slots.expandedSubTitle;
  const lockTitleSlot = report.slots.lockTitle;
  const lockSubSlot = report.slots.lockSubTitle;
  const badgeSlot = report.slots.statusBadge;

  const showExpanded = surfaceMode === 'EXPANDED' || (surfaceMode === 'ALL' && isExpanded);
  const showLock = surfaceMode === 'ALL' || surfaceMode === 'LOCKSCREEN';

  const CapsuleIcon = state.scenario === 'MEETING_POINT_NAV' ? MapPin : Ticket;
  const capsuleEl = (
    <button
      type="button"
      className={`island-capsule vendor-${vendorId} ${ringClass(showOverlay, capSlot.severity)}`}
      onClick={onToggleExpand}
      title={`${spec.islandName} · 宽度 ${capSlot.usedUnits}/${capSlot.effectiveLimit}u（点击切换展开态）`}
    >
      <CapsuleIcon size={11} style={{ color: accent, flexShrink: 0 }} />
      {spec.capsulePlacement === 'punch-hole' && <span className="capsule-cam" />}
      {spec.capsulePlacement === 'dynamic-island' && <span className="capsule-cam" />}
      <span className="capsule-dot" style={{ background: accent }} />
      <span className="capsule-text" style={{ color: vendorId === 'ios' ? accent : '#fff' }}>
        {capSlot.displayText}
      </span>
    </button>
  );

  const footerRightText =
    state.phase === 'CANCELED'
      ? '报名已取消'
      : state.phase === 'ENDED'
        ? '活动已结束'
        : state.scenario === 'MEETING_POINT_NAV'
          ? '导航集合点 ›'
          : '查看电子票 ›';

  return (
    <article
      className={`device-card ${isSelected ? 'selected' : ''} ${
        report.overflowCount > 0 ? 'has-overflow' : ''
      }`}
    >
      <div className="device-head">
        <div className="device-id-group">
          <div className="vendor-dot" style={{ background: spec.badgeBg, color: spec.accentColor }}>
            {spec.shortName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="device-name">
              <span>{spec.name}</span>
            </div>
            <div className="device-os">
              {spec.osName} · {spec.channelMode}
            </div>
          </div>
        </div>

        <span className={`sev-chip ${report.worstSeverity}`}>
          {report.overflowCount > 0
            ? `${report.overflowCount} 截断`
            : report.warnCount > 0
              ? `${report.warnCount} 临界`
              : '全部安全'}
        </span>
      </div>

      {/* Screen */}
      <div
        className={`phone-screen wallpaper-${state.wallpaperTheme} screen-${state.screenWidthClass}`}
      >
        {/* Status Bar + Capsule */}
        <div className="status-bar">
          {spec.capsulePlacement === 'left-status' ? (
            <>
              <div className="status-left">
                <span>19:02</span>
                {capsuleEl}
              </div>
              <div className="status-icons">
                <Wifi size={11} />
                <span className="battery-icon" />
              </div>
            </>
          ) : (
            <>
              <span>19:02</span>
              {capsuleEl}
              <div className="status-icons">
                <Wifi size={11} />
                <span className="battery-icon" />
              </div>
            </>
          )}
        </div>

        {showLock && <div className="lock-clock">19:02</div>}

        {/* Expanded Island */}
        {showExpanded && (
          <div className={`island-expanded vendor-${vendorId}`}>
            <div className="surface-label">
              <span>{spec.islandName} · 展开态</span>
              <span>seq #{state.sequence}</span>
            </div>
            <div className="card-top">
              <div
                className="ticket-badge"
                style={{
                  background: `linear-gradient(135deg, ${state.highlightColor}, #23548C)`,
                }}
              >
                <CapsuleIcon size={15} />
              </div>
              <div className="card-titles">
                <div
                  className={`card-title ${ringClass(showOverlay, expTitleSlot.severity)}`}
                  style={{ fontSize: `${12.5 * Math.min(1.15, state.fontScale)}px` }}
                >
                  {expTitleSlot.displayText}
                </div>
                <div className={`card-sub ${ringClass(showOverlay, expSubSlot.severity)}`}>
                  {expSubSlot.displayText}
                </div>
              </div>
              <span
                className={`status-badge ${ringClass(showOverlay, badgeSlot.severity)}`}
                style={{
                  color: accent,
                  background: `${accent}24`,
                }}
              >
                {badgeSlot.displayText}
              </span>
            </div>
            <ThreeSegmentBar progress={progress} isCanceled={isCanceled} />
            <div className="card-footer">
              <CheckinDots
                checkedIn={state.checkedInCount}
                total={state.totalCount}
                accent={accent}
              />
              <span style={{ color: 'rgba(255,255,255,0.78)', fontWeight: 500 }}>
                {state.scenario === 'CHECKIN_QUEUE' && state.queueAhead > 0
                  ? `${state.gateLabel} · 排${state.queueAhead}组`
                  : `${state.checkedInCount}/${state.totalCount} 已签到`}
              </span>
              {spec.supportsWatchSync && state.watchCrossSync ? (
                <span className="watch-chip">
                  <Watch size={9} />
                  手表协同
                </span>
              ) : (
                <span style={{ color: accent, fontWeight: 600 }}>{footerRightText}</span>
              )}
            </div>
          </div>
        )}

        {/* Lockscreen Live Card */}
        {showLock && (
          <div className={`lock-card vendor-${vendorId}`}>
            <div className="surface-label">
              <span>锁屏实况卡片</span>
              <span>
                {state.action === 'END'
                  ? `将在 ${state.dismissAfterSeconds}s 收起`
                  : `${state.screenWidthClass === 'compact' ? '360dp' : state.screenWidthClass === 'large' ? '430dp' : '393dp'} · ${state.fontScale}x`}
              </span>
            </div>
            <div className="card-top">
              <div
                className="ticket-badge"
                style={{
                  background: `linear-gradient(135deg, ${state.highlightColor}, #23548C)`,
                }}
              >
                <CapsuleIcon size={15} />
              </div>
              <div className="card-titles">
                <div
                  className={`card-title ${ringClass(showOverlay, lockTitleSlot.severity)}`}
                  style={{ fontSize: `${12.5 * Math.min(1.18, state.fontScale)}px` }}
                >
                  {lockTitleSlot.displayText}
                </div>
                <div className={`card-sub ${ringClass(showOverlay, lockSubSlot.severity)}`}>
                  {lockSubSlot.displayText}
                </div>
              </div>
              <span
                className={`status-badge ${ringClass(showOverlay, badgeSlot.severity)}`}
                style={{
                  color: accent,
                  background: `${accent}24`,
                }}
              >
                {badgeSlot.displayText}
              </span>
            </div>

            <ThreeSegmentBar progress={progress} isCanceled={isCanceled} />

            <div className="card-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckinDots
                  checkedIn={state.checkedInCount}
                  total={state.totalCount}
                  accent={accent}
                />
                <span>
                  {state.scenario === 'MEETING_POINT_NAV'
                    ? `${state.meetingPoint}`
                    : state.gateLabel}
                </span>
              </div>
              <span
                style={{
                  color: isCanceled ? '#FB7185' : accent,
                  fontWeight: 600,
                }}
              >
                {footerRightText}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer stats + inspect action */}
      <div className="device-foot">
        <div className="device-metrics">
          <span className={`mini-stat ${capSlot.severity}`}>
            胶囊 {capSlot.usedUnits}/{capSlot.effectiveLimit}u
          </span>
          <span className={`mini-stat ${expTitleSlot.severity}`}>
            标题 {expTitleSlot.usedUnits}/{expTitleSlot.effectiveLimit}u
          </span>
        </div>
        <button type="button" className="btn btn-xs" onClick={onInspectVendor}>
          <Code2 size={11} />
          <span>Payload</span>
        </button>
      </div>
    </article>
  );
}
