// Issue badge: shows the number of assigned issues in the top bar.
/* eslint-disable no-unused-vars */
const badgeTemplate = `
<span id="issue_badge" class="ib-wrap">
  <a href="#" id="link_issue_badge" role="button" aria-haspopup="true" data-content_path="">
    <span id="issue_badge_number" class="badge red"></span>
  </a>
</span>
`

const isRtl = () => {
  return document.documentElement.dir === 'rtl' ||
    document.body.classList.contains('rtl') ||
    window.getComputedStyle(document.body).direction === 'rtl'
}

// Put the badge in the top bar. In right-to-left pages it becomes the first
// (right-most) item of the top menu. Themes without #loggedas are supported.
const insertBadge = () => {
  // Redmine's own top menu links (Home, My page, Projects). Themes may wrap the
  // menu in extra containers, so find the list through one of its links.
  const menuLink = document.querySelector('#top-menu a.home, #top-menu a.my-page, #top-menu a.projects')
  const menuList = menuLink && menuLink.closest('ul')
  if (isRtl() && menuList) {
    const item = document.createElement('li')
    item.className = 'ib-menu-item'
    item.innerHTML = badgeTemplate
    menuList.insertBefore(item, menuList.firstElementChild)
    return
  }
  const loggedas = document.getElementById('loggedas')
  if (loggedas) {
    loggedas.insertAdjacentHTML('afterend', badgeTemplate)
    return
  }
  const anchor = document.getElementById('account') || document.getElementById('top-menu') || document.body
  anchor.insertAdjacentHTML('afterbegin', badgeTemplate)
}

const updateBadge = (data) => {
  const status = document.getElementById('issue_badge_number')
  const badgeLink = document.getElementById('link_issue_badge')
  if (!status || !badgeLink) return false
  if (typeof data.all_issues_count !== 'undefined' && data.status === true) {
    status.textContent = data.all_issues_count
    status.className = 'badge ' + data.badge_color
    badgeLink.dataset.content_path = data.content_path
    return true
  }
  status.textContent = '?'
  return false
}

const loadBadge = (url, optionPollUrl) => {
  baseRequest(url, 'json').then((data) => {
    insertBadge()
    document.getElementById('link_issue_badge').addEventListener('click', toggleBadgeContents)
    updateBadge(data)
    if (optionPollUrl) {
      pollBadgeCount(optionPollUrl)
    }
  }).catch((e) => { console.warn('redmine_issue_badge: could not load badge', e) })
}

const closeBadgeContents = () => {
  const contents = document.getElementById('issue_badge_contents')
  if (contents) contents.remove()
}

// The card is fixed-positioned under the badge and kept inside the viewport,
// so it is never clipped by the top bar.
const positionBadgeContents = () => {
  const contents = document.getElementById('issue_badge_contents')
  const link = document.getElementById('link_issue_badge')
  if (!contents || !link) return
  const rect = link.getBoundingClientRect()
  const width = contents.offsetWidth
  let left = isRtl() ? rect.right - width : rect.left
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
  contents.style.top = (rect.bottom + 8) + 'px'
  contents.style.left = left + 'px'
}

const toggleBadgeContents = (event) => {
  event.preventDefault()
  if (document.getElementById('issue_badge_contents')) {
    closeBadgeContents()
    return
  }
  const url = document.getElementById('link_issue_badge').dataset.content_path
  baseRequest(url).then((html) => {
    if (html.length > 0 && !document.getElementById('issue_badge_contents')) {
      document.body.insertAdjacentHTML('beforeend', html)
      positionBadgeContents()
    }
  }).catch(() => { /* do nothing */ })
}

// Close when clicking outside the card, pressing Escape or resizing.
document.addEventListener('click', (event) => {
  const contents = document.getElementById('issue_badge_contents')
  const wrap = document.getElementById('issue_badge')
  if (contents && !contents.contains(event.target) && !(wrap && wrap.contains(event.target))) {
    closeBadgeContents()
  }
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeBadgeContents()
})
window.addEventListener('resize', closeBadgeContents)

// Polling setting
const pollBadgeCount = (pollingUrl) => {
  const poll = () => {
    baseRequest(pollingUrl, 'json')
      .then((data) => {
        if (!updateBadge(data)) clearInterval(pollInterval)
      })
      .catch(() => {
        clearInterval(pollInterval)
      })
  }
  const pollInterval = setInterval(poll, 60000)
}

// Common method to send request and return response text
const baseRequest = (url, type) => {
  return new Promise((resolve, reject) => {
    const request = new window.XMLHttpRequest()
    request.open('GET', url, true)

    if (type) {
      request.responseType = type
    }

    request.onload = () => {
      // Only update the badge on success. Do nothing when status is error.
      if (request.status >= 200 && request.status < 400) {
        resolve(request.response)
      } else {
        reject(new Error(request.statusText))
      }
    }

    request.onerror = () => {
      reject(new Error(request.statusText))
    }
    request.send()
  })
}

/* eslint-enable no-unused-vars */
