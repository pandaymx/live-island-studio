import { buildAllVendorPayloads } from './payloads';
import { measureAllVendorTruncations } from './truncation';
import type {
  LiveIslandState,
  RuleDefinition,
  RuleSpecDocument,
  ValidationIssue,
  ValidationSummary,
} from './types';
import { VENDOR_ORDER, VENDOR_SPECS } from './vendors';

export const PROMO_BLACKLIST_WORDS = [
  '秒杀',
  '促销',
  '免费领',
  '抽奖',
  '限时特惠',
  '特价',
  '砍一刀',
  '红包',
  '领券',
  '暴降',
];

function parseHexColor(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return [
    parseInt(cleaned.slice(0, 2), 16),
    parseInt(cleaned.slice(2, 4), 16),
    parseInt(cleaned.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatioAgainstIslandBg(hex: string): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 0;
  const fgLum = relativeLuminance(rgb);
  const bgLum = relativeLuminance([11, 13, 18]); // #0B0D12
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function validateLiveIsland(
  state: LiveIslandState,
  nowEpoch = Math.floor(Date.now() / 1000),
): ValidationSummary {
  const issues: ValidationIssue[] = [];
  const truncations = measureAllVendorTruncations(state);
  const payloads = buildAllVendorPayloads(state, nowEpoch);

  const push = (issue: ValidationIssue) => issues.push(issue);

  // 1. 截断规则（逐厂商逐核心槽位）
  for (const id of VENDOR_ORDER) {
    const report = truncations[id];
    const spec = VENDOR_SPECS[id];
    const cap = report.slots.capsule;
    if (cap.severity === 'overflow') {
      push({
        id: `trunc-capsule-${id}`,
        code: 'TRUNC_CAPSULE',
        category: 'truncation',
        severity: 'error',
        vendorId: id,
        title: `${spec.shortName} 胶囊文案截断`,
        detail: `「${cap.originalText}」等效宽度 ${cap.usedUnits}，超出上限 ${cap.effectiveLimit}（溢出 ${cap.overflowUnits}）。`,
        actual: `${cap.usedUnits}u`,
        limit: `≤ ${cap.effectiveLimit}u`,
        suggestion: '点击左侧「一键防截断精简」，或将短胶囊控制在 5 个汉字宽以内。',
      });
    } else if (cap.severity === 'warn') {
      push({
        id: `trunc-capsule-${id}`,
        code: 'TRUNC_CAPSULE',
        category: 'truncation',
        severity: 'warn',
        vendorId: id,
        title: `${spec.shortName} 胶囊接近截断临界`,
        detail: `「${cap.originalText}」已占用 ${Math.round(cap.ratio * 100)}% 胶囊宽度。`,
        actual: `${cap.usedUnits}u`,
        limit: `≤ ${cap.effectiveLimit}u`,
        suggestion: '大字体（1.15x+）或小屏（360dp）下极易出现省略号。',
      });
    } else {
      push({
        id: `trunc-capsule-${id}`,
        code: 'TRUNC_CAPSULE',
        category: 'truncation',
        severity: 'pass',
        vendorId: id,
        title: `${spec.shortName} 胶囊宽度安全`,
        detail: `「${cap.originalText}」占用 ${Math.round(cap.ratio * 100)}%。`,
        actual: `${cap.usedUnits}u`,
        limit: `≤ ${cap.effectiveLimit}u`,
      });
    }

    for (const [slotKey, ruleCode, sevOnOverflow] of [
      ['expandedTitle', 'TRUNC_EXPANDED_TITLE', 'warn'],
      ['lockTitle', 'TRUNC_LOCK_TITLE', 'warn'],
      ['lockSubTitle', 'TRUNC_LOCK_SUBTITLE', 'warn'],
    ] as const) {
      const m = report.slots[slotKey];
      if (m.severity === 'overflow') {
        push({
          id: `trunc-${slotKey}-${id}`,
          code: ruleCode,
          category: 'truncation',
          severity: sevOnOverflow,
          vendorId: id,
          title: `${spec.shortName} ${m.label}将触发省略`,
          detail: `当前等效宽度 ${m.usedUnits}u > 上限 ${m.effectiveLimit}u，系统会截断为「${m.displayText}」。`,
          actual: `${m.usedUnits}u`,
          limit: `≤ ${m.effectiveLimit}u`,
          suggestion: '核心活动名/集合点放在前 10 个字内，剔除前缀修饰语。',
        });
      }
    }
  }

  // 2. 协议与状态机规则
  if (state.sequence >= 1 && Number.isInteger(state.sequence)) {
    push({
      id: 'proto-seq',
      code: 'PROTO_SEQUENCE_POSITIVE',
      category: 'protocol',
      severity: 'pass',
      vendorId: 'all',
      title: '单调序列号合法',
      detail: `sequence=${state.sequence}，可防止弱网乱序覆盖。`,
      actual: String(state.sequence),
      limit: '≥ 1 整数',
    });
  } else {
    push({
      id: 'proto-seq',
      code: 'PROTO_SEQUENCE_POSITIVE',
      category: 'protocol',
      severity: 'error',
      vendorId: 'all',
      title: '序列号必须为正整数',
      detail: `当前 sequence=${state.sequence} 无效，可能导致厂商端丢弃刷新。`,
      actual: String(state.sequence),
      limit: '≥ 1 整数',
      suggestion: '每次 UPDATE/END 请将 sequence 自增。',
    });
  }

  if (state.externalActivityId > 0) {
    push({
      id: 'proto-ext-id',
      code: 'PROTO_EXTERNAL_ID',
      category: 'protocol',
      severity: 'pass',
      vendorId: 'all',
      title: '确定性活动通知 ID 已分配',
      detail: `externalActivityId=${state.externalActivityId}（同时用于小米 notify_id / 华为 activity_id）。`,
      actual: String(state.externalActivityId),
      limit: '> 0',
    });
  } else {
    push({
      id: 'proto-ext-id',
      code: 'PROTO_EXTERNAL_ID',
      category: 'protocol',
      severity: 'error',
      vendorId: 'all',
      title: 'externalActivityId 必须为正整数',
      detail: '缺失或非正整数会导致多次推送生成多张重复卡片而非原地刷新。',
      actual: String(state.externalActivityId),
      limit: '> 0',
    });
  }

  if (
    state.totalCount >= 1 &&
    state.checkedInCount >= 0 &&
    state.checkedInCount <= state.totalCount
  ) {
    push({
      id: 'proto-checkin',
      code: 'PROTO_CHECKIN_BOUNDS',
      category: 'protocol',
      severity: 'pass',
      vendorId: 'all',
      title: '核销人数边界校验通过',
      detail: `checkedInCount=${state.checkedInCount} / totalCount=${state.totalCount}。`,
    });
  } else {
    push({
      id: 'proto-checkin',
      code: 'PROTO_CHECKIN_BOUNDS',
      category: 'protocol',
      severity: 'error',
      vendorId: 'all',
      title: '核销人数越界',
      detail: `checkedInCount (${state.checkedInCount}) 与 totalCount (${state.totalCount}) 关系非法。`,
      actual: `${state.checkedInCount}/${state.totalCount}`,
      limit: '0 ≤ checkedIn ≤ total 且 total ≥ 1',
      suggestion: '修正核销人数或总票数后再下发。',
    });
  }

  const hwPayload = payloads.huawei.body.payload as Record<string, unknown>;
  const expectedHwEvent =
    state.action === 'START' ? 'CREATE' : state.action === 'END' ? 'END' : 'UPDATE';
  push({
    id: 'proto-hw-event',
    code: 'PROTO_HUAWEI_EVENT_MAPPING',
    category: 'protocol',
    severity: hwPayload.activity_event === expectedHwEvent ? 'pass' : 'error',
    vendorId: 'huawei',
    title: '华为实况窗事件映射正确',
    detail: `action=${state.action} → activity_event=${String(hwPayload.activity_event)}，push-type=7。`,
    actual: String(hwPayload.activity_event),
    limit: expectedHwEvent,
  });

  const iosAps = payloads.ios.body.aps as Record<string, unknown>;
  if (state.action === 'START') {
    const hasAttrs = Boolean(iosAps['attributes-type'] && iosAps.attributes && iosAps.alert);
    push({
      id: 'proto-ios-start',
      code: 'PROTO_IOS_START_ATTRIBUTES',
      category: 'protocol',
      severity: hasAttrs ? 'pass' : 'error',
      vendorId: 'ios',
      title: hasAttrs ? 'APNs start 必填字段齐全' : 'APNs start 缺少 attributes/alert',
      detail: 'Push-to-Start 必须携带 attributes-type、attributes 与 alert。',
    });
  }
  if (state.action === 'END') {
    const hasDismissal = typeof iosAps['dismissal-date'] === 'number';
    push({
      id: 'proto-ios-end',
      code: 'PROTO_IOS_END_DISMISSAL',
      category: 'protocol',
      severity: hasDismissal ? 'pass' : 'error',
      vendorId: 'ios',
      title: hasDismissal ? 'APNs end 含 dismissal-date' : 'APNs end 缺少 dismissal-date',
      detail: `dismissAfterSeconds=${state.dismissAfterSeconds}s，避免终态卡片滞留锁屏。`,
    });
  }

  const vivoClassification = payloads.vivo.body.classification;
  push({
    id: 'proto-vivo-cls',
    code: 'PROTO_VIVO_CLASSIFICATION',
    category: 'protocol',
    severity: vivoClassification === 1 ? 'pass' : 'error',
    vendorId: 'vivo',
    title: 'vivo 系统消息分类校验',
    detail: `classification=${String(vivoClassification)}（系统级即时服务消息通道）。`,
  });

  const miTimeout = state.action === 'END' ? state.dismissAfterSeconds : state.timeoutSeconds;
  push({
    id: 'proto-mi-timeout',
    code: 'PROTO_XIAOMI_TIMEOUT',
    category: 'protocol',
    severity: state.action !== 'END' && miTimeout < 60 ? 'error' : 'pass',
    vendorId: 'xiaomi',
    title:
      state.action !== 'END' && miTimeout < 60
        ? '小米焦点通知 timeout 过短'
        : '小米 timeout 参数合理',
    detail: `当前超时秒数 ${miTimeout}s。`,
    actual: `${miTimeout}s`,
    limit: state.action === 'END' ? '≥ 0s' : '≥ 60s',
  });

  const oppoNotif = (payloads.oppo.body.message as Record<string, unknown>).notification as Record<
    string,
    unknown
  >;
  const expectedOppoMsgId = `live-fc-${state.sessionId}-${state.sequence}`;
  push({
    id: 'proto-oppo-msgid',
    code: 'PROTO_OPPO_MSG_ID_UNIQUE',
    category: 'protocol',
    severity: oppoNotif.app_message_id === expectedOppoMsgId ? 'pass' : 'error',
    vendorId: 'oppo',
    title: 'OPPO 消息幂等 ID 格式合法',
    detail: `app_message_id=${String(oppoNotif.app_message_id)}。`,
  });

  // 3. Payload UTF-8 字节上限
  for (const id of VENDOR_ORDER) {
    const p = payloads[id];
    const ratio = p.measuredBytes / p.byteLimit;
    push({
      id: `size-${id}`,
      code: 'SIZE_UTF8_LIMIT',
      category: 'size',
      severity: ratio > 1 ? 'error' : ratio > 0.8 ? 'warn' : 'pass',
      vendorId: id,
      title:
        ratio > 1
          ? `${p.vendorName} Payload 超出字节上限`
          : ratio > 0.8
            ? `${p.vendorName} Payload 体积接近上限`
            : `${p.vendorName} Payload 体积安全`,
      detail: `${p.byteLimitScope}：${p.measuredBytes} / ${p.byteLimit} bytes（${Math.round(ratio * 100)}%）。`,
      actual: `${p.measuredBytes} B`,
      limit: `${p.byteLimit} B`,
      suggestion: ratio > 1 ? '缩减 subTitle/deepLink 长度或精简冗余扩展字段。' : undefined,
    });
  }

  // 4. 路由与双卡避让
  const validDeepLink = /^(?!https?:\/\/)[a-z][a-z0-9+.-]*:\/\/[^/\s]+(\/[^\s?]+)*\?.+/i.test(
    state.deepLink.trim(),
  );
  push({
    id: 'route-deeplink',
    code: 'ROUTE_DEEPLINK_SCHEME',
    category: 'routing',
    severity: validDeepLink ? 'pass' : 'error',
    vendorId: 'all',
    title: validDeepLink ? '电子票 DeepLink 协议校验通过' : 'DeepLink 协议格式不合法',
    detail: validDeepLink
      ? state.deepLink
      : `当前为「${state.deepLink}」，需符合自定义原生 Scheme（如 myapp://activity/ticket?enrollmentId=...），不可为 http(s) 网页链接`,
    suggestion: validDeepLink
      ? undefined
      : '使用标准票务深链以保证安卓与 iOS 点击卡片均直达电子票页。',
  });

  push({
    id: 'route-dual-card',
    code: 'ROUTE_VENDOR_TAKEOVER_HINT',
    category: 'routing',
    severity: 'pass',
    vendorId: 'all',
    title: '端侧防双卡避让规则就绪',
    detail:
      '小米（XIAOMI_FOCUS）与华为（HUAWEI_LIVE_VIEW）接管后，Android 端跳过本地 Live Updates 渲染避免双通知。',
  });

  // 5. UX 对比度 & 厂商白名单合规
  const contrast = contrastRatioAgainstIslandBg(state.highlightColor);
  push({
    id: 'ux-contrast',
    code: 'UX_HIGHLIGHT_CONTRAST',
    category: 'ux',
    severity: contrast >= 4.5 ? 'pass' : contrast >= 3.0 ? 'warn' : 'error',
    vendorId: 'all',
    title:
      contrast >= 4.5
        ? '岛内高亮色对比度达标 (AA)'
        : contrast >= 3.0
          ? '岛内高亮色对比度偏低'
          : '岛内高亮色在深色胶囊上不可读',
    detail: `${state.highlightColor} 对深色岛底 #0B0D12 的对比度为 ${contrast}:1。`,
    actual: `${contrast}:1`,
    limit: '≥ 4.5:1 (AA)',
    suggestion: contrast < 4.5 ? '建议切换为 #E41C5A / #FF6B35 / #8AC1FF / #00C48C。' : undefined,
  });

  const combinedText = `${state.title} ${state.subTitle} ${state.statusText} ${state.capsuleOverride}`;
  const hitWords = PROMO_BLACKLIST_WORDS.filter((w) => combinedText.includes(w));
  push({
    id: 'compliance-promo',
    code: 'COMPLIANCE_NO_PROMO_WORDS',
    category: 'compliance',
    severity: hitWords.length === 0 ? 'pass' : 'error',
    vendorId: 'all',
    title:
      hitWords.length === 0
        ? '厂商实况白名单文案合规'
        : `命中实况通知营销禁词（${hitWords.length} 个）`,
    detail:
      hitWords.length === 0
        ? '未检测到秒杀/促销/免费领/限时特惠等易触发驳回的营销词。'
        : `检测到：${hitWords.join('、')}。小米焦点通知、vivo 原子岛与华为实况窗严禁营销导流词。`,
    suggestion:
      hitWords.length > 0 ? '移除营销词汇，仅保留客观时间、集合点与核销进度信息。' : undefined,
  });

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warn').length;
  const passCount = issues.filter((i) => i.severity === 'pass').length;
  const overallStatus = errorCount > 0 ? 'error' : warnCount > 0 ? 'warn' : 'pass';

  return {
    issues,
    errorCount,
    warnCount,
    passCount,
    overallStatus,
  };
}

export const RULE_CATALOG: RuleDefinition[] = [
  {
    code: 'TRUNC_CAPSULE',
    category: 'truncation',
    severity: 'error',
    scope: 'all',
    summary: '紧凑态胶囊等效全角汉字宽度不得超过对应厂商上限',
    threshold: 'vivo≤5.0u / iOS≤5.2u / 小米&OPPO≤6.0u / 华为≤7.0u（÷fontScale）',
    reference: 'Android Live Updates / Notification.ProgressStyle',
  },
  {
    code: 'TRUNC_EXPANDED_TITLE',
    category: 'truncation',
    severity: 'warn',
    scope: 'all',
    summary: '展开态主标题单行截断检测',
    threshold: '12.0u–15.0u（按厂商差异）',
    reference: 'Apple Live Activity / Dynamic Island Spec',
  },
  {
    code: 'TRUNC_LOCK_TITLE',
    category: 'truncation',
    severity: 'warn',
    scope: 'all',
    summary: '锁屏卡片主标题截断检测',
    threshold: '14.0u–16.0u',
    reference: 'live-island-studio',
  },
  {
    code: 'TRUNC_LOCK_SUBTITLE',
    category: 'truncation',
    severity: 'warn',
    scope: 'all',
    summary: '锁屏卡片副标题（集合点/路线）截断检测',
    threshold: '22.0u–26.0u',
    reference: 'live-island-studio',
  },
  {
    code: 'PROTO_SEQUENCE_POSITIVE',
    category: 'protocol',
    severity: 'error',
    scope: 'all',
    summary: 'sequence 必须为单调递增正整数以防网络乱序覆盖',
    threshold: 'integer >= 1',
    reference: 'Live Activity Session State Spec',
  },
  {
    code: 'PROTO_EXTERNAL_ID',
    category: 'protocol',
    severity: 'error',
    scope: 'all',
    summary: '确定性正整数活动通知 ID（小米 notify_id / 华为 activity_id）',
    threshold: 'integer > 0',
    reference: 'Xiaomi HyperOS Focus Notification Spec',
  },
  {
    code: 'PROTO_CHECKIN_BOUNDS',
    category: 'protocol',
    severity: 'error',
    scope: 'all',
    summary: '核销人数不得超过报名总人数且总人数 ≥ 1',
    threshold: '0 <= checkedInCount <= totalCount',
    reference: 'live-island-studio',
  },
  {
    code: 'PROTO_HUAWEI_EVENT_MAPPING',
    category: 'protocol',
    severity: 'error',
    scope: 'huawei',
    summary: '华为实况窗 push-type: 7 事件枚举必须为 CREATE / UPDATE / END',
    threshold: 'START->CREATE, UPDATE->UPDATE, END->END',
    reference: 'Huawei HMS Live View Kit Spec',
  },
  {
    code: 'PROTO_IOS_START_ATTRIBUTES',
    category: 'protocol',
    severity: 'error',
    scope: 'ios',
    summary: 'APNs start 事件必须携带 attributes-type、attributes 和 alert',
    threshold: 'required on event=start',
    reference: 'Apple APNs Live Activity Spec',
  },
  {
    code: 'PROTO_IOS_END_DISMISSAL',
    category: 'protocol',
    severity: 'error',
    scope: 'ios',
    summary: 'APNs end 事件必须包含 dismissal-date 时间戳',
    threshold: 'now + dismissAfterSeconds',
    reference: 'Apple APNs Live Activity Spec',
  },
  {
    code: 'PROTO_VIVO_CLASSIFICATION',
    category: 'protocol',
    severity: 'error',
    scope: 'vivo',
    summary: 'vivo 原子岛推送 classification 必须为 1（系统级服务消息）',
    threshold: 'classification === 1',
    reference: 'OriginOS 5 原子岛规范',
  },
  {
    code: 'PROTO_XIAOMI_TIMEOUT',
    category: 'protocol',
    severity: 'error',
    scope: 'xiaomi',
    summary: '非 END 状态小米焦点通知 timeout 不得低于 60 秒',
    threshold: '>= 60s',
    reference: 'Xiaomi HyperOS Focus Notification Spec',
  },
  {
    code: 'PROTO_OPPO_MSG_ID_UNIQUE',
    category: 'protocol',
    severity: 'error',
    scope: 'oppo',
    summary: 'OPPO app_message_id 必须拼接 sessionId 与 sequence 保障幂等',
    threshold: 'live-fc-{sessionId}-{sequence}',
    reference: 'OPPO ColorOS Fluid Cloud Spec',
  },
  {
    code: 'SIZE_UTF8_LIMIT',
    category: 'size',
    severity: 'error',
    scope: 'all',
    summary: '各厂商扩展 Payload UTF-8 字节数不得突破通道硬上限',
    threshold: 'OPPO action_parameters ≤ 3072 B；其余 ≤ 4096 B',
    reference: '厂商推送通道配额规范',
  },
  {
    code: 'ROUTE_DEEPLINK_SCHEME',
    category: 'routing',
    severity: 'error',
    scope: 'all',
    summary: '点击实况卡片跳转需使用自定义原生 DeepLink Scheme（非 http/https）',
    threshold: '^(?!https?://)[a-z][a-z0-9+.-]*://[^/\\s]+(/[^\\s?]+)*\\?.+',
    reference: 'live-island-studio',
  },
  {
    code: 'ROUTE_VENDOR_TAKEOVER_HINT',
    category: 'routing',
    severity: 'warn',
    scope: 'all',
    summary: '厂商原生接管后端侧须跳过本地 Live Updates 避免双卡',
    threshold: 'XIAOMI_FOCUS / HUAWEI_LIVE_VIEW',
    reference: 'Android Live Updates / Vendor Takeover Strategy',
  },
  {
    code: 'UX_HIGHLIGHT_CONTRAST',
    category: 'ux',
    severity: 'warn',
    scope: 'all',
    summary: '高亮色相对深色岛背景 #0B0D12 需满足 WCAG 对比度',
    threshold: '>= 4.5:1 (AA) / >= 3.0:1 (Warn)',
    reference: 'WCAG 2.1 AA',
  },
  {
    code: 'COMPLIANCE_NO_PROMO_WORDS',
    category: 'compliance',
    severity: 'error',
    scope: 'all',
    summary: '严禁在实况通知标题/副标题/胶囊中使用营销促销词汇',
    threshold: 'zero blacklist hits',
    reference: '小米/华为/vivo 实况通知白名单准入审核',
  },
];

export function exportRuleSpecification(): RuleSpecDocument {
  return {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    product: 'Live Island Studio — 跨厂商实况通知校验规则集',
    vendors: VENDOR_ORDER.map((id) => {
      const s = VENDOR_SPECS[id];
      return {
        id,
        channelMode: s.channelMode,
        payloadLimitBytes: s.payloadLimitBytes,
        capsuleMaxUnits: s.slots.capsule.maxUnits,
        expandedTitleMaxUnits: s.slots.expandedTitle.maxUnits,
        lockTitleMaxUnits: s.slots.lockTitle.maxUnits,
        lockSubTitleMaxUnits: s.slots.lockSubTitle.maxUnits,
      };
    }),
    promoBlacklistWords: PROMO_BLACKLIST_WORDS,
    rules: RULE_CATALOG,
  };
}
