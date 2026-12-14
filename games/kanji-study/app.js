import { award } from './award.js'
import { icon as I } from './icons.js'
import { judge } from './judge.js'
import { fx, speak, music, silence } from './audio.js'
const $ = (s) => document.querySelector(s),
  screen = $('#screen'),
  modal = $('dialog')
const KEY = 'kanji-ops-v1'
const state = {
  grade: 1,
  custom: false,
  selected: [],
  lastGrade: 1,
  muted: false,
  sound: true,
  bgm: false,
  coach: true,
  voice: false,
  days: {},
  cards: {},
}
let data,
  mode,
  k,
  lines = [],
  result,
  hint = false,
  bookGrade = 1,
  view = 'home',
  toastTimer,
  pen,
  ink,
  fromBook = false
function toast(msg) {
  $('#toast').textContent = msg
  $('#toast').classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3200)
}
try {
  Object.assign(state, JSON.parse(localStorage.getItem(KEY)))
} catch {
  toast('記録を読みこめませんでした')
}
// Android tablets can advertise Linux when requesting the desktop site.
const defaultLightHome =
  matchMedia('(display-mode: standalone)').matches &&
  (/Android/i.test(navigator.userAgent) || (/Linux/.test(navigator.platform) && navigator.maxTouchPoints > 0))
function applyHomeMode() {
  document.body.toggleAttribute('data-light-home', state.lightHome ?? defaultLightHome)
}
applyHomeMode()
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    toast('記録を保存できません。ブラウザの設定を確認してね')
  }
}
function date(n = 0) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
const today = () =>
  (state.days[date()] ??= { run: 0, best: 0, correct: 0, total: 0, stars: 0, recent: [] })
function streak() {
  let n = 0,
    offset = today().total ? 0 : 1
  while (state.days[date(-n - offset)]?.total) n++
  return n
}
const get = (c) => data.find((x) => x.c === c)
const inRange = (c) => (state.custom ? state.selected.includes(c) : get(c)?.grade <= state.grade)
const range = () =>
  state.custom
    ? '選んだ漢字 ' + state.selected.length + '字'
    : state.grade === 1
      ? '小学1年生'
      : '小学1〜' + state.grade + '年生'
const stars = () => Object.values(state.days).reduce((n, d) => n + d.stars, 0)
const sound = () => I(state.muted ? 'mute' : 'volume')
const button = (a, body, cls = '', label = '') =>
  `<button class="${cls}" data-act="${a}" ${label ? 'aria-label="' + label + '"' : ''}>${body}</button>`
const header = (title = '', en = '') => `<header>
 ${
   title
     ? `<div class="topTitle">${button('back', I('back'), 'square', 'もどる')}<strong>${title}</strong><small>${en}</small></div>`
     : '<div class="brand">' + I('peak') + '<div>漢字作戦<small>KANJI OPS</small></div></div>'
 }
 <div class="stats">${button('records', I('fire') + '<b>' + streak() + '</b> 日連続', 'stat')}
 ${button('records', I('star') + '<b>' + stars() + '</b>', 'stat', 'スター ' + stars() + '個')}
 <span class="divider"></span>
 ${button('mute', sound(), 'square', '音の切りかえ')}${button('settings', I('gear'), 'square', '設定')}</div>
 </header>`
function page(name, body) {
  if (view !== name) silence()
  view = name
  document.body.dataset.view = name
  document.body.dataset.music = name !== 'exercise' ? 'home' : ['daily', 'practice'].includes(mode) ? 'mission' : 'study'
  if (bgStarted) music()
  screen.innerHTML = body
  window.scrollTo(0, 0)
  pen = null
}
const tiles = [
  ['practice', 'pen', '自由練習', 'PRACTICE'],
  ['book', 'book', '漢字図鑑', 'COLLECTION'],
  ['records', 'chart', '学習記録', 'RECORDS'],
]
const meter = (n) =>
  '<div class="meter">' +
  Array.from({ length: 20 }, (_, i) => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('') +
  '</div>'
let shownDate
function home() {
  shownDate = date()
  const d = today(),
    done = d.best === 20
  const message = done
    ? 'ミッション達成！ 今日も大かつやくだね！'
    : d.run
      ? 'いい調子！ このままいっしょに進もう！'
      : 'ね、準備はいい？ じゃあ、最初の問題、いくよー！'
  page(
    'home',
    header() +
      `<main class="base">
 <section class="console">
 <div class="panel">
 <div class="missionLabel">${I('target')}今日のミッション <small>DAILY MISSION</small><i></i></div>
 <h1><em>20</em>問連続正解</h1>
 <div class="progressText"><span>${done ? I('check') + '本日達成！' : '現在の連続正解'}</span><div><b>${d.run}</b> <em>/</em> 20 <span>問</span></div></div>
 ${meter(d.run)}
 ${button('range', I('layers') + '<span>出題範囲</span><strong>' + range() + '</strong>' + I('right'), 'range')}
 ${button('daily', I('play') + (d.run && d.run < 20 ? 'つづきから' : done ? 'もう一度挑戦' : 'ミッション開始') + I('next'), 'yellow launch')}
 </div>
 <nav>${tiles.map(([a, i, j, e]) => button(a, I(i) + '<strong>' + j + '</strong><small>' + e + '</small>', 'tile')).join('')}</nav>
 </section>
 ${button('talk', '<div class="name">ユキ <small>NAVIGATOR</small>' + I('wave') + '</div><div class="message">' + message + '</div>', 'talk')}
 </main>`,
  )
}
function popup(title, content, className = '') {
  modal.className = className
  modal.setAttribute('aria-label', title)
  modal.innerHTML =
    '<div class="modalTitle">' +
    title +
    button('close', I('close'), 'square', 'とじる') +
    '</div><section>' +
    content +
    '</section>'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function ranges() {
  popup(
    '出題範囲',
    `${button(
      'custom',
      I('pen') +
        '<strong>漢字をえらぶ</strong><span>' +
        (state.selected.length ? state.selected.length + '字を編集' : 'カスタム') +
        '</span>' +
        I('right'),
      'customEntry' + (state.custom ? ' selected' : ''),
    )}
    <p>学年でまとめて選ぶ</p><div class="choices">${[1, 2, 3, 4, 5, 6]
      .map((g) =>
        button(
          'grade' + g,
          '<strong>' +
            (g === 1 ? '小学1年生' : '小学1〜' + g + '年生') +
            '</strong><span>' +
            data.filter((x) => x.grade <= g).length +
            '字</span>' +
            (!state.custom && g === state.grade ? I('check') : ''),
          !state.custom && g === state.grade ? 'selected' : '',
        ),
      )
      .join('')}</div><p>ミッションと自由練習で使うよ。</p>`,
  )
}
function applyRange(custom, grade = state.grade) {
  const d = today()
  const changed =
    custom !== state.custom ||
    (custom && (draft.size !== state.selected.length || state.selected.some((c) => !draft.has(c))))
  state.custom = custom
  state.grade = grade
  if (custom) {
    state.selected = [...draft]
    state.lastGrade = pickGrade
  }
  if (d.current && !inRange(d.current)) d.current = null
  if (changed) {
    delete d.rounds
    // A pending mission question counts as the first draw from the edited set.
    if (custom && d.current) d.rounds = { daily: [d.current] }
  }
  save()
  modal.close()
  home()
}

let draft, pickGrade, pickedOnly, visibleKanji
function customize() {
  draft = new Set(state.selected)
  pickGrade = draft.size ? state.lastGrade : state.grade
  pickedOnly = false
  popup(
    '漢字をえらぶ',
    `
    <div class="pickSearch">${I('search')}
      <input type="search" placeholder="全学年から検索（例　山川水、やま）" aria-label="漢字か例題の読みで検索" autocomplete="off" enterkeyhint="search">
    </div>
    <div class="pickGrades">${[1, 2, 3, 4, 5, 6]
      .map((g) => button('pickGrade' + g, g + '年<span></span>'))
      .join('')}</div>
    <div class="pickTools"><strong></strong>
      ${button('pickAll', 'すべて選ぶ')}${button('pickNone', '選択を外す')}
    </div>
    <div class="pickList"><div class="grid"></div></div>
    <div class="pickBar">
      ${button('picked', I('layers') + '<span>選択中</span><b></b>字', 'pickCount')}
      ${button('apply', I('check') + 'この範囲で決定', 'yellow')}
    </div>`,
    'picker',
  )
  const search = $('.pickSearch input')
  search.oninput = () => {
    pickedOnly = false
    showKanji()
  }
  search.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) search.blur()
  }
  showKanji()
  $('.pickGrades .selected').focus({ preventScroll: true })
}
function showKanji(keepPosition = false) {
  const query = $('.pickSearch input').value.replace(/\s/g, '')
  const chars = new Set(query)
  const byKanji = data.some((x) => chars.has(x.c))
  visibleKanji = data.filter((x) => {
    if (pickedOnly) return draft.has(x.c)
    if (!query) return x.grade === pickGrade
    return byKanji ? chars.has(x.c) : x.reading.includes(query)
  })
  const grid = $('.pickList .grid')
  grid.innerHTML =
    visibleKanji
      .map(
        (x) =>
          `<button data-act="pick${x.c}" aria-pressed="${draft.has(x.c)}">${x.c}${I('check')}</button>`,
      )
      .join('') ||
    `<p>${pickedOnly ? '学年を選んで漢字を追加しよう' : '見つかりません。漢字か、ひらがなで探してね。'}</p>`
  if (!keepPosition) $('.pickList').scrollTop = 0
  updateCounts()
}
function updateCounts() {
  const searching = $('.pickSearch input').value.trim()
  const counts = [0, 0, 0, 0, 0, 0]
  for (const x of data) if (draft.has(x.c)) counts[x.grade - 1]++
  modal.querySelectorAll('.pickGrades button').forEach((el, i) => {
    const active = !pickedOnly && !searching && i + 1 === pickGrade
    el.classList.toggle('selected', active)
    el.setAttribute('aria-pressed', active)
    el.querySelector('span').textContent = counts[i] + '字'
  })
  const n = visibleKanji.filter((x) => draft.has(x.c)).length
  const label = pickedOnly ? '選択中' : searching ? '検索結果' : pickGrade + '年生'
  $('.pickTools strong').textContent =
    label + '　' + (pickedOnly ? '' : n + ' / ') + visibleKanji.length + '字'
  $('[data-act=pickAll]').disabled = n === visibleKanji.length
  $('[data-act=pickNone]').disabled = !n
  $('.pickCount b').textContent = draft.size
  $('.pickCount span').textContent = pickedOnly ? '一覧に戻る' : '選択中'
  $('.pickCount').setAttribute('aria-label', pickedOnly ? '一覧に戻る' : '選んだ' + draft.size + '字を確認')
  $('.pickCount').setAttribute('aria-pressed', pickedOnly)
  $('.pickCount').disabled = !draft.size && !pickedOnly
  $('[data-act=apply]').disabled = !draft.size
}
function editSelection(action, el) {
  if (action === 'picked' || action.startsWith('pickGrade')) {
    pickedOnly = action === 'picked' && !pickedOnly
    if (action !== 'picked') pickGrade = Number(action.at(-1))
    $('.pickSearch input').value = ''
    return showKanji()
  }
  if (action === 'pickAll' || action === 'pickNone') {
    for (const { c } of visibleKanji) {
      if (action === 'pickAll') draft.add(c)
      else draft.delete(c)
    }
    return showKanji(true)
  }
  const c = action.slice(4)
  if (draft.has(c)) draft.delete(c)
  else draft.add(c)
  if (pickedOnly) return showKanji(true)
  el.setAttribute('aria-pressed', draft.has(c))
  updateCounts()
}
function settings() {
  popup(
    '設定',
    [
      ['sound', '効果音'],
      ['bgm', 'BGM'],
      ['coach', 'ユキの応援ボイス'],
      ['voice', '問題を読み上げる'],
      ['lightHome', 'ホームの軽量表示'],
    ]
      .map(([a, t]) => {
        const on = a === 'lightHome' ? (state.lightHome ?? defaultLightHome) : state[a]
        return button(a, t + '<b>' + (on ? 'ON' : 'OFF') + '</b>', 'setting ' + (on ? 'on' : ''))
      })
      .join('') +
      `
 <p>軽量表示では、ユキのまばたきと口の動きだけを残します。画面がちらつくときはオンにしてね。</p>
 <p>ユキの声と問題の読み上げには、Irodori-TTS v5で作成した音声を使います。再生できないときは端末の音声に切り替わります。</p>
 <h3>アプリを追加するには</h3>
 <p>Safariの共有メニュー、またはChromeのメニューから「ホーム画面に追加」を選んでね。記録はこの端末のブラウザに保存されます。</p>
 <details><summary>教材・ライセンス</summary><p>BGMは <a href="https://acemusic.ai/">ACE Music V1 Flash</a> で制作しました。<br>筆順は <a href="https://kanjivg.tagaini.net/">KanjiVG</a> © Ulrich Apel and contributors のSVGを抽出・加工したものです。<a href="KanjiVG.txt">CC BY-SA 3.0</a><br>フォント <a href="noto-sans-jp.txt">Noto Sans JP</a> / <a href="barlow-condensed.txt">Barlow Condensed</a></p></details>`,
  )
}
function records() {
  const d = today(),
    days = Object.keys(state.days)
      .filter((key) => state.days[key].total)
      .sort()
      .reverse()
  page(
    'records',
    header('学習記録', 'RECORDS') +
      `<main class="sheet">
 <h2>${I('chart')}今日の記録</h2>
 <div class="counters">${[
   ['正解', d.correct + ' / ' + d.total],
   ['最高連続', d.best + ' 問'],
   ['スター', '★ ' + d.stars],
 ]
   .map(([a, b]) => '<div>' + a + '<strong>' + b + '</strong></div>')
   .join('')}</div>
 <h3>獲得バッジ</h3><div class="badges">${[
   ['はじめの一歩', stars() > 0],
   ['連続5問', days.some((x) => state.days[x].best >= 5)],
   ['作戦成功', days.some((x) => state.days[x].best === 20)],
   ['漢字博士', Object.keys(state.cards).length >= 100],
 ]
   .map(([a, on]) => '<div class="' + (on ? 'earned' : '') + '">' + I('medal') + a + '</div>')
   .join('')}</div>
 ${d.mistakes?.length ? '<h3>今日まちがえた漢字</h3><div class="grid">' + d.mistakes.map((c) => button('redo' + c, c, d.reviewed?.includes(c) ? 'learned' : '')).join('') + '</div><p>タップしてもう一度練習しよう。復習で正解すると星がつくよ。</p>' : ''}
 <h3>学習カレンダー　<small>合計 ${days.length} 日</small></h3>
 <table><thead><tr><th>日付</th><th>正解 / 解答</th><th>最高連続</th><th>スター</th></tr></thead>
 <tbody>${days
   .map((key) => {
     const r = state.days[key]
     return (
       '<tr><td>' +
       key.replaceAll('-', '/') +
       '</td><td>' +
       r.correct +
       ' / ' +
       r.total +
       '</td><td>' +
       r.best +
       (r.best === 20 ? ' ✓' : '') +
       '</td><td>★ ' +
       r.stars +
       '</td></tr>'
     )
   })
   .join('')}</tbody></table>${days.length ? '' : '<p>練習をはじめると、ここに記録が残るよ。</p>'}
 </main>`,
  )
}
function book() {
  const list = data.filter((x) => x.grade === bookGrade)
  page(
    'book',
    header('漢字図鑑', 'COLLECTION') +
      `<main class="sheet">
 <div class="tabs">${[1, 2, 3, 4, 5, 6].map((g) => button('tab' + g, g + '年', g === bookGrade ? 'selected' : '')).join('')}</div>
 <div class="bookTitle"><h3>小学${bookGrade}年生</h3><span>クリア　${list.filter((x) => state.cards[x.c]).length} / ${list.length} 字</span></div>
 <div class="grid">${list.map((x) => button('card' + x.c, x.c, state.cards[x.c] ? 'learned' : '')).join('')}</div></main>`,
  )
}
function selectQuestion() {
  const d = today()
  if (mode === 'daily' && d.current && inRange(d.current)) return get(d.current)
  let question
  if (state.custom) {
    // Draw without replacement. Keep practice separate from the daily mission.
    const rounds = (d.rounds ??= {})
    const drawn = (rounds[mode] ??= [])
    const used = new Set(drawn)
    let choices = state.selected.filter((c) => !used.has(c))
    if (!choices.length) {
      choices = state.selected.filter((c) => state.selected.length === 1 || c !== drawn.at(-1))
      drawn.length = 0
    }
    question = get(choices[Math.floor(Math.random() * choices.length)])
    drawn.push(question.c)
  } else {
    const items = data.filter((x) => x.grade <= state.grade && !d.recent.includes(x.c))
    question = items[Math.floor(Math.random() * items.length)]
    d.recent = [...d.recent.slice(-19), question.c]
  }
  if (mode === 'daily') d.current = question.c
  save()
  return question
}
function read(text, guide) {
  speak(text, () => toast('日本語の音声を再生できません。端末の音声設定を確認してね'), guide)
}
function begin(type, item, first = false) {
  silence()
  mode = type
  fromBook = !!item
  k = item || selectQuestion()
  result = null
  lines = []
  hint = !!item
  exercise()
  if (state.muted) return
  if (state.voice) read(k.reading)
  else if (state.coach && first) read($('.coach div').lastChild.textContent, mode)
}
function exercise() {
  const daily = mode === 'daily',
    d = today(),
    good = result?.ok
  const cheer = !result
    ? daily
      ? '20問めざして、１画ずついこう！'
      : 'お手本を見ながら、自分のペースで！'
    : !good
      ? 'だいじょうぶ。もう一度やってみよう！'
      : daily && d.run % 5 === 0
        ? d.run + '問連続！ その調子！'
        : [
            'わあ、すごい！ きれいに書けたね！',
            'やったね！ またひとつ覚えたよ！',
            'ナイス！ いい調子だよ！',
          ][d.correct % 3]
  const prompt = k.word
    .split(k.c)
    .join(good ? '<mark>' + k.c + '</mark>' : '<span class="blank"></span>')
  page(
    'exercise',
    header(daily ? '今日のミッション' : '自由練習', daily ? 'DAILY MISSION' : 'PRACTICE') +
      `
 <main class="training">
 <section class="brief">
 <div class="coach"><i></i><div><small>ユキ　/　NAVIGATOR</small>${cheer}</div></div>
 <div class="trainingTop"><span>小学${k.grade}年生　/　${k.paths.length}画</span><b>${daily ? d.run + ' / 20 問' : I('star') + ' ' + (state.cards[k.c] || 0)}</b></div>
 ${daily ? meter(d.run) : ''}
 <div class="question">
 <div class="instruction">${good ? 'よくできたね！' : result ? 'お手本をたしかめよう' : '□ のかんじを ゆびでかこう'}</div>
 <div class="reading">${k.reading} ${button('read', I('volume'), '', '読み上げ')}</div>
 <div class="word">${prompt}</div></div>
 <div class="support">${button('hint', I('hint') + (hint ? 'かくす' : '<ruby>お手本<rt>おてほん</rt></ruby>'), hint ? 'selected' : '')}
 ${button('demo', I('play') + '<ruby>書き順<rt>かきじゅん</rt></ruby>')}</div>
 ${daily || fromBook || result ? '' : button('skip', '別の漢字へ ' + I('right'), 'skip')}
 </section>
 <section class="writing">
 <div class="paper">
 <svg viewBox="0 0 109 109" aria-hidden="true" id="pad">
 <g stroke="#c1cfda" stroke-width=".36" stroke-dasharray="2 1.5"><path d="M54.5 0v109M0 54.5h109"/><path opacity=".56" d="m0 0 109 109M109 0 0 109"/></g>
 <g id="guide"></g><g id="ink"></g></svg>
 <span class="count"></span>
 </div>
 ${
   result
     ? `<div class="feedback ${good ? 'good' : 'again'}" role="status">${good ? (result.clear ? 'ミッション達成！ ★ +11' : '正解！ ★ +1') : result.reason}</div>
 <div class="actions result">${good ? button(result.clear || fromBook ? 'back' : 'next', result.clear ? '基地にもどる' : mode === 'review' ? '記録にもどる' : fromBook ? '図鑑にもどる' : '次の問題へ' + I('right'), 'yellow') : button('retry', 'もう一度', 'yellow')}</div>`
     : '<div class="actions">' +
       button('undo', I('undo') + 'もどす') +
       button('erase', I('eraser') + 'けす') +
       button('judge', I('check') + '<ruby>判定する<rt>はんていする</rt></ruby>', 'yellow') +
       '</div>'
 }
 </section></main>`,
  )
  setGuide()
  renderInk()
  if (!result) bindPad()

}
function setGuide(demo = false) {
  const guide = $('#guide'),
    n = k.paths.length
  guide.innerHTML =
    hint || demo
      ? k.paths
          .map(
            (p, i) => '<path d="' + p + '" class="' + (result?.index === i ? 'attention' : '') + '"/>',
          )
          .join('')
      : ''
  $('.paper').classList.toggle('showing', demo)
  if (!demo) return
  $('[data-act=demo]').innerHTML = I('back') + 'もどる'
  const step = n > 12 ? 470 : 650
  ;[...guide.children].forEach((p, i) => {
    const f = p.cloneNode()
    f.setAttribute('class', 'demo')
    f.setAttribute('pathLength', 1)
    f.style.animationDelay = i * step + 'ms'
    f.style.animationDuration = step - 35 + 'ms'
    guide.append(f)
    const [x, y] = k.points[i][0]
    const num = document.createElementNS(guide.namespaceURI, 'text')
    num.setAttribute('x', Math.max(4, Math.min(101, x - 4)))
    num.setAttribute('y', Math.max(6, y - 1))
    num.style.animationDelay = i * step + 'ms'
    num.textContent = i + 1
    guide.append(num)
  })
}
function renderInk() {
  const points = (p) => p.map((q) => q.join(',')).join(' ')
  $('#ink').innerHTML = lines
    .map(
      (p, i) =>
        '<polyline class="' + (result?.index === i ? 'wrong' : '') + '" points="' + points(p) + '"/>',
    )
    .join('')
  $('.count').textContent = lines.length + ' / ' + k.paths.length + ' 画'
  document
    .querySelectorAll('[data-act=undo],[data-act=erase],[data-act=judge]')
    .forEach((b) => (b.disabled = !lines.length))
}
function bindPad() {
  const el = $('#pad')
  let box
  function append(e) {
    const x = ((e.clientX - box.left) * 109) / box.width,
      y = ((e.clientY - box.top) * 109) / box.height
    const last = ink.at(-1)
    if (last && Math.hypot(x - last[0], y - last[1]) < 0.42) return
    ink.push([Math.min(109, Math.max(0, x)), Math.min(109, Math.max(0, y))])
  }
  const draw = () => $('#ink').lastChild.setAttribute('points', ink.map((q) => q.join(',')).join(' '))
  // Suppress synthetic scrolling and clicks after a fast pen flick on touch screens.
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
  el.onpointerdown = (e) => {
    if (pen !== null || e.button !== 0) return
    e.preventDefault()
    pen = e.pointerId
    box = el.getBoundingClientRect()
    el.setPointerCapture(pen)
    if ($('.demo')) {
      hint = true
      setGuide()
      $('[data-act=demo]').innerHTML = I('play') + '<ruby>書き順<rt>かきじゅん</rt></ruby>'
    }
    ink = []
    lines.push(ink)
    append(e)
    renderInk()
  }
  el.onpointermove = (e) => {
    if (e.pointerId !== pen) return
    for (const event of e.getCoalescedEvents?.() || []) append(event)
    append(e)
    draw()
  }
  el.onlostpointercapture =
    el.onpointercancel =
    el.onpointerup =
      (e) => {
        if (pen !== e.pointerId) return
        if (e.type === 'pointerup') append(e)
        if (e.type !== 'pointerup' || ink.length < 2) lines.pop()
        pen = null
        renderInk()
      }
}
function submit() {
  if (!lines.length || result) return
  result = judge(lines, k, data)
  const d = today()
  d.total++
  if (result.ok) {
    d.correct++
    d.stars++
    if (mode === 'review' && !(d.reviewed ??= []).includes(k.c)) d.reviewed.push(k.c)
    state.cards[k.c] = (state.cards[k.c] || 0) + 1
    if (mode === 'daily') {
      d.current = null
      d.run++
      if (d.run === 20) {
        result.clear = true
        d.stars += 10
      }
      d.best = Math.max(d.best, d.run)
    }
  } else {
    if (mode === 'daily') d.run = 0
    if (!(d.mistakes ??= []).includes(k.c)) d.mistakes.push(k.c)
    if (d.reviewed) d.reviewed = d.reviewed.filter((c) => c !== k.c)
    hint = true
  }
  save()
  if (!state.muted && state.sound) fx(result.ok ? (result.clear ? 'clear' : 'good') : 'miss')
  exercise()
  const line = $('.coach div').lastChild.textContent
  if (result.clear) victory()
  if (result.ok) celebrate()
  if (!state.muted && state.coach) {
    const id = result.clear
      ? 'clear'
      : !result.ok
        ? 'miss'
        : mode === 'daily' && d.run % 5 === 0
          ? 'run' + d.run
          : 'good' + (d.correct % 3)
    read(result.clear ? 'ミッション達成！二十問連続正解、おめでとう！' : line, id)
  }
}
function victory() {
  page(
    'victory',
    header() +
      `<main class="base">
 <div class="console victory">
 <div class="panel">
 <span class="icon medal"></span><small>MISSION COMPLETE</small>
 <h2>ミッション達成！</h2>
 <p>20問連続正解、おめでとう！<br>今日のがんばりを記録したよ。</p>
 <div class="bonus">${I('star')} ボーナス　+10</div>
 ${button('back', '基地にもどる' + I('right'), 'yellow launch')}
 </div></div></main>`,
  )
}
function celebrate() {
  award($(result.clear ? '.victory .medal' : '.paper'), mode === 'daily' ? today().run : 0, !!result.clear)
}
let bgStarted = false
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b || pen != null) return
  const a = b.dataset.act
  if (a === 'mute') {
    state.muted = !state.muted
    if (state.muted) silence()
    music(!state.muted && state.bgm)
    bgStarted = !state.muted && state.bgm
    if (!state.muted && state.sound) fx()
    b.innerHTML = sound()
    save()
    return
  }
  if (!state.muted && state.sound && !['judge', 'sound'].includes(a)) fx()
  if (!state.muted && !bgStarted && state.bgm) {
    music(true)
    bgStarted = true
  }
  if (a === 'settings') {
    silence()
    return settings()
  }
  if (a === 'close') return modal.close()
  if (a === 'lightHome') {
    state.lightHome = !(state.lightHome ?? defaultLightHome)
    applyHomeMode()
    save()
    return settings()
  }
  if (['sound', 'bgm', 'voice', 'coach'].includes(a)) {
    state[a] = !state[a]
    if (state[a]) state.muted = false
    else if (a === 'coach' || a === 'voice') silence()
    save()
    if (a === 'bgm' || (!bgStarted && !state.muted && state.bgm)) {
      bgStarted = state.bgm && !state.muted
      music(bgStarted)
    }
    if (a === 'sound' && state.sound) fx()
    if (a === 'coach' && state.coach) read('ね、準備はいい？ じゃあ、最初の問題、いくよー！', 'home')
    $('header [data-act=mute]').innerHTML = sound()
    if (modal.open) settings()
    return
  }
  if ((a === 'read' || a === 'talk') && state.muted) return toast('音をオンにしてね')
  if (a === 'talk')
    return read(
      $('.message').textContent,
      today().best === 20 ? 'done' : today().run ? 'resume' : 'home',
    )
  if (a === 'range') return ranges()
  if (a === 'custom') return customize()
  if (a.startsWith('pick')) return editSelection(a, b)
  if (a === 'apply' && draft.size) return applyRange(true)
  if (a.startsWith('grade')) return applyRange(false, Number(a.slice(-1)))
  if (a === 'records') return records()
  if (a === 'book') {
    bookGrade = state.custom ? state.lastGrade : state.grade
    return book()
  }
  if (a.startsWith('tab')) {
    bookGrade = Number(a[3])
    return book()
  }
  if (a.startsWith('redo')) return begin('review', get(a[4]))
  if (a.startsWith('card')) return begin('practice', get(a[4]))
  if (a === 'back') {
    silence()
    return view === 'exercise' && fromBook ? (mode === 'review' ? records() : book()) : home()
  }
  if (a === 'daily' || a === 'practice') {
    if (a === 'daily' && today().run === 20) {
      today().run = 0
      save()
    }
    return begin(a, undefined, true)
  }
  if (a === 'read') return read(k.reading)
  if (a === 'hint') {
    hint = !hint
    exercise()
  }
  if (a === 'demo') {
    if ($('.showing')) {
      exercise()
      return
    }
    hint = true
    exercise()
    setGuide(true)
  }
  if (a === 'erase' || a === 'undo') {
    if (a === 'undo') lines.pop()
    else lines = []
    renderInk()
  }
  if (a === 'judge') submit()
  if (a === 'retry') {
    silence()
    lines = []
    result = null
    exercise()
  }
  if (a === 'next' || a === 'skip') begin(mode)
})
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.close()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence()
  else if (view === 'home' && data && shownDate !== date()) home()
})
async function boot() {
  data = await fetch('kanji.json').then((r) => r.json())
  const saved = new Set(Array.isArray(state.selected) ? state.selected : [])
  state.selected = data.filter((x) => saved.has(x.c)).map((x) => x.c)
  if (!state.selected.length) state.custom = false
  $('#snow').innerHTML = Array.from(
    { length: 28 },
    () =>
      '<i style="left:' +
      Math.random() * 100 +
      '%;animation-delay:-' +
      Math.random() * 16 +
      's;animation-duration:' +
      (8 + Math.random() * 10) +
      's"></i>',
  ).join('')
  home()
  if ('serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js').catch(() => toast('オフライン用の保存に失敗しました'))
}
boot().catch((e) => {
  console.error(e)
  screen.innerHTML = '<div class="loading">読みこめませんでした。再読みこみしてね。</div>'
})
