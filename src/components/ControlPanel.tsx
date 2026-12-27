import { GitCommitHorizontal, Link2, SlidersHorizontal, Sparkles, Type, Wand2 } from 'lucide-react';
import { HIGHLIGHT_SWATCHES, LIFECYCLE_STEPS, deriveShortCapsuleText } from '../core/presets';
import { getWorstSlotAcrossVendors } from '../core/truncation';
import type {
  FontScaleOption,
  LiveAction,
  LiveIslandState,
  LivePhase,
  ScreenWidthClass,
  SlotKey,
  VendorId,
  VendorTruncationReport,
  WallpaperTheme,
} from '../core/types';
import { SCREEN_WIDTH_FACTORS } from '../core/vendors';

interface ControlPanelProps {
  state: LiveIslandState;
  truncations: Record<VendorId, VendorTruncationReport>;
  onPatch: (patch: Partial<LiveIslandState>) => void;
  onApplyLifecycle: (stepId: string) => void;
  onAutoFit: () => void;
}

const FONT_SCALES: FontScaleOption[] = [0.85, 1, 1.15, 1.3];
const WALLPAPERS: Array<{ id: WallpaperTheme; label: string }> = [
  { id: 'night-trail', label: '夜跑暗色' },
  { id: 'aurora-glass', label: '极光毛玻璃' },
  { id: 'daylight-minimal', label: '日光浅色' },
];

export function ControlPanel({
  state,
  truncations,
  onPatch,
  onApplyLifecycle,
  onAutoFit,
}: ControlPanelProps) {
  const worstMeter = (slotKey: SlotKey) => {
    const worst = getWorstSlotAcrossVendors(truncations, slotKey);
    const pct = Math.min(100, Math.round(worst.ratio * 100));
    return { worst, pct };
  };

  const titleM = worstMeter('expandedTitle');
  const subM = worstMeter('lockSubTitle');
  const capM = worstMeter('capsule');
  const statusM = worstMeter('statusBadge');

  const derivedCapsule = deriveShortCapsuleText(state);

  return (
    <aside className="pane pane-left">
      <div className="pane-scroll">
        {/* Lifecycle & State Machine */}
        <section className="ctrl-section">
          <div className="ctrl-section-head">
            <span className="ctrl-title">
              <GitCommitHorizontal size={13} />
              生命周期推演
            </span>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => onPatch({ sequence: state.sequence + 1 })}
            >
              seq +1 ({state.sequence})
            </button>
          </div>

          <div className="lifecycle-bar">
            {LIFECYCLE_STEPS.map((step) => {
              const active =
                state.action === step.action &&
                state.phase === step.phase &&
                (step.id !== 'step-nav' ? true : state.scenario === 'MEETING_POINT_NAV');
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`lifecycle-step ${active ? 'active' : ''}`}
                  title={step.label}
                  onClick={() => onApplyLifecycle(step.id)}
                >
                  {step.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="row-2">
            <div className="field">
              <label className="field-label">指令 Action</label>
              <select
                className="select"
                value={state.action}
                onChange={(e) => {
                  const action = e.target.value as LiveAction;
                  onPatch({
                    action,
                    sequence: state.sequence + 1,
                    dismissAfterSeconds: action === 'END' ? 900 : 0,
                  });
                }}
              >
                <option value="START">START (上岛/创建)</option>
                <option value="UPDATE">UPDATE (原地刷新)</option>
                <option value="END">END (终态下岛)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">业务阶段 Phase</label>
              <select
                className="select"
                value={state.phase}
                onChange={(e) =>
                  onPatch({
                    phase: e.target.value as LivePhase,
                    sequence: state.sequence + 1,
                  })
                }
              >
                <option value="UPCOMING">UPCOMING · 待出发</option>
                <option value="CHECKIN_OPEN">CHECKIN_OPEN · 检票中</option>
                <option value="PARTIAL_CHECKED_IN">PARTIAL · 部分已签</option>
                <option value="ALL_CHECKED_IN">ALL · 全部已签</option>
                <option value="CANCELED">CANCELED · 已取消</option>
                <option value="ENDED">ENDED · 已结束</option>
              </select>
            </div>
          </div>
        </section>

        {/* Copy & Truncation Meters */}
        <section className="ctrl-section">
          <div className="ctrl-section-head">
            <span className="ctrl-title">
              <Type size={13} />
              文案与截断预算
            </span>
            <button type="button" className="btn btn-xs btn-blue" onClick={onAutoFit}>
              <Wand2 size={11} />
              <span>一键精简</span>
            </button>
          </div>

          <div className="field">
            <div className="field-label">
              <span>主标题（title）</span>
              <span className={`field-meter-text ${titleM.worst.severity}`}>
                最严 {titleM.worst.usedUnits}/{titleM.worst.effectiveLimit}u
              </span>
            </div>
            <input
              className="input"
              value={state.title}
              onChange={(e) => onPatch({ title: e.target.value })}
              placeholder="例如：奥森夜跑 10KM 荧光局"
            />
            <div className="meter-track">
              <div
                className={`meter-fill ${titleM.worst.severity}`}
                style={{ width: `${titleM.pct}%` }}
              />
            </div>
          </div>

          <div className="field">
            <div className="field-label">
              <span>副标题 / 集合点（subTitle）</span>
              <span className={`field-meter-text ${subM.worst.severity}`}>
                最严 {subM.worst.usedUnits}/{subM.worst.effectiveLimit}u
              </span>
            </div>
            <textarea
              className="textarea"
              value={state.subTitle}
              onChange={(e) => onPatch({ subTitle: e.target.value })}
              placeholder="集合时间与具体地点"
            />
            <div className="meter-track">
              <div
                className={`meter-fill ${subM.worst.severity}`}
                style={{ width: `${subM.pct}%` }}
              />
            </div>
          </div>

          <div className="row-2">
            <div className="field">
              <div className="field-label">
                <span>状态角标</span>
                <span className={`field-meter-text ${statusM.worst.severity}`}>
                  {statusM.worst.usedUnits}/{statusM.worst.effectiveLimit}u
                </span>
              </div>
              <input
                className="input"
                value={state.statusText}
                onChange={(e) => onPatch({ statusText: e.target.value })}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>胶囊覆写</span>
                <span className={`field-meter-text ${capM.worst.severity}`}>
                  {capM.worst.usedUnits}/{capM.worst.effectiveLimit}u
                </span>
              </div>
              <input
                className="input"
                value={state.capsuleOverride}
                onChange={(e) => onPatch({ capsuleOverride: e.target.value })}
                placeholder={`自动: ${derivedCapsule}`}
              />
            </div>
          </div>
          <div className="meter-track">
            <div
              className={`meter-fill ${capM.worst.severity}`}
              style={{ width: `${capM.pct}%` }}
            />
          </div>
        </section>

        {/* Scenario Parameters */}
        <section className="ctrl-section">
          <div className="ctrl-section-head">
            <span className="ctrl-title">
              <SlidersHorizontal size={13} />
              场景参数调节
            </span>
          </div>

          {state.scenario === 'ACTIVITY_COUNTDOWN' && (
            <div className="field">
              <div className="field-label">
                <span>出发倒计时</span>
                <span className="field-meter-text">
                  {state.countdownMinutes} 分{' '}
                  {String(state.countdownSecondsRemainder).padStart(2, '0')} 秒
                </span>
              </div>
              <input
                type="range"
                className="range-input"
                min={0}
                max={180}
                value={state.countdownMinutes}
                onChange={(e) =>
                  onPatch({
                    countdownMinutes: Number(e.target.value),
                    statusText:
                      Number(e.target.value) > 0 ? `${Number(e.target.value)}分后出发` : '即将开始',
                  })
                }
              />
            </div>
          )}

          {state.scenario === 'MEETING_POINT_NAV' && (
            <>
              <div className="field">
                <label className="field-label">集合点名称</label>
                <input
                  className="input"
                  value={state.meetingPoint}
                  onChange={(e) => onPatch({ meetingPoint: e.target.value })}
                />
              </div>
              <div className="row-2">
                <div className="field">
                  <div className="field-label">
                    <span>距集合点</span>
                    <span className="field-meter-text">{state.distanceMeters}m</span>
                  </div>
                  <input
                    type="range"
                    className="range-input"
                    min={0}
                    max={1800}
                    step={20}
                    value={state.distanceMeters}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      const eta = Math.max(0, Math.round(d / 80));
                      onPatch({
                        distanceMeters: d,
                        etaMinutes: eta,
                        subTitle: `距${state.meetingPoint} ${d}m · 步行 ${eta} 分`,
                        statusText: d <= 25 ? '已抵达' : `${d}m·${eta}分`,
                      });
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field-label">步行 ETA (分)</label>
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => onPatch({ etaMinutes: Math.max(0, state.etaMinutes - 1) })}
                    >
                      −
                    </button>
                    <span>{state.etaMinutes}</span>
                    <button
                      type="button"
                      onClick={() => onPatch({ etaMinutes: state.etaMinutes + 1 })}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="row-2" style={{ marginTop: 8 }}>
            <div className="field">
              <label className="field-label">已核销人数</label>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() =>
                    onPatch({
                      checkedInCount: Math.max(0, state.checkedInCount - 1),
                    })
                  }
                >
                  −
                </button>
                <span>{state.checkedInCount}</span>
                <button
                  type="button"
                  onClick={() => onPatch({ checkedInCount: state.checkedInCount + 1 })}
                >
                  +
                </button>
              </div>
            </div>
            <div className="field">
              <label className="field-label">报名总人数</label>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => onPatch({ totalCount: Math.max(1, state.totalCount - 1) })}
                >
                  −
                </button>
                <span>{state.totalCount}</span>
                <button type="button" onClick={() => onPatch({ totalCount: state.totalCount + 1 })}>
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="row-2" style={{ marginTop: 8 }}>
            <div className="field">
              <label className="field-label">检票口标签</label>
              <input
                className="input"
                value={state.gateLabel}
                onChange={(e) => onPatch({ gateLabel: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">前方排队组数</label>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => onPatch({ queueAhead: Math.max(0, state.queueAhead - 1) })}
                >
                  −
                </button>
                <span>{state.queueAhead}</span>
                <button type="button" onClick={() => onPatch({ queueAhead: state.queueAhead + 1 })}>
                  +
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Visual Stress Test */}
        <section className="ctrl-section">
          <div className="ctrl-section-head">
            <span className="ctrl-title">
              <Sparkles size={13} />
              多机压测与外观
            </span>
          </div>

          <div className="field">
            <label className="field-label">系统字体缩放（fontScale）</label>
            <div className="seg-group">
              {FONT_SCALES.map((scale) => (
                <button
                  key={scale}
                  type="button"
                  className={`seg-btn ${state.fontScale === scale ? 'active' : ''}`}
                  onClick={() => onPatch({ fontScale: scale })}
                >
                  {scale}x
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">屏幕宽度档位</label>
            <div className="seg-group">
              {(Object.keys(SCREEN_WIDTH_FACTORS) as ScreenWidthClass[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`seg-btn ${state.screenWidthClass === w ? 'active' : ''}`}
                  onClick={() => onPatch({ screenWidthClass: w })}
                >
                  {SCREEN_WIDTH_FACTORS[w].dp}dp
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">锁屏壁纸环境</label>
            <div className="seg-group">
              {WALLPAPERS.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  className={`seg-btn ${state.wallpaperTheme === wp.id ? 'active' : ''}`}
                  onClick={() => onPatch({ wallpaperTheme: wp.id })}
                >
                  {wp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">
              <span>岛内高亮强调色</span>
              <span className="field-meter-text">{state.highlightColor}</span>
            </label>
            <div className="swatch-row">
              {HIGHLIGHT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  className={`swatch ${state.highlightColor.toLowerCase() === sw.hex.toLowerCase() ? 'active' : ''}`}
                  style={{ background: sw.hex }}
                  title={sw.label}
                  onClick={() => onPatch({ highlightColor: sw.hex })}
                />
              ))}
            </div>
          </div>

          <label className="toggle-row">
            <span>显示截断红/黄虚线框</span>
            <input
              type="checkbox"
              checked={state.showTruncationOverlay}
              onChange={(e) => onPatch({ showTruncationOverlay: e.target.checked })}
            />
          </label>
          <label className="toggle-row">
            <span>OPPO 手表跨端流转（OPWW235）</span>
            <input
              type="checkbox"
              checked={state.watchCrossSync}
              onChange={(e) => onPatch({ watchCrossSync: e.target.checked })}
            />
          </label>
        </section>

        {/* Routing & Timeout */}
        <section className="ctrl-section">
          <div className="ctrl-section-head">
            <span className="ctrl-title">
              <Link2 size={13} />
              深链与超时配置
            </span>
          </div>

          <div className="field">
            <label className="field-label">DeepLink</label>
            <input
              className="input mono-input"
              value={state.deepLink}
              onChange={(e) => onPatch({ deepLink: e.target.value })}
            />
          </div>

          <div className="row-2">
            <div className="field">
              <label className="field-label">存活 timeout (s)</label>
              <input
                type="number"
                className="input mono-input"
                value={state.timeoutSeconds}
                onChange={(e) => onPatch({ timeoutSeconds: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label className="field-label">END 滞留 (s)</label>
              <input
                type="number"
                className="input mono-input"
                value={state.dismissAfterSeconds}
                onChange={(e) => onPatch({ dismissAfterSeconds: Number(e.target.value) })}
              />
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
