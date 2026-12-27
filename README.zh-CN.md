# Live Island Studio

[![License](https://img.shields.io/badge/License-MITNC--1.0-orange.svg)](LICENSE)
[![CI](https://github.com/pandaymx/live-island-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/pandaymx/live-island-studio/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-blue.svg)](https://pandaymx.github.io/live-island-studio/)
[![Ecosystems](https://img.shields.io/badge/Vendors-5%20OS%20Islands-E41C5A.svg)](#支持的五大生态)

**[English](README.md) | [简体中文](README.zh-CN.md)**

**在线体验**：[https://pandaymx.github.io/live-island-studio/](https://pandaymx.github.io/live-island-studio/)

纯前端、零后端的**跨厂商实况通知多机仿真与 Payload 编排沙盒**，同时覆盖 **小米超级岛 / vivo 原子岛 / 华为实况窗 / OPPO 流体云 / iOS Live Activity** 五大生态。支持 CJK 视觉宽度截断压测、生命周期一键推演、真实推送 Payload 与 `cURL` 生成，以及可导出的确定性合规校验规则集。

## 支持的五大生态

| 生态 | 系统 / 形态 | 通道标识 | 胶囊宽度预算 | 字节上限 | 推送端点 |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **小米超级岛** | HyperOS 2.0+（焦点通知） | `XIAOMI_FOCUS` | `6.0u`（居中挖孔） | `4 KB` | `api.xmpush.xiaomi.com/v3/message/regid` |
| **vivo 原子岛** | OriginOS 5（原子通知） | `VIVO_ATOMIC_ISLAND` | `5.0u`（居中挖孔） | `4 KB` | `api-push.vivo.com.cn/message/send` |
| **华为实况窗** | HarmonyOS NEXT / 4.2+ | `HUAWEI_LIVE_VIEW` | `7.0u`（左上状态栏） | `4 KB` | `push-api.cloud.huawei.com/v1/{appId}/messages:send` |
| **OPPO 流体云** | ColorOS 15（支持手表协同） | `OPPO_FLUID_CLOUD` | `6.0u`（居中挖孔） | `3 KB` | `api.push.oppomobile.com/server/v1/message/notification/unicast` |
| **iOS Live Activity** | iOS 18 / 26（灵动岛） | `APNS_LIVE_ACTIVITY` | `5.2u`（右侧紧凑） | `4 KB` | `api.push.apple.com/3/device/{token}` |

## 核心能力

1. **五大生态同步多机仿真**：支持「全形态 5 机矩阵 / 胶囊对比 / 展开态对比 / 锁屏卡片对比」，可实时切换 `fontScale`（`0.85x`–`1.3x`）、屏幕宽度（`360dp` / `393dp` / `430dp`）与 3 套锁屏壁纸。
2. **三大高频业务场景 + 6 个预设**：活动倒计时（标准 / 超长截断压测）、集合点导航（常规 / 临时改点）、排队核销状态（一人多票分批签到 / 终态下岛收起），支持生命周期一键推演（`START` → `UPDATE` → `END`）与实时走表倒计时。
3. **CJK 视觉宽度截断引擎**：区分中文全角、Emoji、大小写英文与标点宽度，实时标注安全 / 临界 / 截断提示框，并支持「一键防截断精简」。
4. **一键生成 5 厂商 Payload + 统一调度 DTO + cURL**：展示真实端点、HTTP 请求头、UTF-8 字节预算进度条与 JSON / `cURL` 视图，支持一键复制与打包导出。
5. **18 类校验规则定义（25+ 条实时校验项）**：覆盖各端槽位截断、单调序列号、华为事件映射（`CREATE` / `UPDATE` / `END`）、APNs 必填字段与 `dismissal-date`、vivo `classification=1`、UTF-8 字节上限、自定义原生 DeepLink Scheme（拒绝 `http/https`）、WCAG 2.1 对比度与厂商白名单营销禁词（促销 / 秒杀等），支持导出 `live-island-rules.json` 供 CI 或后端复用。

## 本地运行

```bash
bun install --frozen-lockfile
bun run dev        # http://localhost:5220
bun run test       # 运行核心引擎单测
bun run lint       # Biome 格式与静态校验
bun run typecheck  # TypeScript 严格类型检查
bun run build      # 类型检查 + Vite 生产构建
```

## 目录结构

```text
src/
├── core/
│   ├── types.ts          # 统一领域模型与导出契约
│   ├── vendors.ts        # 五大厂商通道、胶囊位置、字节上限与槽位预算
│   ├── presets.ts        # 3 大场景 6 个预设、生命周期推演与三段式进度/胶囊计算
│   ├── truncation.ts     # CJK 视觉宽度测算、截断模拟与一键精简
│   ├── payloads.ts       # 5 厂商 Payload / 统一调度 DTO / cURL 生成器
│   ├── validator.ts      # 18 类校验规则定义（25+ 实时检查）与规则 JSON 导出
│   └── __tests__/
│       └── engine.test.ts
├── components/           # 顶栏 / 控制面板 / 单机仿真卡 / 舞台矩阵 / Payload 检查器
├── styles/studio.css     # 暗色工作台样式与五端设备壳
├── App.tsx
├── index.ts
└── main.tsx
```

## 许可证

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)
