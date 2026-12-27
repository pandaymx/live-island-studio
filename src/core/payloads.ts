import { computeThreeSegmentProgress, deriveShortCapsuleText } from './presets';
import type { LiveIslandState, VendorId, VendorPayloadOutput } from './types';
import { VENDOR_ORDER, VENDOR_SPECS } from './vendors';

const UTF8_ENCODER = new TextEncoder();

export function utf8ByteLength(input: string): number {
  return UTF8_ENCODER.encode(input).length;
}

function resolveTargetEpoch(state: LiveIslandState, nowEpoch: number): number {
  return (
    nowEpoch +
    Math.max(0, state.countdownMinutes) * 60 +
    Math.max(0, state.countdownSecondsRemainder)
  );
}

function resolveExpireEpoch(state: LiveIslandState, nowEpoch: number): number {
  return nowEpoch + Math.max(300, state.timeoutSeconds);
}

function buildSharedCardPayload(state: LiveIslandState, nowEpoch: number) {
  return {
    sessionId: Number(state.sessionId) || state.sessionId,
    externalActivityId: state.externalActivityId,
    bizType: state.bizType,
    bizId: state.bizId,
    action: state.action,
    phase: state.phase,
    sequence: state.sequence,
    title: state.title,
    subTitle: state.subTitle,
    statusText: state.statusText,
    checkedInCount: state.checkedInCount,
    totalCount: state.totalCount,
    targetEpochSeconds: resolveTargetEpoch(state, nowEpoch),
    deepLink: state.deepLink,
  };
}

export function buildDispatchDto(
  state: LiveIslandState,
  nowEpoch = Math.floor(Date.now() / 1000),
): Record<string, unknown> {
  return {
    userId: '100001',
    bizType: state.bizType,
    bizId: state.bizId,
    action: state.action,
    phase: state.phase,
    title: state.title,
    subTitle: state.subTitle,
    statusText: state.statusText,
    checkedInCount: state.checkedInCount,
    totalCount: state.totalCount,
    targetEpochSeconds: resolveTargetEpoch(state, nowEpoch),
    expireEpochSeconds: resolveExpireEpoch(state, nowEpoch),
    dismissAfterSeconds: state.dismissAfterSeconds,
    deepLink: state.deepLink,
    fallbackNotifyEnabled: state.phase === 'CANCELED',
  };
}

export function buildCurlSnippet(output: Omit<VendorPayloadOutput, 'curlSnippet'>): string {
  const headerLines = Object.entries(output.headers)
    .map(([k, v]) => `  -H "${k}: ${v}"`)
    .join(' \\\n');

  if (output.contentType === 'application/x-www-form-urlencoded' && output.formFields) {
    const dataLines = Object.entries(output.formFields)
      .map(([k, v]) => `  --data-urlencode '${k}=${v.replace(/'/g, "'\\''")}'`)
      .join(' \\\n');
    return `curl -X ${output.method} "${output.endpoint}" \\\n${headerLines} \\\n${dataLines}`;
  }

  const jsonBody = JSON.stringify(output.body, null, 2).replace(/'/g, "'\\''");
  return `curl -X ${output.method} "${output.endpoint}" \\\n${headerLines} \\\n  -d '${jsonBody}'`;
}

function attachCurl(output: Omit<VendorPayloadOutput, 'curlSnippet'>): VendorPayloadOutput {
  return {
    ...output,
    curlSnippet: buildCurlSnippet(output),
  };
}

export function buildVendorPayload(
  vendorId: VendorId,
  state: LiveIslandState,
  nowEpoch = Math.floor(Date.now() / 1000),
): VendorPayloadOutput {
  const spec = VENDOR_SPECS[vendorId];
  const cancel = state.action === 'END';
  const shortCapsule = deriveShortCapsuleText(state);
  const progress = computeThreeSegmentProgress(state);
  const sharedCard = buildSharedCardPayload(state, nowEpoch);
  const targetEpoch = resolveTargetEpoch(state, nowEpoch);
  const expireEpoch = resolveExpireEpoch(state, nowEpoch);

  if (vendorId === 'xiaomi') {
    const timeout = cancel
      ? Math.max(0, state.dismissAfterSeconds)
      : Math.max(60, state.timeoutSeconds);
    const focusParam = {
      param_v2: {
        scene: state.scenario === 'MEETING_POINT_NAV' ? 'navigation' : 'ticket',
        baseInfo: {
          type: 1,
          title: state.title,
          content: state.subTitle,
          extra: state.statusText,
        },
        hintInfo: {
          type: 1,
          title: state.statusText || state.title,
          content: state.subTitle,
        },
        island: {
          islandProperty: 1,
          highlightColor: state.highlightColor,
          summary: shortCapsule,
        },
        progressInfo: {
          progress,
          colorProgress: state.highlightColor,
          colorProgressEnd: '#4ADE80',
        },
        updatable: true,
        cancel,
        timeout,
        sequence: state.sequence,
      },
    };
    const formFields: Record<string, string> = {
      registration_id: state.deviceToken,
      title: state.title,
      description: state.subTitle || state.statusText,
      pass_through: '0',
      notify_type: '-1',
      notify_id: String(state.externalActivityId),
      restricted_package_name: state.appPackage,
      'extra.channel_id': 'channel_activity_system',
      'extra.notify_effect': '1',
      'extra.deeplink': state.deepLink,
      'extra.miui.focus.param': JSON.stringify(focusParam),
      'extra.live_card': JSON.stringify(sharedCard),
    };
    const body = {
      registration_id: state.deviceToken,
      title: state.title,
      description: state.subTitle || state.statusText,
      pass_through: 0,
      notify_type: -1,
      notify_id: state.externalActivityId,
      restricted_package_name: state.appPackage,
      'extra.channel_id': 'channel_activity_system',
      'extra.notify_effect': 1,
      'extra.deeplink': state.deepLink,
      'extra.miui.focus.param': focusParam,
      'extra.live_card': sharedCard,
    };
    return attachCurl({
      vendorId,
      vendorName: spec.name,
      channelMode: spec.channelMode,
      method: 'POST',
      endpoint: 'https://api.xmpush.xiaomi.com/v3/message/regid',
      headers: {
        Authorization: 'key=<XIAOMI_APP_SECRET>',
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      contentType: 'application/x-www-form-urlencoded',
      body,
      formFields,
      measuredBytes: utf8ByteLength(JSON.stringify(focusParam) + JSON.stringify(sharedCard)),
      byteLimit: spec.payloadLimitBytes,
      byteLimitScope: 'extra.miui.focus.param + live_card',
    });
  }

  if (vendorId === 'vivo') {
    const keepTime = cancel
      ? Math.max(0, state.dismissAfterSeconds)
      : Math.max(60, state.timeoutSeconds);
    const body: Record<string, unknown> = {
      regId: state.deviceToken,
      notifyType: 1,
      title: state.title,
      content: state.subTitle || state.statusText,
      timeToLive: Math.max(300, state.timeoutSeconds),
      skipType: 4,
      skipContent: state.deepLink,
      classification: 1,
      notifyId: state.externalActivityId,
      requestId: `live-vivo-${state.sessionId}-${state.sequence}`,
      extra: {
        vivo_atomic_island: {
          sceneType:
            state.scenario === 'MEETING_POINT_NAV'
              ? 'NAV_MEETING_POINT'
              : state.scenario === 'CHECKIN_QUEUE'
                ? 'QUEUE_CHECKIN'
                : 'ACTIVITY_COUNTDOWN',
          capsule: {
            text: shortCapsule,
            accentColor: state.highlightColor,
            status: cancel ? 0 : 1,
          },
          card: {
            title: state.title,
            subTitle: state.subTitle,
            badgeText: state.statusText,
            progress,
            steps: ['待出发', '检票中', '已入场'],
            checkedInCount: state.checkedInCount,
            totalCount: state.totalCount,
          },
          updatable: true,
          cancel,
          keepTime,
          sequence: state.sequence,
        },
        live_card: sharedCard,
      },
    };
    return attachCurl({
      vendorId,
      vendorName: spec.name,
      channelMode: spec.channelMode,
      method: 'POST',
      endpoint: 'https://api-push.vivo.com.cn/message/send',
      headers: {
        authToken: '<VIVO_AUTH_TOKEN>',
        'Content-Type': 'application/json;charset=UTF-8',
      },
      contentType: 'application/json',
      body,
      measuredBytes: utf8ByteLength(JSON.stringify(body.extra)),
      byteLimit: spec.payloadLimitBytes,
      byteLimitScope: 'extra (vivo_atomic_island + live_card)',
    });
  }

  if (vendorId === 'huawei') {
    const activityEvent =
      state.action === 'START' ? 'CREATE' : state.action === 'END' ? 'END' : 'UPDATE';
    const payloadNode: Record<string, unknown> = {
      activity_id: state.externalActivityId,
      activity_event: activityEvent,
      version: state.sequence,
      scene: state.scenario === 'MEETING_POINT_NAV' ? 'NAVIGATION' : 'EVENT',
      template: 'DEFAULT',
      activity_data: {
        capsule: {
          type: 1,
          status: cancel ? 0 : 1,
          title: shortCapsule,
          content: state.title,
        },
        primary: {
          title: state.title,
          content: state.subTitle || state.statusText,
          auxiliaryContent: state.statusText,
        },
        progress: {
          value: progress,
          max: 100,
          activeColor: state.highlightColor,
        },
        click_action: {
          type: 1,
          intent: state.deepLink,
        },
      },
    };
    if (activityEvent === 'END') {
      payloadNode.keep_time = Math.max(0, state.dismissAfterSeconds);
    }
    const body: Record<string, unknown> = {
      push_options: {
        test_message: false,
      },
      payload: payloadNode,
      target: {
        token: [state.deviceToken],
      },
    };
    return attachCurl({
      vendorId,
      vendorName: spec.name,
      channelMode: spec.channelMode,
      method: 'POST',
      endpoint: 'https://push-api.cloud.huawei.com/v1/<HUAWEI_APP_ID>/messages:send',
      headers: {
        Authorization: 'Bearer <HUAWEI_OAUTH2_ACCESS_TOKEN>',
        'push-type': '7',
        'Content-Type': 'application/json;charset=UTF-8',
      },
      contentType: 'application/json',
      body,
      measuredBytes: utf8ByteLength(JSON.stringify(body)),
      byteLimit: spec.payloadLimitBytes,
      byteLimitScope: '完整请求 JSON Body',
    });
  }

  if (vendorId === 'oppo') {
    const timeout = cancel
      ? Math.max(0, state.dismissAfterSeconds)
      : Math.max(60, state.timeoutSeconds);
    const actionParameters = {
      deeplink: state.deepLink,
      fluid_cloud: {
        intentName: 'app.activity.ticket',
        seedlingType: 'live',
        title: state.title,
        content: state.subTitle || state.statusText,
        statusText: state.statusText,
        capsule: {
          title: shortCapsule,
          highlightColor: state.highlightColor,
        },
        progress,
        watchSync: state.watchCrossSync,
        cancel,
        timeout,
        sequence: state.sequence,
      },
      live_card: sharedCard,
    };
    const messagePayload = {
      target_type: 2,
      target_value: state.deviceToken,
      notification: {
        app_message_id: `live-fc-${state.sessionId}-${state.sequence}`,
        notify_id: Math.abs(state.externalActivityId),
        title: state.title,
        content: state.subTitle || state.statusText,
        click_action_type: 0,
        channel_id: 'channel_activity_system',
        off_line: true,
        off_line_ttl: 86400,
        action_parameters: JSON.stringify(actionParameters),
      },
    };
    const formFields: Record<string, string> = {
      auth_token: '<OPPO_AUTH_TOKEN>',
      message: JSON.stringify(messagePayload),
    };
    const body = {
      auth_token: '<OPPO_AUTH_TOKEN>',
      message: {
        ...messagePayload,
        notification: {
          ...messagePayload.notification,
          action_parameters: actionParameters,
        },
      },
    };
    return attachCurl({
      vendorId,
      vendorName: spec.name,
      channelMode: spec.channelMode,
      method: 'POST',
      endpoint: 'https://api.push.oppomobile.com/server/v1/message/notification/unicast',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      contentType: 'application/x-www-form-urlencoded',
      body,
      formFields,
      measuredBytes: utf8ByteLength(JSON.stringify(actionParameters)),
      byteLimit: spec.payloadLimitBytes,
      byteLimitScope: 'notification.action_parameters',
    });
  }

  // iOS APNs Live Activity
  const iosEvent = state.action === 'START' ? 'start' : state.action === 'END' ? 'end' : 'update';
  const contentState = {
    phase: state.phase,
    sequence: state.sequence,
    title: state.title,
    subTitle: state.subTitle,
    statusText: state.statusText,
    checkedInCount: state.checkedInCount,
    totalCount: state.totalCount,
    targetEpochSeconds: targetEpoch,
    expireEpochSeconds: expireEpoch,
    deepLink: state.deepLink,
  };
  const aps: Record<string, unknown> = {
    timestamp: nowEpoch,
    event: iosEvent,
    'content-state': contentState,
  };
  if (iosEvent === 'start') {
    aps['attributes-type'] = 'ActivityTicketLiveAttributes';
    aps.attributes = {
      bizType: state.bizType,
      bizId: state.bizId,
      externalActivityId: state.externalActivityId,
      enrollmentId: state.bizId,
      deepLink: state.deepLink,
    };
    aps.alert = {
      title: state.title,
      body: `${state.subTitle} · ${state.statusText}`,
    };
  }
  if (iosEvent === 'start' || iosEvent === 'update') {
    aps['stale-date'] = expireEpoch;
  }
  if (iosEvent === 'end') {
    aps['dismissal-date'] = nowEpoch + Math.max(0, state.dismissAfterSeconds);
  }
  const body: Record<string, unknown> = { aps };
  const targetToken =
    iosEvent === 'start' ? state.deviceToken : state.updateToken || state.deviceToken;
  return attachCurl({
    vendorId,
    vendorName: spec.name,
    channelMode: spec.channelMode,
    method: 'POST',
    endpoint: `https://api.push.apple.com/3/device/${targetToken}`,
    headers: {
      authorization: 'bearer <APNS_ES256_PROVIDER_JWT>',
      'apns-push-type': 'liveactivity',
      'apns-topic': `${state.iosBundleId}.push-type.liveactivity`,
      'apns-priority': '10',
      'content-type': 'application/json',
    },
    contentType: 'application/json',
    body,
    measuredBytes: utf8ByteLength(JSON.stringify(body)),
    byteLimit: spec.payloadLimitBytes,
    byteLimitScope: 'APNs HTTP/2 JSON Payload',
  });
}

export function buildAllVendorPayloads(
  state: LiveIslandState,
  nowEpoch = Math.floor(Date.now() / 1000),
): Record<VendorId, VendorPayloadOutput> {
  return {
    xiaomi: buildVendorPayload('xiaomi', state, nowEpoch),
    vivo: buildVendorPayload('vivo', state, nowEpoch),
    huawei: buildVendorPayload('huawei', state, nowEpoch),
    oppo: buildVendorPayload('oppo', state, nowEpoch),
    ios: buildVendorPayload('ios', state, nowEpoch),
  };
}

export function buildExportBundle(
  state: LiveIslandState,
  nowEpoch = Math.floor(Date.now() / 1000),
) {
  const payloads = buildAllVendorPayloads(state, nowEpoch);
  return {
    schemaVersion: '1.0.0',
    exportedAt: new Date(nowEpoch * 1000).toISOString(),
    studio: 'live-island-studio',
    snapshot: {
      scenario: state.scenario,
      action: state.action,
      phase: state.phase,
      sequence: state.sequence,
      title: state.title,
      subTitle: state.subTitle,
      statusText: state.statusText,
      capsuleText: deriveShortCapsuleText(state),
      fontScale: state.fontScale,
      screenWidthClass: state.screenWidthClass,
    },
    dispatchDto: buildDispatchDto(state, nowEpoch),
    vendors: Object.fromEntries(
      VENDOR_ORDER.map((id) => [
        id,
        {
          channelMode: payloads[id].channelMode,
          endpoint: payloads[id].endpoint,
          headers: payloads[id].headers,
          contentType: payloads[id].contentType,
          measuredBytes: payloads[id].measuredBytes,
          byteLimit: payloads[id].byteLimit,
          body: payloads[id].body,
        },
      ]),
    ),
  };
}
