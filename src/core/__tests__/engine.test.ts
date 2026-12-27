import { describe, expect, test } from 'bun:test';
import {
  buildAllVendorPayloads,
  buildExportBundle,
  buildDispatchDto,
  buildVendorPayload,
} from '../payloads';
import {
  INITIAL_STATE,
  PRESETS,
  computeThreeSegmentProgress,
  deriveShortCapsuleText,
} from '../presets';
import {
  autoFitCopyForAllVendors,
  measureAllVendorTruncations,
  measureVendorTruncation,
  measureVisualWidth,
  truncateToVisualWidth,
} from '../truncation';
import {
  contrastRatioAgainstIslandBg,
  exportRuleSpecification,
  validateLiveIsland,
} from '../validator';

describe('CJK Visual Width & Truncation Engine', () => {
  test('measures CJK, Latin, digits, and emoji accurately', () => {
    expect(measureVisualWidth('奥森夜跑')).toBe(4);
    expect(measureVisualWidth('10KM')).toBeCloseTo(2.28, 2);
    expect(measureVisualWidth('🏃')).toBe(1.2);
  });

  test('truncates text when exceeding limit', () => {
    const res = truncateToVisualWidth('奥森夜跑荧光徒步活动', 5);
    expect(res.truncated).toBe(true);
    expect(res.text.endsWith('…')).toBe(true);
    expect(res.overflowUnits).toBe(5);
  });

  test('fontScale=1.3 reduces effective budget relative to 1.0', () => {
    const normal = measureVendorTruncation('vivo', { ...INITIAL_STATE, fontScale: 1 });
    const large = measureVendorTruncation('vivo', { ...INITIAL_STATE, fontScale: 1.3 });
    expect(large.slots.capsule.effectiveLimit).toBeLessThan(normal.slots.capsule.effectiveLimit);
  });

  test('overflow preset triggers truncation on narrow capsules, autoFit eliminates overflows', () => {
    const overflowPreset = PRESETS.find((p) => p.id === 'countdown-overflow')!;
    const overflowState = { ...INITIAL_STATE, ...overflowPreset.patch };
    const before = measureAllVendorTruncations(overflowState);
    expect(before.vivo.slots.capsule.severity).toBe('overflow');
    expect(before.ios.slots.capsule.severity).toBe('overflow');
    expect(before.vivo.slots.expandedTitle.severity).toBe('overflow');

    const fitted = { ...overflowState, ...autoFitCopyForAllVendors(overflowState) };
    const after = measureAllVendorTruncations(fitted);
    expect(after.vivo.overflowCount).toBe(0);
    expect(after.ios.overflowCount).toBe(0);
    expect(after.xiaomi.overflowCount).toBe(0);
    expect(after.huawei.overflowCount).toBe(0);
    expect(after.oppo.overflowCount).toBe(0);
  });
});

describe('Capsule & Three-Segment Progress Helpers', () => {
  test('derives scenario-specific capsule texts', () => {
    expect(deriveShortCapsuleText(INITIAL_STATE)).toBe('28分后');
    expect(
      deriveShortCapsuleText({
        ...INITIAL_STATE,
        scenario: 'MEETING_POINT_NAV',
        distanceMeters: 320,
        etaMinutes: 4,
      }),
    ).toBe('320m·4分');
    expect(
      deriveShortCapsuleText({
        ...INITIAL_STATE,
        scenario: 'CHECKIN_QUEUE',
        phase: 'PARTIAL_CHECKED_IN',
        checkedInCount: 2,
        totalCount: 4,
      }),
    ).toBe('已签2/4');
    expect(
      deriveShortCapsuleText({
        ...INITIAL_STATE,
        scenario: 'CHECKIN_QUEUE',
        phase: 'CHECKIN_OPEN',
        queueAhead: 3,
      }),
    ).toBe('排3组');
  });

  test('computes monotonic 3-segment progress across Android/iOS', () => {
    expect(computeThreeSegmentProgress({ ...INITIAL_STATE, phase: 'CANCELED' })).toBe(0);
    expect(
      computeThreeSegmentProgress({ ...INITIAL_STATE, phase: 'UPCOMING', countdownMinutes: 60 }),
    ).toBeGreaterThanOrEqual(10);
    expect(computeThreeSegmentProgress({ ...INITIAL_STATE, phase: 'CHECKIN_OPEN' })).toBe(42);
    expect(
      computeThreeSegmentProgress({
        ...INITIAL_STATE,
        phase: 'PARTIAL_CHECKED_IN',
        checkedInCount: 2,
        totalCount: 4,
      }),
    ).toBe(66);
    expect(computeThreeSegmentProgress({ ...INITIAL_STATE, phase: 'ALL_CHECKED_IN' })).toBe(100);
  });
});

describe('Vendor Payload Generators', () => {
  const fixedNow = 1790000000;

  test('generates Xiaomi HyperOS Focus param_v2 payload', () => {
    const out = buildVendorPayload('xiaomi', INITIAL_STATE, fixedNow);
    expect(out.endpoint).toContain('api.xmpush.xiaomi.com/v3/message/regid');
    expect(out.body.notify_id).toBe(INITIAL_STATE.externalActivityId);
    const focus = out.body['extra.miui.focus.param'] as {
      param_v2: { island: { summary: string }; cancel: boolean; sequence: number };
    };
    expect(focus.param_v2.island.summary).toBe('28分后');
    expect(focus.param_v2.cancel).toBe(false);
    expect(focus.param_v2.sequence).toBe(INITIAL_STATE.sequence);
    expect(out.body['extra.live_card']).toBeDefined();
    expect(out.curlSnippet).toContain('--data-urlencode');
  });

  test('generates vivo OriginOS atomic island payload with classification=1', () => {
    const out = buildVendorPayload('vivo', INITIAL_STATE, fixedNow);
    expect(out.body.classification).toBe(1);
    const extra = out.body.extra as { vivo_atomic_island: Record<string, unknown> };
    expect(extra.vivo_atomic_island).toBeDefined();
    expect(extra.vivo_atomic_island.cancel).toBe(false);
  });

  test('generates Huawei Live View Kit payload with push-type: 7 and event mapping', () => {
    const start = buildVendorPayload('huawei', { ...INITIAL_STATE, action: 'START' }, fixedNow);
    expect(start.headers['push-type']).toBe('7');
    expect((start.body.payload as { activity_event: string }).activity_event).toBe('CREATE');

    const upd = buildVendorPayload('huawei', { ...INITIAL_STATE, action: 'UPDATE' }, fixedNow);
    expect((upd.body.payload as { activity_event: string }).activity_event).toBe('UPDATE');

    const end = buildVendorPayload(
      'huawei',
      { ...INITIAL_STATE, action: 'END', dismissAfterSeconds: 900 },
      fixedNow,
    );
    const endNode = end.body.payload as { activity_event: string; keep_time: number };
    expect(endNode.activity_event).toBe('END');
    expect(endNode.keep_time).toBe(900);
  });

  test('generates OPPO Fluid Cloud payload with app_message_id and watchSync', () => {
    const out = buildVendorPayload('oppo', INITIAL_STATE, fixedNow);
    const msg = out.body.message as {
      notification: {
        app_message_id: string;
        action_parameters: { fluid_cloud: { watchSync: boolean }; live_card: unknown };
      };
    };
    expect(msg.notification.app_message_id).toBe(
      `live-fc-${INITIAL_STATE.sessionId}-${INITIAL_STATE.sequence}`,
    );
    expect(msg.notification.action_parameters.fluid_cloud.watchSync).toBe(true);
    expect(msg.notification.action_parameters.live_card).toBeDefined();
  });

  test('generates iOS APNs Live Activity start/update/end payloads', () => {
    const start = buildVendorPayload('ios', { ...INITIAL_STATE, action: 'START' }, fixedNow);
    expect(start.headers['apns-push-type']).toBe('liveactivity');
    expect(start.headers['apns-topic']).toBe('com.example.liveisland.push-type.liveactivity');
    const sAps = start.body.aps as Record<string, unknown>;
    expect(sAps.event).toBe('start');
    expect(sAps['attributes-type']).toBe('ActivityTicketLiveAttributes');
    expect(sAps.attributes).toBeDefined();
    expect(sAps.alert).toBeDefined();

    const end = buildVendorPayload(
      'ios',
      { ...INITIAL_STATE, action: 'END', dismissAfterSeconds: 900 },
      fixedNow,
    );
    const eAps = end.body.aps as Record<string, unknown>;
    expect(eAps.event).toBe('end');
    expect(eAps['dismissal-date']).toBe(fixedNow + 900);
  });

  test('builds complete export bundle and backend DTO', () => {
    const all = buildAllVendorPayloads(INITIAL_STATE, fixedNow);
    expect(Object.keys(all)).toEqual(['xiaomi', 'vivo', 'huawei', 'oppo', 'ios']);
    const dto = buildDispatchDto(INITIAL_STATE, fixedNow);
    expect(dto.bizType).toBe('ACTIVITY_TICKET');
    const bundle = buildExportBundle(INITIAL_STATE, fixedNow);
    expect(bundle.dispatchDto.bizType).toBe('ACTIVITY_TICKET');
    expect(Object.keys(bundle.vendors)).toHaveLength(5);
  });
});

describe('Template Validation Engine & Rules Export', () => {
  test('catches promo words, invalid check-in bounds, bad deepLink, and low contrast', () => {
    const badState = {
      ...INITIAL_STATE,
      title: '周末秒杀特惠夜跑',
      checkedInCount: 5,
      totalCount: 3,
      deepLink: 'https://example.com/bad',
      highlightColor: '#1B2D52',
    };
    const result = validateLiveIsland(badState);
    const codes = new Set(result.issues.filter((i) => i.severity === 'error').map((i) => i.code));
    expect(codes.has('COMPLIANCE_NO_PROMO_WORDS')).toBe(true);
    expect(codes.has('PROTO_CHECKIN_BOUNDS')).toBe(true);
    expect(codes.has('ROUTE_DEEPLINK_SCHEME')).toBe(true);
    expect(codes.has('UX_HIGHLIGHT_CONTRAST')).toBe(true);
    expect(contrastRatioAgainstIslandBg('#1B2D52')).toBeLessThan(3);
  });

  test('exports valid rule specification JSON document', () => {
    const spec = exportRuleSpecification();
    expect(spec.vendors).toHaveLength(5);
    expect(spec.rules.length).toBeGreaterThanOrEqual(15);
    expect(spec.promoBlacklistWords).toContain('秒杀');
  });
});
