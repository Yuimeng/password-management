# Autofill Bubble Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 给 Chrome 扩展添加自动填充气泡：用户聚焦任意 `<input>` 时，在输入框附近弹出气泡列出匹配条目，点击即填充。

**Architecture:** Content script 监听 focus 事件，通过 background 获取匹配条目，用 Shadow DOM 渲染气泡。Background 新增 `queryForDomain` 消息类型并提取域名匹配逻辑。Popup 重构为使用 background 的匹配。

**Tech Stack:** Chrome Extension Manifest V3, vanilla JS, Shadow DOM

---

## File Structure

| File | Change |
|------|--------|
| `extension/background.js` | 新增 `getDomain()`、`matchesDomain()`、`queryForDomain` handler |
| `extension/popup/popup.js` | 移除 `getDomain()`/`matchesDomain()`，改用 `queryForDomain` 消息 |
| `extension/content.js` | 新增 focus 监听、气泡 UI（Shadow DOM）、MutationObserver、关闭逻辑 |

---

### Task 1: Background — 提取域名匹配并新增 queryForDomain

**Files:**
- Modify: `extension/background.js`

- [ ] **Step 1: 添加 getDomain 和 matchesDomain 函数**

在 `background.js` 顶部、`fetchEntries` 之前添加：

```javascript
function getDomain(url) {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

function matchesDomain(entryUrl, tabDomain) {
  if (!entryUrl || !tabDomain) return false
  const entryDomain = getDomain(entryUrl)
  if (!entryDomain) return false
  return tabDomain === entryDomain || tabDomain.endsWith('.' + entryDomain)
}
```

- [ ] **Step 2: 添加 queryForDomain handler**

在 `chrome.runtime.onMessage.addListener` 回调中，在 `query` handler 之后添加：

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

- [ ] **Step 3: 验证**

在浏览器中加载扩展，打开 DevTools console 确认无报错。

---

### Task 2: Popup — 重构为使用 background 的匹配

**Files:**
- Modify: `extension/popup/popup.js`

- [ ] **Step 1: 删除 getDomain 和 matchesDomain 函数**

删除 `popup.js` 中的 `getDomain()`（第 9-14 行）和 `matchesDomain()`（第 17-22 行）。

- [ ] **Step 2: 修改 init 函数使用 queryForDomain**

将 `init` 函数中的消息类型从 `'query'` 改为 `'queryForDomain'`，并删除本地过滤逻辑：

```javascript
async function init() {
  const tab = await getCurrentTab()
  const tabDomain = getDomain(tab?.url)

  if (!tabDomain) {
    statusEl.textContent = 'Cannot detect current website'
    return
  }

  statusEl.textContent = 'Loading entries...'

  chrome.runtime.sendMessage(
    { type: 'queryForDomain', domain: tabDomain },
    (response) => {
      if (chrome.runtime.lastError) {
        statusEl.textContent = 'Cannot connect to Password Manager app. Is it running?'
        return
      }

      if (response?.error) {
        statusEl.textContent = response.error
        return
      }

      if (!response || !response.entries || response.entries.length === 0) {
        statusEl.textContent = `No entries found for ${tabDomain}`
        return
      }

      const matched = response.entries

      statusEl.style.display = 'none'
      entriesEl.innerHTML = ''

      matched.forEach(entry => {
        const item = document.createElement('div')
        item.className = 'entry-item'
        item.innerHTML = `
          <div class="entry-icon">${entry.title.charAt(0).toUpperCase()}</div>
          <div class="entry-info">
            <div class="entry-title">${entry.title}</div>
            <div class="entry-username">${entry.username}</div>
          </div>
        `
        item.addEventListener('click', () => {
          chrome.runtime.sendMessage({
            type: 'fill',
            username: entry.username,
            password: entry.password
          })
          window.close()
        })
        entriesEl.appendChild(item)
      })
    }
  )
}

init()
```

注意：`getDomain` 调用保留在 popup 中（用于获取当前 tab 的域名），但 `matchesDomain` 已移除，过滤由 background 完成。

- [ ] **Step 3: 验证**

打开一个有登录表单的网站，点击扩展图标，确认 popup 仍然正常显示匹配条目。

---

### Task 3: Content Script — Focus 监听与消息请求

**Files:**
- Modify: `extension/content.js`

- [ ] **Step 1: 添加 queryEntriesForDomain 函数**

在 `content.js` 顶部添加：

```javascript
function queryEntriesForDomain() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'queryForDomain', domain: window.location.hostname },
      (response) => {
        if (chrome.runtime.lastError || response?.error) {
          resolve([])
          return
        }
        resolve(response?.entries || [])
      }
    )
  })
}
```

- [ ] **Step 2: 添加 handleInputFocus 函数**

```javascript
let activeBubble = null

async function handleInputFocus(input) {
  removeBubble()

  const entries = await queryEntriesForDomain()
  if (entries.length === 0) return

  showBubble(input, entries)
}

function removeBubble() {
  if (activeBubble) {
    activeBubble.remove()
    activeBubble = null
  }
}
```

- [ ] **Step 3: 绑定 focus 事件到所有已存在的 input**

在文件末尾添加：

```javascript
document.querySelectorAll('input').forEach(input => {
  input.addEventListener('focus', () => handleInputFocus(input))
})
```

- [ ] **Step 4: 验证**

在浏览器中加载扩展，打开一个有登录表单的网站，点击输入框，确认 background 收到 `queryForDomain` 消息（可在 background.js 中加 `console.log` 验证）。

---

### Task 4: Content Script — 气泡 UI（Shadow DOM）

**Files:**
- Modify: `extension/content.js`

- [ ] **Step 1: 添加 showBubble 函数**

```javascript
function showBubble(input, entries) {
  const wrapper = document.createElement('div')
  wrapper.style.cssText = 'all:initial; position:absolute; z-index:2147483647;'

  const shadow = wrapper.attachShadow({ mode: 'closed' })

  const style = document.createElement('style')
  style.textContent = `
    .bubble {
      width: 280px;
      max-height: 200px;
      overflow-y: auto;
      background: #1a1a2e;
      border: 1px solid #333;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #eee;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      border-bottom: 1px solid #333;
      font-size: 13px;
      font-weight: 600;
    }
    .close-btn {
      background: none;
      border: none;
      color: #888;
      cursor: pointer;
      font-size: 16px;
      padding: 0 4px;
    }
    .close-btn:hover { color: #eee; }
    .entry {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .entry:hover { background: #16213e; }
    .icon {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #0f3460;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 13px;
      color: #53a8b6;
      flex-shrink: 0;
    }
    .info { flex: 1; min-width: 0; }
    .title {
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .username {
      font-size: 11px;
      color: #888;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `

  const bubble = document.createElement('div')
  bubble.className = 'bubble'

  const header = document.createElement('div')
  header.className = 'header'
  header.textContent = 'Password Manager'
  const closeBtn = document.createElement('button')
  closeBtn.className = 'close-btn'
  closeBtn.textContent = '×'
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    removeBubble()
  })
  header.appendChild(closeBtn)
  bubble.appendChild(header)

  entries.forEach(entry => {
    const item = document.createElement('div')
    item.className = 'entry'
    item.innerHTML = `
      <div class="icon">${entry.title.charAt(0).toUpperCase()}</div>
      <div class="info">
        <div class="title">${entry.title}</div>
        <div class="username">${entry.username}</div>
      </div>
    `
    item.addEventListener('click', () => {
      fillCredentials(entry.username, entry.password)
      removeBubble()
    })
    bubble.appendChild(item)
  })

  shadow.appendChild(style)
  shadow.appendChild(bubble)

  const rect = input.getBoundingClientRect()
  wrapper.style.left = (rect.left + window.scrollX) + 'px'
  wrapper.style.top = (rect.bottom + window.scrollY + 4) + 'px'

  document.body.appendChild(wrapper)
  activeBubble = wrapper

  setTimeout(() => {
    document.addEventListener('click', handleOutsideClick, true)
  }, 0)
}

function handleOutsideClick(e) {
  if (activeBubble && !activeBubble.contains(e.target)) {
    removeBubble()
    document.removeEventListener('click', handleOutsideClick, true)
  }
}
```

- [ ] **Step 2: 验证**

打开一个有登录表单的网站，点击输入框，确认：
- 气泡在输入框下方显示
- 条目列表正确
- 点击 × 关闭气泡
- 点击条目后气泡关闭

---

### Task 5: Content Script — MutationObserver 动态 input 监听

**Files:**
- Modify: `extension/content.js`

- [ ] **Step 1: 添加 bindInput 函数和 MutationObserver**

将 Task 3 Step 3 中的事件绑定提取为函数，并添加 DOM 变化监听：

```javascript
function bindInput(input) {
  if (input._autofillBound) return
  input._autofillBound = true
  input.addEventListener('focus', () => handleInputFocus(input))
}

document.querySelectorAll('input').forEach(bindInput)

const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue
      if (node.tagName === 'INPUT') {
        bindInput(node)
      }
      node.querySelectorAll?.('input').forEach(bindInput)
    }
  }
})

observer.observe(document.body, { childList: true, subtree: true })
```

同时删除 Task 3 Step 3 中的旧绑定代码：

```javascript
// 删除这段：
document.querySelectorAll('input').forEach(input => {
  input.addEventListener('focus', () => handleInputFocus(input))
})
```

- [ ] **Step 2: 验证**

打开一个 SPA 网站（如 GitHub），导航到登录页，确认动态加载的 input 也能触发气泡。

---

### Task 6: Content Script — SPA 导航清理

**Files:**
- Modify: `extension/content.js`

- [ ] **Step 1: 添加 popstate/hashchange 监听**

在文件末尾添加：

```javascript
window.addEventListener('popstate', removeBubble)
window.addEventListener('hashchange', removeBubble)
```

- [ ] **Step 2: 验证**

在一个 SPA 中导航，确认页面切换时旧气泡被正确清理。

---

### Task 7: 最终验证

- [ ] **Step 1: 完整功能测试**

1. 启动 Electron app，解锁 vault
2. 在 vault 中添加一个测试条目（如 GitHub: user@example.com）
3. 打开 https://github.com/login
4. 点击用户名输入框 → 气泡弹出，显示 GitHub 条目
5. 点击条目 → 用户名和密码被填充
6. 再次点击输入框 → 气泡再次弹出
7. 点击 × → 气泡关闭
8. 点击输入框后点击页面其他区域 → 气泡关闭
9. 点击扩展图标 → popup 仍然正常工作

- [ ] **Step 2: 边界情况测试**

1. Vault 锁定状态 → 点击输入框不弹气泡
2. 无匹配条目的网站 → 不弹气泡
3. Electron app 未运行 → 不弹气泡，无报错
4. 动态加载的 input（SPA）→ 正常触发气泡
