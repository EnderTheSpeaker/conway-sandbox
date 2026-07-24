const PWA_DISMISSED_KEY = 'conway-sandbox.pwa-install-dismissed'

function createBanner(message, actions = []) {
  const banner = document.createElement('aside')
  banner.className = 'pwa-banner'
  banner.setAttribute('role', 'status')
  banner.setAttribute('aria-live', 'polite')

  const text = document.createElement('span')
  text.textContent = message
  banner.append(text)

  const actionWrap = document.createElement('div')
  actionWrap.className = 'pwa-banner__actions'

  for (const action of actions) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = action.primary ? 'button button--primary' : 'button'
    button.textContent = action.label
    button.addEventListener('click', () => action.run(banner))
    actionWrap.append(button)
  }

  banner.append(actionWrap)
  document.body.append(banner)
  return banner
}

export function registerPwa() {
  if (!('serviceWorker' in navigator)) {
    return
  }

  let deferredInstallPrompt = null

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredInstallPrompt = event

    if (localStorage.getItem(PWA_DISMISSED_KEY) === 'true') {
      return
    }

    createBanner('Install Conway Sandbox for offline use and an app-like window.', [
      {
        label: 'Not now',
        run: (banner) => {
          localStorage.setItem(PWA_DISMISSED_KEY, 'true')
          banner.remove()
        },
      },
      {
        label: 'Install',
        primary: true,
        run: async (banner) => {
          banner.remove()
          await deferredInstallPrompt.prompt()
          deferredInstallPrompt = null
        },
      },
    ])
  })

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null
    localStorage.removeItem(PWA_DISMISSED_KEY)
  })

  window.addEventListener('online', () => {
    document.documentElement.dataset.network = 'online'
  })

  window.addEventListener('offline', () => {
    document.documentElement.dataset.network = 'offline'
    createBanner('You are offline. Cached Conway Sandbox features remain available.', [
      { label: 'Dismiss', run: (banner) => banner.remove() },
    ])
  })

  navigator.serviceWorker
    .register('./sw.js')
    .then((registration) => {
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing

        worker?.addEventListener('statechange', () => {
          if (worker.state !== 'installed' || !navigator.serviceWorker.controller) {
            return
          }

          createBanner('A new Conway Sandbox version is ready.', [
            { label: 'Later', run: (banner) => banner.remove() },
            {
              label: 'Update',
              primary: true,
              run: (banner) => {
                banner.remove()
                worker.postMessage({ type: 'SKIP_WAITING' })
              },
            },
          ])
        })
      })
    })
    .catch((error) => {
      console.error('Service worker registration failed.', error)
    })

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload()
  })
}
