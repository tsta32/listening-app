'use strict'
let busy = false,
  cancel = false
const day = () => new Date().toLocaleDateString('sv-SE')
const statusMsg = (s) => ($('status').textContent = s)
const allLines = () => [...demos, ...state.packs].flatMap((p) => p.lines)
let selectedLine = null
const conversionStorageKey = 'loop.azure.conversionQueue.v1'
function readConversionQueue() {
  try {
    const value = JSON.parse(localStorage.getItem(conversionStorageKey) || '[]')
    return Array.isArray(value) ? value.filter(id => typeof id === 'string' && id.length <= 200) : []
  } catch { return [] }
}
const conversionIds = new Set(readConversionQueue())
let conversionMode = conversionIds.size > 0
function saveConversionQueue() {
  try {
    // Only IDs for still-eligible lines; never persist speech keys or content.
    localStorage.setItem(conversionStorageKey,JSON.stringify(pendingConversions().map(l => l.id)))
    return true
  } catch {
    toast('변환 대기열을 기기에 저장하지 못했어요. 앱을 닫으면 사라질 수 있어요.')
    return false
  }
}
function pendingConversions() {
  const eligible = new Map(allLines().filter(l => !azureVoice(l)).map(l => [l.id,l]))
  return [...conversionIds].map(id => eligible.get(id)).filter(Boolean)
}
function selectConversions() {
  selectedLine = null
  conversionMode = true
  $('includeExisting').checked = false
}
function toggleConversion(line) {
  if (busy || !line || azureVoice(line)) return
  if (conversionIds.has(line.id)) conversionIds.delete(line.id)
  else conversionIds.add(line.id)
  saveConversionQueue()
  selectConversions()
  updateManage()
}
function queueAllConversions() {
  if (busy) return
  for (const l of allLines()) if (!azureVoice(l)) conversionIds.add(l.id)
  saveConversionQueue()
  selectConversions()
  updateManage()
}
function generationQueue() {
  if (selectedLine) return azureVoice(selectedLine) ? [] : [selectedLine]
  if ($('includeExisting').checked) return allLines().filter(l => !azureVoice(l))
  return conversionMode ? pendingConversions() : queue()
}
$('includeExisting').onchange = updateManage
click('conversionScope', () => { selectConversions(); updateManage() })
click('defaultScope', () => {
  selectedLine = null
  conversionMode = false
  $('includeExisting').checked = false
  updateManage()
})
click('allConversions', queueAllConversions)
click('clearConversions', () => {
  if (busy) return
  conversionIds.clear()
  saveConversionQueue()
  updateManage()
})
$('conversionList').onclick = e => {
  const btn = e.target.closest('[data-unqueue]')
  if (!btn || busy) return
  conversionIds.delete(btn.dataset.unqueue)
  saveConversionQueue()
  updateManage()
}
click('clearTarget', () => {
  selectedLine = null
  updateManage()
})
const countClips = () => (state.azureVersions?.length || 0) +
  state.packs.flatMap((p) => p.lines).filter((x) => x.ready).length
const opt = document.createElement('label')
opt.innerHTML =
  '<input type="checkbox" id="continueApprox"> 단어 시점이 90% 미만이어도 추정 위치로 일괄 생성 계속'
opt.style.cssText =
  'display:block;margin-top:14px;font-size:13px;line-height:1.6'
$('batch').parentElement.after(opt)
const azureStorageKey = 'loop.azure.speech-key.eastus.v1'
const validAzureKey = key => /^[a-z0-9._-]{16,256}$/i.test(key)
function updateAzureCredential() {
  const saved = readCredential(azureStorageKey, validAzureKey)
  $('azureKeyStatus').textContent = saved ? '이 기기에 저장됨' : '저장된 키 없음'
  $('key').placeholder = saved ? '저장 키 사용 · 변경 시 새 키 입력' : 'East US Speech 키'
  $('azureForgetKey').disabled = busy || !saved
}
click('azureForgetKey', () => {
  if (busy || !forgetCredential(azureStorageKey)) return
  $('key').value = ''
  updateAzureCredential()
  toast('이 기기의 Azure 키를 삭제했어요.')
})
function updateManage() {
  updateAzureCredential()
  $('continueApprox').disabled = busy
  $('clearTarget').hidden = !selectedLine || busy
  $('includeLabel').hidden = $('batch').hidden = opt.hidden = !!selectedLine
  $('includeExisting').disabled = busy
  const pending = pendingConversions()
  $('conversionControls').hidden = !!selectedLine
  $('conversionScope').textContent = '변환 대기열 ' + pending.length
  on('conversionScope', conversionMode && !$('includeExisting').checked)
  on('defaultScope', !conversionMode && !$('includeExisting').checked)
  $('conversionItems').hidden = !!selectedLine
  $('conversionCount').textContent = '변환 대기열 · ' + pending.length + '문장'
  $('conversionList').innerHTML = pending.map(l =>
    '<div class="conversionEntry"><span>' + esc(l.en) + '</span><button data-unqueue="' + esc(l.id).replaceAll('"','&quot;') + '"' + (busy ? ' disabled' : '') + '>빼기</button></div>'
  ).join('') || '<p class="info">문장 목록에서 변환할 음원을 추가하세요.</p>'
  $('clearConversions').disabled = busy || !pending.length
  $('allConversions').disabled = busy || !allLines().some(l => !azureVoice(l))
  $('conversionScope').disabled = $('defaultScope').disabled = busy
  $('one').textContent = selectedLine ? '선택 문장 생성' : '한 문장 생성'
  $('batch').textContent = $('includeExisting').checked ? '전체 Azure 변환' :
    conversionMode ? '대기열 일괄 생성' : '나머지 일괄 생성'
  fillOld.hidden = !needsBlanks().length
  $('add').textContent = fillOld.hidden
    ? '생성 목록에 추가'
    : '문장 추가 또는 빈칸 적용'
  const n = countClips(),
    todo = generationQueue()
  $('stats').textContent =
    '전체 '+allLines().length+'문장 · 재생 가능 '+allLines().filter(l=>l.ready).length+'문장 · 오답 ' +
    wrongCards().length +
    '구절 · 백업 추출 후 추가 ' +
    Math.max(0, n - (state.exported || 0)) +
    '개'
  $('pending').textContent = todo.length
    ? '대기 ' +
      todo.length +
      '문장 · 약 ' +
      todo.reduce((s, x) => s + x.en.length + (x.tone || 'serious').length + 3, 0) +
      '자\n다음 문장　' +
      todo[0].en
    : '현재 선택한 대상의 음원이 모두 준비됐어요.'
  $('pending').style.whiteSpace = 'pre-line'
  $('one').disabled = $('batch').disabled = busy || !todo.length
  for (const id of ['key', 'voice', 'add', 'backup', 'restore'])
    $(id).disabled = busy
  $('last').disabled = !n
  $('stop').hidden = !busy
}
click('last', () => {
  const p =
    library().find((p) => p.lines.some((l) => l.id === state.latest)) ||
    library().at(-1)
  go(0)
  loadPack(p.id)
})
// Word events can split contractions, include style tags, or normalize text.
const cleanWord = (s) => norm(String(s ?? '')).replace(/[^a-z0-9]/g, '')
function align(line, events, len) {
  const words = tokens(line).map(cleanWord)
  const parts = events
    .map((e) => ({ ...e, word: cleanWord(e.text) }))
    .filter((e) => e.word && Number.isFinite(e.s) && e.s >= 0 && e.s < len)
    .sort((a, b) => a.s - b.s)
  if (parts[0]?.word === cleanWord(line.tone) && words[0] !== parts[0].word)
    parts.shift()
  const anchors = []
  let i = 0,
    j = 0
  function match(a, b) {
    const w = words[a]
    if (!w) return 0
    let joined = ''
    for (let k = b; k < parts.length && k < b + 6; k++) {
      joined += parts[k].word
      if (
        joined === w ||
        (w.endsWith('ve') && joined === w.slice(0, -2) + 'have') ||
        (w.endsWith('nt') && joined === w.slice(0, -2) + 'not') ||
        (w.endsWith('d') &&
          [w.slice(0, -1) + 'had', w.slice(0, -1) + 'would'].includes(joined))
      )
        return k - b + 1
      if (joined.length > w.length + 4) break
    }
    return 0
  }
  while (i < words.length && j < parts.length) {
    let count = match(i, j)
    if (!count) {
      // Resynchronize at the closest matching word, never shift every later timestamp.
      let found = false
      outer: for (let skip = 1; skip <= 8; skip++)
        for (let a = 0; a <= skip; a++) {
          const b = skip - a
          if (match(i + a, j + b)) {
            i += a
            j += b
            found = true
            break outer
          }
        }
      if (!found) break
      continue
    }
    const start = parts[j].s,
      last = parts[j + count - 1]
    if (start > (anchors.at(-1)?.s ?? -1) + 0.002)
      anchors.push({
        i,
        s: start,
        end: last.d > 0 ? last.s + last.d : undefined,
      })
    i++
    j += count
  }
  if (anchors.length !== words.length) return { anchors }
  const t = anchors.map((x) => x.s),
    ends = anchors.map((x, k) => Math.min(t[k + 1] ?? len, x.end ?? len))
  return ends.every((n, k) => n > t[k]) ? { t, ends } : { anchors }
}
// Local estimates are computed in memory. They never replace source audio or measured timings.
function estimate(line, clip) {
  const words = tokens(line),
    pcm = clip.pcm,
    len = pcm.length / hz
  if (len < words.length * 0.022) return {}
  const envelope = []
  let peak = 0
  for (let i = 0; i < pcm.length; i += 240) {
    let e = 0
    for (let k = i; k < Math.min(i + 240, pcm.length); k += 3) e += pcm[k] ** 2
    envelope.push(Math.sqrt(e))
    peak = Math.max(peak, envelope.at(-1))
  }
  if (!peak) return {}
  let first = Math.max(0, envelope.findIndex((x) => x > peak * 0.04) - 4) * 0.01
  let end = Math.min(
    len,
    (envelope.findLastIndex((x) => x > peak * 0.04) + 7) * 0.01,
  )
  if (end - first < words.length * 0.04) {
    first = 0
    end = len
  }
  const weights = words.map(
    (w) => 0.5 + Math.sqrt(w.length) + (/[.,!?]$/.test(w) ? 0.75 : 0),
  )
  const t = Array(words.length).fill(null)
  let prev = -1,
    at = -1
  for (const p of clip.anchors || []) {
    if (
      !Number.isInteger(p.i) ||
      p.i <= prev ||
      p.i >= words.length ||
      !Number.isFinite(p.s) ||
      p.s < 0.02 * p.i ||
      p.s > len - 0.02 * (words.length - p.i) ||
      p.s - at < 0.02 * (p.i - prev)
    )
      continue
    t[p.i] = p.s
    prev = p.i
    at = p.s
  }
  if (t[0] === null)
    t[0] = Math.min(first, (t.find((n) => n !== null) ?? len) * 0.45)
  if (end <= at + (words.length - prev) * 0.04) end = len
  t.push(end)
  for (let a = 0; a < words.length;) {
    let b = a + 1
    while (t[b] === null) b++
    const sum = weights.slice(a, b).reduce((s, v) => s + v, 0)
    let c = 0
    for (let k = a + 1; k < b; k++) {
      c += weights[k - 1]
      const target = t[a] + ((t[b] - t[a]) * c) / sum
      const radius = Math.min(
        0.1,
        (0.32 * (t[b] - t[a]) * Math.min(weights[k], weights[k - 1])) / sum,
      )
      let best = Infinity
      t[k] = target
      for (
        let f = Math.ceil((target - radius) * 100);
        f <= (target + radius) * 100;
        f++
      ) {
        const score =
          envelope[f] / peak + (0.18 * Math.abs(f * 0.01 - target)) / radius
        if (score < best) {
          best = score
          t[k] = f * 0.01
        }
      }
    }
    a = b
  }
  return { ends: t.slice(1), t: t.slice(0, -1), approx: true }
}
function normalize(pcm) {
  let peak = 0,
    sum = 0
  for (const x of pcm) {
    peak = Math.max(peak, Math.abs(x))
    sum += x * x
  }
  if (peak < 100 || pcm.length > hz * 120)
    throw Error('음원 길이 또는 음량을 확인해 주세요.')
  let gain = Math.min(28500 / peak, 2250 / Math.sqrt(sum / pcm.length), 12)
  for (let i = 0; i < pcm.length; i++) pcm[i] = Math.round(pcm[i] * gain)
  return pcm
}
async function azure(line, key, voice) {
  if (!window.SpeechSDK)
    await new Promise((ok, no) => {
      let s = document.createElement('script')
      s.src = 'speech.js'
      s.onload = ok
      s.onerror = () => no(Error('Speech SDK 로드 실패'))
      document.head.append(s)
    })
  const response = await fetch(
    'https://eastus.api.cognitive.microsoft.com/sts/v1.0/issueToken',
    {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      credentials: 'omit',
      headers: { 'Ocp-Apim-Subscription-Key': key },
      signal: AbortSignal.timeout(20000),
    },
  )
  if (!response.ok) {
    if ([401,403].includes(response.status) &&
        readCredential(azureStorageKey, validAzureKey) === key) {
      forgetCredential(azureStorageKey)
      updateAzureCredential()
    }
    throw Error(
      'Azure 인증 HTTP ' +
        response.status +
        ' · East US 키와 리소스를 확인하세요.',
    )
  }
  const sdk = window.SpeechSDK,
    cfg = sdk.SpeechConfig.fromAuthorizationToken(
      await response.text(),
      'eastus',
    )
  cfg.speechSynthesisOutputFormat =
    sdk.SpeechSynthesisOutputFormat.Raw24Khz16BitMonoPcm
  cfg.setProperty(
    sdk.PropertyId.SpeechServiceResponse_RequestWordBoundary,
    'true',
  )
  const syn = new sdk.SpeechSynthesizer(cfg, null),
    events = []
  syn.wordBoundary = (_, e) =>
    events.push({ text: e.text, s: e.audioOffset / 1e7, d: e.duration / 1e7 })
  const ssml =
    '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="en-US-' +
    voice +
    ':DragonHDOmniLatestNeural">[' +
    line.tone +
    '] ' +
    esc(line.en) +
    '</voice></speak>'
  let timer
  try {
    const r = await new Promise((ok, no) => {
      timer = setTimeout(
        () => no(Error('합성 시간 초과 · 과금 내역 확인 후 재시도하세요.')),
        60000,
      )
      syn.speakSsmlAsync(ssml, ok, () =>
        no(Error('합성 연결 실패 · 네트워크를 확인하세요.')),
      )
    })
    if (
      r.reason !== sdk.ResultReason.SynthesizingAudioCompleted ||
      !r.audioData?.byteLength
    )
      throw Error('Azure 합성 실패 · 음성과 East US 사용 권한을 확인하세요.')
    const pcm = normalize(new Int16Array(r.audioData))
    return {
      pcm,
      voice,
      eventCount: events.length,
      ...align(line, events, pcm.length / hz),
    }
  } finally {
    clearTimeout(timer)
    syn.close()
  }
}
async function storeClip(line, clip) {
  let old = state.latest
  if (line.ready) {
    if (!clip.voice || azureVoice(line)) throw Error('이미 생성된 음원입니다.')
    const versions = state.azureVersions ||= []
    versions.push({ id: line.id, voice: clip.voice })
    state.latest = line.id
    try {
      await save([['azure-' + line.id, clip]])
    } catch (e) {
      versions.pop()
      state.latest = old
      throw e
    }
    return
  }
  const previousVoice = line.voice
  if (clip.voice) line.voice = clip.voice
  line.ready = true
  state.latest = line.id
  try {
    await save([[line.id, clip]])
  } catch (e) {
    line.voice = previousVoice
    line.ready = false
    state.latest = old
    throw e
  }
}
function planVoices(packs, work, choice) {
  const plan = new Map()
  if (choice !== 'random') {
    for (const line of work) plan.set(line, choice)
    return plan
  }
  const pending = new Set(work)
  let balance = 0
  const groups = []
  for (const p of packs) {
    const dialogue = p.kind === '대화'
    const narrator = ['프레젠테이션', '안내방송', '뉴스'].includes(p.kind)
    const roles = [...new Set(p.lines.map((l) => l.speaker))]
    const side = (l) => (dialogue ? roles.indexOf(l.speaker) % 2 : 0)
    const sign = (l) => (side(l) ? -1 : 1)
    const known = p.lines.find(
      (l) => azureVoice(l),
    )
    const lines = p.lines.filter((l) => pending.has(l))
    if (!lines.length) continue
    if (!dialogue && !narrator) {
      for (const l of lines)
        groups.push({ lines: [l], sign: () => 1, weight: 1 })
      continue
    }
    const weight = lines.reduce((sum, l) => sum + sign(l), 0)
    if (known) {
      const direction = (azureVoice(known) === 'Ava' ? 1 : -1) * sign(known)
      for (const l of lines)
        plan.set(l, sign(l) * direction > 0 ? 'Ava' : 'Andrew')
      balance += weight * direction
    } else groups.push({ lines, sign, weight, shuffle: Math.random() })
  }
  for (const g of groups) g.shuffle ??= Math.random()
  groups.sort(
    (a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.shuffle - b.shuffle,
  )
  for (const g of groups) {
    const direction =
      balance * g.weight
        ? -Math.sign(balance * g.weight)
        : Math.random() < 0.5
          ? 1
          : -1
    for (const l of g.lines)
      plan.set(l, g.sign(l) * direction > 0 ? 'Ava' : 'Andrew')
    balance += g.weight * direction
  }
  return plan
}

async function generate(batch) {
  if (busy) return
  const key = $('key').value.trim() || readCredential(azureStorageKey, validAzureKey),
    voice = $('voice').value
  if (!validAzureKey(key))
    return statusMsg('East US 키를 입력하세요.')
  const allowApprox = batch && $('continueApprox').checked
  let estimated = 0
  const todo = generationQueue()
  const work = batch ? todo : todo.slice(0, 1)
  const plan = planVoices([...demos,...state.packs], work, voice)
  const ava = work.filter((l) => plan.get(l) === 'Ava').length
  const label =
    voice === 'random'
      ? '랜덤 (Ava ' + ava + ' · Andrew ' + (work.length - ava) + ')'
      : voice
  if (
    !work.length ||
    !confirm(
      (work.length === 1 ? work[0].en + '\n' : '') + label +
        ' Omni로 ' +
        work.length +
        '문장을 생성할까요? Azure 사용료가 발생해요.' +
        (allowApprox
          ? ' 단어 위치가 추정값이어도 계속 생성합니다.'
          : batch
            ? ' 단어 시점이 90% 이상 일치하면 계속 생성합니다.'
            : ''),
    )
  )
    return
  if (batch && $('includeExisting').checked) {
    // After paid-generation confirmation, retain the entire unfinished conversion job.
    for (const x of work) conversionIds.add(x.id)
    conversionMode = true
  }
  if (batch && conversionMode && !saveConversionQueue())
    return statusMsg('대기열을 저장하지 못해 일괄 생성을 시작하지 않았어요.')
  busy = true
  cancel = false
  updateManage()
  try {
    for (const [i, x] of work.entries()) {
      if (cancel) break
      statusMsg(i + 1 + ' / ' + work.length + ' 합성 중 · 화면을 켜 두세요.')
      if (azureVoice(x) || await io(x.ready ? 'azure-' + x.id : x.id)) throw Error('기존 저장본 발견 · 새로고침해 주세요.')
      const clip = await azure({ ...x, tone: x.tone || 'serious' }, key, plan.get(x))
      saveCredential(azureStorageKey, key, validAzureKey)
      await storeClip(x, clip)
      if (conversionIds.delete(x.id)) saveConversionQueue()
      if (x === selectedLine) selectedLine = null
      updateManage()
      if (!clip.t) estimated++
      if (
        !clip.t &&
        !allowApprox &&
        (!batch || (clip.anchors?.length || 0) * 10 < tokens(x).length * 9)
      ) {
        statusMsg(
          '음원 저장 완료 · ' +
            (clip.eventCount
              ? '단어 시점 ' +
                (clip.anchors?.length || 0) +
                '/' +
                tokens(x).length +
                '개 일치'
              : 'Azure 단어 시점 미수신') +
            ' · 나머지는 추정 위치예요. 추가 과금을 막기 위해 다음 요청은 보류했어요.',
        )
        return
      }
      statusMsg(
        i +
          1 +
          '문장 저장 · ' +
          (estimated
            ? '추정 위치 ' + estimated + '문장'
            : '마지막 문장 ' + clip.t.length + '단어 연결 완료'),
      )
    }
  } catch (e) {
    statusMsg(e.message + ' 자동 재시도하지 않아요.')
  } finally {
    // Keep the selected generation scope so interrupted jobs can resume the same queue.
    $('continueApprox').checked = false
    $('key').value = ''
    busy = false
    updateManage()
  }
}
for (const id of ['one', 'batch'])
  click(id, async () => {
    try {
      if (navigator.locks)
        await navigator.locks.request(
          'loop-generate',
          { ifAvailable: true },
          (l) =>
            l
              ? generate(id === 'batch')
              : statusMsg('다른 탭에서 생성 중입니다.'),
        )
      else await generate(id === 'batch')
    } catch {
      statusMsg('생성 요청을 시작하지 못했어요.')
    }
  })
click('stop', () => {
  cancel = true
  statusMsg('현재 요청이 끝나면 멈춰요.')
})
const blankInstruction =
  '각 문장의 뜻과 상황을 먼저 이해하고 듣는 사람이 놓치면 의미가 달라지는 내용을 모두 blanks 배열에 골라 줘. 명사·인물·장소·수치·일정·조건·부정·원인·결론·구동사 등에서 문맥상 중요한 것만 선택해. 개수나 품사를 일괄 적용하지 말고 서로 붙어 한 의미를 이루는 단어는 한 덩어리로 묶어. 원문 순서대로 겹치지 않는 연속된 어구를 그대로 복사해. blanks는 비우지 말고 문맥을 알 수 있는 부분은 남겨. en에는 빈칸 표시를 넣지 마.'
const chunkInstruction = '각 문장에 chunks 배열도 넣어 줘. 각 항목은 ["영어 의미 단위","같은 부분을 영어 어순대로 직독직해한 한국어"] 형태로, 구동사와 관용 표현은 함께 묶고 단어 수보다 의미와 발화 흐름을 우선해. 짧은 문장은 통째로 두고 동사와 목적어, 전치사구를 억지로 나누지 마. 각 구절을 단독으로 시험해도 원문에 있는 주어·부정·시제·수량·접속사·비교·조건의 의미가 빠지지 않게 하고, 앞뒤 구절의 의미를 옮겨 넣거나 문맥상 추측한 내용을 추가하지 마. 해당 구절과 한국어 의미가 정확히 대응해야 해. 영어 부분을 공백 하나로 이으면 문장부호와 대소문자까지 en과 같아야 해.'
function missingChunks() {
  return state.packs.flatMap(p => p.lines.filter(l => !chunksFor(l)))
}
const copyChunks = document.createElement('button')
copyChunks.id = 'copyChunks'
copyChunks.textContent = '기존 문장 직독직해용 복사'
$('txt').after(copyChunks)
copyChunks.onclick = async () => {
  const lines = missingChunks().slice(0,30)
  if (!lines.length) return toast('모든 문장에 직독직해가 있어요.')
  const request = [chunkInstruction,
    '아래 en을 바꾸지 않고 {"chunkUpdates":[{"en":"원문","chunks":[["영어","직역"]]}]} 형식의 JSON만 반환해.',
    JSON.stringify(lines.map(({en,ko}) => ({en,ko})))].join('\n')
  try {
    await navigator.clipboard.writeText(request)
    toast(lines.length + '문장을 복사했어요. ChatGPT에서 받은 JSON을 아래에 넣으세요.')
  } catch { download('Loop-chunks.txt',new Blob([request],{type:'text/plain'})) }
}
async function applyChunks(updates) {
  const available = missingChunks(), changes = new Map()
  check(updates.length > 0 && updates.length <= 30)
  for (const x of updates) {
    const line = available.find(l => l.en === x.en)
    if (!line || changes.has(line) || !validChunks(line.en,x.chunks))
      return toast('직독직해 원문과 구절을 확인하세요. 변경하지 않았어요.')
    changes.set(line,x.chunks)
  }
  for (const [line,parts] of changes) line.chunks = parts
  try { await save() }
  catch {
    for (const line of changes.keys()) delete line.chunks
    return
  }
  for (const row of rows) {
    const source = pack.lines.find(l => l.id === row.id)
    if (source?.chunks) row.chunks = source.chunks
  }
  $('paste').value = ''
  toast(changes.size + '문장 적용 완료 · 남은 문장 ' + missingChunks().length + '개')
}
function needsBlanks() {
  return state.packs.flatMap((p) =>
    p.lines.filter((l) => !l.blanks && !lessonBlanks[l.id]),
  )
}
const fillOld = document.createElement('button')
fillOld.textContent = '기존 문장 빈칸용 복사'
$('txt').after(fillOld)
fillOld.onclick = async () => {
  const lines = needsBlanks()
  if (!lines.length) return toast('기존 문장에 모두 빈칸이 지정돼 있어요.')
  const request = [
    blankInstruction,
    '아래 문장의 en을 변경하지 말고 각 항목에 blanks를 추가해. {"updates":[{"en":"원문","blanks":["표현"]}]} 형태의 JSON만 반환해.',
    JSON.stringify(lines.map((l) => ({ en: l.en }))),
  ].join('\n')
  try {
    await navigator.clipboard.writeText(request)
    toast('ChatGPT에 붙여넣고 받은 JSON을 아래에 넣으세요.')
  } catch {
    download('Loop-blanks.txt', new Blob([request], { type: 'text/plain' }))
  }
}
async function applyBlanks(updates) {
  const lines = needsBlanks()
  const targets = new Map()
  for (const x of updates) {
    const l = lines.find((l) => l.en === x.en)
    if (!l || targets.has(l) || !blankRanges(l, x.blanks))
      return toast('원문이나 빈칸 범위를 확인하세요. 변경하지 않았어요.')
    targets.set(l, x.blanks)
  }
  if (!targets.size) return toast('지정할 문장이 없어요.')
  for (const [l, blanks] of targets) l.blanks = blanks
  try {
    await save()
  } catch {
    for (const l of targets.keys()) delete l.blanks
    return
  }
  $('paste').value = ''
  updateManage()
  toast(targets.size + '문장 빈칸 지정 완료 · 음원은 그대로예요.')
}
function output() {
  return [
    '기존 원문과 약점을 분석해 자연스러운 축약과 연음이 있는 고난도 영어 리스닝 한 세트를 작성해. 사용자가 요청한 문제 수만큼 독립된 JSON 객체를 작성해. 수량 미지정 시 대화 한 문제로 작성해. 지정한 유형이 있으면 우선해. 그 외에는 문제 개수 기준 대화 50%, 업무 프레젠테이션 30%, 안내방송 10%, 뉴스 10%로 배분해. 10문제면 각각 5개, 3개, 1개, 1개야. 정수가 안 되면 내림 후 소수 부분이 큰 순으로 한 개씩 배분해. 한 문제에는 한 유형만 사용해. 단문은 요청 시에만 작성해. 프레젠테이션은 업무 분야의 단독 발표로, 기술 검토·시험 결과·프로젝트 진행 보고 등을 도입부터 결론까지 발표자 A 한 명이 80~120단어로 설명해. 질의응답이나 대화를 섞지 마. 한 문제는 하나의 일관된 상황으로, 일반 대화는 6~8문장, 긴 문제는 토익 파트 4 연습용으로 80~120단어 안팎의 6~12문장으로 구성해. 업무와 일상 맥락을 다양하게 쓰고 기존 문장을 반복하지 마. 제목은 한국어로 주제를 구체적으로 밝혀. kind는 대화/프레젠테이션/안내방송/뉴스/단문, domain은 업무/일상, topic은 회의·일정, 기술·시험, 구매·환불, 교통 등 간결한 한국어 세부 주제. 대화에서는 speaker에 A와 B를 둘 다 사용하고 한 화자는 같은 기호를 유지해. 단독 화자는 A. lines의 각 항목은 문장 하나씩. ko는 한국어 해석, tone은 상황에 맞는 Azure용 소문자 영어 감정 태그 한 단어. 원문에는 화자나 감정 태그를 쓰지 마. 아래 예시는 구조만 참고하고 JSON 배열만 반환해.' +
      blankInstruction + chunkInstruction,
    '[{"title":"인쇄 일정 재조정","kind":"대화","domain":"업무","topic":"회의·일정","lines":[{"speaker":"A","en":"Can we put off the meeting until Friday?","ko":"회의를 금요일로 미룰까요?","tone":"skeptical","blanks":["put off","meeting","until Friday"]},{"speaker":"B","en":"Only if the printer agrees to extend the deadline.","ko":"인쇄소가 마감을 늦춰 줘야 가능해요.","tone":"serious","blanks":["Only if","printer","extend the deadline"]}]}]',
    '기존 영어 원문',
    ...allLines().map((l) => l.en),
    '약점 · 오답 / 발음모름 / 해석안됨',
    ...reviewCards().filter(m=>{const s=state.stats[m.id];return s?.wrongActive||s?.pronunciationBlocked||s?.translationBlocked}).map(m=>{
      const s=state.stats[m.id]
      return [source(m).en,excerpt(m),s.wrongActive?'오답':'',s.pronunciationBlocked?'발음모름':'',s.translationBlocked?'해석안됨':''].join(' | ')
    }),
  ].join('\n')
}
function download(name, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
click('copy', async () => {
  try {
    await navigator.clipboard.writeText(output())
    toast('ChatGPT에 붙여넣으세요.')
  } catch {
    toast('복사 실패 · TXT 내보내기를 눌러주세요.')
  }
})
click('txt', () =>
  download(
    'Loop-' + day() + '.txt',
    new Blob([output()], { type: 'text/plain;charset=utf-8' }),
  ),
)
function check(ok) {
  if (!ok) throw Error('형식이나 데이터 범위를 확인하세요.')
}
function validLine(l) {
  check(
    typeof l.en === 'string' &&
      !!norm(l.en) &&
      l.en.length <= 600 &&
      typeof l.ko === 'string' &&
      l.ko.length <= 1000 &&
      /^[a-z_]{1,28}$/.test(l.tone) &&
      (l.chunks === undefined || validChunks(l.en,l.chunks)) &&
      (l.blank === undefined || !!blankRanges(l, [l.blank])) &&
      (l.blanks === undefined || !!blankRanges(l, l.blanks)),
  )
}
click('add', async () => {
  try {
    const data = JSON.parse(
      $('paste')
        .value.trim()
        .replace(/^```(?:json)?\s*|\s*```$/g, ''),
    )
    if (Array.isArray(data?.chunkUpdates)) return await applyChunks(data.chunkUpdates)
    if (Array.isArray(data?.updates)) return await applyBlanks(data.updates)
    check(Array.isArray(data) && data.length <= 100)
    const seen = new Set(allLines().map((l) => norm(l.en))),
      newPacks = []
    for (const p of data) {
      check(
        typeof p.title === 'string' &&
          p.title.trim() &&
          p.title.length < 100 &&
          Array.isArray(p.lines) &&
          p.lines.length <= 12,
      )
      const meta = {}
      if (p.kind !== undefined) {
        check(formats.includes(p.kind))
        meta.kind = p.kind
      }
      if (p.domain !== undefined) {
        check(domains.includes(p.domain))
        meta.domain = p.domain
      }
      if (p.topic !== undefined) {
        check(typeof p.topic === 'string' && p.topic.length <= 48)
        meta.topic = p.topic.trim()
      }
      const lines = []
      for (const x of p.lines) {
        const l = {
          id: uid(),
          en: x.en.trim().replace(/\s+/g, ' '),
          ko: x.ko.trim(),
          tone: x.tone || 'serious',
        }
        if (x.speaker !== undefined) {
          check(/^[A-Z]$/.test(x.speaker) && typeof x.speaker === 'string')
          l.speaker = x.speaker
        }
        const blanks = x.blanks ?? (x.blank ? [x.blank] : null)
        if (!blankRanges(l, blanks))
          return toast(
            'AI가 지정한 blanks가 없거나 원문과 달라요 · ' + l.en.slice(0, 35),
          )
        l.blanks = blanks
        if (x.chunks !== undefined) l.chunks = x.chunks
        validLine(l)
        if (seen.has(norm(l.en))) continue
        seen.add(norm(l.en))
        lines.push(l)
      }
      if (
        lines.length &&
        meta.kind === '대화' &&
        (!lines.every((l) => l.speaker) ||
          new Set(lines.map((l) => l.speaker)).size < 2)
      )
        return toast('대화에는 서로 다른 화자 A와 B가 필요해요.')
      if (meta.kind === '프레젠테이션' && new Set(lines.map((l) => l.speaker || 'A')).size > 1)
        return toast('프레젠테이션은 한 명의 발표자로 구성해 주세요.')
      if (lines.length)
        newPacks.push({ id: uid(), title: p.title, lines, ...meta })
    }
    if (!newPacks.length) return toast('추가할 새 문장이 없어요.')
    state.packs.push(...newPacks)
    try {
      await save()
    } catch {
      state.packs.splice(-newPacks.length)
      return
    }
    $('paste').value = ''
    updateManage()
    toast(newPacks.length + '문제 추가 · 관리에서 생성하세요.')
  } catch {
    toast('입력 형식 오류 · ChatGPT용 복사의 JSON 예시를 확인하세요.')
  }
})
click('backup', async () => {
  try {
    const snapshot = structuredClone(state)
    delete snapshot.vocabRound // Device-local round; restored notes keep their recall decisions.
    const files = { 'loop.json': fflate.strToU8(JSON.stringify(snapshot)) }
    for (const x of snapshot.packs
      .flatMap((p) => p.lines)
      .filter((l) => l.ready)
      .concat((snapshot.azureVersions || []).map(v => ({id: 'azure-' + v.id})))) {
      const { pcm, ...info } = await io(x.id)
      files[x.id + '.pcm'] = new Uint8Array(pcm.buffer)
      files[x.id + '.json'] = fflate.strToU8(JSON.stringify(info))
    }
    download(
      'Loop-' + day() + '.zip',
      new Blob([fflate.zipSync(files, { level: 0 })], {
        type: 'application/zip',
      }),
    )
    state.exported = countClips()
    await save()
    updateManage()
    toast('파일 앱에서 ZIP 저장을 확인하세요.')
  } catch {
    toast('백업 실패 · 저장 공간을 확인하세요.')
  }
})
click('restore', () => $('file').click())
function oldPcm(u) {
  const view = new DataView(u.buffer, u.byteOffset, u.length)
  check(
    fflate.strFromU8(u.slice(0, 4)) === 'RIFF' &&
      fflate.strFromU8(u.slice(36, 40)) === 'data' &&
      view.getUint32(24, true) === hz &&
      view.getUint16(22, true) === 1 &&
      view.getUint16(34, true) === 16,
  )
  return new Int16Array(u.slice(44).buffer)
}
async function restore(file) {
  check(file.size <= 250e6)
  const bytes = new Uint8Array(await file.arrayBuffer())
  let total = 0
  const files = /\.wav$/i.test(file.name)
    ? { 'audio.wav': bytes }
    : fflate.unzipSync(bytes, {
        filter: (f) => {
          total += f.originalSize
          check(total <= 250e6 && f.compression === 0)
          return true
        },
      })
  const read = (k) => JSON.parse(fflate.strFromU8(files[k]))
  if (!files['loop.json']) {
    const pcm = oldPcm(files['audio.wav']),
      cards = files['pack.json']
        ? read('pack.json').cards
        : [{ en: ten[0].lines[0].en, start: 0, end: pcm.length / hz }]
    check(
      cards.length > 0 &&
        cards.length <= 10 &&
        cards.every(
          (c, i) =>
            norm(c.en) === norm(ten[i].lines[0].en) &&
            Number.isFinite(c.start) &&
            c.start >= 0 &&
            c.end > c.start &&
            c.end <= pcm.length / hz + 0.001,
        ),
    )
    if (
      !confirm(
        '기존 Loop ' +
          cards.length +
          '문장 음원이 맞나요? 첫 문장은 출하 직전입니다. 기존 저장본은 유지합니다.',
      )
    )
      return
    for (const [i, c] of cards.entries()) {
      const x = state.packs.find((p) => p.id === 'ava' + i)?.lines[0]
      check(x)
      if (!x.ready)
        await storeClip(x, {
          pcm: pcm.slice(Math.round(c.start * hz), Math.round(c.end * hz)),
        })
    }
  } else {
    const data = read('loop.json'),
      ids = new Set(),
      clips = [],
      known = new Map(),
      safe = (id) =>
        typeof id === 'string' && /^(hd[0-9]|ava[0-9]|[0-9a-f-]{36})$/.test(id)
    check(
      data.version === 1 &&
        Array.isArray(data.packs) &&
        Array.isArray(data.marks) &&
        Array.isArray(data.stars) &&
        data.stats &&
        typeof data.stats === 'object',
    )
    for (const p of demos)
      for (const l of p.lines) known.set(l.id, [p.id, l, 3.95])
    async function restoreAudio(l, key) {
      const pcm = new Int16Array(files[key + '.pcm']?.buffer),
        v = read(key + '.json'),
        len = pcm.length / hz
      check(len > 0 && len <= 120)
      if (v.t)
        check(
          v.t.length === tokens(l).length &&
            v.t.every(
              (n, i) =>
                Number.isFinite(n) &&
                n >= 0 &&
                n < len &&
                (!i || n > v.t[i - 1]) &&
                v.ends[i] > n &&
                Number.isFinite(v.ends[i]) &&
                v.ends[i] <= len,
            ),
        )
      if (['Ava', 'Andrew'].includes(v.voice)) l.voice = v.voice

      if (!(await io(key)))
        clips.push([
          key,
          {
            pcm,
            t: v.t,
            ends: v.ends,
            voice: v.voice,
            anchors: Array.isArray(v.anchors)
              ? v.anchors
                  .filter(
                    (a) => a && Number.isInteger(a.i) && Number.isFinite(a.s),
                  )
                  .slice(0, 600)
              : [],
          },
        ])
      else {
        let old = allLines().find((x) => x.id === l.id)
        check(old?.ready && old.en === l.en)
        const prev = await io(key)
        check(
          prev.pcm.length === pcm.length &&
            pcm.every((n, i) => prev.pcm[i] === n),
        )
      }
      return len
    }
    for (const p of data.packs) {
      check(
        safe(p.id) &&
          !ids.has(p.id) &&
          typeof p.title === 'string' &&
          p.lines.length >= 1 &&
          p.lines.length <= 12,
      )
      ids.add(p.id)
      for (const l of p.lines) {
        validLine(l)
        check(safe(l.id) && !ids.has(l.id))
        ids.add(l.id)
        if (!l.ready) continue
        delete l.voice
        known.set(l.id, [p.id, l, await restoreAudio(l, l.id)])
      }
    }
    const lengths = new Map()
    const versions = data.azureVersions ?? []
    check(Array.isArray(versions))
    for (const {id,voice} of versions) {
      const line = known.get(id)?.[1]
      check(line && !line.voice && !lengths.has(id) && ['Ava','Andrew'].includes(voice))
      const copy = {...line}
      lengths.set(id, await restoreAudio(copy, 'azure-' + id))
      check(copy.voice === voice)
    }
    for (const m of data.marks) {
      const [pid, line, originalLength] = known.get(m.lid) || []
      const len = m.variant ? lengths.get(m.lid) : originalLength
      check(
        safe(m.id) &&
          pid === m.pid &&
          Number.isFinite(m.a) &&
          Number.isFinite(m.b) &&
          m.a >= 0 &&
          m.b > m.a &&
          m.b <= len + 0.001 &&
          Number.isInteger(m.start) &&
          Number.isInteger(m.end) &&
          m.start >= -1 &&
          m.start <= m.end &&
          m.end < tokens(line).length,
      )
    }
    for (const m of data.marks)
      check(
        typeof m.pid === 'string' &&
          typeof m.lid === 'string' &&
          known.has(m.lid),
      )
    for (const v of Object.values(data.stats))
      check(
        (v.wrong==null||Number.isSafeInteger(v.wrong)) &&
          (v.total==null||Number.isSafeInteger(v.total)) &&
          [v.tested,v.firstOK,v.lastResult,v.wrongActive,v.pronunciationBlocked].every(x=>x==null||typeof x==="boolean") &&
          (v.wrongAt==null||Number.isSafeInteger(v.wrongAt)) &&
          (v.reviewMarkedAt==null||Number.isSafeInteger(v.reviewMarkedAt)) &&
          (v.translationWords==null||(Array.isArray(v.translationWords)&&v.translationWords.length<=10000&&v.translationWords.every((i,j)=>Number.isSafeInteger(i)&&i>=0&&(!j||i>v.translationWords[j-1])))) &&
          (v.stage == null ||
            (Number.isInteger(v.stage) && v.stage >= 0 && v.stage <= 9)) &&
          (v.dueAt == null || Number.isSafeInteger(v.dueAt)) &&
          (v.wrongExcluded==null||typeof v.wrongExcluded==='boolean') &&
          (v.reviewExcluded==null||typeof v.reviewExcluded==='boolean') &&
          (v.translationBlocked==null||typeof v.translationBlocked==='boolean') &&
          (v.highlightedWords==null||(Array.isArray(v.highlightedWords)&&v.highlightedWords.length<=10000&&v.highlightedWords.every((i,j)=>Number.isSafeInteger(i)&&i>=0&&(!j||i>v.highlightedWords[j-1])))) &&
          (v.lastWrong==null||(v.lastWrong.ok===false&&Number.isSafeInteger(v.lastWrong.time)&&(v.lastWrong.reasons==null||(Array.isArray(v.lastWrong.reasons)&&v.lastWrong.reasons.length<=6&&v.lastWrong.reasons.every(i=>Number.isInteger(i)&&i>=0&&i<6))))) &&
          (v.questions == null ||
            (Array.isArray(v.questions) &&
              v.questions.length <= 20 &&
              v.questions.every(
                (h) => typeof h.q === 'string' && typeof h.a === 'string',
              ))) &&
          (v.history == null ||
            (Array.isArray(v.history) &&
              v.history.length <= 20 &&
              v.history.every(
                (h) =>
                  (h.reasons==null||(Array.isArray(h.reasons)&&h.reasons.length<=6&&h.reasons.every(i=>Number.isInteger(i)&&i>=0&&i<6))) &&
                  (h.heard==null||typeof h.heard==='boolean') &&
                  (h.understanding==null||['instant','slow','missed'].includes(h.understanding)) &&
                  Number.isSafeInteger(h.time) && typeof h.ok === 'boolean',
              ))),
      )
    if (
      !confirm('백업의 새 문장과 복습 기록을 합칠까요? 현재 기록은 유지합니다.')
    )
      return
    const next = structuredClone(state)
    for (const p of data.packs) {
      const old = next.packs.find((x) => x.id === p.id)
      if (!old) {
        check(p.lines.every((l) => !allLines().some((x) => x.id === l.id)))
        next.packs.push(p)
      } else {
        check(old.lines.length === p.lines.length)
        p.lines.forEach((l, i) => {
          check(old.lines[i].id === l.id && old.lines[i].en === l.en)
          if (l.chunks && !old.lines[i].chunks) old.lines[i].chunks = l.chunks
          if (l.blanks && !old.lines[i].blanks) old.lines[i].blanks = l.blanks
          if (l.ready) {
            old.lines[i].ready = true
            if (l.voice && !old.lines[i].voice) old.lines[i].voice = l.voice
          }
        })
      }
    }
    next.azureVersions ||= []
    for (const {id,voice} of versions)
      if (!variantFor(id)) next.azureVersions.push({id,voice})
    for (const m of data.marks)
      if (!next.marks.some((x) => x.id === m.id)) next.marks.push(m)
    next.readingTransfers=mergeReadingHistory(next.readingTransfers,data.readingTransfers)
    if(data.notes!==undefined)next.notes=mergeNotes(next.notes||[],data.notes,known)
    delete next.weaknessReports // v035 deliberately discards retired AI analysis history, including older backups.
    if(data.weaknessExports!==undefined)next.weaknessExports=mergeWeaknessExports(next.weaknessExports||[],data.weaknessExports)
    next.stats = { ...data.stats, ...next.stats }
    migrateStats(next.stats)
    next.stars = [...new Set(next.stars.concat(data.stars))]
    if (data.latest) next.latest = data.latest
    await io('state', next, clips)
    state = next
  }
  updateManage()
  updateReadingManage()
  toast('가져오기 완료')
}
$('file').onchange = async (e) => {
  selectedLine = null
  const f = e.target.files[0]
  if (!f) return
  busy = true
  updateManage()
  try {
    await restore(f)
  } catch {
    toast('복원 중단 · Loop ZIP 또는 기존 WAV의 형식과 중복 음원을 확인하세요.')
  } finally {
    busy = false
    updateManage()
    e.target.value = ''
  }
}
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => ($('offline').textContent = '오프라인 준비 완료 · v1.6 (049)'))
    .catch(
      () =>
        ($('offline').textContent =
          '오프라인 준비 실패 · 온라인에서 다시 여세요.'),
    )
init().catch((e) => {
  console.error(e)
  $('title').textContent = '불러오기 실패 · 저장 공간 확인'
})

