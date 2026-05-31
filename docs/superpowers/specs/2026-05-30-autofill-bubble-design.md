# Autofill Bubble — Design Spec

## Overview

给 Chrome 扩展添加自动填充气泡功能：当用户聚焦到页面中的任意 `<input>` 元素时，扩展自动检测并在该输入框附近弹出气泡，列出匹配当前域名的密码条目，用户点击即可填充。

## Data Flow

```
用户聚焦 <input>
    ↓
content.js 检测到 focus 事件
    ↓
content.js 通过 window.location.hostname 获取当前域名
    ↓
content.js → background.js: { type: 'queryForDomain', domain }
    ↓
background.js → HTTP API: GET /entries
    ↓
background.js 按域名过滤条目
    ↓
background.js → content.js: { entries: [...] }
    ↓
content.js 在该 <input> 附近渲染气泡
    ↓
用户点击条目 → content.js 填充用户名 + 密码输入框
```

### Approach

方案 A：Content Script → Background → API

- Content script 检测到 focus 后，向 background 发消息获取匹配条目
- Background 复用 `fetchEntries()` 获取全量条目，按域名过滤后返回
- Content script 渲染气泡并处理填充

## Content Script Changes (`extension/content.js`)

### Form Detection

监听页面中所有 `<input>` 元素的 `focus` 事件：

- 页面加载完成后，扫描已有的 `<input>` 元素并绑定 focus 事件
- 使用 `MutationObserver` 监听 DOM 变化，动态添加的 `<input>` 也自动绑定
- 每次 focus 触发时，通过 `window.location.hostname` 获取当前域名，向 background 请求匹配条目

### Bubble UI

使用 Shadow DOM 渲染气泡，避免被页面样式污染：

```
┌─────────────────────────────┐
│  Password Manager      [×]  │  ← 标题栏 + 关闭按钮
├─────────────────────────────┤
│  🔑 GitHub                  │  ← 条目列表
│     user@example.com        │
├─────────────────────────────┤
│  🔑 GitLab                  │
│     admin@example.com       │
└─────────────────────────────┘
```

- 定位在聚焦的 `<input>` 下方，左对齐
- 样式与现有 popup 风格一致（深色背景 `#1a1a2e`、圆角 8px）
- 点击条目 → 调用已有的 `fillCredentials()` 填充并关闭气泡
- 点击外部 / 点击 × → 关闭气泡
- 没有匹配条目时不弹出气泡
- 同一 input 重复 focus 时，先移除旧气泡再弹新的

### Fill Logic

复用已有的 `fillCredentials()` 和 `setInputValue()` 函数：

- 查找用户名输入框：按 selector 优先级匹配（email > name 含 user/email/login > autocomplete=username > 第一个 text input）
- 查找密码输入框：`<input type="password">`
- 使用 `nativeInputValueSetter` 设置值并触发 `input` / `change` 事件

## Background Script Changes (`extension/background.js`)

### New Message Type

新增 `queryForDomain` 消息类型：

```javascript
// 现有：{ type: 'query' } — popup 使用，返回全量条目
// 新增：{ type: 'queryForDomain', domain: 'github.com' } — content 使用，返回过滤后的条目
```

### Domain Matching

将 `popup.js` 中的 `matchesDomain()` 和 `getDomain()` 函数提取到 `background.js`：

- `getDomain(url)`: 从 URL 中提取 hostname
- `matchesDomain(entryUrl, tabDomain)`: 精确匹配 + 子域名匹配
- popup.js 和 content.js 共用 background 中的匹配逻辑

### Handler

```javascript
if (message.type === 'queryForDomain') {
  fetchEntries()
    .then(entries => {
      const matched = entries.filter(e => matchesDomain(e.url, message.domain))
      sendResponse({ entries: matched })
    })
    .catch(err => sendResponse({ error: err.message }))
  return true
}
```

## Edge Cases

| 场景 | 处理方式 |
|------|---------|
| Vault 未解锁 | background 返回错误，content 不弹气泡 |
| 无匹配条目 | content 不弹气泡 |
| API 不可达（app 未运行） | content 不弹气泡，静默失败 |
| 页面动态加载的 input | MutationObserver 监听 DOM 变化，新 input 自动绑定 focus |
| 同一 input 重复 focus | 先移除旧气泡再弹新的 |
| SPA 页面导航 | 监听 popstate/hashchange，清理旧气泡并重新绑定 |

## Manifest

无需变更。现有权限已足够：

- `activeTab` — 访问当前 tab
- `host_permissions: ["http://127.0.0.1:18945/*"]` — 访问本地 API
- `content_scripts` — `run_at: "document_idle"` 确保 DOM 加载完成

## Files Changed

| File | Change |
|------|--------|
| `extension/content.js` | 新增 focus 监听、气泡渲染、Shadow DOM、MutationObserver |
| `extension/background.js` | 新增 `queryForDomain` 消息处理，提取 `matchesDomain` / `getDomain` |
| `extension/popup/popup.js` | 移除 `matchesDomain` / `getDomain`，改为调用 background 的匹配逻辑 |
