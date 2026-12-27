import type { LiveAction, LiveIslandState, LivePhase, PresetItem, ScenarioKind } from './types';

export const SCENARIO_META: Record<
  ScenarioKind,
  { label: string; shortLabel: string; description: string }
> = {
  ACTIVITY_COUNTDOWN: {
    label: '活动倒计时',
    shortLabel: '倒计时',
    description: '临场 180 分钟窗口触发上岛，实时展示出发倒计时与三段式进度',
  },
  MEETING_POINT_NAV: {
    label: '集合点导航',
    shortLabel: '导航',
    description: '实时距离与步行 ETA 胶囊引导，支持集合点临时变更 UPDATE 刷新',
  },
  CHECKIN_QUEUE: {
    label: '排队核销状态',
    shortLabel: '核销',
    description: '一人多票分批签到圆点进度、检票口排队组数与终态下岛收起',
  },
};

export const HIGHLIGHT_SWATCHES = [
  { label: '莓果红', hex: '#E41C5A' },
  { label: '小米暖橙', hex: '#FF6B35' },
  { label: '天青蓝', hex: '#8AC1FF' },
  { label: '流体云翠绿', hex: '#00C48C' },
  { label: '深蓝（低对比压测）', hex: '#1B2D52' },
];

export const INITIAL_STATE: LiveIslandState = {
  scenario: 'ACTIVITY_COUNTDOWN',
  action: 'START',
  phase: 'UPCOMING',
  sessionId: '1842900412',
  bizType: 'ACTIVITY_TICKET',
  bizId: '90048217',
  activityId: '510294',
  externalActivityId: 204819,
  sequence: 1,
  title: '奥森夜跑 10KM 荧光局',
  subTitle: '19:30 奥森南园南门广场',
  statusText: '28分后出发',
  capsuleOverride: '',
  meetingPoint: '奥森南园南门广场',
  distanceMeters: 680,
  etaMinutes: 9,
  gateLabel: '南门 A 口',
  queueAhead: 0,
  checkedInCount: 0,
  totalCount: 3,
  countdownMinutes: 28,
  countdownSecondsRemainder: 42,
  timeoutSeconds: 10800,
  dismissAfterSeconds: 0,
  highlightColor: '#E41C5A',
  deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294',
  appPackage: 'com.example.liveisland',
  iosBundleId: 'com.example.liveisland',
  deviceToken: 'demo_device_token_a8f92e14c703b95d226e10',
  updateToken: 'apns_upd_5c91de88a24b7f0391bc2a',
  fontScale: 1,
  screenWidthClass: 'standard',
  wallpaperTheme: 'night-trail',
  showTruncationOverlay: true,
  watchCrossSync: true,
};

export const PRESETS: PresetItem[] = [
  {
    id: 'countdown-standard',
    label: '活动倒计时 · 标准精简',
    tag: '全端绿灯',
    scenario: 'ACTIVITY_COUNTDOWN',
    description: '奥森夜跑 10KM 荧光局，文案已按五大系统最严预算优化',
    patch: {
      scenario: 'ACTIVITY_COUNTDOWN',
      action: 'START',
      phase: 'UPCOMING',
      sequence: 1,
      title: '奥森夜跑 10KM 荧光局',
      subTitle: '19:30 奥森南园南门广场',
      statusText: '28分后出发',
      capsuleOverride: '',
      meetingPoint: '奥森南园南门广场',
      distanceMeters: 680,
      etaMinutes: 9,
      gateLabel: '南门 A 口',
      queueAhead: 0,
      checkedInCount: 0,
      totalCount: 3,
      countdownMinutes: 28,
      countdownSecondsRemainder: 42,
      dismissAfterSeconds: 0,
      highlightColor: '#E41C5A',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294',
    },
  },
  {
    id: 'countdown-overflow',
    label: '活动倒计时 · 超长文案压测',
    tag: '截断告警',
    scenario: 'ACTIVITY_COUNTDOWN',
    description: '故意触发胶囊/标题超长与低合规词检测，用于观察各端截断差异',
    patch: {
      scenario: 'ACTIVITY_COUNTDOWN',
      action: 'UPDATE',
      phase: 'UPCOMING',
      sequence: 4,
      title: '2026秋季京郊香山红叶徒步轻越野暨摄影采风特别联名活动',
      subTitle: '周六 07:30 地铁西郊线香山站出站口东侧集合点广场领取荧光手环与物资包',
      statusText: '限时特惠待出发 1/4',
      capsuleOverride: '距出发还有28分钟',
      meetingPoint: '香山站出站口东侧集合点广场',
      distanceMeters: 1450,
      etaMinutes: 18,
      gateLabel: '东侧集合区',
      queueAhead: 0,
      checkedInCount: 0,
      totalCount: 4,
      countdownMinutes: 28,
      countdownSecondsRemainder: 15,
      dismissAfterSeconds: 0,
      highlightColor: '#FF6B35',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294',
    },
  },
  {
    id: 'nav-meeting-point',
    label: '集合点导航 · 亮马河桨板日落局',
    tag: '导航胶囊',
    scenario: 'MEETING_POINT_NAV',
    description: '距集合点 320m · 步行 4 分钟 · 燕莎桥东北口码头',
    patch: {
      scenario: 'MEETING_POINT_NAV',
      action: 'UPDATE',
      phase: 'UPCOMING',
      sequence: 2,
      title: '亮马河桨板日落局',
      subTitle: '距燕莎桥东北口码头 320m · 步行 4 分',
      statusText: '320m·4分',
      capsuleOverride: '',
      meetingPoint: '燕莎桥东北口码头',
      distanceMeters: 320,
      etaMinutes: 4,
      gateLabel: '2 号浮台',
      queueAhead: 0,
      checkedInCount: 0,
      totalCount: 2,
      countdownMinutes: 12,
      countdownSecondsRemainder: 20,
      dismissAfterSeconds: 0,
      highlightColor: '#00C48C',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294&tab=map',
    },
  },
  {
    id: 'nav-point-changed',
    label: '集合点导航 · 临时变更集结点',
    tag: '紧急变更',
    scenario: 'MEETING_POINT_NAV',
    description: '模拟领队临时更改集合点（北门→南门 2 号亭），序列号递增防乱序',
    patch: {
      scenario: 'MEETING_POINT_NAV',
      action: 'UPDATE',
      phase: 'CHECKIN_OPEN',
      sequence: 3,
      title: '【改点】奥森夜跑集合',
      subTitle: '已改至南门 2 号亭 · 距您 460m',
      statusText: '改南门2亭',
      capsuleOverride: '',
      meetingPoint: '南门 2 号亭',
      distanceMeters: 460,
      etaMinutes: 6,
      gateLabel: '南门 2 号亭',
      queueAhead: 0,
      checkedInCount: 0,
      totalCount: 3,
      countdownMinutes: 6,
      countdownSecondsRemainder: 50,
      dismissAfterSeconds: 0,
      highlightColor: '#FF6B35',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294&tab=map',
    },
  },
  {
    id: 'checkin-queue-partial',
    label: '排队核销 · 一人多票分批签到',
    tag: '分批核销',
    scenario: 'CHECKIN_QUEUE',
    description: '798 胶片暗房体验：已签到 2/4 人，B2 检票口前方排队 3 组',
    patch: {
      scenario: 'CHECKIN_QUEUE',
      action: 'UPDATE',
      phase: 'PARTIAL_CHECKED_IN',
      sequence: 5,
      title: '798 胶片暗房体验',
      subTitle: 'B2 检票口 · 前方排队 3 组',
      statusText: '已签 2/4',
      capsuleOverride: '',
      meetingPoint: '798 艺术区 B2 暗房',
      distanceMeters: 45,
      etaMinutes: 1,
      gateLabel: 'B2 检票口',
      queueAhead: 3,
      checkedInCount: 2,
      totalCount: 4,
      countdownMinutes: 0,
      countdownSecondsRemainder: 0,
      dismissAfterSeconds: 0,
      highlightColor: '#00C48C',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294&tab=qrcode',
    },
  },
  {
    id: 'checkin-end-dismiss',
    label: '终态下岛 · 全部签到收起',
    tag: 'END 收起',
    scenario: 'CHECKIN_QUEUE',
    description: 'action=END，iOS 写入 dismissal-date(+900s)，华为写入 keep_time',
    patch: {
      scenario: 'CHECKIN_QUEUE',
      action: 'END',
      phase: 'ALL_CHECKED_IN',
      sequence: 6,
      title: '798 胶片暗房体验',
      subTitle: '4/4 已全部入场 · 祝玩得开心',
      statusText: '已全部签到',
      capsuleOverride: '',
      meetingPoint: '798 艺术区 B2 暗房',
      distanceMeters: 0,
      etaMinutes: 0,
      gateLabel: 'B2 检票口',
      queueAhead: 0,
      checkedInCount: 4,
      totalCount: 4,
      countdownMinutes: 0,
      countdownSecondsRemainder: 0,
      dismissAfterSeconds: 900,
      highlightColor: '#00C48C',
      deepLink: 'myapp://activity/ticket?enrollmentId=90048217&activityId=510294',
    },
  },
];

export interface LifecycleStep {
  id: string;
  label: string;
  shortLabel: string;
  action: LiveAction;
  phase: LivePhase;
  patch: Partial<LiveIslandState>;
}

export const LIFECYCLE_STEPS: LifecycleStep[] = [
  {
    id: 'step-start',
    label: 'START 临场上岛',
    shortLabel: 'START',
    action: 'START',
    phase: 'UPCOMING',
    patch: {
      scenario: 'ACTIVITY_COUNTDOWN',
      action: 'START',
      phase: 'UPCOMING',
      checkedInCount: 0,
      queueAhead: 0,
      countdownMinutes: 28,
      dismissAfterSeconds: 0,
      statusText: '28分后出发',
    },
  },
  {
    id: 'step-nav',
    label: 'UPDATE 导航靠近',
    shortLabel: '导航',
    action: 'UPDATE',
    phase: 'UPCOMING',
    patch: {
      scenario: 'MEETING_POINT_NAV',
      action: 'UPDATE',
      phase: 'UPCOMING',
      distanceMeters: 320,
      etaMinutes: 4,
      countdownMinutes: 10,
      statusText: '320m·4分',
    },
  },
  {
    id: 'step-checkin-open',
    label: 'UPDATE 开始检票',
    shortLabel: '检票',
    action: 'UPDATE',
    phase: 'CHECKIN_OPEN',
    patch: {
      scenario: 'CHECKIN_QUEUE',
      action: 'UPDATE',
      phase: 'CHECKIN_OPEN',
      checkedInCount: 0,
      queueAhead: 4,
      countdownMinutes: 0,
      statusText: '检票中·排4组',
    },
  },
  {
    id: 'step-partial',
    label: 'UPDATE 分批签到',
    shortLabel: '部分签',
    action: 'UPDATE',
    phase: 'PARTIAL_CHECKED_IN',
    patch: {
      scenario: 'CHECKIN_QUEUE',
      action: 'UPDATE',
      phase: 'PARTIAL_CHECKED_IN',
      queueAhead: 2,
      countdownMinutes: 0,
      statusText: '已签 2/3',
    },
  },
  {
    id: 'step-end',
    label: 'END 终态下岛',
    shortLabel: '下岛',
    action: 'END',
    phase: 'ALL_CHECKED_IN',
    patch: {
      scenario: 'CHECKIN_QUEUE',
      action: 'END',
      phase: 'ALL_CHECKED_IN',
      queueAhead: 0,
      dismissAfterSeconds: 900,
      statusText: '已全部签到',
    },
  },
];

export function formatDistanceCompact(meters: number): string {
  if (meters <= 0) return '已抵达';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * 与 Android Live Updates 与 iOS Live Activity 对齐的短胶囊文案推导。
 */
export function deriveShortCapsuleText(state: LiveIslandState): string {
  const custom = state.capsuleOverride.trim();
  if (custom.length > 0) return custom;

  const total = Math.max(1, state.totalCount);
  const checked = Math.min(total, Math.max(0, state.checkedInCount));

  if (state.phase === 'CANCELED') return '已取消';
  if (state.phase === 'ENDED') return '已结束';
  if (state.phase === 'ALL_CHECKED_IN') return '已签到';

  if (state.scenario === 'MEETING_POINT_NAV') {
    if (state.distanceMeters <= 25) return '已到点';
    const d = formatDistanceCompact(state.distanceMeters);
    return state.etaMinutes > 0 ? `${d}·${state.etaMinutes}分` : d;
  }

  if (state.phase === 'PARTIAL_CHECKED_IN') {
    return `已签${checked}/${total}`;
  }

  if (state.phase === 'CHECKIN_OPEN') {
    return state.queueAhead > 0 ? `排${state.queueAhead}组` : '检票中';
  }

  // UPCOMING countdown
  if (state.countdownMinutes > 0) {
    return state.countdownMinutes <= 99 ? `${state.countdownMinutes}分后` : '待出发';
  }
  return '即将开始';
}

/**
 * 与 Android Live Updates / iOS Live Activity 对齐的三段式进度值（0–100）。
 * 段 1：待出发 0..34 | 段 2：检票中 34..67 | 段 3：已入场 67..100
 */
export function computeThreeSegmentProgress(state: LiveIslandState): number {
  const total = Math.max(1, state.totalCount);
  const checked = Math.min(total, Math.max(0, state.checkedInCount));

  switch (state.phase) {
    case 'CANCELED':
      return 0;
    case 'ENDED':
    case 'ALL_CHECKED_IN':
      return 100;
    case 'PARTIAL_CHECKED_IN': {
      const ratio = checked / total;
      return Math.min(99, Math.max(42, Math.round(42 + ratio * 48)));
    }
    case 'CHECKIN_OPEN':
      return 42;
    case 'UPCOMING':
    default: {
      if (state.scenario === 'MEETING_POINT_NAV') {
        const clampedDist = Math.min(1500, Math.max(0, state.distanceMeters));
        const ratio = 1 - clampedDist / 1500;
        return Math.min(33, Math.max(10, Math.round(10 + ratio * 23)));
      }
      const remainingSeconds = Math.min(
        180 * 60,
        Math.max(0, state.countdownMinutes * 60 + state.countdownSecondsRemainder),
      );
      if (remainingSeconds <= 0) return 33;
      const ratio = 1 - remainingSeconds / (180 * 60);
      return Math.min(33, Math.max(10, Math.round(10 + ratio * 23)));
    }
  }
}

export function resolvePhaseAccent(phase: LivePhase, fallback: string): string {
  switch (phase) {
    case 'UPCOMING':
      return fallback;
    case 'CHECKIN_OPEN':
    case 'PARTIAL_CHECKED_IN':
      return '#4ADE80';
    case 'ALL_CHECKED_IN':
      return '#34D399';
    case 'CANCELED':
      return '#FB7185';
    case 'ENDED':
      return '#94A3B8';
    default:
      return fallback;
  }
}

export function getPhaseLabel(phase: LivePhase): string {
  switch (phase) {
    case 'UPCOMING':
      return '待出发';
    case 'CHECKIN_OPEN':
      return '检票中';
    case 'PARTIAL_CHECKED_IN':
      return '部分已签';
    case 'ALL_CHECKED_IN':
      return '全部已签';
    case 'CANCELED':
      return '已取消';
    case 'ENDED':
      return '已结束';
  }
}
