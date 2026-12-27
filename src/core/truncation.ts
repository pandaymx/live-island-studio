import { deriveShortCapsuleText } from './presets';
import type {
  LiveIslandState,
  SlotKey,
  SlotMeasurement,
  TruncationSeverity,
  VendorId,
  VendorTruncationReport,
} from './types';
import { SCREEN_WIDTH_FACTORS, VENDOR_ORDER, VENDOR_SPECS } from './vendors';

function charVisualWidth(char: string): number {
  const code = char.codePointAt(0) ?? 0;

  // Emoji / pictographs
  if (code >= 0x1f300 && code <= 0x1faff) {
    return 1.2;
  }
  // CJK Unified Ideographs, Fullwidth Forms, CJK Punctuation, Hiragana/Katakana, Hangul
  if (
    (code >= 0x2e80 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe30 && code <= 0xfe4f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0x20000 && code <= 0x2ffff)
  ) {
    return 1.0;
  }
  // Uppercase Latin
  if (code >= 0x41 && code <= 0x5a) {
    return 0.62;
  }
  // Lowercase Latin & digits
  if ((code >= 0x61 && code <= 0x7a) || (code >= 0x30 && code <= 0x39)) {
    return 0.52;
  }
  // Middle dot / ellipsis / en-dash
  if (code === 0x00b7 || code === 0x2014 || code === 0x2026) {
    return 0.45;
  }
  // ASCII punctuation & space
  return 0.35;
}

/**
 * 估算中英文混排文案在移动端实况胶囊/卡片中的等效全角汉字宽度。
 */
export function measureVisualWidth(text: string): number {
  let total = 0;
  for (const ch of Array.from(text)) {
    total += charVisualWidth(ch);
  }
  return Number(total.toFixed(2));
}

export function truncateToVisualWidth(
  text: string,
  maxUnits: number,
): {
  text: string;
  truncated: boolean;
  usedUnits: number;
  overflowUnits: number;
} {
  const safeMax = Math.max(1, maxUnits);
  const usedUnits = measureVisualWidth(text);
  if (usedUnits <= safeMax) {
    return {
      text,
      truncated: false,
      usedUnits,
      overflowUnits: 0,
    };
  }

  const ellipsisWidth = 0.7;
  const target = Math.max(0.5, safeMax - ellipsisWidth);
  let acc = 0;
  let result = '';
  for (const ch of Array.from(text)) {
    const w = charVisualWidth(ch);
    if (acc + w > target) break;
    result += ch;
    acc += w;
  }

  return {
    text: `${result}…`,
    truncated: true,
    usedUnits,
    overflowUnits: Number((usedUnits - safeMax).toFixed(2)),
  };
}

function resolveSlotTexts(state: LiveIslandState): Record<SlotKey, string> {
  const capsuleText = deriveShortCapsuleText(state);
  const statusText = state.statusText.trim() || capsuleText;
  return {
    capsule: capsuleText,
    expandedTitle: state.title.trim() || '活动电子票',
    expandedSubTitle: state.subTitle.trim() || state.meetingPoint.trim(),
    lockTitle: state.title.trim() || '活动电子票',
    lockSubTitle: state.subTitle.trim() || state.meetingPoint.trim(),
    statusBadge: statusText,
  };
}

function classifySeverity(ratio: number): TruncationSeverity {
  if (ratio > 1) return 'overflow';
  if (ratio >= 0.85) return 'warn';
  return 'safe';
}

export function measureVendorTruncation(
  vendorId: VendorId,
  state: LiveIslandState,
): VendorTruncationReport {
  const spec = VENDOR_SPECS[vendorId];
  const widthFactor = SCREEN_WIDTH_FACTORS[state.screenWidthClass].factor;
  const effectiveScaleFactor = Number((widthFactor / state.fontScale).toFixed(3));
  const texts = resolveSlotTexts(state);

  const slotKeys: SlotKey[] = [
    'capsule',
    'expandedTitle',
    'expandedSubTitle',
    'lockTitle',
    'lockSubTitle',
    'statusBadge',
  ];

  const slots = {} as Record<SlotKey, SlotMeasurement>;
  let overflowCount = 0;
  let warnCount = 0;

  for (const key of slotKeys) {
    const budget = spec.slots[key];
    const effectiveLimit = Number(Math.max(2, budget.maxUnits * effectiveScaleFactor).toFixed(1));
    const originalText = texts[key];
    const tr = truncateToVisualWidth(originalText, effectiveLimit);
    const ratio = Number((tr.usedUnits / effectiveLimit).toFixed(3));
    const severity = classifySeverity(ratio);
    if (severity === 'overflow') overflowCount += 1;
    else if (severity === 'warn') warnCount += 1;

    slots[key] = {
      key,
      label: budget.label,
      originalText,
      displayText: tr.text,
      usedUnits: tr.usedUnits,
      effectiveLimit,
      ratio,
      overflowUnits: tr.overflowUnits,
      truncated: tr.truncated,
      severity,
    };
  }

  const worstSeverity: TruncationSeverity =
    overflowCount > 0 ? 'overflow' : warnCount > 0 ? 'warn' : 'safe';

  return {
    vendorId,
    vendorName: spec.name,
    effectiveScaleFactor,
    slots,
    slotList: slotKeys.map((k) => slots[k]),
    overflowCount,
    warnCount,
    worstSeverity,
  };
}

export function measureAllVendorTruncations(
  state: LiveIslandState,
): Record<VendorId, VendorTruncationReport> {
  return {
    xiaomi: measureVendorTruncation('xiaomi', state),
    vivo: measureVendorTruncation('vivo', state),
    huawei: measureVendorTruncation('huawei', state),
    oppo: measureVendorTruncation('oppo', state),
    ios: measureVendorTruncation('ios', state),
  };
}

/**
 * 汇总某个槽位在五大厂商中的最紧迫（最大 ratio）评估结果。
 */
export function getWorstSlotAcrossVendors(
  reports: Record<VendorId, VendorTruncationReport>,
  slotKey: SlotKey,
): SlotMeasurement {
  let worst = reports.xiaomi.slots[slotKey];
  for (const id of VENDOR_ORDER) {
    const current = reports[id].slots[slotKey];
    if (current.ratio > worst.ratio) {
      worst = current;
    }
  }
  return worst;
}

/**
 * 按当前字体缩放与屏宽档位，将文案精简至五大厂商最严预算之内。
 */
export function autoFitCopyForAllVendors(
  state: LiveIslandState,
): Pick<LiveIslandState, 'title' | 'subTitle' | 'statusText' | 'capsuleOverride'> {
  const widthFactor = SCREEN_WIDTH_FACTORS[state.screenWidthClass].factor;
  const scale = widthFactor / state.fontScale;

  const tightestLimit = (slot: SlotKey) => {
    const minBase = Math.min(...VENDOR_ORDER.map((id) => VENDOR_SPECS[id].slots[slot].maxUnits));
    return Math.max(2.5, Math.floor(minBase * scale * 10) / 10);
  };

  const rawTitle = state.title.trim() || '活动电子票';
  const rawSub = state.subTitle.trim() || state.meetingPoint.trim();
  const rawStatus = state.statusText.trim() || deriveShortCapsuleText(state);
  const rawCapsule = deriveShortCapsuleText(state);

  const cleanText = (s: string, limit: number) => {
    const stripped = s
      .replace(/(限时特惠|秒杀|促销|免费领|抽奖|特价)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (measureVisualWidth(stripped) <= limit) return stripped;
    let out = '';
    let acc = 0;
    for (const ch of Array.from(stripped)) {
      const w = charVisualWidth(ch);
      if (acc + w > limit) break;
      out += ch;
      acc += w;
    }
    return out.trim();
  };

  return {
    title: cleanText(rawTitle, tightestLimit('expandedTitle')),
    subTitle: cleanText(rawSub, tightestLimit('expandedSubTitle')),
    statusText: cleanText(rawStatus, tightestLimit('statusBadge')),
    capsuleOverride: cleanText(rawCapsule, tightestLimit('capsule')),
  };
}
