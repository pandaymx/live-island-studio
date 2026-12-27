import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Download, ShieldAlert, Terminal } from 'lucide-react';
import { buildDispatchDto } from '../core/payloads';
import type {
  LiveIslandState,
  ValidationSummary,
  VendorId,
  VendorPayloadOutput,
} from '../core/types';
import { VENDOR_ORDER, VENDOR_SPECS } from '../core/vendors';
import { RULE_CATALOG } from '../core/validator';

type InspectorTab = VendorId | 'dto' | 'rules';
type FormatMode = 'json' | 'curl';

interface PayloadInspectorProps {
  state: LiveIslandState;
  activeTab: InspectorTab;
  payloads: Record<VendorId, VendorPayloadOutput>;
  validation: ValidationSummary;
  onSelectTab: (tab: InspectorTab) => void;
  onCopy: (text: string, label: string) => void;
  onExportRules: () => void;
}

export function PayloadInspector({
  state,
  activeTab,
  payloads,
  validation,
  onSelectTab,
  onCopy,
  onExportRules,
}: PayloadInspectorProps) {
  const [formatMode, setFormatMode] = useState<FormatMode>('json');

  const isVendorTab = VENDOR_ORDER.includes(activeTab as VendorId);
  const currentPayload = isVendorTab ? payloads[activeTab as VendorId] : null;
  const currentSpec = isVendorTab ? VENDOR_SPECS[activeTab as VendorId] : null;

  const dtoObj = buildDispatchDto(state);
  const dtoText = JSON.stringify(dtoObj, null, 2);

  const renderIssueIcon = (severity: 'error' | 'warn' | 'pass') => {
    if (severity === 'error') {
      return <ShieldAlert size={13} style={{ color: 'var(--status-error)' }} />;
    }
    if (severity === 'warn') {
      return <AlertTriangle size={13} style={{ color: 'var(--status-warn)' }} />;
    }
    return <CheckCircle2 size={13} style={{ color: 'var(--status-safe)' }} />;
  };

  const scopedIssues =
    activeTab === 'rules'
      ? validation.issues
      : isVendorTab
        ? validation.issues.filter((i) => i.vendorId === activeTab || i.vendorId === 'all')
        : validation.issues.filter((i) => i.category !== 'truncation');

  const sortedIssues = [...scopedIssues].sort((a, b) => {
    const rank = { error: 0, warn: 1, pass: 2 };
    return rank[a.severity] - rank[b.severity];
  });

  return (
    <aside className="pane pane-right">
      <div className="inspector-tabs" role="tablist" aria-label="Payload 与校验面板">
        {VENDOR_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`inspector-tab ${activeTab === id ? 'active' : ''}`}
            onClick={() => onSelectTab(id)}
          >
            {VENDOR_SPECS[id].shortName}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dto'}
          className={`inspector-tab ${activeTab === 'dto' ? 'active' : ''}`}
          onClick={() => onSelectTab('dto')}
        >
          Unified DTO
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rules'}
          className={`inspector-tab ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => onSelectTab('rules')}
        >
          全部规则 ({RULE_CATALOG.length})
        </button>
      </div>

      {isVendorTab && currentPayload && (
        <div className="inspector-subhead">
          <div className="seg-group" style={{ width: 138 }}>
            <button
              type="button"
              className={`seg-btn ${formatMode === 'json' ? 'active' : ''}`}
              onClick={() => setFormatMode('json')}
            >
              JSON
            </button>
            <button
              type="button"
              className={`seg-btn ${formatMode === 'curl' ? 'active' : ''}`}
              onClick={() => setFormatMode('curl')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Terminal size={10} />
                cURL
              </span>
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() =>
                onCopy(
                  formatMode === 'json'
                    ? JSON.stringify(currentPayload.body, null, 2)
                    : currentPayload.curlSnippet,
                  `${currentPayload.vendorName} ${formatMode.toUpperCase()}`,
                )
              }
            >
              <Copy size={11} />
              <span>复制</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'dto' && (
        <div className="inspector-subhead">
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
            LiveActivityDispatchReqDTO（Unified Dispatch Contract）
          </span>
          <button
            type="button"
            className="btn btn-xs"
            onClick={() => onCopy(dtoText, '统一调度 DTO')}
          >
            <Copy size={11} />
            <span>复制 DTO</span>
          </button>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="inspector-subhead">
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
            错误 {validation.errorCount} · 警告 {validation.warnCount} · 通过 {validation.passCount}
          </span>
          <button type="button" className="btn btn-xs btn-blue" onClick={onExportRules}>
            <Download size={11} />
            <span>导出规则 JSON</span>
          </button>
        </div>
      )}

      <div className="pane-scroll">
        {isVendorTab && currentPayload && currentSpec && (
          <>
            <div className="notice-banner">
              <strong style={{ color: currentSpec.accentColor }}>{currentSpec.name}</strong> —{' '}
              {currentSpec.quirkNote}
            </div>

            <div className="endpoint-box">
              <span className="endpoint-method">{currentPayload.method}</span>
              <span>{currentPayload.endpoint}</span>
            </div>

            {/* Byte budget bar */}
            <div className="field">
              <div className="field-label">
                <span>字节预算（{currentPayload.byteLimitScope}）</span>
                <span
                  className={`field-meter-text ${
                    currentPayload.measuredBytes > currentPayload.byteLimit
                      ? 'overflow'
                      : currentPayload.measuredBytes > currentPayload.byteLimit * 0.8
                        ? 'warn'
                        : 'safe'
                  }`}
                >
                  {currentPayload.measuredBytes} / {currentPayload.byteLimit} B
                </span>
              </div>
              <div className="meter-track">
                <div
                  className={`meter-fill ${
                    currentPayload.measuredBytes > currentPayload.byteLimit
                      ? 'overflow'
                      : currentPayload.measuredBytes > currentPayload.byteLimit * 0.8
                        ? 'warn'
                        : 'safe'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((currentPayload.measuredBytes / currentPayload.byteLimit) * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Headers */}
            <div className="kv-headers">
              {Object.entries(currentPayload.headers).map(([k, v]) => (
                <div key={k} className="kv-row">
                  <span className="kv-key">{k}:</span>
                  <span className="kv-val">{v}</span>
                </div>
              ))}
            </div>

            {/* Body */}
            <pre className="code-block">
              {formatMode === 'json'
                ? JSON.stringify(currentPayload.body, null, 2)
                : currentPayload.curlSnippet}
            </pre>

            {/* Scoped Validation */}
            <div style={{ marginTop: 14 }}>
              <div className="ctrl-title" style={{ marginBottom: 8, display: 'block' }}>
                当前通道校验结果（{sortedIssues.length}）
              </div>
              {sortedIssues.map((issue) => (
                <div key={issue.id} className={`issue-card ${issue.severity}`}>
                  <div className="issue-head">
                    <span className="issue-title">
                      {renderIssueIcon(issue.severity)}
                      {issue.title}
                    </span>
                    <span className="issue-code">{issue.code}</span>
                  </div>
                  <div className="issue-detail">{issue.detail}</div>
                  {issue.suggestion && (
                    <div className="issue-suggestion">建议：{issue.suggestion}</div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'dto' && (
          <>
            <div className="notice-banner">
              业务服务统一调用 <code>LiveActivityDispatcher.dispatch(dto)</code>
              ，再由推送路由层根据设备厂商分发到小米 / 华为 / OPPO / vivo / APNs 适配器。
            </div>
            <pre className="code-block">{dtoText}</pre>
          </>
        )}

        {activeTab === 'rules' && (
          <>
            <div className="ctrl-title" style={{ marginBottom: 8, display: 'block' }}>
              实时校验明细（{sortedIssues.length} 项）
            </div>
            {sortedIssues.map((issue) => (
              <div key={issue.id} className={`issue-card ${issue.severity}`}>
                <div className="issue-head">
                  <span className="issue-title">
                    {renderIssueIcon(issue.severity)}
                    {issue.title}
                  </span>
                  <span className="issue-code">{issue.code}</span>
                </div>
                <div className="issue-detail">{issue.detail}</div>
                {issue.suggestion && (
                  <div className="issue-suggestion">建议：{issue.suggestion}</div>
                )}
              </div>
            ))}

            <div
              className="ctrl-title"
              style={{ marginTop: 16, marginBottom: 8, display: 'block' }}
            >
              规则目录基线（可导出供 CI / 后端使用）
            </div>
            {RULE_CATALOG.map((rule) => (
              <div key={rule.code} className="issue-card">
                <div className="issue-head">
                  <span
                    className="issue-title"
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}
                  >
                    {rule.code}
                  </span>
                  <span className={`sev-chip ${rule.severity === 'error' ? 'overflow' : 'warn'}`}>
                    {rule.severity.toUpperCase()}
                  </span>
                </div>
                <div className="issue-detail">{rule.summary}</div>
                <div className="issue-detail" style={{ marginTop: 3, color: 'var(--text-muted)' }}>
                  阈值: {rule.threshold} · 来源: {rule.reference}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  );
}
