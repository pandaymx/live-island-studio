export type VendorId = 'xiaomi' | 'vivo' | 'huawei' | 'oppo' | 'ios';

export type ScenarioKind = 'ACTIVITY_COUNTDOWN' | 'MEETING_POINT_NAV' | 'CHECKIN_QUEUE';

export type LiveAction = 'START' | 'UPDATE' | 'END';

export type LivePhase =
  'UPCOMING' | 'CHECKIN_OPEN' | 'PARTIAL_CHECKED_IN' | 'ALL_CHECKED_IN' | 'CANCELED' | 'ENDED';

export type SurfaceMode = 'ALL' | 'CAPSULE' | 'EXPANDED' | 'LOCKSCREEN';

export type ScreenWidthClass = 'compact' | 'standard' | 'large';

export type WallpaperTheme = 'night-trail' | 'aurora-glass' | 'daylight-minimal';

export type FontScaleOption = 0.85 | 1 | 1.15 | 1.3;

export type CapsulePlacement = 'punch-hole' | 'left-status' | 'dynamic-island';

export type SlotKey =
  'capsule' | 'expandedTitle' | 'expandedSubTitle' | 'lockTitle' | 'lockSubTitle' | 'statusBadge';

export type TruncationSeverity = 'safe' | 'warn' | 'overflow';

export type ValidationSeverity = 'error' | 'warn' | 'pass';

export interface SlotBudget {
  key: SlotKey;
  label: string;
  maxUnits: number;
  description: string;
}

export interface VendorSpec {
  id: VendorId;
  name: string;
  shortName: string;
  osName: string;
  islandName: string;
  channelMode: string;
  accentColor: string;
  badgeBg: string;
  capsulePlacement: CapsulePlacement;
  payloadLimitBytes: number;
  payloadLimitLabel: string;
  endpointLabel: string;
  supportsWatchSync?: boolean;
  slots: Record<SlotKey, SlotBudget>;
  quirkNote: string;
}

export interface LiveIslandState {
  scenario: ScenarioKind;
  action: LiveAction;
  phase: LivePhase;
  sessionId: string;
  bizType: string;
  bizId: string;
  activityId: string;
  externalActivityId: number;
  sequence: number;
  title: string;
  subTitle: string;
  statusText: string;
  capsuleOverride: string;
  meetingPoint: string;
  distanceMeters: number;
  etaMinutes: number;
  gateLabel: string;
  queueAhead: number;
  checkedInCount: number;
  totalCount: number;
  countdownMinutes: number;
  countdownSecondsRemainder: number;
  timeoutSeconds: number;
  dismissAfterSeconds: number;
  highlightColor: string;
  deepLink: string;
  appPackage: string;
  iosBundleId: string;
  deviceToken: string;
  updateToken: string;
  fontScale: FontScaleOption;
  screenWidthClass: ScreenWidthClass;
  wallpaperTheme: WallpaperTheme;
  showTruncationOverlay: boolean;
  watchCrossSync: boolean;
}

export interface SlotMeasurement {
  key: SlotKey;
  label: string;
  originalText: string;
  displayText: string;
  usedUnits: number;
  effectiveLimit: number;
  ratio: number;
  overflowUnits: number;
  truncated: boolean;
  severity: TruncationSeverity;
}

export interface VendorTruncationReport {
  vendorId: VendorId;
  vendorName: string;
  effectiveScaleFactor: number;
  slots: Record<SlotKey, SlotMeasurement>;
  slotList: SlotMeasurement[];
  overflowCount: number;
  warnCount: number;
  worstSeverity: TruncationSeverity;
}

export interface VendorPayloadOutput {
  vendorId: VendorId;
  vendorName: string;
  channelMode: string;
  method: 'POST';
  endpoint: string;
  headers: Record<string, string>;
  contentType: 'application/json' | 'application/x-www-form-urlencoded';
  /** Parsed object structure for interactive JSON inspection */
  body: Record<string, unknown>;
  /** Raw form fields if the vendor API accepts form-urlencoded */
  formFields?: Record<string, string>;
  /** UTF-8 byte size measured against vendor limit field */
  measuredBytes: number;
  byteLimit: number;
  byteLimitScope: string;
  curlSnippet: string;
}

export interface ValidationIssue {
  id: string;
  code: string;
  category: 'truncation' | 'protocol' | 'size' | 'routing' | 'compliance' | 'ux';
  severity: ValidationSeverity;
  vendorId: VendorId | 'all';
  title: string;
  detail: string;
  actual?: string;
  limit?: string;
  suggestion?: string;
}

export interface ValidationSummary {
  issues: ValidationIssue[];
  errorCount: number;
  warnCount: number;
  passCount: number;
  overallStatus: ValidationSeverity;
}

export interface RuleDefinition {
  code: string;
  category: ValidationIssue['category'];
  severity: Exclude<ValidationSeverity, 'pass'>;
  scope: VendorId | 'all';
  summary: string;
  threshold: string;
  reference: string;
}

export interface RuleSpecDocument {
  schemaVersion: string;
  generatedAt: string;
  product: string;
  vendors: Array<{
    id: VendorId;
    channelMode: string;
    payloadLimitBytes: number;
    capsuleMaxUnits: number;
    expandedTitleMaxUnits: number;
    lockTitleMaxUnits: number;
    lockSubTitleMaxUnits: number;
  }>;
  promoBlacklistWords: string[];
  rules: RuleDefinition[];
}

export interface PresetItem {
  id: string;
  label: string;
  tag: string;
  scenario: ScenarioKind;
  description: string;
  patch: Partial<LiveIslandState>;
}
