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

let activeBubble = null
let activeBubbleInput = null
let bubbleRequestId = 0

async function handleInputFocus(input) {
  removeBubble()

  const requestId = ++bubbleRequestId
  const entries = await queryEntriesForDomain()
  if (requestId !== bubbleRequestId) return
  if (entries.length === 0) return

  showBubble(input, entries)
}

function removeBubble() {
  if (activeBubble) {
    activeBubble.remove()
    activeBubble = null
    activeBubbleInput = null
  }
}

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
    .actions {
      display: flex;
      gap: 4px;
      flex-shrink: 0;
    }
    .action-btn {
      background: none;
      border: 1px solid #444;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      padding: 2px 4px;
      line-height: 1;
      opacity: 0.6;
      transition: opacity 0.15s;
    }
    .action-btn:hover {
      opacity: 1;
      border-color: #666;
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
      <div class="actions">
        <button class="action-btn action-user" title="Fill username">👤</button>
        <button class="action-btn action-pass" title="Fill password">🔑</button>
      </div>
    `
    item.querySelector('.action-user').addEventListener('click', (e) => {
      e.stopPropagation()
      setInputValue(input, entry.username)
      removeBubble()
    })
    item.querySelector('.action-pass').addEventListener('click', (e) => {
      e.stopPropagation()
      setInputValue(input, entry.password)
      removeBubble()
    })
    item.addEventListener('click', () => {
      fillCredentials(entry.username, entry.password, input)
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
  activeBubbleInput = input

  setTimeout(() => {
    document.addEventListener('click', handleOutsideClick, true)
  }, 0)
}

function handleOutsideClick(e) {
  if (activeBubble && !activeBubble.contains(e.target) && e.target !== activeBubbleInput) {
    removeBubble()
    document.removeEventListener('click', handleOutsideClick, true)
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'fill') {
    fillCredentials(message.username, message.password)
    sendResponse({ success: true })
  }
})

function fillCredentials(username, password, triggerInput = null) {
  if (triggerInput) {
    fillNearInput(triggerInput, username, password)
    return
  }

  const usernameSelectors = [
    'input[type="email"]',
    'input[type="text"][name*="user"]',
    'input[type="text"][name*="email"]',
    'input[type="text"][name*="login"]',
    'input[type="text"][autocomplete="username"]',
    'input[type="text"]'
  ]

  let usernameInput = null
  for (const selector of usernameSelectors) {
    const inputs = document.querySelectorAll(selector)
    if (inputs.length > 0) {
      usernameInput = inputs[0]
      break
    }
  }

  const passwordInput = document.querySelector('input[type="password"]')

  if (usernameInput) setInputValue(usernameInput, username)
  if (passwordInput) setInputValue(passwordInput, password)
}

function fillNearInput(triggerInput, username, password) {
  const allInputs = Array.from(document.querySelectorAll('input'))
  const index = allInputs.indexOf(triggerInput)
  if (index === -1) return

  const isPassword = triggerInput.type === 'password'

  if (isPassword) {
    setInputValue(triggerInput, password)
    for (let i = index - 1; i >= 0; i--) {
      if (isUsernameInput(allInputs[i])) {
        setInputValue(allInputs[i], username)
        return
      }
    }
  } else {
    setInputValue(triggerInput, username)
    for (let i = index + 1; i < allInputs.length; i++) {
      if (allInputs[i].type === 'password') {
        setInputValue(allInputs[i], password)
        return
      }
    }
  }
}

function isUsernameInput(input) {
  if (input.type === 'email') return true
  if (input.type !== 'text') return false
  const name = (input.name || '').toLowerCase()
  const autocomplete = (input.autocomplete || '').toLowerCase()
  return name.includes('user') || name.includes('email') || name.includes('login') ||
         name.includes('account') || autocomplete === 'username'
}

function setInputValue(input, value) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  ).set
  nativeInputValueSetter.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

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

window.addEventListener('popstate', removeBubble)
window.addEventListener('hashchange', removeBubble)
