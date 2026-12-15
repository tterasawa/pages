const buildFormat = /^[0-9a-f]{12}$/
const releaseFormat = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/

function workerBuild(worker) {
  if (!worker || worker.state !== 'activated') return Promise.resolve(null)
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const timer = setTimeout(() => finish(null), 1500)
    function finish(value) {
      channel.port1.close()
      clearTimeout(timer)
      resolve(value)
    }
    channel.port1.onmessage = ({ data }) => {
      finish(buildFormat.test(data?.build ?? '') && releaseFormat.test(data?.release ?? '') ? data : null)
    }
    try {
      worker.postMessage('kanji-ops-build', [channel.port2])
    } catch {
      finish(null)
    }
  })
}

function installation(worker) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => done(Error('Installation timed out')), 60000)
    function done(error) {
      clearTimeout(timer)
      worker.removeEventListener('statechange', check)
      if (error) reject(error)
      else resolve()
    }
    function check() {
      if (worker.state === 'activated') done()
      else if (worker.state === 'redundant') done(Error('Update could not be cached'))
    }
    worker.addEventListener('statechange', check)
    check()
  })
}

export function updatePanel(release, build, atHome) {
  const sw = navigator.serviceWorker
  let registration,
    panel,
    update,
    phase = '',
    actionInFlight = false

  function draw() {
    if (!panel?.isConnected) return
    const button = panel.querySelector('button')
    button.hidden = (update && !atHome()) || !sw
    button.disabled = actionInFlight
    button.textContent = update && atHome() ? '新しい版を開く' : '更新を確認'
    panel.querySelector('[role=status]').textContent = update
      ? '新しい版（v' +
        update.release +
        ' · ' +
        update.build +
        '）の準備ができました。' +
        (atHome() ? ' ボタンを押すと切り替わります。' : ' ホームに戻って設定を開くと、切り替えられます。')
      : !sw
        ? 'この環境では更新を確認できません。ページを再読み込みしてください。'
        : !navigator.onLine && !actionInFlight
          ? 'オフラインです。接続してから更新を確認できます。'
          : phase
  }

  async function inspect() {
    const worker = sw?.controller
    const stamp = await workerBuild(worker)
    if (worker === sw?.controller) {
      update = stamp?.build && stamp.build !== build ? stamp : null
      draw()
      return stamp
    }
    return null
  }

  async function act() {
    if (actionInFlight) return
    actionInFlight = true
    phase = '更新を確認しています…'
    draw()
    try {
      if (update) {
        const expected = update.build
        const active = await inspect()
        if (
          atHome() &&
          panel?.closest('dialog')?.open &&
          active?.build === expected &&
          update?.build === expected
        ) {
          location.reload()
        }
        return
      }
      const reg = await registration
      if (!reg) throw Error('No service worker')
      await reg.update()
      const next = reg.installing || reg.waiting || (reg.active?.state === 'activating' ? reg.active : null)
      if (next) {
        phase = '新しい版を保存しています…'
        draw()
        await installation(next)
      }
      const actual = await inspect()
      phase =
        actual && actual.build === build
          ? 'このURLでは新しい版は見つかりませんでした。'
          : '更新の状態を確認できませんでした。少し待ってから再度お試しください。'
    } catch {
      phase = '更新を確認できませんでした。接続を確認してもう一度お試しください。'
      await inspect()
    } finally {
      actionInFlight = false
      draw()
    }
  }

  return {
    start() {
      if (!sw) return Promise.resolve()
      sw.addEventListener('controllerchange', () => void inspect())
      window.addEventListener('online', draw)
      window.addEventListener('offline', draw)
      registration = sw.register('./sw.js', { updateViaCache: 'none' })
      registration.then(
        () => inspect(),
        () => {},
      )
      return registration
    },
    markup: `
      <aside class="app-update" aria-label="アプリのバージョン">
        <div class="app-update-meta">
          <span>いま開いているバージョン</span>
          <strong>v${release} <small>·</small> <code>${build}</code></strong>
        </div>
        <button type="button" class="app-update-action">更新を確認</button>
        <p role="status"></p>
      </aside>`,
    attach(dialog) {
      panel = dialog.querySelector('.app-update')
      panel.querySelector('button').onclick = act
      draw()
      if (sw) void inspect()
    },
  }
}
