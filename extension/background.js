const API_BASE = 'http://127.0.0.1:18945'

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

async function fetchEntries() {
  const statusRes = await fetch(`${API_BASE}/status`)
  if (!statusRes.ok) {
    throw new Error('Cannot connect to Password Manager app. Is it running?')
  }

  const status = await statusRes.json()
  if (!status.unlocked) {
    throw new Error('Vault is locked. Please unlock it in the app first.')
  }

  const entriesRes = await fetch(`${API_BASE}/entries`)
  if (!entriesRes.ok) {
    throw new Error('Failed to fetch entries')
  }

  const data = await entriesRes.json()
  return data.entries || []
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'query') {
    fetchEntries()
      .then(entries => sendResponse({ entries }))
      .catch(err => sendResponse({ error: err.message }))
    return true
  }

  if (message.type === 'queryForDomain') {
    fetchEntries()
      .then(entries => {
        const matched = entries.filter(e => matchesDomain(e.url, message.domain))
        sendResponse({ entries: matched })
      })
      .catch(err => sendResponse({ error: err.message }))
    return true
  }

  if (message.type === 'fill') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, message)
      }
    })
  }
})
