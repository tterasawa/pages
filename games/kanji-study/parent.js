import { defaultLevel, validLevel } from './judge.js'

// Local guard against accidental changes, not an account or a server-side lock.
// Keep the verifier separate: routine saves and earlier tabs never replace it.
const key = 'kanji-ops-parents-v1'
const levels = [
  ['classic', 'これまで通り', '以前のミッションと同じ字形の基準'],
  ['gentle', '少しやさしい', '線のずれや傾きを少し大きめに許容'],
  ['relaxed', 'やさしい', '文字の大きさや線の長さに、さらにゆとり'],
]
function read() {
  const raw = localStorage.getItem(key)
  if (raw === null) return null
  const record = JSON.parse(raw)
  if (
    !validLevel(record?.level) ||
    typeof record.salt !== 'string' ||
    typeof record.hash !== 'string' ||
    atob(record.salt).length !== 16 ||
    atob(record.hash).length !== 32
  ) {
    throw Error('Invalid parent settings')
  }
  return record
}
export function missionLevel() {
  try {
    return read()?.level ?? defaultLevel
  } catch {
    // Never relax further or block learning if browser storage is unavailable.
    return 'classic'
  }
}
const encode = (bytes) => btoa(String.fromCharCode(...bytes))
async function verifier(pin, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: 600000,
      salt: Uint8Array.from(atob(salt), (ch) => ch.charCodeAt(0)),
    },
    material,
    256,
  )
  return encode(new Uint8Array(bits))
}

export function parentControls(modal, popup, toast) {
  let timer,
    failures = 0,
    blockedUntil = 0
  const inside = () => modal.classList.contains('parent-dialog')
  function lock() {
    if (inside() && modal.open) modal.close()
  }
  function expire() {
    clearTimeout(timer)
    if (inside() && modal.open) timer = setTimeout(lock, 120000)
  }
  modal.addEventListener('keydown', expire)
  modal.addEventListener('pointerdown', expire)
  modal.addEventListener('close', () => {
    if (inside() && !modal.open) {
      clearTimeout(timer)
      modal.replaceChildren()
      modal.classList.remove('parent-dialog')
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lock()
  })
  window.addEventListener('pagehide', lock)
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) lock()
  })

  function error(message) {
    popup('保護者設定', '<p role="alert">' + message + '</p>', 'parent-dialog')
  }
  function open() {
    if (!globalThis.crypto?.subtle)
      return error('暗証番号の設定には、HTTPS またはこのPCのローカル版で開いてください。')
    try {
      ask(read())
    } catch {
      error('保護者設定を読み込めません。端末の保存設定を確認してください。')
    }
  }
  function isCurrent(form, record) {
    if (!modal.open || !form.isConnected || document.hidden) return false
    // Another tab could have completed setup or changed its PIN during verification.
    if (JSON.stringify(read()) !== JSON.stringify(record)) {
      lock()
      toast('別の画面で設定が変わりました。もう一度開いてください')
      return false
    }
    return true
  }
  function ask(record, change = false) {
    const setup = !record || change
    const title = change ? '暗証番号を変更' : setup ? '保護者設定をはじめる' : '保護者設定'
    // An overlong entry must fail validation, not be truncated to a valid 8-digit code.
    const input =
      '<input type="password" inputmode="numeric" maxlength="9" autocomplete="off" autocapitalize="off" spellcheck="false">'
    const copy = setup
      ? '保護者が決めた数字4〜8桁を入力してください。'
      : '登録した暗証番号を入力してください。'
    popup(
      title,
      `
      <form autocomplete="off">
        <p>${copy}</p>
        <label>${setup ? '新しい暗証番号' : '暗証番号'}${input}</label>
        ${setup ? '<label>もう一度入力' + input + '</label>' : ''}
        <p role="alert"></p>
        <button type="submit" class="yellow">${change ? '変更する' : setup ? '登録して開く' : '設定を開く'}</button>
        ${setup ? '<p class="parent-note">このブラウザだけで使います。忘れた場合は再発行できません。ほかのサービスの番号は使わないでください。</p>' : ''}
      </form>`,
      'parent-dialog',
    )
    const form = modal.querySelector('form')
    const [first, again] = form.querySelectorAll('input')
    const button = form.querySelector('button')
    const message = form.querySelector('[role=alert]')
    function warn(copy) {
      message.textContent = copy
      form.reset()
      first.focus()
    }
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (button.disabled) return
      const pin = first.value.normalize('NFKC')
      if (!/^\d{4,8}$/.test(pin)) return warn('数字4〜8桁で入力してください。')
      if (setup && pin !== again.value.normalize('NFKC')) return warn('2つの暗証番号が一致しません。')
      if (!setup && Date.now() < blockedUntil) return warn('少し待ってから、もう一度入力してください。')
      form.reset()
      button.disabled = true
      message.textContent = ''
      try {
        const salt = setup ? encode(crypto.getRandomValues(new Uint8Array(16))) : record.salt
        const hash = await verifier(pin, salt)
        if (!isCurrent(form, record)) return
        if (!setup && hash !== record.hash) {
          if (++failures >= 5) {
            failures = 0
            blockedUntil = Date.now() + 30000
            return warn('暗証番号が違います。30秒後にもう一度お試しください。')
          }
          return warn('暗証番号が違います。')
        }
        failures = 0
        const current = { salt, hash, level: record?.level ?? defaultLevel }
        if (setup) localStorage.setItem(key, JSON.stringify(current))
        choices(current, change)
      } catch {
        if (modal.open && form.isConnected) warn('設定を開けません。ブラウザの保存設定を確認してください。')
      } finally {
        button.disabled = false
      }
    }
    first.focus()
    expire()
  }
  function choices(record, changedPin) {
    popup(
      '保護者設定',
      `
      <form autocomplete="off">
        <fieldset>
          <legend>20問ミッションの判定</legend>
          ${levels
            .map(
              ([id, label, description]) => `
            <label class="parent-choice">
              <input type="radio" name="level" value="${id}" ${id === record.level ? 'checked' : ''}>
              <span>${label}${id === defaultLevel ? '<em>初期設定</em>' : ''}<span>${description}</span></span>
            </label>`,
            )
            .join('')}
        </fieldset>
        <p class="parent-note">画数・書き順・線の向きはどの段階でも確認します。自由練習と復習の判定は変わりません。</p>
        <p role="alert"></p>
        <button type="submit" class="yellow">保存して閉じる</button>
        <button type="button" class="change-pin">暗証番号を変更</button>
        ${changedPin ? '<p role="status">暗証番号を変更しました。</p>' : ''}
      </form>`,
      'parent-dialog',
    )
    const form = modal.querySelector('form')
    form.onsubmit = (e) => {
      e.preventDefault()
      const level = form.elements.level.value
      try {
        if (!validLevel(level) || !isCurrent(form, record)) return
        localStorage.setItem(key, JSON.stringify({ ...record, level }))
        lock()
        toast('ミッションの判定を保存しました')
      } catch {
        form.querySelector('[role=alert]').textContent = '保存できません。ブラウザの設定を確認してください。'
      }
    }
    const change = form.querySelector('.change-pin')
    change.onclick = () => ask(record, true)
    form.onchange = () => {
      change.disabled = form.elements.level.value !== record.level
    }
    form.querySelector(':checked').focus()
    expire()
  }

  // Rebind only on the normal Settings screen. Enter/Space and touch work alike.
  return function bindSettingsTitle() {
    const title = modal.querySelector('.modalTitle')
    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'parent-entry'
    trigger.textContent = title.firstChild.textContent
    title.firstChild.replaceWith(trigger)
    let count = 0,
      start = 0
    trigger.onclick = () => {
      const now = performance.now()
      if (!count || now - start > 4000) {
        count = 0
        start = now
      }
      if (++count === 5) open()
    }
  }
}
