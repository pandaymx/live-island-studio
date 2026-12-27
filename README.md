# Live Island Studio

[![License](https://img.shields.io/badge/License-MITNC--1.0-orange.svg)](LICENSE)
[![CI](https://github.com/pandaymx/live-island-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/pandaymx/live-island-studio/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-blue.svg)](https://pandaymx.github.io/live-island-studio/)
[![Ecosystems](https://img.shields.io/badge/Vendors-5%20OS%20Islands-E41C5A.svg)](#supported-ecosystems)

**[English](README.md) | [简体中文](README.zh-CN.md)**

**Live Demo**: [https://pandaymx.github.io/live-island-studio/](https://pandaymx.github.io/live-island-studio/)

An interactive, client-side **Live Activity & Dynamic Island sandbox** for mobile engineers, product managers, and designers. Preview all five major Chinese & Apple live notification ecosystems side by side, stress-test CJK visual-width truncation across screen sizes and font scales, generate real vendor push payloads + `cURL` commands, and validate against deterministic compliance rules.

## Supported Ecosystems

| Ecosystem | OS / Surface | Channel Mode | Capsule Budget | Payload Limit | Endpoint |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Xiaomi Super Island** | HyperOS 2.0+ (Focus Notification) | `XIAOMI_FOCUS` | `6.0u` (punch-hole) | `4 KB` | `api.xmpush.xiaomi.com/v3/message/regid` |
| **vivo Atomic Island** | OriginOS 5 (Atomic Notification) | `VIVO_ATOMIC_ISLAND` | `5.0u` (punch-hole) | `4 KB` | `api-push.vivo.com.cn/message/send` |
| **Huawei Live View** | HarmonyOS NEXT / 4.2+ | `HUAWEI_LIVE_VIEW` | `7.0u` (left status) | `4 KB` | `push-api.cloud.huawei.com/v1/{appId}/messages:send` |
| **OPPO Fluid Cloud** | ColorOS 15 (incl. watch sync) | `OPPO_FLUID_CLOUD` | `6.0u` (punch-hole) | `3 KB` | `api.push.oppomobile.com/server/v1/message/notification/unicast` |
| **iOS Live Activity** | iOS 18 / 26 (Dynamic Island) | `APNS_LIVE_ACTIVITY` | `5.2u` (compact trailing) | `4 KB` | `api.push.apple.com/3/device/{token}` |

## Key Features

1. **5-Device Synchronized Stage**: Compare `ALL` surfaces, `CAPSULE`, `EXPANDED`, and `LOCKSCREEN` cards simultaneously with live `fontScale` (`0.85x`–`1.3x`), screen widths (`360dp` / `393dp` / `430dp`), and 3 lockscreen wallpaper themes.
2. **3 Built-in Scenarios & 6 Presets**: Activity countdown (standard / overflow stress test), meeting-point navigation (normal / temporary location change), and queue check-in (batch check-in dots / `END` dismissal), plus one-click lifecycle progression (`START` → `UPDATE` → `END`) and live ticking timer.
3. **CJK Visual-Width Truncation Engine**: Distinguishes full-width CJK characters, emoji, uppercase/lowercase Latin letters, and punctuation; highlights `safe` / `warn` / `overflow` rings in real time and offers one-click auto-fit shortening.
4. **Payload, Unified DTO & `cURL` Generator**: Builds inspectable JSON, form-urlencoded fields, unified dispatch DTO, UTF-8 byte-budget bars, and copyable `cURL` snippets for all 5 push channels. Export the full snapshot bundle as JSON.
5. **18 Rule Definitions (25+ Live Checks)**: Deterministic validation covering slot truncation, monotonic `sequence`, `activity_event` mapping (`CREATE` / `UPDATE` / `END`), APNs `attributes` / `dismissal-date`, vivo `classification=1`, UTF-8 byte limits, native DeepLink scheme enforcement, WCAG 2.1 contrast ratio, and vendor promotional-word blacklists. Export `live-island-rules.json` for CI or backend reuse.

## Quick Start

```bash
bun install --frozen-lockfile
bun run dev        # http://localhost:5220
bun run test       # Run core engine unit tests
bun run lint       # Biome lint & format check
bun run typecheck  # TypeScript strict type check
bun run build      # Typecheck + Vite production build
```

## Project Structure

```text
src/
├── core/
│   ├── types.ts          # Domain models & export contracts
│   ├── vendors.ts        # 5 vendor specs, capsule placement, byte & slot budgets
│   ├── presets.ts        # 3 scenarios, 6 presets, lifecycle steps & 3-segment progress helpers
│   ├── truncation.ts     # CJK visual-width estimator, truncation & auto-fit optimizer
│   ├── payloads.ts       # 5 vendor payload builders, unified DTO & cURL generator
│   ├── validator.ts      # 18 rule definitions (25+ checks) & JSON rule exporter
│   └── __tests__/
│       └── engine.test.ts
├── components/           # TopBar, ControlPanel, DeviceSimulatorCard, SimulatorStage, PayloadInspector
├── styles/studio.css     # Dark studio UI & 5 ecosystem device frames
├── App.tsx
├── index.ts
└── main.tsx
```

## License

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)
