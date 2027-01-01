'use strict'
const paths = {
  gear: 'M4 7H9M13 7H20M4 17H13M17 17H20M9 4V10H13V4ZM13 14V20H17V14Z',
  prev: 'M5 5V19M19 5L8 12L19 19Z',
  next: 'M19 5V19M5 5L16 12L5 19Z',
  first: 'M11 5L2 12L11 19ZM22 5L13 12L22 19Z',
  last: 'M2 5L11 12L2 19ZM13 5L22 12L13 19Z',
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
  (['prev', 'next', 'first', 'last', 'play', 'pause'].includes(k) ? 'fill="currentColor"' : '') +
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
const scriptKey = 'loop.practice.scriptHidden'
const practiceUnitKey='loop.practice.unit.v1'
function practiceSingle(){try{return localStorage.getItem(practiceUnitKey)==='sentence'}catch{return false}}
function scriptHidden() {
  try { return localStorage.getItem(scriptKey) === '1' }
  catch { return false }
}
let page = 0,
  pack,
  rows = [],
  duration = 0,
  peaks = [],
  rate = 1,
  single = practiceSingle(),
  repeat = false,
  translate = false,
  fold = scriptHidden(),
  selecting = false,
  anchor = null,
  range = null,
  run = null,
  loadId = 0,
  ready = false,
  lock,
  reviewType = 3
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
click('close',()=>{if(!readingBusy)closeSheet()})
document.querySelector('dialog').addEventListener('cancel',e=>{if(readingBusy)e.preventDefault()})
document.querySelector('dialog').addEventListener('close',()=>{if(readingSheet){readingSheet=false;if(!readingFailed){readingReset();if(ready)renderLines()}}})
click('gear', () => {
  sheet(
    '설정',
    '<label><input type="checkbox" id="awake"> 연습 중 화면 켜기 유지</label><p>지원되는 기기에서 재생 중에만 적용돼요.</p><label><input type="checkbox" id="onlineVoice"> 음성 인식 · 발음 평가</label><p>말하기 시 녹음과 정답을 Azure로 보내요. 메모리앱과 31일 4시간을 공유해요. 끄면 이번 실행 동안 녹음만 하고 직접 채점해요.</p>',
  )
  $('onlineVoice').checked = voiceEnabled
  $('onlineVoice').disabled = !!recordingController
  $('onlineVoice').onchange = e => {
    voiceEnabled = e.target.checked
    enableVoice()
  }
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
const autoRates = [0.5, 0.625, 0.75, 0.875, 1]
function applySpeed() {
  const value = range?.chunk && ramp ? autoRates[range.step] : rate
  audio.playbackRate = value
  $('speed').textContent = value.toFixed(3).replace(/0$/, '') + '×'
}
function reset() {
  if (range?.chunk) {
    audio.playbackRate = rate
    $('speed').textContent = rate.toFixed(3).replace(/0$/, '') + '×'
  }
  readingReset()
  range = null
  anchor = null
  selecting = false
}
function makePeaks(pcm) {
  const peaks = Array.from({ length: 79 }, (_, i) => {
    let sum = 0,
      N = Math.max(1,Math.floor(pcm.length / 79))
    for (let j = i * N; j < Math.min(pcm.length,(i + 1) * N); j += 4) sum += pcm[j] ** 2
    return Math.sqrt(sum / N)
  })
  const max = Math.max(1, ...peaks)
  return peaks.map((v) => Math.pow(v / max, 0.72))
}
async function loadPack(id, position = 0, originalId = null) {
  const n = ++loadId
  pause()
  reset()
  ready = false
  const list = library(),
    p = list.find((x) => x.id === id) || list[0]
  const obj = await materialize(p, originalId)
  if (n !== loadId) return
  pack = p
  rows = obj.rows
  duration = obj.pcm.length / hz
  peaks = makePeaks(obj.pcm)
  if (audio.src) URL.revokeObjectURL(audio.src)
  audio.src = URL.createObjectURL(wav(obj.pcm))
  audio.preload = 'auto'
  audio.playbackRate = rate
  $('title').textContent = pack.title
  const meta=describePack(p)
  $('category').textContent=[meta.domain,meta.kind,meta.topic].filter(x=>x&&x!=='기타').join(' · ')||'영어 듣기'
  $('counter').textContent = '문제 목록 · ' +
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
const topics = [
  '출하·품질',
  '일정 변경',
  '법무·인쇄',
  '이동·약속',
  '기술·시험',
  '주거·이사',
  '교통',
  '식사·정산',
  '구매·환불',
  '친구·약속',
]
const formats = ['대화', '프레젠테이션', '안내방송', '뉴스', '단문', '기타']
const domains = ['업무', '일상', '기타']
function describePack(p) {
  const demo = demos.includes(p),
    i = /^ava[0-9]$/.test(p.id) ? Number(p.id.slice(3)) : -1
  const kind = formats.includes(p.kind)
    ? p.kind
    : i === 6
      ? '안내방송'
      : demo || p.lines.length === 1
        ? '단문'
        : '기타'
  const domain = domains.includes(p.domain)
    ? p.domain
    : i >= 0
      ? [0, 1, 2, 4].includes(i)
        ? '업무'
        : '일상'
      : demo
        ? '업무'
        : '기타'
  const topic = typeof p.topic === 'string' ? p.topic : topics[i] || (demo?['회의·일정','방문·배송','이동·보고'][demos.indexOf(p)]:'')
  const status = p.lines.every((l) => l.ready)
      ? '재생 가능'
      : p.lines.some((l) => l.ready)
        ? '일부 재생 가능'
        : '음원 없음'
  return { kind, domain, topic, status }
}
let catalogFilter = { kind: '', domain: '', topic: '', status: '' }
function catalog() {
  const items = [...state.packs, ...demos].map((p) => ({
    p,
    ...describePack(p),
  }))
  const controls = (key, title, choices) =>
    '<select id="pick-' +
    key +
    '" aria-label="' +
    title +
    '">' +
    ['', ...choices]
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (catalogFilter[key] === v ? 'selected' : '') +
          '>' +
          esc(v || title + ' 전체') +
          '</option>',
      )
      .join('') +
    '</select>'
  const filters = [
    ['kind', '유형', formats.filter(x=>items.some(i=>i.kind===x))],
    ['domain', '분야', domains.filter(x=>items.some(i=>i.domain===x))],
    ['topic', '주제', [...new Set(items.map((x) => x.topic).filter(Boolean))]],
    [
      'status',
      '음원',
      ['재생 가능', '일부 재생 가능', '음원 없음'],
    ],
  ]
  sheet(
    '문제 목록',
    '<input id="lessonQuery" type="search" aria-label="문제 검색" placeholder="제목 또는 문장 검색">' +
    '<div class="catalogFilters">' +
      filters.map((f) => controls(...f)).join('') +
      '</div><div class="row"><button id="catalogQueue">변환 대기열 0</button><button id="catalogAllConversions">전체 대기열 추가</button></div><div id="catalogList"></div>',
  )
  const lineIndexes = new Map(allLines().map((l,i) => [l,i]))
  function lineStatus(l) {
    const voice = azureVoice(l)
    const label = voice ? 'Azure · ' + voice : !l.ready ? '음원 없음' :
      l.id.startsWith('demo') ? '기본 음원' : '가져온 음원'
    const queued = conversionIds.has(l.id)
    const action = voice ? '' :
      '<span class="conversionActions"><button data-queue="' + lineIndexes.get(l) +
      '" aria-pressed="' + queued + '" class="' + (queued ? 'on' : '') + '">' +
      (queued ? '대기열 추가됨 · 해제' : '변환 대기열 추가') + '</button>' +
      '<button data-generate="' + lineIndexes.get(l) + '">Azure 생성</button></span>'
    return '<p><b class="' + (voice ? 'done' : 'waiting') + '">' + label +
      '</b> ' + esc([l.speaker,l.en].filter(Boolean).join(' · ')) + action + '</p>'
  }
  function render() {
    function row({ p, kind, domain, topic, status }) {
      const ready = p.lines.filter((l) => l.ready).length
      const play = ready > 0
      const badge = ready === 0 ? 'empty' :
        ready === p.lines.length ? 'done' : 'waiting'
      return `<div class="lesson"><button class="entry" data-pack="${items.findIndex((item) => item.p === p)}"><b class="${badge}">${'음원 ' + ready + '/' + p.lines.length}</b>${esc(p.title)}<span>${[kind, domain, topic].filter(Boolean).map(esc).join(' · ')}${play ? '　▶' : ''}</span></button><details><summary>문장별 음원 상태</summary>${p.lines.map(lineStatus).join('')}}</details></div>`
    }
    const query = $('lessonQuery').value.trim().toLowerCase()
    const matches = ({p}) => !query || p.title.toLowerCase().includes(query) ||
      p.lines.some(l => [l.en, l.ko].join(' ').toLowerCase().includes(query))
    const visible = items.filter((item) => matches(item) &&
      Object.entries(catalogFilter).every(([key, value]) => !value || item[key] === value),
    )
    $('catalogList').innerHTML=visible.map(row).join('')||'<p>조건에 맞는 문제가 없어요.</p><button id="clearCatalog">필터 초기화</button>'
    if($('clearCatalog'))click('clearCatalog',()=>{
      for(const [key] of filters){catalogFilter[key]='';$('pick-'+key).selectedIndex=0}
      $('lessonQuery').value='';render()
    })
    updateQueueButtons()
  }
  for (const [key, , choices] of filters) {
    const el = $('pick-' + key)
    el.onchange = () => {
      catalogFilter[key] = choices[el.selectedIndex - 1] || ''
      render()
    }
  }
  function updateQueueButtons() {
    $('catalogQueue').textContent = '변환 대기열 ' + pendingConversions().length
    $('catalogAllConversions').disabled = busy || !allLines().some(l => !azureVoice(l) && !conversionIds.has(l.id))
    for (const b of $('catalogList').querySelectorAll('[data-queue]')) {
      const l = allLines()[Number(b.dataset.queue)]
      const queued = !!l && conversionIds.has(l.id)
      b.textContent = queued ? '대기열 추가됨 · 해제' : '변환 대기열 추가'
      b.classList.toggle('on',queued)
      b.setAttribute('aria-pressed',String(queued))
      b.disabled = busy || !l || !!azureVoice(l)
    }
  }
  click('catalogQueue', () => {
    if (busy) return
    selectConversions()
    closeSheet()
    go(3)
    $('conversionItems').open = true
    $('conversionControls').scrollIntoView({block:'center'})
  })
  click('catalogAllConversions', () => {
    queueAllConversions()
    updateQueueButtons()
  })
  $('lessonQuery').oninput = render
  $('catalogList').onclick = (e) => {
    const queued = e.target.closest('button[data-queue]')
    if (queued) {
      const line = allLines()[Number(queued.dataset.queue)]
      if (busy || !line || !lineIndexes.has(line) || azureVoice(line)) return toast('생성 상태를 다시 확인하세요.')
      toggleConversion(line)
      updateQueueButtons()
      return
    }
    const target = e.target.closest('button[data-generate]')
    if (target) {
      const line = allLines()[Number(target.dataset.generate)]
      if (busy || !line || !lineIndexes.has(line) || azureVoice(line)) return toast('생성 상태를 다시 확인하세요.')
      selectedLine = line
      closeSheet()
      go(3)
      statusMsg('')
      $('key').scrollIntoView({block:'center'})
      return
    }
    const button = e.target.closest('button[data-pack]')
    if (!button) return
    const p = items[Number(button.dataset.pack)].p
    if (!p.lines.some(l => l.ready)) {
      const d = button.nextElementSibling
      d.open = !d.open
      return
    }
    closeSheet()
    go(0)
    loadPack(p.id)
  }
  render()
}
for (const id of ['title', 'counter', 'catalog']) click(id, catalog)
function play(a, b, loop = repeat, start = a) {
  if (!ready) return
  if (now() < a || now() >= b - 0.01 || start !== now()) seek(start)
  run = { a, b, loop }
  applySpeed()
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
    if (range?.chunk && ramp) {
      range.step = Math.min(range.step + 1, autoRates.length - 1)
      applySpeed()
    }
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
  play(a, b, repeat || !!range?.chunk, now() >= b - 0.01 || now() < a ? a : now())
})
click('repeat', () => {
  if (range?.chunk) return endChunk()
  repeat = !repeat
  if (run) run.loop = repeat
  paint()
})
const speedButtons = [
  ['minusBig', -250], ['minus', -100],
  ['speed', 0], ['plus', 100], ['plusBig', 250],
]
function adjustSpeed(base,k) {
  return k ? Math.max(500, Math.min(2500, Math.round(base * 1000) + k)) / 1000 : 1
}
for (const [id,k] of speedButtons)
  click(id, () => {
    const base = range?.chunk && ramp ? autoRates[range.step] : rate
    rate = adjustSpeed(base,k)
    if (range?.chunk && ramp) {
      ramp = false
      renderLines()
    }
    applySpeed()
  })
for (const id of ['whole', 'single'])
  click(id, () => {
    pause()
    reset()
    single = id === 'single'
    try{localStorage.setItem(practiceUnitKey,single?'sentence':'whole')}catch{toast('재생 단위를 저장하지 못했어요.')}
    if (single&&ready) seek(rows[at(now())].s)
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
function drawWave(ctx, peaks, f) {
  const {width:w,height:h} = ctx.canvas
  ctx.clearRect(0, 0, w, h)
  ctx.lineWidth = (w / peaks.length) * 0.63
  ctx.lineCap = 'round'
  peaks.forEach((v, i) => {
    let x = ((i + 0.5) * w) / peaks.length,
      y = 2 + v * h * 0.43
    ctx.strokeStyle = x <= w * f ? '#19e8e7' : '#527599'
    ctx.beginPath()
    ctx.moveTo(x, h / 2 - y)
    ctx.lineTo(x, h / 2 + y)
    ctx.stroke()
  })
}
function paint() {
  if (!ready || page) return
  const t = now(),
    f = t / duration
  drawWave(ctx, peaks, f)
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
  on('repeat', repeat || !!range?.chunk)
  on('whole', !single)
  on('single', single)
  on('select', selecting)
  on('ko', translate)
  const i = at(t),
    j = indexAt(rows[i], t)
  const caption = '문장 목록 · ' + (i + 1) + '/' + rows.length
  if ($('sentenceList').textContent !== caption) $('sentenceList').textContent = caption
  const line = $('line' + i)
  if (!line?.classList.contains('current')) {
    document.querySelector('.current')?.classList.remove('current')
    line?.classList.add('current')
  }
  if (chunkMode && !fold) {
    const active = t < rows[i].e && t >= rows[i].s
      ? $('w' + i + '-' + Math.max(0,j))?.closest('.chunk') : null
    const previous = $('lines').querySelector('.sounding')
    if (previous !== active) {
      previous?.classList.remove('sounding')
      active?.classList.add('sounding')
    }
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

const readingEndpoint='https://toeic-cloud-sync.tsta32.workers.dev/reading/send'
const readingUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const readingToken=/^rv1\.[a-f0-9]{64}$/
let readingMode=false,readingPhrase=false,readingAnchor=null,readingSelection=[],readingBusy=false
let readingDraft=null,readingSheet=false,readingFailed=false
function readingReset(){
  readingMode=false;readingPhrase=false;readingAnchor=null;readingSelection=[];readingDraft=null
}
function readingData(){
  return state.readingTransfers||{sent:[],pending:[]}
}
function validateReadingHistory(value){
  if(value===undefined)return {sent:[],pending:[]}
  if(!value||!Array.isArray(value.sent)||!Array.isArray(value.pending))throw Error('전송 이력 형식 오류')
  const text=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n&&s===s.trim()&&!/[\r\n]/.test(s)
  const valid=b=>b&&b.version===1&&readingUuid.test(b.id)&&Array.isArray(b.items)&&b.items.length>0&&b.items.length<=10&&
    new Set(b.items.map(x=>x.id)).size===b.items.length&&b.items.every(x=>x&&readingUuid.test(x.id)&&Number.isSafeInteger(x.at)&&x.at>0&&text(x.expression,120)&&text(x.source,2000)&&x.source.toLowerCase().replace(/\s+/g,' ').includes(x.expression.toLowerCase().replace(/\s+/g,' ')))
  if(![...value.sent,...value.pending].every(valid))throw Error('전송 이력 형식 오류')
  const clean=b=>({version:1,id:b.id,items:b.items.map(x=>({id:x.id,at:x.at,expression:x.expression,source:x.source}))})
  return {sent:value.sent.map(clean),pending:value.pending.map(clean)}
}
function mergeReadingHistory(current,incoming){
  const a=validateReadingHistory(current),b=validateReadingHistory(incoming),all=new Map(),sent=new Set()
  for(const record of [...a.pending,...b.pending,...a.sent,...b.sent]){
    if(all.has(record.id)&&JSON.stringify(all.get(record.id))!==JSON.stringify(record))throw Error('전송 ID 충돌')
    all.set(record.id,record)
  }
  for(const record of [...a.sent,...b.sent])sent.add(record.id)
  return {sent:[...all.values()].filter(b=>sent.has(b.id)),pending:[...all.values()].filter(b=>!sent.has(b.id))}
}
function readingSelectionOrder(i,j){
  return readingSelection.findIndex(x=>x.i===i&&j>=x.lo&&j<=x.hi)+1
}
function chooseReading(i,j){
  if(readingBusy||!rows[i])return
  const picked=readingSelection.findIndex(x=>x.i===i&&j>=x.lo&&j<=x.hi)
  if(picked>=0&&!readingAnchor){
    readingSelection.splice(picked,1);readingDraft=null;renderLines();return
  }
  if(readingPhrase&&!readingAnchor){readingAnchor={i,j};renderLines();return}
  if(readingAnchor&&readingAnchor.i!==i){readingAnchor=null;renderLines();return toast('같은 문장 안에서 숙어를 선택하세요.')}
  const lo=readingAnchor?Math.min(j,readingAnchor.j):j,hi=readingAnchor?Math.max(j,readingAnchor.j):j
  readingAnchor=null
  if(readingSelection.length>=10)return toast('한 번에 최대 10개를 전송할 수 있어요.')
  const row=rows[i],matches=[...row.en.matchAll(/\S+/g)],first=matches[lo],last=matches[hi]
  if(!first||!last)return
  const start=first.index,end=last.index+last[0].length
  const sentence=[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(row.en)].find(s=>start>=s.index&&end<=s.index+s.segment.length)
  if(!sentence)return toast('한 문장 안의 표현만 선택하세요.')
  const expression=row.en.slice(start,end).trim(),source=sentence.segment.trim()
  if(expression.length>120||source.length>2000)return toast('선택한 표현 또는 원문이 너무 길어요.')
  readingSelection.push({i,lo,hi,expression,source});readingDraft=null;renderLines()
}
function renderReadingControls(){
  on('readingSelect',readingMode)
  $('readingTools').hidden=!readingMode
  $('readingSend').textContent='단어 전송 ('+readingSelection.length+')'
  $('readingSend').disabled=!readingSelection.length||readingBusy
  $('readingPhrase').classList.toggle('on',readingPhrase)
}
click('readingSelect',()=>{
  if(!ready||readingBusy)return
  const enable=!readingMode
  pause();reset();readingMode=enable;renderLines()
})
click('readingPhrase',()=>{
  if(readingBusy)return
  readingPhrase=!readingPhrase;readingAnchor=null;renderLines()
})
click('readingCancel',()=>{if(!readingBusy){readingReset();renderLines()}})
function repeatWarning(batch){
  const history=readingData(),previous=[...history.sent,...history.pending.filter(x=>x.id!==batch.id)].flatMap(x=>x.items)
  return batch.items.some(x=>previous.some(y=>y.expression===x.expression&&y.source===x.source))
}
async function sendReading(batch){
  if(readingBusy)return
  readingBusy=true
  const button=$('readingConfirm')
  if(button)button.disabled=true
  try{
    const token=await io('reading-transfer-token')
    if(!readingToken.test(token||''))throw Error('관리에서 Memory 전송 코드를 먼저 저장하세요.')
    const current=readingData()
    if(!current.pending.some(x=>x.id===batch.id)){
      state.readingTransfers=mergeReadingHistory(current,{sent:[],pending:[batch]})
      try{await save()}catch(e){state.readingTransfers=current;throw e}
    }
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
    let response
    try{response=await fetch(readingEndpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(batch),signal:controller.signal,redirect:'error'})}
    finally{clearTimeout(timer)}
    if(!response.ok)throw Error('전송 서버 '+response.status)
    const result=await response.json()
    if(result.id!==batch.id)throw Error('전송 확인 ID 불일치')
    const prior=readingData()
    state.readingTransfers=mergeReadingHistory(prior,{sent:[batch],pending:[]})
    try{await save()}catch(e){state.readingTransfers=prior;throw e}
    readingSheet=false;readingFailed=false;readingReset();closeSheet();if(ready&&page===0)renderLines()
    updateReadingManage();toast('Memory로 '+batch.items.length+'개 전송 완료')
  }catch(e){
    readingFailed=true
    toast('전송 실패 · 선택과 재시도 기록을 유지했어요. '+(e.name==='AbortError'?'시간 초과':e.message))
    if(button)button.disabled=false
  }finally{readingBusy=false;renderReadingControls()}
}
function confirmReading(batch){
  readingSheet=true;readingFailed=false
  const warning=repeatWarning(batch)
  sheet('Memory 단어 전송',
    (warning?'<p>이미 전송했거나 전송 대기 중인 표현이 포함되어 있어요.</p>':'')+
    '<ol>'+batch.items.map(x=>'<li><strong>'+esc(x.expression)+'</strong><p>'+esc(x.source)+'</p></li>').join('')+'</ol>'+
    '<p>표현과 해당 원문만 보내며 AI는 실행하지 않아요.</p><button id="readingConfirm" class="blue">확인 · 전송</button><button id="readingDismiss">취소</button>')
  click('readingConfirm',()=>sendReading(batch))
  click('readingDismiss',()=>{if(!readingBusy){readingSheet=false;readingReset();closeSheet();renderLines()}})
}
click('readingSend',()=>{
  if(!readingSelection.length||readingBusy)return
  if(!readingDraft)readingDraft={version:1,id:uid(),items:readingSelection.map(x=>({id:uid(),at:Date.now(),expression:x.expression,source:x.source}))}
  confirmReading(readingDraft)
})
function updateReadingManage(){
  if(!state)return
  const d=readingData()
  $('readingHistory').innerHTML='<p>성공 '+d.sent.reduce((n,b)=>n+b.items.length,0)+'개 · 재시도 대기 '+d.pending.reduce((n,b)=>n+b.items.length,0)+'개</p>'+
    d.pending.map((b,i)=>'<button data-reading-retry="'+i+'">전송 재시도 ('+b.items.length+'개)</button>').join('')+
    '<details><summary>전송 성공 이력</summary>'+d.sent.slice().reverse().flatMap(b=>b.items.map(x=>'<p>'+esc(x.expression)+' · '+esc(new Date(x.at).toLocaleDateString('ko-KR'))+'</p>')).join('')+'</details>'
  $('readingHistory').querySelectorAll('[data-reading-retry]').forEach(b=>b.onclick=()=>confirmReading(d.pending[Number(b.dataset.readingRetry)]))
}
click('readingSaveToken',async()=>{
  const token=$('readingToken').value.trim()
  if(!readingToken.test(token))return toast('Memory에서 발급한 전송 코드를 입력하세요.')
  try{await io('reading-transfer-token',token);$('readingToken').value='';toast('전송 코드를 저장했어요.')}catch{toast('전송 코드 저장 실패')}
})
click('readingForgetToken',async()=>{try{await io('reading-transfer-token','');$('readingToken').value='';toast('이 기기의 전송 코드를 지웠어요.')}catch{toast('코드를 지우지 못했어요.')}})

function readOption(key, fallback) {
  try { return (localStorage.getItem('loop.practice.' + key) ?? fallback) === '1' }
  catch { return fallback === '1' }
}
let chunkMode = readOption('chunks','0'), literal = readOption('literal','1'), ramp = false
function endChunk() {
  pause()
  reset()
  renderLines()
}
for (const key of ['chunks','literal','ramp']) click(key, () => {
  if (key === 'chunks') {
    chunkMode = !chunkMode
    if (!chunkMode && range?.chunk) { pause(); reset() }
  } else if (key === 'literal') literal = !literal
  else {
    ramp = !ramp
    if (range?.chunk) {
      range.step = 0
      applySpeed()
    }
  }
  if (key !== 'ramp') {
    try { localStorage.setItem('loop.practice.' + key, (key === 'chunks' ? chunkMode : literal) ? '1' : '0') }
    catch { toast('표시 설정을 저장하지 못했어요.') }
  }
  renderLines()
})
function chunkBounds(row, lo, hi) {
  const a = row.times?.[lo], b = row.ends?.[hi] ?? row.times?.[hi+1] ?? row.e
  return b > a ? {a,b} : null
}
function checkedPart(row, lo, hi) {
  return state.marks.find(m => m.full === false && m.lid === row.id && m.start === lo && m.end === hi)
}
function chunkMarkup(row, i, buttons) {
  const parts = chunkMode && chunksFor(row)
  if (!parts) return buttons.join(' ')
  let start = 0
  return parts.map(([en,ko]) => {
    const lo = start
    start += tokens({en}).length
    return '<span class="chunk" data-row="' + i + '" data-lo="' + lo + '" data-hi="' + (start-1) + '">' +
      buttons.slice(lo,start).join(' ') + (literal ? '<small>' + esc(ko) + '</small>' : '') + '</span>'
  }).join('')
}
function repeatChunk(node) {
  const i = +node.dataset.row, lo = +node.dataset.lo, hi = +node.dataset.hi
  const row = rows[i]
  if (range?.chunk && range.i === i && range.lo === lo) return endChunk()
  const {a,b} = chunkBounds(row,lo,hi) || {}
  if (!(b > a)) return toast('단어 시점이 없어 A–B로 지정해 주세요.')
  pause()
  reset()
  range = { i, lo, hi, a, b, chunk:true, step:0 }
  seek(a)
  renderLines()
  play(a,b,true)
}
function renderLines() {
  if (!ready) return
  const z = tuple()
  renderReadingControls()
  $('lines').hidden = fold
  $('fold').setAttribute('aria-checked', String(!fold))
  $('scriptActions').hidden = fold
  $('chunkOptions').hidden = fold || !chunkMode
  for (const [key,value] of [['chunks',chunkMode],['literal',literal],['ramp',ramp]]) {
    on(key,value)
    $(key).setAttribute('aria-pressed',String(value))
  }
  $('chunkHint').textContent = rows.some(r => !chunksFor(r))
    ? '직역이 없는 문장은 관리에서 기존 문장 직독직해용 복사로 보충하세요.'
    : '구절을 누르면 반복, 다시 누르면 해제 · 자동 배속 0.5 → 0.625 → 0.75 → 0.875 → 1×'
  $('sentenceList').disabled = !rows.length
  $('lines').innerHTML = rows
    .map((r, i) => {
      const marks = state.marks.filter((m) => m.lid === r.id)
      const words = r.words
        .map((w, j) => {
          let readingOrder=readingSelectionOrder(i,j), readingStart=readingAnchor?.i===i&&readingAnchor.j===j,
            sel = z && z.lid === r.id && j >= z.start && j <= z.end,
            mark = marks.some((m) => !m.full && j >= m.start && j <= m.end)
          return (
            '<button id="w' +
            i +
            '-' +
            j +
            '" class="word ' +
            (sel ? 'sel ' : '') +
            (mark ? 'mark ' : '') + (readingOrder ? 'reading-picked ' : '') + (readingStart ? 'reading-anchor ' : '') +
            '" data-i="' +
            i +
            '" data-j="' +
            j +
            '">' +
            esc(w) + (readingOrder&&readingSelection[readingOrder-1].lo===j?'<sup>'+readingOrder+'</sup>':'') +
            '</button>'
          )
        })
      const tools =
        range?.i === i && !range.chunk
          ? '<div class="tools"><button id="preview">▷ 구간 듣기</button><button id="keep" class="blue">구간 저장</button><button id="cancel" aria-label="선택 해제">×</button></div><small>' +
            range.a.toFixed(2) +
            ' – ' +
            range.b.toFixed(2) +
            '초</small>'
          : ''
      return (
        '<div class="line"><div class="sentence" id="line' +
        i +
        '">' +
        (r.speaker
          ? '<small style="color:#90caff">' + esc(r.speaker) + '</small> '
          : '') +
        chunkMarkup(r,i,words) +
        tools +
        (translate ? '<small class="wholeKo">' + esc(r.ko) + '</small>' : '') +
        '</div></div>'
      )
    })
    .join('')
  $('hint').textContent = fold
    ? ''
    : readingMode
      ? (readingPhrase?'숙어의 첫 단어와 마지막 단어를 선택하세요.':'단어를 선택하고 다시 눌러 해제하세요.')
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
  if (state.marks.some(m => same(m) && (m.full === false) === (z.full === false))) return toast('이미 저장된 구간이에요.')
  const entry = { ...z, id: uid(), variant: rows.find(r => r.id === z.lid)?.variant }
  if (z.full === false) adoptChunkProgress(entry)
  state.marks.push(entry)
  save().then(() => toast(z.full ? '문장 체크 완료' : z.full === false ? '복습할 줄 체크 완료' : '약점 구간 저장 완료'))
}
$('lines').onclick = (e) => {
  if (e.target.matches('input')) return
  const chunk = e.target.closest('.chunk')
  if (chunk && !selecting && !readingMode) return repeatChunk(chunk)
  const el = e.target.closest('button')||e.target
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
  if(readingMode)return chooseReading(+el.dataset.i,+el.dataset.j)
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

  renderLines()
})
click('sentenceList', () => {
  if (!ready || !rows.length) return
  const current = at(now()), source = rows
  sheet('문장 목록', '<div id="sentenceChoices">' + rows.map((r, i) =>
    '<button data-index="' + i + '"' + (i === current ? ' class="on" aria-current="true"' : '') +
    '><small>' + (i + 1) + '번 · ' + fmt(r.s) + (r.speaker ? ' · ' + esc(r.speaker) : '') +
    '</small>' + (fold ? '' : esc(r.words.join(' '))) + '</button>'
  ).join('') + '</div>')
  const choices = $('sentenceChoices')
  choices.querySelector('[aria-current]')?.scrollIntoView({block: 'nearest'})
  choices.onclick = e => {
    const button = e.target.closest('button[data-index]')
    if (!button || !ready || rows !== source) return
    const row = rows[Number(button.dataset.index)]
    closeSheet()
    pause()
    reset()
    seek(row.s)
    renderLines()
    play(single ? row.s : 0, single ? row.e : duration, repeat, row.s)
  }
})
click('fold', () => {
  fold = !fold
  if (fold) {
    readingReset()
    selecting = false
    anchor = null
  }
  try { localStorage.setItem(scriptKey, fold ? '1' : '0') }
  catch { toast('이 기기에 표시 설정을 저장하지 못했어요.') }
  renderLines()
})
click('select', () => {
  pause()
  let enable = !selecting
  reset()
  selecting = enable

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
  full = true,
  checkedQuiz = false,
  fullReviewQuiz = false,
  phraseMode = true,
  q = 0
function stopSample() {
  serial++
  sample.pause()
  if (sample.src) {
    URL.revokeObjectURL(sample.src)
    sample.removeAttribute('src')
  }
  if (playingButton) playingButton.textContent = playingButton.dataset.idleLabel || '▶ 듣기'
  sampleId = null
}
sample.onended = stopSample
function source(m) {
  if (m.line) return m.line
  return library()
    .find((p) => p.id === m.pid)
    .lines.find((l) => l.id === m.lid)
}
function excerpt(m) {
  if (m.ranges)
    return m.ranges
      .map((r) =>
        tokens(m.line)
          .slice(r.start, r.end + 1)
          .join(' ')
          .replace(/[.,!?;:]+$/, ''),
      )
      .join(' · ')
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
  button.dataset.idleLabel = button.textContent
  const n = serial
  try {
    const { pcm } = await clipFor(source(m), !m.line && !m.variant)
    if (n !== serial) return
    sample.src = URL.createObjectURL(
      wav(
        entire ? pcm : pcm.subarray(Math.round(m.a * hz), Math.round(m.b * hz)),
      ),
    )
    sample.playbackRate = page===2&&$('linkedPlay')?1:page===2&&$('studySpeed')?studySpeed:rate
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
function removeMark(m) {
  if(m.full===false && state.stats[m.id] && !state.stats[chunkKey(m)]){
    state.stats[chunkKey(m)]=state.stats[m.id]
    delete state.stats[m.id]
  }
  state.marks = state.marks.filter(x => x.id !== m.id)
  state.stars = state.stars.filter(id => id !== m.id)
  save()
}
// Existing marks distinguish full sentences (true), checked parts (false)
// and manually saved A–B intervals (no full property).
const reviewAudio = new Audio()
const reviewCanvas = $('reviewWave').querySelector('canvas')
let reviewItems = [], currentMark, reviewPeaks = [], reviewVersion = 0
const reviewModeKey='loop.review.playback.v1'
let reviewRate = 1, reviewMode = 0, reviewStep = null
try {const saved=Number(localStorage.getItem(reviewModeKey));if([0,1,2].includes(saved))reviewMode=saved} catch {}
function setReviewMode(mode){
  reviewMode=mode
  if(mode!==2)reviewStep=null
  try{localStorage.setItem(reviewModeKey,String(mode))}catch{toast('재생 설정을 저장하지 못했어요.')}
  reviewSpeed()
}
let reviewHidden = false, reviewTranslation = true
let reviewHighlightMode=false, reviewHighlightBusy=false
function stopReview() {
  reviewVersion++
  reviewAudio.pause()
  if (reviewAudio.src) {
    URL.revokeObjectURL(reviewAudio.src)
    reviewAudio.removeAttribute('src')
    reviewAudio.load()
  }
  reviewPeaks = []
}
function reviewMeaning(m) {
  const line = source(m)
  if (m.full) return line.ko
  let start = 0
  for (const [en,ko] of chunksFor(line) || []) {
    const end = start + tokens({en}).length - 1
    if (m.start === start && m.end === end) return ko
    start = end + 1
  }
  return ''
}
function paintReview() {
  if (page !== 1 || !currentMark) return
  const time = reviewAudio.currentTime || 0
  const length = currentMark.b - currentMark.a
  if (reviewPeaks.length)
    drawWave(reviewCanvas.getContext('2d'), reviewPeaks, time / length)
  $('reviewSeek').value = time
  $('reviewPos').textContent = time.toFixed(2) + '초'
  const key = reviewAudio.paused ? 'play' : 'pause'
  if ($('reviewPlay').dataset.key !== key) {
    $('reviewPlay').dataset.key = key
    $('reviewPlay').innerHTML = icon(key)
    $('reviewPlay').ariaLabel = reviewAudio.paused ? '재생' : '일시정지'
  }
}
function renderReviewWords(m){
  const host=$('reviewText')
  if(!m||!wrongPracticeActive||m.start<0){
    host.textContent=m?excerpt(m):''
    return
  }
  const highlighted=new Set(state.stats[m.id]?.highlightedWords||[])
  const words=tokens(source(m)).slice(m.start,m.end+1)
  host.replaceChildren()
  words.forEach((word,i)=>{
    if(i)host.append(' ')
    const w=document.createElement(reviewHighlightMode?'button':'span')
    w.className='reviewWord'
    w.textContent=word
    w.classList.toggle('highlighted',highlighted.has(i))
    if(reviewHighlightMode){
      w.type='button'
      w.dataset.highlightWord=String(i)
      w.setAttribute('aria-pressed',String(highlighted.has(i)))
    }
    host.append(w)
  })
}
async function toggleReviewHighlight(e){
  const b=e.target.closest('[data-highlight-word]')
  if(!b||!reviewHighlightMode||!wrongPracticeActive||reviewHighlightBusy||reviewHidden||!currentMark)return
  const m=currentMark, stats=state.stats[m.id], i=Number(b.dataset.highlightWord)
  if(!stats||!Number.isInteger(i)||i<0||i>m.end-m.start)return
  const before=stats.highlightedWords, next=new Set(before||[])
  if(next.has(i))next.delete(i);else next.add(i)
  stats.highlightedWords=[...next].sort((a,b)=>a-b)
  b.classList.toggle('highlighted',next.has(i))
  b.setAttribute('aria-pressed',String(next.has(i)))
  reviewHighlightBusy=true
  try{await save()}
  catch{
    if(before===undefined)delete stats.highlightedWords;else stats.highlightedWords=before
    if(currentMark===m&&wrongPracticeActive)renderReviewWords(m)
  }finally{reviewHighlightBusy=false}
}
$('reviewText').onclick=toggleReviewHighlight
click('reviewHighlight',()=>{
  if(!currentMark||!wrongPracticeActive||reviewHidden)return
  reviewHighlightMode=!reviewHighlightMode
  renderReviewWords(currentMark)
  reviewDisplay()
})
function reviewDisplay() {
  $('reviewFold').setAttribute('aria-checked',String(!reviewHidden))
  on('reviewFold',!reviewHidden)
  on('reviewKo',reviewTranslation)
  $('reviewText').hidden = reviewHidden
  $('reviewHighlight').hidden=!wrongPracticeActive||reviewHidden||!currentMark||currentMark.start<0
  on('reviewHighlight',reviewHighlightMode)
  $('reviewHighlight').setAttribute('aria-pressed',String(reviewHighlightMode))
  $('reviewLiteral').hidden = reviewHidden || !reviewTranslation
  $('reviewKo').hidden = !$('reviewLiteral').textContent
}
function reviewSpeed() {
  const speed = reviewStep === null ? reviewRate : autoRates[reviewStep]
  reviewAudio.playbackRate = speed
  $('reviewRate').textContent = speed.toFixed(3).replace(/0$/,'') + '×'
  on('reviewRamp',reviewStep !== null)
  const repeat=$('reviewRepeat')
  on('reviewRepeat',reviewMode!==0)
  repeat.dataset.mode=String(reviewMode)
  repeat.innerHTML=icon('repeat')+(reviewMode===2?'<span class="repeatOne">1</span>':'')
  repeat.ariaLabel=['한 번 재생 후 정지','다음 구절 자동 재생','현재 구절 반복'][reviewMode]
  repeat.title=repeat.ariaLabel
}
function playReview() {
  if (!reviewAudio.src) return
  stopSample()
  const version = reviewVersion
  reviewSpeed()
  reviewAudio.play().catch(e => {
    if (version === reviewVersion && e.name !== 'AbortError') toast('재생을 다시 눌러주세요.')
  })
}
function reviewList() {
  const list=$('list')
  list.replaceChildren()
  if(!reviewItems.length){list.innerHTML='<p>이 목록은 비어 있어요.</p>';return}
  reviewItems.forEach((m,i)=>{
    const b=document.createElement('button')
    b.className='savedEntry'
    b.dataset.review=i
    b.setAttribute('aria-pressed',String(m===currentMark))
    const stats=state.stats[m.id]
    b.textContent=(i+1)+' · '+excerpt(m)+(wrongPracticeActive?' · 오답 '+stats.wrong+'회':'')
    if(!wrongPracticeActive){list.append(b);return}
    const item=document.createElement('div');item.className='wrongListEntry'
    const causes=document.createElement('small')
    causes.textContent=reasonNames.filter((x,j)=>reasonCodes[j].some(code=>mistakeReasons(lastMistake(stats)).includes(code))).join(' / ')
    const editor=document.createElement('div');editor.className='wrongListReasons'
    reasonsFor(m,editor,()=>review(true),false,true)
    const action=document.createElement('button')
    action.className='reviewExcludeBtn'
    action.textContent=stats.reviewExcluded?'복습에 다시 포함':'복습에서 제외'
    action.onclick=()=>toggleReviewExcluded(m,true)
    item.append(b,causes,editor,action);list.append(item)
  })
}
function togglePicker(open) {
  $('reviewPicker').hidden = !open
  $('checkList').setAttribute('aria-expanded',String(open))
  if (open) reviewList()
}
async function selectReview(m, autoplay = false) {
  stopReview()
  stopSample()
  currentMark = m
  const version = reviewVersion
  $('reviewControls').hidden = $('reviewScript').hidden = !m
  $('checkList').textContent = (wrongPracticeActive?'오답 목록 · ':'저장 구간 · ') + (m ? reviewItems.indexOf(m)+1 : 0) + '/' + reviewItems.length
  $('reviewCategory').textContent = wrongPracticeActive?'오답 집중 연습':'저장 구간'
  const exclusion=$('reviewExclude')
  exclusion.hidden=!m||!wrongPracticeActive
  exclusion.textContent=m&&state.stats[m.id]?.reviewExcluded?'복습에 다시 포함':'복습에서 제외'
  togglePicker(!m)
  if (!m) {
    $('reviewTitle').textContent = wrongPracticeActive?'해당하는 오답이 없어요.':'연습에서 A–B 구간을 저장하세요.'
    return
  }
  if(wrongPracticeActive&&(!Number.isFinite(m.a)||!Number.isFinite(m.b))){
    $('reviewPlay').disabled=$('reviewSeek').disabled=true
    try{await prepareChunk(m)}catch{if(version===reviewVersion)toast('복습 음원을 열 수 없어요.');return}
    if(version!==reviewVersion)return
  }
  const length = m.b-m.a
  $('reviewTitle').textContent = library().find(p => p.id === m.pid)?.title || '복습'
  renderReviewWords(m)
  $('reviewLiteral').textContent = reviewMeaning(m)
  $('reviewInfo').textContent = dueLabel(state.stats[m.id]) + ' · 오답 ' + (state.stats[m.id]?.wrong || 0) + '회'
  $('wrongContext').hidden=!wrongPracticeActive
  $('wrongFullText').textContent=wrongPracticeActive?source(m).en:''
  $('wrongFullKo').textContent=wrongPracticeActive?source(m).ko:''
  $('wrongContext').querySelector('details').open=false
  if(wrongPracticeActive){
    const stats=state.stats[m.id],h=lastMistake(stats)
    const causes=reasonNames.filter((x,i)=>reasonCodes[i].some(code=>mistakeReasons(h).includes(code)))
    $('reviewInfo').textContent='누적 오답 '+stats.wrong+'회'+(h?' · '+attemptLabel(h).replace(' · 복습 등록',''):'')+(causes.length?' · '+causes.join(' / '):'')
    $('reviewScript').querySelector('[data-task=dismiss-wrong]').hidden=false
    reasonsFor(m,$('wrongReasons'),()=>review(),false,true)
    $('reviewScript').querySelector('[data-task=restore-wrong]').hidden=!stats.wrongExcluded
  }
  $('reviewScript').querySelector('[data-task=test]').hidden = wrongPracticeActive||m.start < 0
  $('reviewScript').querySelector('[data-task=remove]').hidden=wrongPracticeActive
  $('reviewScript').querySelector('[data-task=remove]').textContent = '구간 삭제'
  $('reviewSeek').max = length
  $('reviewLen').textContent = length.toFixed(2) + '초'
  $('reviewPlay').disabled = $('reviewSeek').disabled = true
  reviewCanvas.getContext('2d').clearRect(0,0,reviewCanvas.width,reviewCanvas.height)
  if (reviewStep !== null) reviewStep = 0
  reviewDisplay()
  reviewSpeed()
  paintReview()
  try {
    const {pcm} = await clipFor(source(m), !m.variant)
    if (version !== reviewVersion) return
    const part = pcm.subarray(Math.round(m.a*hz),Math.round(m.b*hz))
    if (!part.length) throw Error()
    reviewPeaks = makePeaks(part)
    reviewAudio.src = URL.createObjectURL(wav(part))
    $('reviewPlay').disabled = $('reviewSeek').disabled = false
    paintReview()
    if (autoplay) playReview()
  } catch {
    if (version === reviewVersion) toast('복습 음원을 열 수 없어요. 목록에서 다시 선택하세요.')
  }
}
function review(keepPicker=false) {
  reviewItems = wrongPracticeActive?wrongCards(wrongReason===-2).filter(m=>wrongReason<0||reasonCodes[wrongReason].some(code=>mistakeReasons(lastMistake(state.stats[m.id])).includes(code))):state.marks.filter(m => [
    m.full == null, m.full === true, state.stars.includes(m.id), m.full === false
  ][reviewType])
  selectReview(reviewItems.includes(currentMark) ? currentMark : reviewItems[0])
  if(keepPicker)togglePicker(true)
}
click('checkList', () => togglePicker($('reviewPicker').hidden))
click('reviewExclude',()=>currentMark&&toggleReviewExcluded(currentMark))
$('list').onclick = e => {
  const btn = e.target.closest('[data-review]')
  if (btn) selectReview(reviewItems[+btn.dataset.review],true)
}
click('reviewPlay', () => reviewAudio.paused ? playReview() : reviewAudio.pause())
click('reviewRepeat', () => setReviewMode((reviewMode+1)%3))
click('reviewRamp', () => {
  reviewStep = reviewStep === null ? 0 : null
  if (reviewStep !== null) setReviewMode(2)
  else reviewSpeed()
})
click('reviewFold', () => {reviewHidden = !reviewHidden; reviewDisplay()})
click('reviewKo', () => {reviewTranslation = !reviewTranslation; reviewDisplay()})
for (const [id,d] of [['reviewPrev',-1],['reviewNext',1]]) {
  $(id).innerHTML = icon(d < 0 ? 'prev' : 'next')
  click(id, () => {
    const i = (reviewItems.indexOf(currentMark)+d+reviewItems.length)%reviewItems.length
    selectReview(reviewItems[i],!reviewAudio.paused)
  })
}
for(const [id,last] of [['reviewFirst',false],['reviewLast',true]]){
  $(id).innerHTML=icon(last?'last':'first')
  click(id,()=>{
    const target=last?reviewItems.at(-1):reviewItems[0]
    if(target&&target!==currentMark)selectReview(target,!reviewAudio.paused)
  })
}
$('reviewRepeat').innerHTML = icon('repeat')
for (const [id,k] of speedButtons) {
  const button = $(id).cloneNode(true)
  button.id = k ? 'review-' + id : 'reviewRate'
  button.onclick = () => {
    reviewRate = adjustSpeed(reviewAudio.playbackRate,k)
    reviewStep = null
    reviewSpeed()
  }
  $('reviewSpeed').append(button)
}
$('reviewSeek').oninput = e => {reviewAudio.currentTime = +e.target.value}
$('reviewWave').onclick = e => {
  if (!reviewAudio.src) return
  const rect = e.currentTarget.getBoundingClientRect()
  reviewAudio.currentTime = (e.clientX - rect.left)/rect.width * (currentMark.b-currentMark.a)
}
reviewAudio.ontimeupdate = reviewAudio.onplay = reviewAudio.onpause = paintReview
reviewAudio.onended = () => {
  if (page !== 1 || !reviewAudio.ended) return
  reviewAudio.currentTime = 0
  if (reviewMode===2) {
    if (reviewStep !== null) reviewStep = Math.min(reviewStep+1,autoRates.length-1)
    playReview()
  } else if(reviewMode===1){
    const i=reviewItems.indexOf(currentMark)
    if(i>=0&&i+1<reviewItems.length)selectReview(reviewItems[i+1],true)
  }
}
$('reviewScript').onclick = async e => {
    const task = e.target.dataset.task
    if (!task) return
    const m = currentMark
    if(['dismiss-wrong','restore-wrong'].includes(task))return changeWrong(m,task)
    if(task==='terms')return editNote(m,null,true)
    if(task==='whole'){
      reviewAudio.pause()
      await listen(m,e.target,true)
      sample.playbackRate=reviewAudio.playbackRate
      return
    }
    if (task === 'test') {
      phraseMode = false
      checkedQuiz = m.full === false
      full = !!m.full
      fullReviewQuiz = full
      filterMode = 'all'
      q = state.marks
        .filter(quizMark)
        .indexOf(m)
      if(checkedQuiz)return beginStudy([{parts:[m]}],false,true)
      return go(2,'extra')
    }
    if (task === 'ask') return askLoop(m)
    if (
      task === 'remove' &&
      confirm('복습 목록에서 이 항목을 뺄까요? 원본 음원은 유지돼요.')
    ) {
      removeMark(m)
      return review()
    }
    if (task === 'open') {
      go(0)
      await loadPack(m.pid, 0, m.variant ? null : m.lid)
      let i = rows.findIndex((x) => x.id === m.lid),
        r = rows[i]

      if (!m.full) range = { i, a: r.s + m.a, b: r.s + m.b }
      else single = true
      seek(r.s + m.a)
      renderLines()
      return
    }
}
const intervals = [1, 3, 7, 15, 30, 60, 120, 240, 360]
let filterMode = 'all'
const recordSpeech = (function (root) {
  const seconds = 20,
    sampleRate = 16000
  function wav(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2)
    const view = new DataView(buffer)
    function label(offset, text) {
      for (let i = 0; i < text.length; i++)
        view.setUint8(offset + i, text.charCodeAt(i))
    }
    label(0, 'RIFF')
    view.setUint32(4, buffer.byteLength - 8, true)
    label(8, 'WAVE')
    label(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    label(36, 'data')
    view.setUint32(40, samples.length * 2, true)
    samples.forEach((sample, i) => {
      const clipped = Math.max(-1, Math.min(1, sample))
      view.setInt16(44 + i * 2, clipped * (clipped < 0 ? 32768 : 32767), true)
    })
    return new Blob([buffer], { type: 'audio/wav' })
  }

  function capture(signal, onLimit) {
    const Audio = root.AudioContext || root.webkitAudioContext
    const Offline = root.OfflineAudioContext || root.webkitOfflineAudioContext
    const context = new Audio()
    let stream,
      source,
      processor,
      chunks = [],
      length = 0,
      closed = false
    function close() {
      if (closed) return
      closed = true
      if (processor) {
        processor.onaudioprocess = null
        processor.disconnect()
      }
      source?.disconnect()
      stream?.getTracks().forEach((track) => track.stop())
      context.close().catch(() => {})
    }
    signal.addEventListener(
      'abort',
      () => {
        chunks = []
        close()
      },
      { once: true },
    )
    const ready = context.resume()
    // Microphone permission and AudioContext activation both start in the button gesture.
    return Promise.all([
      ready,
      navigator.mediaDevices
        .getUserMedia({ audio: { channelCount: 1 } })
        .then((value) => {
          stream = value
          if (signal.aborted || closed)
            stream.getTracks().forEach((track) => track.stop())
        }),
    ])
      .then(() => {
        if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
        source = context.createMediaStreamSource(stream)
        processor = context.createScriptProcessor(2048, 1, 1)
        processor.onaudioprocess = (event) => {
          const data = event.inputBuffer.getChannelData(0)
          const count = Math.min(
            data.length,
            context.sampleRate * seconds - length,
          )
          if (count > 0) {
            chunks.push(data.slice(0, count))
            length += count
          }
          if (length >= context.sampleRate * seconds) onLimit()
        }
        source.connect(processor)
        processor.connect(context.destination)
        return async () => {
          close()
          if (!length || signal.aborted) throw Error('empty')
          const inputRate = context.sampleRate
          const samples = new Float32Array(length)
          let offset = 0
          for (const chunk of chunks) {
            samples.set(chunk, offset)
            offset += chunk.length
          }
          chunks = []
          const outputLength = Math.floor((length * sampleRate) / inputRate)
          if (!outputLength) throw Error('empty')
          if (inputRate === sampleRate) return wav(samples)
          try {
            const offline = new Offline(1, outputLength, sampleRate)
            const buffer = offline.createBuffer(1, length, inputRate)
            buffer.getChannelData(0).set(samples)
            const node = offline.createBufferSource()
            node.buffer = buffer
            node.connect(offline.destination)
            node.start()
            return wav((await offline.startRendering()).getChannelData(0))
          } catch {
            // Some mobile audio engines reject an offline context at 16 kHz.
            const output = new Float32Array(outputLength),
              ratio = inputRate / sampleRate
            for (let i = 0; i < output.length; i++) {
              const begin = i * ratio,
                end = (i + 1) * ratio
              let total = 0
              for (
                let j = Math.floor(begin);
                j < Math.ceil(end) && j < samples.length;
                j++
              ) {
                total +=
                  samples[j] * (Math.min(end, j + 1) - Math.max(begin, j))
              }
              output[i] = total / ratio
            }
            return wav(output)
          }
        }
      })
      .catch((error) => {
        close()
        throw error
      })
  }

  return capture
})(window)
let startMic, recordingURL, recordingController, recordingTimer, voiceClock
function voicePhase(phase,label){
  clearInterval(voiceClock)
  const mic=$('mic')
  if(!mic)return
  const row=document.querySelector('.activeChunkQuiz [data-row-mic]')
  const started=Date.now()
  function paint(){
    const seconds=Math.min(20,Math.floor((Date.now()-started)/1000))
    for(const b of [mic,row]){
      if(!b)continue
      b.dataset.phase=phase
      b.textContent=phase==='recording'?'● 녹음 중 '+seconds+'초 · 종료':label
      b.setAttribute('aria-label',b.textContent)
      if(b===row)b.disabled=phase==='waiting'||phase==='processing'||!!b.closest('[data-verdict]')
    }
  }
  paint()
  if(phase==='recording')voiceClock=setInterval(paint,1000)
}
function stopRecording() {
  clearTimeout(recordingTimer)
  recordingController?.abort()
  recordingController = null
  if ($('mic')) {
    $('mic').disabled = false
    $('mic').onclick = startMic
    $('voiceOptions').disabled = false
    voicePhase('idle','말하기')
    $('discard').hidden = true
    $('grade').disabled = false
    $('listen').disabled = false
  }
}
function cancelVoice() {
  stopRecording()
  if (recordingURL) {
    $('recorded')?.pause()
    URL.revokeObjectURL(recordingURL)
    recordingURL = null
  }
}
window.addEventListener('pagehide', cancelVoice)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopRecording()
    $('recorded')?.pause()
  }
})
const voiceHost =
  'https://memory-app-pronunciation-test.memory-app-voice-test.workers.dev'
const voiceStorageKey = 'memory-app.voice-token:' + voiceHost
const validVoiceToken = key => /^[0-9a-f]{64}$/.test(key)
let voiceEnabled = true,
  voiceToken = readCredential(voiceStorageKey, validVoiceToken),
  nextVoice = 0,
  asking = false
function updateVoiceCredential() {
  const saved = readCredential(voiceStorageKey, validVoiceToken)
  $('voiceKeyStatus').textContent = voiceToken && voiceToken !== saved
    ? '다음 말하기에서 인증 후 저장'
    : saved ? '이 기기에 저장됨' : '저장된 토큰 없음'
  $('voiceForgetToken').disabled = !saved && !voiceToken
}
click('voiceReplaceToken', () => {
  const input = $('voiceManageToken')
  const value = input.value.trim()
  if (!validVoiceToken(value)) return toast('음성 전용 키 64자리를 입력하세요.')
  voiceToken = value
  input.value = ''
  updateVoiceCredential()
})
click('voiceForgetToken', () => {
  if (!forgetCredential(voiceStorageKey)) return
  voiceToken = ''
  $('voiceManageToken').value = ''
  updateVoiceCredential()
  toast('이 기기의 음성 전용 키를 삭제했어요.')
})
function enableVoice() {
  if (!$('voiceCode')) return
  $('voiceCode').hidden = !voiceEnabled || !!voiceToken
  $('voiceCode').value = ''
}
function scoresFor(a, transcript, seconds) {
  const points = (n) => (Number.isFinite(n) ? Math.round(n) : '—')
  const words = (Array.isArray(a?.words) ? a.words : [])
    .map(
      (w) =>
        `<div><strong style="color:${Number.isFinite(w.accuracy) && w.accuracy < 70 ? '#ff9f97' : '#b9dcff'}">${esc(w.word)} ${points(w.accuracy)}</strong> <small>${(w.phonemes || []).map((p) => esc(p.symbol) + ' ' + points(p.accuracy)).join(' · ')}</small></div>`,
    )
    .join('')
  return `<details class="scoreFold"><summary>발음 평가 결과</summary><div class="info">${a ? '발음 정확도 ' + points(a.accuracy) + ' · 유창성 ' + points(a.fluency) : '발음 점수 미제공'}</div>${words}<details class="info"><summary>말하기 속도</summary>약 ${Math.round((transcript.trim().split(/\s+/).length * 60) / seconds)} WPM · 녹음 시간 기준, 쉼 포함</details></details><button id="retrySpeech">기록 없이 다시 답하기</button>`
}
async function assess(blob, ctl, token, grade, expected) {
  const signal = ctl.signal
  $('mic').disabled = true
  voicePhase('processing','인식 중…')
  const note = $('take').querySelector('p')
  note.textContent = '음성 인식과 발음 평가 중…'
  nextVoice = Date.now() + 1000
  const timer = setTimeout(() => {
    if (!signal.aborted) {
      note.textContent = '25초 초과 · 다시 시도하거나 직접 판정하세요.'
      stopRecording()
    }
  }, 25000)
  try {
    const res = await fetch(voiceHost + '/assess', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      credentials: 'omit',
      signal,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'audio/wav',
        'X-Pronunciation-Reference': encodeURIComponent(expected),
      },
      body: blob,
    })
    const data = await res.json().catch(() => null)
    if (signal.aborted) return
    if (res.status === 429)
      nextVoice =
        Date.now() +
        1000 * Math.max(1, Number(res.headers.get('Retry-After')) || 1)
    if (res.status === 401) {
      if (readCredential(voiceStorageKey, validVoiceToken) === token)
        forgetCredential(voiceStorageKey)
      voiceToken = ''
      $('voiceCode').value = ''
      $('voiceCode').hidden = false
      updateVoiceCredential()
    }
    if (
      !res.ok ||
      typeof data?.transcript !== 'string' ||
      !data.transcript.trim()
    ) {
      if($('chunkVoice')){$('chunkVoice').open=true;$('chunkVoice').scrollIntoView({block:'center'})}
      note.textContent =
        (res.status === 401
          ? '음성 전용 키를 확인하세요.'
          : res.status === 429
            ? '음성 사용 한도 또는 요청 간격을 확인하세요.'
            : '인식 실패 (' + res.status + ')') +
        ' · 기록하지 않았어요. 재시도하거나 직접 판정하세요.'
      return
    }
    voiceToken = token
    saveCredential(voiceStorageKey, token, validVoiceToken)
    $('voiceCode').value = ''
    $('voiceCode').hidden = true
    updateVoiceCredential()
    note.textContent = '내 녹음 · 발음 점수는 정답 판정에 반영되지 않아요.'
    $('answer').value = data.transcript
    let html = ''
    try {
      html = scoresFor(
        data.assessment,
        data.transcript,
        (blob.size - 44) / 32000,
      )
    } catch {}
    grade(html)
    if ($('retrySpeech')) click('retrySpeech', quiz)
  } catch {
    if (!signal.aborted)
      note.textContent = '음성 서버 연결 실패 · 재시도하거나 직접 판정하세요.'
  } finally {
    clearTimeout(timer)
  }
}
function askLoop(m,context=true,term='',note=null) {
  const promptSource=context?source(m).en:excerpt(m)
  const history = () =>
    (context ? state.stats[m.id]?.questions || [] : (state.stats[m.id]?.questions || []).filter(h=>h.selection===promptSource))
      .map(
        (h) =>
          '<article><strong>' +
          esc(h.q) +
          '</strong><p style="white-space:pre-wrap">' +
          esc(h.a) +
          '</p></article>',
      )
      .join('') || '<p>아직 질문이 없어요.</p>'
  sheet(
    'AI 질문 · 이력',
    `<div style="overflow-wrap:anywhere"><p>${esc(promptSource)}</p><mark>${esc(term||excerpt(m))}</mark><textarea id="askText" maxlength="500" rows="3" placeholder="여기서 어떤 소리가 줄어들어?"></textarea><p class="info" id="askStatus">문장·선택 범위·질문을 메모리앱 서버를 통해 OpenAI에 전송해요. 최근 20건은 기기와 백업에 남아요.</p><button class="blue" id="sendQuestion">유료 질문 보내기</button><div id="askHistory">${history()}</div></div>`,
  )
  if(term)$('askText').value='“'+term+'”의 사전적 뜻과 이 문맥의 의미, 쓰임을 간단히 정리해 줘.'
  click('sendQuestion', async () => {
    const input = $('askText'),
      button = $('sendQuestion'),
      status = $('askStatus'),
      list = $('askHistory'),
      question = input.value.trim()
    if (asking) return toast('이전 질문에 답변 중이에요.')
    if (!question) return input.focus()
    asking = button.disabled = input.disabled = true
    status.textContent = '답변 요청 중… 닫아도 요청은 계속돼요.'
    const ctl = new AbortController(),
      timer = setTimeout(() => ctl.abort(), 40000)
    try {
      const res = await fetch('https://lively-wave-a149.tsta32.workers.dev/', {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        signal: ctl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 550,
          messages: [
            {
              role: 'system',
              content:
                '영어 듣기 튜터로 한국어로 간결하게 답해. 실제 음원은 제공되지 않으니 발음은 예상으로 설명해.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                sentence: promptSource,
                selection: term||excerpt(m),
                question,
              }),
            },
          ],
        }),
      })
      const data = await res.json()
      const a = data.content?.[0]?.text ?? data.choices?.[0]?.message?.content
      if (!res.ok || typeof a !== 'string' || !a.trim()) throw Error()
      const s = (state.stats[m.id] ??= { wrong: 0, total: 0 })
      s.questions = [{ q: question, a, ...(!context?{selection:promptSource}:{}) }, ...(s.questions || [])].slice(0, 20)
      if(note){
        const copy=document.createElement('button')
        copy.textContent='분석을 표현장 메모에 추가'
        copy.onclick=async()=>{
          if(note.memo.length+a.length+2>4000)return toast('메모 길이 제한을 초과해요.')
          note.memo=(note.memo+'\n'+a).trim()
          await save();copy.disabled=true;toast('분석을 저장했어요.')
          if(page===1)notebook()
        }
        list.before(copy)
      }
      list.innerHTML = history()
      input.value = ''
      status.textContent = '답변 도착 · 새 질문도 전송 시 과금돼요.'
      await save()
    } catch {
      status.textContent =
        '요청 또는 저장 실패 · 이미 전송된 요청은 과금될 수 있어요.'
    } finally {
      clearTimeout(timer)
      asking = button.disabled = input.disabled = false
    }
  })
}

async function record(grade, expected) {
  const online = voiceEnabled
  const token = online ? voiceToken || $('voiceCode').value.trim() : ''
  if (online && !/^[0-9a-f]{64}$/.test(token)) {
    $('voiceCode').hidden = false
    if($('chunkVoice'))$('chunkVoice').open=true
    $('voiceCode').focus()
    return toast('메모리앱 음성 전용 키 64자리를 입력하세요.')
  }
  if (online && Date.now() < nextVoice)
    return toast(
      Math.ceil((nextVoice - Date.now()) / 1000) + '초 후 다시 시도하세요.',
    )
  stopSample()
  cancelVoice()
  $('voiceOptions').disabled = true
  $('take').innerHTML = ''
  const ctl = (recordingController = new AbortController())
  const live = () => !ctl.signal.aborted
  $('mic').disabled = $('grade').disabled = $('listen').disabled = true
  $('discard').hidden = false
  voicePhase('waiting','마이크 준비 중')
  let stop,
    finishing = false
  async function finish() {
    if (!live() || finishing || !stop) return
    finishing = true
    voicePhase('processing','녹음 처리 중…')
    try {
      const blob = await stop()
      if (!live()) return
      recordingURL = URL.createObjectURL(blob)
      $('take').innerHTML =
        '<audio id="recorded" controls></audio><p class="info">내 녹음 · 정답 확인 후 직접 판정하세요.</p>'
      $('recorded').src = recordingURL
      $('recorded').onplay = stopSample
      clearTimeout(recordingTimer)
      if (online) await assess(blob, ctl, token, grade, expected)
    } catch {
      if (live()) toast('녹음이 너무 짧아요. 다시 말해주세요.')
    } finally {
      if (live()) stopRecording()
    }
  }
  try {
    stop = await recordSpeech(ctl.signal, finish)
    if (!live()) return
    $('mic').disabled = false
    voicePhase('recording','')
    $('mic').onclick = finish
    recordingTimer = setTimeout(finish, 20000)
  } catch {
    if (live()) {
      stopRecording()
      toast('마이크 권한을 확인해 주세요.')
    }
  }
}

function dueLabel(s) {
  if (!s?.dueAt) return '미학습'
  return (
    (s.stage || 0) +
    '단계 · ' +
    (s.dueAt <= Date.now()
      ? '복습 가능'
      : new Date(s.dueAt).toLocaleString('ko-KR', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }))
  )
}
function recordAnswer(m, ok, time, details = {}) {
  const s = (state.stats[m.id] ??= { wrong: 0, total: 0 })
  if(!s.lastWrong)s.lastWrong=s.history?.find(h=>!h.ok)
  if(!s.total)s.firstOK=ok
  s.total++
  if (!ok) {
    s.wrong++
    s.wrongExcluded=false
    s.stage = 0
    s.dueAt = time + 900000
  } else if (!s.dueAt || s.dueAt <= time) {
    s.stage = Math.min(9, (s.stage || 0) + 1)
    s.dueAt = time + intervals[s.stage - 1] * 86400000
  }
  if(!ok&&!details.reasons?.length)details={...details,reasons:[5]}
  s.history = [{ time, ok, ...details }, ...(s.history || [])].slice(0, 20)
  if(!ok)s.lastWrong={...s.history[0]}
  return save()
}
// Stable line IDs also cover previously saved packs without a blank field.
const lessonBlanks = {
  demo0: ['move the meeting', 'Friday morning'],
  demo1: ['send you', 'revised schedule', 'this afternoon'],
  demo2: ['booked', 'conference room'],
  demo3: ['leave', 'visitor pass', 'front desk'],
  demo4: ['shipment', 'arrive', 'end of the week'],
  demo5: ['mind checking', 'invoice'],
  demo6: ['last train', 'twenty minutes'],
  demo7: ['still waiting for', 'test results'],
  demo8: ['walk me through', 'new procedure'],
  demo9: ['go over', 'changes', 'before we start'],
  hd0: [
    'Had it not been for',
    'discrepancies',
    'pick up on',
    'final round of testing',
    "would've gone ahead with",
    'shipment',
    'giving it a second thought',
  ],
  hd1: [
    'what made him think',
    'get away with',
    'backing out',
    'at the last minute',
    'gone out of our way',
    'accommodate his schedule',
  ],
  hd2: [
    'As long as',
    'Legal',
    'gets back to us',
    'comments',
    'by Friday',
    'meet the printing deadline',
    'sign off on',
    'final draft',
    'until next week',
  ],
  hd3: [
    'drive me all the way home',
    'just wondering if',
    'drop me off',
    'station',
    'headed that way',
  ],
  hd4: [
    'be careful about',
    'attributing',
    'drop in overshoot',
    'change in gate resistance',
    'moved the probe',
    'between the two runs',
  ],
  hd5: [
    'By the time',
    'found out',
    'pushed back',
    'move-in date',
    'a couple of weeks',
    'given my landlord notice',
    'moving out',
  ],
  hd6: [
    'traveling beyond',
    'get off',
    'Central',
    'rather than',
    'stay on',
    'catch the shuttle bus',
    'east exit',
  ],
  hd7: [
    "wasn't until",
    'sent you the money',
    'dinner',
    'realized',
    'taken my share off',
    'total',
    'paid separately',
  ],
  hd8: [
    "won't need to",
    'submit another request',
    'unless',
    'never received',
    'confirmation email',
    'even if',
    'refund',
    "hasn't shown up",
    'account',
  ],
  hd9: [
    "As much as I'd love to",
    'come along',
    'wait and see',
    'shifts',
    'next week',
    'say yes',
    'end up',
    'cancel on you',
  ],
}
function blankRanges(line, phrases) {
  if (!Array.isArray(phrases) || !phrases.length) return null
  const words = tokens(line).map(norm),
    ranges = []
  let cursor = 0,
    hidden = 0
  for (const phrase of phrases) {
    if (typeof phrase !== 'string' || !phrase.trim()) return null
    const parts = phrase.trim().split(/\s+/).map(norm)
    if (parts.some((w) => !w)) return null
    const start = words.findIndex(
      (_, i) => i >= cursor && parts.every((w, j) => words[i + j] === w),
    )
    if (start < 0) return null
    cursor = start + parts.length
    hidden += parts.length
    ranges.push({ start, end: cursor - 1 })
  }
  return hidden < words.length ? ranges : null
}
function phraseCards() {
  return [...state.packs, ...demos]
    .flatMap((p) =>
      p.lines.flatMap((line) => {
        const ranges = blankRanges(
          line,
          line.blanks ||
            lessonBlanks[line.id] ||
            (line.blank ? [line.blank] : null),
        )
        if (!ranges) return []
        const id =
          'phrase:' +
          line.id +
          ':' +
          ranges.map((r) => r.start + ':' + r.end).join(':')
        return [{ id, pid: p.id, lid: line.id, line, ranges, ...ranges[0] }]
      }),
    )
    .sort((a, b) => Number(!!b.line.ready) - Number(!!a.line.ready))
}
function clozePrompt(line, ranges) {
  const words = tokens(line),
    html = []
  let cursor = 0,
    n = 0
  for (const { start, end } of ranges) {
    html.push(...words.slice(cursor, start).map(esc))
    for (let j = start; j <= end; j++) {
      const word = words[j].replace(/[.,!?;:]+$/, '')
      const size = Math.min(26, Math.max(2, word.length))
      html.push(
        `<input class="part" style="width:${size + 1.4}ch" placeholder="${'─'.repeat(size)}" aria-label="빈칸 ${++n}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="${j === ranges.at(-1).end ? 'done' : 'next'}">${esc(words[j].slice(word.length))}`,
      )
    }
    cursor = end + 1
  }
  return html.concat(words.slice(cursor).map(esc)).join(' ')
}
function setupWordFields(fields, complete) {
  fields.forEach((input, i) => {
    const move = () => fields[i + 1]?.focus()
    input.oninput = (e) => {
      if (e.isComposing) return
      const parts = input.value.trim().split(/\s+/)
      if (parts.length > 1 || /\s$/.test(input.value)) {
        let j = i
        for (const word of parts) {
          if (j === fields.length) break
          fields[j++].value = word
        }
        if (complete && j >= fields.length && fields.every(f=>f.value.trim())) complete()
        else fields[Math.min(j, fields.length - 1)].focus()
      }
    }
    input.onkeydown = (e) => {
      if (e.isComposing) return
      if (e.key === 'Backspace' && !input.value && i) {
        e.preventDefault()
        fields[i - 1].focus()
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (fields[i + 1]) move()
        else if (complete && (e.key==='Enter'||fields.every(f=>f.value.trim()))) complete()
        else if (!complete && e.key === 'Enter') $('grade').click()
      }
    }
  })
}
// A virtual card uses a range identity until it is checked. Checked ranges
// retain their existing UUID and audio variant (including older backups).
function chunkKey(m) {
  return 'chunk:' + m.lid + ':' + m.start + ':' + m.end
}
function adoptChunkProgress(m) {
  const key = chunkKey(m)
  if (state.stats[key]) {
    state.stats[m.id] = state.stats[key]
    delete state.stats[key]
  }
  if (state.stars.includes(key))
    state.stars = [...new Set(state.stars.map(id => id === key ? m.id : id))]
}
function chunkCards() {
  return library().flatMap(p => p.lines.flatMap(line => {
    if (!line.ready) return []
    let start = 0
    return (chunksFor(line) || []).map(([en]) => {
      const lo = start
      start += tokens({en}).length
      const m = { pid:p.id, lid:line.id, full:false, start:lo, end:start-1 }
      return checkedPart(line,lo,start-1) ||
        { ...m, id:chunkKey(m), variant:!!variantFor(line.id) }
    })
  }))
}
async function prepareChunk(m) {
  if (Number.isFinite(m.a) && Number.isFinite(m.b)) return
  const line = source(m)
  const clip = await clipFor(line,!m.variant)
  if (!clip?.pcm?.length) throw Error('음원 없음')
  const timing = clip.t ? clip : estimate(line,clip)
  const len = clip.pcm.length / hz
  const a = timing.t?.[m.start]
  const b = timing.ends?.[m.end] ?? timing.t?.[m.end+1] ?? len
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b <= a || b > len)
    throw Error('구간 시점 없음')
  m.a = a
  m.b = b
}
// Direct-reading exercise: a sentence retains all its meaning units on screen.
let chunkQuizTranslation = false
function chunkGroups() {
  const groups = new Map()
  for (const part of chunkCards()) {
    if (!groups.has(part.lid)) groups.set(part.lid,{ parts:[] })
    groups.get(part.lid).parts.push(part)
  }
  return [...groups.values()]
}
function chunkAttempt(m) {
  const time = Date.now(), initialId = m.id
  const baseline = state.stats[initialId] ? structuredClone(state.stats[initialId]) : null
  const existing = state.marks.includes(m)
  let added = false, savedVerdict
  return async (ok, details = {}) => {
    const verdictKey=JSON.stringify([ok,details.heard,details.understanding])
    if (savedVerdict === verdictKey) return
    savedVerdict = undefined
    if (!ok && !existing && !added) {
      m.id = uid()
      adoptChunkProgress(m)
      state.marks.push(m)
      added = true
    }
    if (ok && added) {
      state.marks = state.marks.filter(x => x !== m)
      const old = m.id
      m.id = initialId
      state.stars = [...new Set(state.stars.map(id => id === old ? initialId : id))]
      if (state.stats[old]) state.stats[initialId] = state.stats[old]
      delete state.stats[old]
      added = false
    }
    const questions = state.stats[m.id]?.questions
    if (baseline || questions)
      state.stats[m.id] = { ...(baseline || {wrong:0,total:0}), ...(questions ? {questions} : {}) }
    else delete state.stats[m.id]
    await recordAnswer(m,ok,time,details)
    savedVerdict = verdictKey
  }
}
function renderChunkQuiz(group, count, due, fav) {
  const line = source(group.parts[0])
  const paper = $('paper')
  const session=studySession
  const singleReview=!!session?.review
  const singleUnit=singleReview||!!session?.byChunk
  const whole = {id:'whole:'+line.id, line}
  paper.innerHTML = `
  <div class="row"><button class="blue" id="listen">${singleUnit?'▶ 구절 듣기':'▶ 문장 듣기'}</button><select id="studySpeed" aria-label="시험 배속">${[.5,.625,.75,.875,1,1.25].map(x=>'<option '+(x===studySpeed?'selected':'')+' value="'+x+'">'+x+'×</option>').join('')}</select><span>${q+1} / ${count}</span></div>
  <div class="row chunkQuizTop"><button id="chunkQuizKo" aria-pressed="${chunkQuizTranslation}">해석 표시</button>${singleReview?'<button id="studyRamp" aria-pressed="false">자동 배속</button>':''}
  <span id="chunkProgress" role="status">0 / ${group.parts.length}줄 채점</span></div>
  <div id="chunkRows"></div>
  <details id="chunkVoice" class="info"><summary>녹음 · 음성 키</summary>
  <p id="chunkVoiceTarget"></p><button id="mic">말하기</button><button id="discard" hidden>취소</button>
  <fieldset id="voiceOptions" class="info" style="border:none;padding:0;min-width:0"><input hidden type="password" autocomplete="off" id="voiceCode" placeholder="메모리앱 음성 전용 키"></fieldset>
  <textarea id="answer" hidden></textarea><button id="grade" hidden>채점</button><div id="take"></div></details>
  <button class="blue" id="nextChunkSentence" disabled>다음 문장</button>`
  if(session)$('nextChunkSentence').textContent=q+1===count?'완료':singleUnit?'다음 구절':'다음 문장'
  const rows = group.parts.map((m,i) => {
    const expected = excerpt(m)
    const words = tokens({en:expected})
    const box = document.createElement('section')
    box.className = 'chunkQuizRow'
    box.dataset.chunkRow = String(i)
    box.innerHTML = `
      <div class="chunkQuizActions">
        <button data-row-listen aria-label="${i+1}번째 줄 듣기" disabled>▶ 줄 듣기</button>
        <button data-row-mic aria-label="${i+1}번째 줄 말하기" disabled>말하기</button>
      </div>
      <div class="english chunkQuizWords">${clozePrompt({en:expected},[{start:0,end:words.length-1}])}</div>
      <p class="chunkQuizMeaning" hidden>${esc(reviewMeaning(m))}</p>
      <div class="chunkQuizFoot"><span data-row-status class="info">구간 준비 중…</span><button class="blue" data-row-submit disabled>제출</button></div>
      <div data-row-result hidden></div>`
    $('chunkRows').append(box)
    return {m,i,expected,words,box,fields:[...box.querySelectorAll('.part')],ready:false,unavailable:false,graded:false,attempt:null,busy:false}
  })
  const live = () => $('paper') === paper && page === 2
  let active = rows[0]
  function button(row,selector) { return row.box.querySelector(selector) }
  function status(row,value) { button(row,'[data-row-status]').textContent = value }
  function showMeaning() {
    on('chunkQuizKo',chunkQuizTranslation)
    $('chunkQuizKo').setAttribute('aria-pressed',String(chunkQuizTranslation))
    for (const row of rows) button(row,'.chunkQuizMeaning').hidden = !chunkQuizTranslation || !!row.awaitUnderstanding
  }
  function progress() {
    const done = rows.filter(r=>r.graded).length
    $('chunkProgress').textContent = done+' / '+rows.length+'줄 채점'
    $('nextChunkSentence').disabled = !rows.every(r=>r.graded || r.unavailable)
  }
  function setActive(row) {
    if(active===row&&recordingController)return
    if (active && active !== row) {
      cancelVoice()
      $('take').innerHTML = ''
      $('answer').value = ''
    }
    active = row
    for (const r of rows) r.box.classList.toggle('activeChunkQuiz',r===row)
    $('chunkVoiceTarget').textContent = (row.i+1)+'번째 줄 말하기'
    $('mic').disabled = !!row.attempt || !row.ready
  }
  function nextOpen(row) {
    return rows.slice(row.i+1).find(r=>r.ready&&!r.graded&&!r.attempt) ||
      rows.find(r=>r.ready&&!r.graded&&!r.attempt)
  }
  function requestUnderstanding(row){
    if(row.busy)return
    row.awaitUnderstanding=true
    const panel=button(row,'[data-understanding]')
    panel.hidden=false
    button(row,'[data-reasons]').hidden=true
    status(row,'받아쓰기 정답 · 이해도 선택')
    showMeaning()
    panel.scrollIntoView({block:'nearest'})
  }
  async function verdict(row,ok,details={heard:false}) {
    if (row.busy || !row.attempt) return
    const first=!row.graded
    row.busy = true
    const result = button(row,'[data-row-result]')
    for (const b of result.querySelectorAll('button')) b.disabled = true
    try {
      await row.attempt(ok,details)
      if (!live()) return
      row.awaitUnderstanding=false
      button(row,'[data-understanding]').hidden=true
      button(row,'[data-reasons]').hidden=false
      showMeaning()
      row.graded = true
      row.box.dataset.verdict = ok?'correct':'wrong'
      status(row,attemptLabel(state.stats[row.m.id]?.history?.[0]))
      result.querySelector('[data-row-manual="true"]').hidden = details.heard===true
      result.querySelector('[data-row-manual="false"]').hidden = details.heard!==true
      result.querySelector('[data-understand-again]').hidden=details.heard!==true
      reasonsFor(row.m,result.querySelector('[data-reasons]'),()=>advanceAfterReasons(row),!ok)
      progress()
      if(first&&active===row){
        const next=nextOpen(row)
        if(next){
          setActive(next)
          if(ok){
            if(!row.voiceAnswer)next.fields[0]?.focus({preventScroll:true})
            next.box.scrollIntoView({block:'center'})
          }else row.box.scrollIntoView({block:'start'})
        }else if(!$('nextChunkSentence').disabled){
          $('mic').disabled=true
          if(ok)$('nextChunkSentence').scrollIntoView({block:'center'})
        }
      }
    } catch {
      if (live()) status(row,'저장 실패 · 직접 판정으로 다시 저장하세요.')
    } finally {
      row.busy = false
      if (live()) for (const b of result.querySelectorAll('button')) b.disabled = false
    }
  }
  function advanceAfterReasons(row){
    if(!live()||row.busy||recordingController)return
    if(!$('nextChunkSentence').disabled)return $('nextChunkSentence').click()
    const next=nextOpen(row)
    if(next){setActive(next);next.box.scrollIntoView({block:'center'})}
  }
  function submit(row, transcript, scores='') {
    if (!row.ready || row.attempt || row.graded) return
    if(singleUnit){if(auto)setStudyRamp(false);else stopSample()}
    const values = row.fields.map(f=>f.value.trim())
    const voiceAnswer = typeof transcript === 'string'
    row.voiceAnswer=voiceAnswer
    if (!voiceAnswer && recordingController) cancelVoice()
    const answer = voiceAnswer ? transcript.trim() : values.map(v=>v||'—').join(' ')
    const hasAnswer = voiceAnswer ? !!norm(answer) : values.some(Boolean)
    const manualRecording = !hasAnswer && row===active && !!recordingURL
    const matches = row.words.map((word,i)=>norm(word) === norm(values[i]))
    const pass = voiceAnswer ? !!norm(answer) && norm(answer)===norm(row.expected) : matches.every(Boolean)
    row.attempt = chunkAttempt(row.m)
    button(row,'[data-row-submit]').hidden = true
    button(row,'[data-row-mic]').disabled = true
    row.fields.forEach((f,i) => {
      const word = document.createElement('strong')
      word.textContent = row.words[i].replace(/[.,!?;:]+$/,'')
      word.className = (voiceAnswer ? pass : matches[i]) ? 'chunkWordRight':'chunkWordWrong'
      f.replaceWith(word)
    })
    const result = button(row,'[data-row-result]')
    result.hidden = false
    result.innerHTML = `
      ${!pass && !manualRecording ? '<p class="chunkYourAnswer">내 답변 · '+esc(hasAnswer?answer:'미입력')+'</p>':''}
      <div data-understanding hidden class="understandingPanel"><b>듣는 순간 의미까지 이해했나요?</b><small>방금 들었을 때를 기준으로 선택하세요.</small>
      <button class="good" data-understand="instant">바로 이해했음</button><button data-understand="slow">뒤늦게 이해했음</button><button class="bad" data-understand="missed">이해하지 못했음</button></div>
      <div class="correction"><button class="good" data-row-manual="true">정답으로 정정</button>
      <button class="bad" data-row-manual="false">받아쓰기 오답으로 정정</button><button data-understand-again hidden>이해도 다시 선택</button></div>
      <div class="chunkQuizActions"><button data-terms>단어·구문 정리</button><button data-row-ask>AI 질문</button></div>
      <div data-reasons></div>
      ${singleUnit?'<details><summary>전체 문맥</summary><p>'+esc(line.en)+'</p></details>':''}
      ${scores.replace(/<button id="retrySpeech">[^<]*<\/button>/,'')}`
    button(row,'[data-row-manual="true"]').onclick = () => requestUnderstanding(row)
    button(row,'[data-understand-again]').onclick=()=>requestUnderstanding(row)
    for(const b of result.querySelectorAll('[data-understand]'))b.onclick=()=>{
      const understanding=b.dataset.understand
      verdict(row,understanding==='instant',{heard:true,understanding,...(understanding==='slow'?{reasons:[3]}:{})})
    }
    button(row,'[data-row-manual="false"]').onclick = () => verdict(row,false)
    const context=()=>singleUnit||rows.every(r=>r.graded)
    button(row,'[data-terms]').onclick=()=>editNote(row.m,null,context())
    button(row,'[data-row-ask]').onclick = () => askLoop(row.m,context())
    if (!manualRecording) {if(pass)requestUnderstanding(row);else verdict(row,false)}
    else {
      button(row,'[data-terms]').disabled=true
      button(row,'[data-row-ask]').disabled=true
      status(row,'녹음을 확인하고 직접 판정하세요.')
    }
  }
  click('chunkQuizKo',()=>{chunkQuizTranslation=!chunkQuizTranslation; showMeaning()})
  let step=0,auto=false
  function showStudyRamp(){
    if(!$('studyRamp'))return
    on('studyRamp',auto)
    $('studyRamp').setAttribute('aria-pressed',String(auto))
  }
  function setStudyRamp(enabled){
    stopSample()
    auto=enabled
    step=0
    studySpeed=auto?autoRates[0]:1
    $('studySpeed').value=String(studySpeed)
    sample.playbackRate=studySpeed
    showStudyRamp()
  }
  if(singleReview)click('studyRamp',()=>setStudyRamp(!auto))
  $('studySpeed').onchange=()=>{
    auto=false
    studySpeed=Number($('studySpeed').value)
    sample.playbackRate=studySpeed
    showStudyRamp()
  }
  function replay(){
    if(!live()||!rows[0].ready)return
    const wasPlaying=sampleId===rows[0].m.id
    listen(rows[0].m,$('listen'))
    if(!auto||wasPlaying)return
    const token=serial
    sample.addEventListener('ended',()=>{
      if(!auto||!live()||token+1!==serial||rows[0].graded||step>=autoRates.length-1)return
      studySpeed=autoRates[++step]
      $('studySpeed').value=String(studySpeed)
      replay()
    },{once:true})
  }
  click('listen',e=>{ $('recorded')?.pause(); if(singleUnit)replay();else listen(whole,e.target,true) })
  enableVoice()
  click('discard',stopRecording)
  startMic = () => {
    const row=active
    if (!row?.ready || row.attempt || row.graded) return
    record(scores=>submit(row,$('answer').value,scores),row.expected)
  }
  click('mic',startMic)
  click('nextChunkSentence',()=>{
    if (!rows.every(r=>r.graded||r.unavailable)) return
    if(session){session.index++;return showStudy()}
    if (filterMode==='all' || (filterMode==='stars' && group.parts.some(fav)) ||
        (filterMode==='due' && group.parts.some(due))) q++
    quiz()
    window.scrollTo(0,0)
  })
  for (const row of rows) {
    const m=row.m
    const listenButton=button(row,'[data-row-listen]')
    if(singleUnit)listenButton.hidden=true
    const micButton=button(row,'[data-row-mic]')
    const submitButton=button(row,'[data-row-submit]')
    row.fields.forEach(f => {
      f.disabled=true
      f.addEventListener('focus',()=>setActive(row))
    })
    setupWordFields(row.fields,()=>submit(row))
    listenButton.onclick = () => {
      if (recordingController) cancelVoice()
      setActive(row)
      listen(m,listenButton)
    }
    micButton.onclick = () => {
      if(recordingController&&active===row)return $('mic').click()
      setActive(row)
      $('chunkVoice').open=!voiceEnabled||!voiceToken
      startMic()
    }
    submitButton.onclick=()=>submit(row)
    prepareChunk(m).then(()=>{
      if (!live()) return
      row.ready=true
      row.fields.forEach(f=>f.disabled=false)
      if (active===row) $('mic').disabled=false
      listenButton.disabled=micButton.disabled=submitButton.disabled=false
      if(active?.graded&&!row.graded)setActive(row)
      const previous=state.stats[m.id]
      status(row,'오답 '+(previous?.wrong||0)+'회 · '+dueLabel(previous))
    }).catch(()=>{
      if (!live()) return
      row.unavailable=true
      status(row,'구간 음원을 열 수 없어요.')
      progress()
    })
  }
  setActive(rows[0])
  showMeaning()
}

function quizMark(m) {
  return m.start >= 0 && (full ? m.full === true : checkedQuiz ? m.full === false : m.full == null)
}
function quiz() {
  cancelVoice()
  stopSample()
  $('gap').textContent = !full && checkedQuiz ? '일반 구간시험으로 전환' : '구간 시험'
  on('gap', !full && !checkedQuiz)
  on('full', full)
  const cloze = full && phraseMode
  const dictation = full && !phraseMode
  const chunks = dictation && !fullReviewQuiz
  const all = cloze
    ? phraseCards()
    : chunks ? chunkGroups() : state.marks.filter(quizMark)
  const due = (m) => (state.stats[m.id]?.dueAt || 0) <= Date.now()
  const fav = (m) => state.stars.includes(m.id)
  const dueItem = m => chunks ? m.parts.some(due) : due(m)
  const favItem = m => chunks ? m.parts.some(fav) : fav(m)
  const pool = all.filter(
    filterMode === 'due' ? dueItem : filterMode === 'stars' ? favItem : () => true,
  )
  $('question').innerHTML =
    (!full && checkedQuiz ? '<p>체크한 줄 시험</p>' : '') +
    (fullReviewQuiz ? '<p>체크한 문장 시험</p>' : '') +
    (full
      ? '<div class="filters"><button id="phrase">핵심 내용 빈칸</button><button id="dictate">직독직해</button></div><p class="info">' +
        (cloze
          ? '한 칸에 한 단어 · 띄어쓰기로 다음 칸 이동' +
            (needsBlanks().length
              ? ' 기존 문장 ' +
                needsBlanks().length +
                '개는 관리 → 기존 문장 빈칸용 복사로 지정할 수 있어요.'
              : '')
          : chunks ? '문장 전체를 줄별로 완성 · 마지막 칸에서 엔터/스페이스 또는 제출 · 오답은 자동 복습' : '체크한 문장 · 문장 전체를 입력하세요.') +
        '</p>'
      : '') +
    '<div class="filters">' +
    ['전체 ' + all.length, '지금 복습 ' + all.filter(dueItem).length]
      .map(
        (label, i) =>
          '<button data-mode="' +
          ['all', 'due'][i] +
          '">' +
          label +
          '</button>',
      )
      .join('') +
    '</div><div id="paper"></div>'
  if (full) {
    on('phrase', cloze)
    on('dictate', chunks)
    for (const id of ['phrase', 'dictate'])
      click(id, () => {
        phraseMode = id === 'phrase'
        fullReviewQuiz = false
        filterMode = 'all'
        q = 0
        quiz()
      })
  }
  for (const b of $('question').querySelectorAll('[data-mode]')) {
    b.classList.toggle('on', b.dataset.mode === filterMode)
    b.onclick = () => {
      filterMode = b.dataset.mode
      q = 0
      quiz()
    }
  }
  if (!pool.length) {
    $('paper').innerHTML =
      '<p>' +
      (!all.length
        ? full
          ? chunks ? '직독직해와 음원이 준비된 문장이 없어요.' : '체크한 문장이 없어요.'
          : '단어를 지정한 구간이 없어요.'
        : filterMode === 'due'
          ? '지금 복습할 항목을 모두 마쳤어요.'
          : '출제할 항목이 없어요.') +
      '</p>'
    return
  }
  q %= pool.length
  if (chunks) return renderChunkQuiz(pool[q],pool.length,due,fav)
  const m = pool[q],
    line = source(m),
    s = state.stats[m.id],
    answers = cloze
      ? m.ranges.flatMap((r) =>
          tokens(line)
            .slice(r.start, r.end + 1)
            .map((w) => w.replace(/[.,!?;:]+$/, '')),
        )
      : [],
    expected = cloze ? answers.join(' ') : excerpt(m)
  const prompt = cloze
    ? clozePrompt(line, m.ranges)
    : dictation
      ? '문장 전체를 받아쓰세요.'
      : tokens(line).map((word,j) => {
          if (j < m.start || j > m.end) return esc(word)
          const body = word.replace(/[.,!?;:]+$/, '')
          return '<span class="silhouette" aria-label="빈칸 ' + body.length + '자">' +
            '─'.repeat(body.length) + '</span>' + esc(word.slice(body.length))
        }).join(' ')
  $('paper').innerHTML = `
 <div class="row"><button class="blue" id="listen">▶ 문장 듣기</button><span>${q + 1} / ${pool.length}</span></div>
 <details class="info"><summary>오답 ${s?.wrong || 0}회 · ${dueLabel(s)}</summary>총 ${s?.total || 0}회 · 최근 20회 표시
 ${(s?.history || []).map((h) => '<div>' + new Date(h.time).toLocaleString('ko-KR') + ' · ' + (h.ok ? '정답' : '오답') + '</div>').join('')}</details>
 <div class="english">${prompt}</div>
 <div id="entry"><textarea id="answer" rows="2" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="${dictation ? '문장 전체' : '빈칸에 들어갈 표현'} 입력"></textarea>
 <div class="row"><button id="mic">말하기</button><button class="blue" id="grade">${cloze ? '제출' : '정답 확인'}</button></div><button id="discard" hidden>취소</button><fieldset id="voiceOptions" class="info" style="border:none;padding:0;min-width:0"><input hidden type="password" autocomplete="off" id="voiceCode" placeholder="메모리앱 음성 전용 키"></fieldset></div><div id="take"></div>
 <div id="result"></div>`
  const fields = Array.from($('paper').querySelectorAll('.part'))
  if (cloze) {
    $('answer').hidden = true
    setupWordFields(fields)
  }
  if (cloze && !line.ready) {
    $('listen').hidden = true
    $('listen').insertAdjacentHTML(
      'afterend',
      '<span class="info">음원 생성 전 · 글로 풀기</span>',
    )
  }
  startMic = () => record(grade, expected)
  click('mic', startMic)
  enableVoice()
  click('discard', stopRecording)
  click('listen', (e) => {
    $('recorded')?.pause()
    listen(m,e.target,true)
  })
  $('answer').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      $('grade').click()
    }
  }
  click('grade', () => grade())
  function grade(scores = '') {
    if ($('entry').hidden) return
    const typed = cloze && !$('answer').value
    const values = fields.map((f) => f.value.trim())
    const answer = typed
      ? values.some(Boolean)
        ? values.map((v) => v || '—').join(' ')
        : ''
      : $('answer').value.trim()
    const matches = answers.map((word, i) => norm(word) === norm(values[i]))
    const pass = typed
      ? matches.every(Boolean)
      : !!norm(answer) && norm(answer) === norm(expected)
    if (cloze) {
      fields.forEach((f, i) => {
        const key = document.createElement('strong')
        key.textContent = answers[i]
        key.style.color = !typed || matches[i] ? '#9decab' : '#ffaaa6'
        f.replaceWith(key)
      })
    }
    const solution = cloze ? esc(excerpt(m)) : esc(expected)
    $('entry').hidden = true
    $('result').innerHTML = `
 <h2>${typed ? matches.filter(Boolean).length + ' / ' + answers.length + ' · ' : ''}${pass ? '정답' : answer ? '답변 불일치' : '수동 판정'}</h2>
 <div class="info">내 답변</div><div class="english">${esc(answer || (recordingURL ? '내 녹음 듣기' : '미입력'))}</div>
 <div class="info">정답</div><div class="english solution">${solution}</div>
 <p>${esc(line.ko)}</p>${scores}
 <button class="blue" id="accept" ${!answer ? 'hidden' : ''}>${pass ? '정답' : '오답'}으로 기록하고 다음</button>
 <div class="info">직접 판정</div><div class="row"><button class="good" id="good">정답</button><button class="bad" id="bad">오답</button></div>`
    $('result').insertAdjacentHTML(
      'beforeend',
      '<button id="askLoop" style="margin-top:12px">AI 질문 · 이력</button>',
    )
    click('askLoop', () => askLoop(m))
    let recorded = false
    function commit(ok) {
      if (recorded) return
      recorded = true
      recordAnswer(m, ok, Date.now())
      if (filterMode !== 'due' && (filterMode !== 'stars' || fav(m))) q++
      quiz()
      window.scrollTo(0, 0)
    }
    click('accept', () => commit(pass))
    click('good', () => commit(true))
    click('bad', () => commit(false))
  }
}
click('gap', () => {
  checkedQuiz = false
  fullReviewQuiz = false
  full = false
  filterMode = 'all'
  q = 0
  quiz()
})
click('full', () => {
  checkedQuiz = false
  fullReviewQuiz = false
  full = true
  phraseMode = true
  filterMode = 'all'
  q = 0
  quiz()
})
function go(n,mode) {
  if (!ready||readingBusy) return
  if(n!==2||mode!=='study')studySession=null
  if (page === 0) {
    remember()
    pause()
    reset()
  }
  stopSample()
  cancelVoice()
  if (page === 1) stopReview()
  page = n
  tabs.forEach((s, i) => {
    $(s).hidden = i !== n
    nav.querySelector('[data-page="'+i+'"]').classList.toggle('active', n === i)
  })
  if (!n) {
      renderLines()
    if (pack.lines.filter((x) => x.ready).length !== rows.length ||
        rows.some(r => r.variant !== !!variantFor(r.id)))
      loadPack(pack.id)
  }
  if (n === 1) {
    reviewType = state.marks.some(m => m.full === false) ? 3 :
      state.marks.some(m => !m.full) ? 0 : state.marks.length ? 1 : 3
    reviewHome()
  }
  if(n===2){
    if(mode==='study')showStudy()
    else if(mode==='extra'){studySession=null;examPanel('extra');quiz()}
    else studyHome()
  }
  if (n === 3) {updateManage();updateReadingManage();updateVoiceCredential()}
  window.scrollTo(0, 0)
}
nav.innerHTML = [0,2,1,3].map(i=>'<button data-page="'+i+'">'+icon(tabs[i])+['연습','복습','시험','관리'][i]+'</button>').join('')
Array.from(nav.children).forEach(b=>b.onclick=()=>go(Number(b.dataset.page)))
nav.children[0].className = 'active'
for (const id of ['gear', 'prev', 'next', 'repeat', 'play'])
  $(id).innerHTML = icon(id)

