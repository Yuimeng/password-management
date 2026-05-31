const statusEl = document.getElementById('status')
const entriesEl = document.getElementById('entries')

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  return tab
}

function getDomain(url) {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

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
