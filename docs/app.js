'use strict'
const paths = {
  gear: 'M4 7H9M13 7H20M4 17H13M17 17H20M9 4V10H13V4ZM13 14V20H17V14Z',
  prev: 'M5 5V19M19 5L8 12L19 19Z',
  next: 'M19 5V19M5 5L16 12L5 19Z',
  play: 'M7 4L20 12L7 20Z',
  pause: 'M6 5H9V19H6ZM15 5H18V19H15Z',
  repeat:
    'M17 3L21 6L17 9M21 6H7Q3 6 3 10V12M7 21L3 18L7 15M3 18H17Q21 18 21 14V12',
  practice: 'M3 16V11A9 9 0 0 1 21 11V16M3 13H7V21H3ZM17 13H21V21H17Z',
  review: 'M3 11A9 9 0 1 1 6 19M3 4V11H10M12 7V12L16 15',
  exam: 'M8 4H5V22H19V4H16M9 2H15V6H9ZM8 14L11 17L16 11',
  manage: 'M3 6Q3 4 5 4H10L13 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18Z',
}
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  paths[k] +
  '" ' +
  (['prev', 'next', 'play', 'pause'].includes(k) ? 'fill="currentColor"' : '') +
  '/></svg>'
const click = (id, fn) => ($(id).onclick = fn),
  on = (id, x) => $(id).classList.toggle('on', !!x),
  fmt = (t) =>
    Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const tabs = ['practice', 'review', 'exam', 'manage'],
  nav = document.querySelector('nav'),
  audio = new Audio(),
  canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d')
let page = 0,
  pack,
  rows = [],
  duration = 0,
  peaks = [],
  rate = 1,
  single = false,
  repeat = false,
  translate = false,
  fold = false,
  selecting = false,
  anchor = null,
  range = null,
  run = null,
  loadId = 0,
  ready = false,
  lock,
  reviewType = 0
const now = () => audio.currentTime || 0
const at = (t) =>
  Math.max(
    0,
    rows.findLastIndex((r) => r.s <= t + 0.0001),
  )
const indexAt = (r, t) =>
  r.times
    ? Math.max(
        0,
        r.times.findLastIndex((n) => n <= t + 0.0001),
      )
    : -1
const bounds = () =>
  range
    ? [range.a, range.b]
    : single
      ? [rows[at(now())].s, rows[at(now())].e]
      : [0, duration]
const activeRange = () => range && rows[range.i]
function sheet(title, html) {
  $('heading').textContent = title
  $('sheet').innerHTML = html
  document.querySelector('dialog').showModal()
}
function closeSheet() {
  document.querySelector('dialog').close()
}
click('close', closeSheet)
click('gear', () => {
  sheet(
    '연습 설정',
    '<label><input type="checkbox" id="awake"> 연습 중 화면 켜기 유지</label><p>지원되는 기기에서 재생 중에만 적용돼요.</p>',
  )
  $('awake').checked = !!state.awake
  $('awake').onchange = (e) => {
    state.awake = e.target.checked
    save()
    wake()
  }
})
async function wake() {
  if (!state.awake || audio.paused) {
    lock?.release()
    lock = null
    return
  }
  if (!lock || lock.released)
    try {
      lock = await navigator.wakeLock.request('screen')
    } catch {
      toast('화면 유지 기능을 사용할 수 없어요.')
    }
}
function remember() {
  if (!ready || page !== 0) return
  state.last = pack.id
  state.position = now()
  save()
}
document.addEventListener('visibilitychange', () =>
  document.hidden ? remember() : wake(),
)
function pause() {
  run = null
  audio.pause()
  paint()
}
function seek(t) {
  audio.currentTime = Math.min(duration, Math.max(0, t))
  paint()
}
function reset() {
  range = null
  anchor = null
  selecting = false
}
async function loadPack(id, position = 0) {
  const n = ++loadId
  pause()
  reset()
  ready = false
  const list = library(),
    p = list.find((x) => x.id === id) || list[0]
  const obj = await materialize(p)
  if (n !== loadId) return
  pack = p
  rows = obj.rows
  duration = obj.pcm.length / hz
  peaks = Array.from({ length: 79 }, (_, i) => {
    let sum = 0,
      N = Math.floor(obj.pcm.length / 79)
    for (let j = i * N; j < (i + 1) * N; j += 4) sum += obj.pcm[j] ** 2
    return Math.sqrt(sum / N)
  })
  const max = Math.max(1, ...peaks)
  peaks = peaks.map((v) => Math.pow(v / max, 0.72))
  if (audio.src) URL.revokeObjectURL(audio.src)
  audio.src = URL.createObjectURL(wav(obj.pcm))
  audio.preload = 'auto'
  audio.playbackRate = rate
  $('title').textContent = pack.title
  $('category').textContent = pack.id.startsWith('sample')
    ? '업무 영어 · 기본 음원'
    : '저장 음원 · ' + rows.length + '문장'
  $('counter').textContent =
    String(list.indexOf(p) + 1).padStart(2, '0') +
    ' / ' +
    String(list.length).padStart(2, '0')
  $('length').textContent = fmt(duration)
  $('seek').max = duration
  ready = true
  seek(position < duration ? position : 0)
  renderLines()
  remember()
}
function catalog() {
  sheet(
    '문제 목록',
    library()
      .map(
        (p, i) =>
          '<button class="entry" data-n="' +
          i +
          '">' +
          (i + 1) +
          '　' +
          esc(p.title) +
          '<span>' +
          p.lines.filter((l) => l.ready).length +
          '문장 · ' +
          (i < 3 ? '기본 음원' : '저장됨') +
          '</span></button>',
      )
      .join(''),
  )
  $('sheet').onclick = (e) => {
    let b = e.target.closest('.entry')
    if (!b) return
    closeSheet()
    go(0)
    loadPack(library()[b.dataset.n].id)
  }
}
for (const id of ['title', 'counter', 'catalog']) click(id, catalog)
function play(a, b, loop = repeat, start = a) {
  if (!ready) return
  if (now() < a || now() >= b - 0.01 || start !== now()) seek(start)
  run = { a, b, loop }
  audio.playbackRate = rate
  audio.play().catch((e) => {
    if (e.name !== 'AbortError') {
      pause()
      toast('재생할 수 없어요. 다시 눌러주세요.')
    }
  })
}
function finish() {
  if (!run) return
  const { a, loop } = run
  if (loop) {
    seek(a)
    if (audio.paused) audio.play().catch(pause)
  } else {
    pause()
    seek(a)
    remember()
  }
}
audio.onended = finish
audio.onplay = audio.onpause = () => {
  wake()
  paint()
  if (audio.paused) remember()
}
audio.onerror = () => toast('음원 재생에 실패했어요.')
setInterval(() => {
  if (!audio.paused && run) {
    if (now() >= run.b) finish()
    else paint()
  }
}, 25)
click('play', () => {
  if (!ready) return
  if (!audio.paused) return pause()
  const [a, b] = bounds()
  play(a, b, repeat, now() >= b - 0.01 || now() < a ? a : now())
})
click('repeat', () => {
  repeat = !repeat
  if (run) run.loop = repeat
  paint()
})
for (const [id, k] of [
  ['minus', -1],
  ['plus', 1],
  ['speed', 0],
])
  click(id, () => {
    rate = k ? Math.max(0.5, Math.min(2.5, Math.round(rate * 20 + k) / 20)) : 1
    audio.playbackRate = rate
    $('speed').textContent = rate.toFixed(2) + '×'
  })
for (const id of ['whole', 'single'])
  click(id, () => {
    pause()
    reset()
    single = id === 'single'
    if (single) seek(rows[at(now())].s)
    renderLines()
  })
for (const [id, d] of [
  ['prev', -1],
  ['next', 1],
])
  click(id, async () => {
    const continuing = !audio.paused
    pause()
    reset()
    const list = library(),
      i = at(now()) + d
    if (single && rows[i]) {
      seek(rows[i].s)
      renderLines()
    } else {
      let next =
        (list.findIndex((p) => p.id === pack.id) + d + list.length) %
        list.length
      await loadPack(list[next].id)
      if (single && d < 0) seek(rows.at(-1).s)
    }
    if (continuing) $('play').click()
  })
function paint() {
  if (!ready || page) return
  const t = now(),
    f = t / duration,
    w = canvas.width,
    h = canvas.height
  ctx.clearRect(0, 0, w, h)
  ctx.lineWidth = (w / peaks.length) * 0.57
  ctx.lineCap = 'round'
  peaks.forEach((v, i) => {
    let x = ((i + 0.5) * w) / peaks.length,
      y = 2 + v * h * 0.43
    ctx.strokeStyle = x <= w * f ? '#deebff' : '#6089b4'
    ctx.beginPath()
    ctx.moveTo(x, h / 2 - y)
    ctx.lineTo(x, h / 2 + y)
    ctx.stroke()
  })
  $('cursor').style.left = f * 100 + '%'
  $('pos').textContent = fmt(t)
  $('seek').value = t
  for (let id of ['region', 'left', 'right']) $(id).hidden = !range
  if (range) {
    $('region').style.left = $('left').style.left =
      (100 * range.a) / duration + '%'
    $('right').style.left = (100 * range.b) / duration + '%'
    $('region').style.width = (100 * (range.b - range.a)) / duration + '%'
  }
  const key = audio.paused ? 'play' : 'pause'
  if ($('play').dataset.key !== key) {
    $('play').innerHTML = icon(key)
    $('play').dataset.key = key
    $('play').ariaLabel = audio.paused ? '재생' : '일시정지'
  }
  on('ab', range)
  on('repeat', repeat)
  on('whole', !single)
  on('single', single)
  on('select', selecting)
  on('ko', translate)
  const i = at(t),
    j = indexAt(rows[i], t)
  const line = $('line' + i)
  if (!line?.classList.contains('current')) {
    document.querySelector('.current')?.classList.remove('current')
    line?.classList.add('current')
  }
  const word = t < rows[i].e ? $('w' + i + '-' + j) : null
  if (!word?.classList.contains('live')) {
    document.querySelector('.live')?.classList.remove('live')
    word?.classList.add('live')
  }
}
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth * 2
  canvas.height = canvas.clientHeight * 2
  paint()
}).observe(canvas)
function tuple() {
  const r = activeRange()
  if (!r) return null
  const start = range.lo ?? indexAt(r, range.a),
    end = range.hi ?? indexAt(r, range.b - 0.001)
  return {
    pid: pack.id,
    lid: r.id,
    start,
    end,
    a: range.a - r.s,
    b: range.b - r.s,
  }
}
function renderLines() {
  if (!ready) return
  const z = tuple()
  $('lines').hidden = fold
  $('fold').textContent = '스크립트 ' + (fold ? '＋' : '')
  $('lines').innerHTML = rows
    .map((r, i) => {
      const marks = state.marks.filter((m) => m.lid === r.id)
      const words = r.words
        .map((w, j) => {
          let sel = z && z.lid === r.id && j >= z.start && j <= z.end,
            mark = marks.some((m) => !m.full && j >= m.start && j <= m.end)
          return (
            '<button id="w' +
            i +
            '-' +
            j +
            '" class="word ' +
            (sel ? 'sel ' : '') +
            (mark ? 'mark' : '') +
            '" data-i="' +
            i +
            '" data-j="' +
            j +
            '">' +
            esc(w) +
            '</button>'
          )
        })
        .join(' ')
      const tools =
        range?.i === i
          ? '<div class="tools"><button id="preview">▷ 구간 듣기</button><button id="keep" class="blue">구간 저장</button><button id="cancel" aria-label="선택 해제">×</button></div><small>' +
            range.a.toFixed(2) +
            ' – ' +
            range.b.toFixed(2) +
            '초</small>'
          : ''
      return (
        '<div class="line"><input type="checkbox" aria-label="' +
        (i + 1) +
        '번 문장 체크" data-check="' +
        i +
        '" ' +
        (marks.some((m) => m.full) ? 'checked' : '') +
        '><div class="sentence" id="line' +
        i +
        '">' +
        words +
        tools +
        (translate ? '<small>' + esc(r.ko) + '</small>' : '') +
        '</div></div>'
      )
    })
    .join('')
  $('hint').textContent = fold
    ? ''
    : selecting
      ? '같은 문장의 첫 단어와 마지막 단어를 눌러주세요.'
      : rows.some((x) => !x.times)
        ? '단어 시점이 없는 문장은 파형의 A–B로 지정하세요.'
        : rows.some((x) => x.approx)
          ? '단어 위치는 추정값이에요. 구간 선택 후 파형 A·B를 조절하세요.'
          : ''
  if (!fold && rows.some((x) => x.approx) && !pack.id.startsWith('sample')) {
    $('category').textContent = '저장 음원 · 단어 위치 추정'
    if (selecting)
      $('hint').textContent =
        '추정 구간 · 단어 선택 후 A·B로 시작과 끝을 맞추세요.'
  }
  paint()
}
function mark(z) {
  const same = (m) =>
    m.lid === z.lid &&
    !!m.full === !!z.full &&
    (z.full ||
      (z.start >= 0
        ? m.start === z.start && m.end === z.end
        : Math.abs(z.a - m.a) < 0.01 && Math.abs(z.b - m.b) < 0.01))
  if (state.marks.some(same)) return toast('이미 저장된 구간이에요.')
  state.marks.push({ ...z, id: uid() })
  save().then(() => toast(z.full ? '문장 체크 완료' : '약점 구간 저장 완료'))
}
$('lines').onchange = (e) => {
  let r = rows[+e.target.dataset.check]
  if (e.target.checked)
    mark({
      pid: pack.id,
      lid: r.id,
      full: true,
      a: 0,
      b: r.e - r.s,
      start: 0,
      end: r.words.length - 1,
    })
  else {
    state.marks = state.marks.filter((m) => m.lid !== r.id || !m.full)
    save()
  }
}
$('lines').onclick = (e) => {
  const el = e.target
  if (el.id === 'preview') return play(range.a, range.b)
  if (el.id === 'keep') {
    mark(tuple())
    pause()
    reset()
    renderLines()
    return
  }
  if (el.id === 'cancel') {
    pause()
    reset()
    renderLines()
    return
  }
  if (!el.classList.contains('word')) return
  const i = +el.dataset.i,
    j = +el.dataset.j,
    r = rows[i],
    resume = !audio.paused
  pause()
  if (!r.times) {
    reset()
    seek(r.s)
    renderLines()
    return toast('단어 시점 없음 · A–B로 지정하세요.')
  }
  if (!selecting) {
    reset()
    seek(r.times[j])
    renderLines()
    if (resume) $('play').click()
    return
  }
  const second = anchor?.i === i,
    k = second ? anchor.j : j,
    lo = Math.min(k, j),
    hi = Math.max(k, j)
  anchor = second ? null : { i, j }
  range = {
    i,
    lo,
    hi,
    a: r.times[lo],
    b: r.ends?.[hi] || r.times[hi + 1] || r.e,
  }
  seek(range.a)
  renderLines()
}
click('ko', () => {
  translate = !translate
  fold = false
  renderLines()
})
click('fold', () => {
  fold = !fold
  renderLines()
})
click('select', () => {
  pause()
  let enable = !selecting
  reset()
  selecting = enable
  fold = false
  renderLines()
})
click('ab', () => {
  pause()
  if (range) reset()
  else {
    let i = at(now()),
      r = rows[i],
      a = Math.min(now(), r.e - 0.2)
    range = { i, a, b: Math.min(r.e, a + 2.5) }
    fold = false
    anchor = null
  }
  renderLines()
})
function scrub(t) {
  if (range) t = Math.max(range.a, Math.min(range.b - 0.01, t))
  seek(t)
  if (run) {
    const [a, b] = bounds()
    Object.assign(run, { a, b })
  }
}
$('seek').oninput = (e) => scrub(+e.target.value)
let drag
function move(e) {
  const rect = $('wave').getBoundingClientRect(),
    t =
      Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * duration
  if (drag === 'seek') return scrub(t)
  if (!range) return
  let r = activeRange()
  if (drag === 'left') range.a = Math.max(r.s, Math.min(t, range.b - 0.08))
  else range.b = Math.min(r.e, Math.max(t, range.a + 0.08))
  seek(drag === 'left' ? range.a : range.b - 0.001)
  renderLines()
}
$('wave').onpointerdown = (e) => {
  drag = ['left', 'right'].includes(e.target.id) ? e.target.id : 'seek'
  $('wave').setPointerCapture(e.pointerId)
  if (drag !== 'seek') {
    pause()
    anchor = null
  } else move(e)
}
$('wave').onpointermove = (e) => {
  if (drag) move(e)
}
$('wave').onlostpointercapture = () => (drag = null)
const sample = new Audio()
let sampleId,
  playingButton,
  serial = 0,
  full = false,
  q = 0
function stopSample() {
  serial++
  sample.pause()
  if (sample.src) {
    URL.revokeObjectURL(sample.src)
    sample.removeAttribute('src')
  }
  if (playingButton) playingButton.textContent = '▶ 듣기'
  sampleId = null
}
sample.onended = stopSample
function source(m) {
  return library()
    .find((p) => p.id === m.pid)
    .lines.find((l) => l.id === m.lid)
}
function excerpt(m) {
  const line = source(m)
  return m.start < 0
    ? m.a.toFixed(2) + ' – ' + m.b.toFixed(2) + '초'
    : tokens(line)
        .slice(m.start, m.end + 1)
        .join(' ')
}
async function listen(m, button, entire = false) {
  const same = sampleId === m.id
  stopSample()
  if (same) return
  sampleId = m.id
  playingButton = button
  const n = serial
  try {
    const { pcm } = await clipFor(source(m))
    if (n !== serial) return
    sample.src = URL.createObjectURL(
      wav(
        entire ? pcm : pcm.subarray(Math.round(m.a * hz), Math.round(m.b * hz)),
      ),
    )
    sample.playbackRate = rate
    button.textContent = 'Ⅱ 정지'
    await sample.play()
  } catch {
    if (n === serial) {
      stopSample()
      toast('재생을 다시 눌러주세요.')
    }
  }
}
function star(m) {
  const a = state.stars,
    i = a.indexOf(m.id)
  if (i < 0) a.push(m.id)
  else a.splice(i, 1)
  save()
}
function review() {
  stopSample()
  const items = state.marks.filter((m) =>
    reviewType === 2 ? state.stars.includes(m.id) : !!m.full === !!reviewType,
  )
  ;['short', 'long', 'stars'].forEach((s, i) => on(s, i === reviewType))
  $('list').innerHTML =
    items
      .map((m, i) => {
        const r = source(m),
          line = tokens(r)
            .map((w, j) =>
              j >= m.start && j <= m.end
                ? '<mark>' + esc(w) + '</mark>'
                : esc(w),
            )
            .join(' ')
        return (
          '<article data-index="' +
          i +
          '"><div class="row"><button class="blue" data-task="listen">▶ 듣기</button><span class="info">' +
          (m.b - m.a).toFixed(2) +
          '초 · 오답 ' +
          (state.stats[m.id]?.wrong || 0) +
          '회</span><button data-task="star" aria-label="즐겨찾기">' +
          (state.stars.includes(m.id) ? '★' : '☆') +
          '</button></div><div class="english">' +
          line +
          '</div><div class="row"><button data-task="open">연습에서 보기</button><button data-task="remove">' +
          (m.full ? '체크 해제' : '구간 삭제') +
          '</button></div></article>'
        )
      })
      .join('') ||
    '<article><p>연습에서 문장을 체크하거나 구간을 저장해 보세요.</p></article>'
  $('list').onclick = async (e) => {
    const task = e.target.dataset.task
    if (!task) return
    const m = items[e.target.closest('article').dataset.index]
    if (task === 'listen') return listen(m, e.target)
    if (task === 'star') star(m)
    if (
      task === 'remove' &&
      confirm('복습 목록에서 이 항목을 뺄까요? 원본 음원은 유지돼요.')
    ) {
      state.marks = state.marks.filter((x) => x.id !== m.id)
      state.stars = state.stars.filter((id) => id !== m.id)
      save()
    }
    if (task === 'open') {
      go(0)
      await loadPack(m.pid)
      let i = rows.findIndex((x) => x.id === m.lid),
        r = rows[i]
      fold = false
      if (!m.full) range = { i, a: r.s + m.a, b: r.s + m.b }
      else single = true
      seek(r.s + m.a)
      renderLines()
      return
    }
    review()
  }
}
;['short', 'long', 'stars'].forEach((id, i) =>
  click(id, () => {
    reviewType = i
    review()
  }),
)
function quiz() {
  stopSample()
  on('gap', !full)
  on('full', full)
  const pool = state.marks.filter((m) => !!m.full === full && m.start >= 0)
  if (!pool.length) {
    $('question').innerHTML =
      '<p>' +
      (full ? '체크한 문장' : '단어 위치가 있는 약점 구간') +
      '이 없어요.</p>'
    return
  }
  q %= pool.length
  const m = pool[q],
    line = source(m),
    words = tokens(line)
  $('question').innerHTML =
    '<div class="row"><button class="blue" id="listen">▶ 듣기</button><span>' +
    (q + 1) +
    ' / ' +
    pool.length +
    '</span></div><div class="english">' +
    (full
      ? '문장 전체를 받아쓰세요.'
      : words
          .map((w, j) =>
            j < m.start || j > m.end
              ? esc(w)
              : '＿'.repeat(Math.min(6, w.length)),
          )
          .join(' ')) +
    '</div><input id="answer" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="영어로 입력"><div class="actions"><button id="grade">정답 확인</button></div><div id="result"></div>'
  click('listen', (e) => listen(m, e.target, true))
  $('answer').onkeydown = (e) => {
    if (e.key === 'Enter') $('grade').click()
  }
  click('grade', () => {
    const pass = norm($('answer').value) === norm(excerpt(m))
    $('answer').disabled = true
    $('grade').disabled = true
    $('result').innerHTML =
      '<h2>' +
      (pass ? '정답' : '답변 확인') +
      '</h2><div class="english">' +
      esc(excerpt(m)) +
      '</div><p>' +
      esc(line.ko) +
      '</p><div class="row"><button class="good" id="good">정답</button><button class="bad" id="bad">오답</button></div><button id="accept" class="blue" style="margin-top:10px;width:100%">판정대로 기록하고 다음</button>'
    function commit(ok) {
      const stats = (state.stats[m.id] ??= { wrong: 0, total: 0 })
      stats.total++
      if (!ok) stats.wrong++
      save()
      q++
      quiz()
    }
    click('accept', () => commit(pass))
    click('good', () => commit(true))
    click('bad', () => commit(false))
  })
}
click('gap', () => {
  full = false
  q = 0
  quiz()
})
click('full', () => {
  full = true
  q = 0
  quiz()
})
function go(n) {
  if (!ready) return
  if (page === 0) {
    remember()
    pause()
    reset()
  }
  stopSample()
  page = n
  tabs.forEach((s, i) => {
    $(s).hidden = i !== n
    nav.children[i].classList.toggle('active', n === i)
  })
  if (!n) {
    renderLines()
    if (pack.lines.filter((x) => x.ready).length > rows.length)
      loadPack(pack.id, now())
  }
  if (n === 1) review()
  if (n === 2) quiz()
  if (n === 3) updateManage()
  window.scrollTo(0, 0)
}
nav.innerHTML = tabs
  .map(
    (k, i) =>
      '<button>' + icon(k) + ['연습', '복습', '시험', '관리'][i] + '</button>',
  )
  .join('')
Array.from(nav.children).forEach((b, i) => (b.onclick = () => go(i)))
nav.children[0].className = 'active'
for (const id of ['gear', 'prev', 'next', 'repeat', 'play'])
  $(id).innerHTML = icon(id)
