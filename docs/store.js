'use strict'
const $ = (s) => document.getElementById(s),
  esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
const hz = 24000,
  uid = () => crypto.randomUUID(),
  tokens = (x) => x.en.split(/\s+/),
  norm = (s) =>
    s
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9']+/g, ' ')
      .trim()
// Only grading ignores punctuation; content identity and import matching use norm.
const gradeNorm = s => norm(s.replace(/[\p{P}ʼ]/gu, ''))
let db, state, demos, ten, notice
function toast(s) {
  clearTimeout(notice)
  $('toast').textContent = s
  $('toast').hidden = false
  notice = setTimeout(() => ($('toast').hidden = true), 3000)
}
// Credentials are device-local settings, never part of state or exported ZIP.
function readCredential(name, valid) {
  try {
    const value = localStorage.getItem(name) || ''
    return valid(value) ? value : ''
  } catch { return '' }
}
function saveCredential(name, value, valid) {
  if (!valid(value)) return false
  try {
    if (localStorage.getItem(name) !== value) localStorage.setItem(name, value)
    return true
  } catch {
    toast('키를 기기에 저장하지 못했어요. 다음 실행에서 다시 입력해야 해요.')
    return false
  }
}
function forgetCredential(name) {
  try { localStorage.removeItem(name); return true }
  catch { toast('기기에서 키를 삭제하지 못했어요. 다시 시도하세요.'); return false }
}
function openStore() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('loop-listening-local-v1', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('files')
    r.onsuccess = () => {
      db = r.result
      ok()
    }
    r.onerror = () => no(r.error)
  })
}
function io(key, value, extra = []) {
  return new Promise((ok, no) => {
    const write = value !== undefined,
      tx = db.transaction('files', write ? 'readwrite' : 'readonly'),
      st = tx.objectStore('files')
    const r = write ? st.put(value, key) : st.get(key)
    for (const [id, clip] of extra) st.add(clip, id)
    tx.oncomplete = () => ok(r.result)
    tx.onabort = () => no(tx.error)
  })
}
function save(extra) {
  return io('state', state, extra).catch((e) => {
    toast('저장 실패 · 다른 탭과 기기 저장 공간을 확인하세요.')
    throw e
  })
}
function wav(samples) {
  const b = new ArrayBuffer(44),
    v = new DataView(b)
  for (const [i, s] of [
    [0, 'RIFF'],
    [8, 'WAVEfmt '],
    [36, 'data'],
  ])
    Array.from(s).forEach((c, j) => v.setUint8(i + j, c.charCodeAt()))
  for (const [i, n] of [
    [4, 36 + samples.byteLength],
    [16, 16],
    [24, hz],
    [28, hz * 2],
    [40, samples.byteLength],
  ])
    v.setUint32(i, n, true)
  for (const [i, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    v.setUint16(i, n, true)
  return new Blob([b, samples], { type: 'audio/wav' })
}
function library() {
  return [...demos, ...state.packs.filter((p) => p.lines.some(l => l.ready))]
}
function queue() {
  return state.packs.flatMap((p) => p.lines.filter((l) => !l.ready))
}
const variantFor = id => state.azureVersions?.find(v => v.id === id)
const azureVoice = line => variantFor(line.id)?.voice ||
  (line.ready && ['Ava','Andrew'].includes(line.voice) ? line.voice : null)
async function clipFor(x, original = false) {
  if (!original && variantFor(x.id)) return io('azure-' + x.id)
  if (!x.id.startsWith('demo')) return io(x.id)
  const buffer = await (await fetch(x.id.slice(4) + '.pcm')).arrayBuffer()
  return { pcm: new Int16Array(buffer), t: x.t, approx: true }
}
async function materialize(pack, originalId = null) {
  let count = 0,
    parts = [],
    rows = []
  for (const x of pack.lines) {
    if (!x.ready) continue
    const c = await clipFor(x, x.id === originalId)
    if (!c?.pcm.length) throw Error('저장 음원을 찾을 수 없어요.')
    if (!c.t) Object.assign(c, estimate(x, c))
    if (parts.length) count += hz * 0.28
    const s = count / hz
    parts.push([count, c.pcm])
    count += c.pcm.length
    rows.push({
      ...x,
      variant: x.id !== originalId && !!variantFor(x.id),
      s,
      e: count / hz,
      words: tokens(x),
      times: c.t?.map((n) => s + n),
      ends: c.ends?.map((n) => s + n),
      approx: c.approx,
    })
  }
  const pcm = new Int16Array(count)
  for (const [i, x] of parts) pcm.set(x, i)
  return { rows, pcm }
}
async function init() {
  await openStore()
  const [demo, raw, local] = await Promise.all([
    fetch('demo.json').then((r) => r.json()),
    fetch('ten.json').then((r) => r.json()),
    io('state'),
  ])
  registerChunks(demo,raw)
  registerPractical(demo,raw)
  demos = [0, 3, 6].map((n, i) => ({
    id: 'sample' + i,
    title: ['회의 일정과 예약', '방문 및 배송 안내', '이동과 업무 보고'][i],
    lines: demo.cards
      .slice(n, [3, 6, 10][i])
      .map((x, j) => ({ ...x, id: 'demo' + (n + j), ready: true })),
  }))
  ten = raw.map((x, i) => ({
    id: 'ava' + i,
    title: x[1],
    lines: [
      {
        id: 'hd' + i,
        en: x[0],
        ko: x[2],
        tone: x[8].match(/^\[(\w+)\]/)?.[1] || 'serious',
      },
    ],
  }))
  state = local || {
    version: 1,
    packs: ten,
    marks: [],
    stars: [],
    stats: {},
    last: 'sample0',
  }
  const oldReports=Object.hasOwn(state,'weaknessReports')
  if(oldReports)delete state.weaknessReports
  const migrated=migrateStats(state.stats)
  if (!local || migrated || oldReports) await save()
  await loadPack(state.last, state.position || 0)
  updateManage()
}

// Resolve built-ins by exact text so old local copies need no migration.
const builtInChunks = new Map()
function registerChunks(demo, raw) {
  const short = [
    [['Could we move','우리가 옮길 수 있을까요'],['the meeting','회의를'],['to Friday morning?','금요일 오전으로']],
    [["I'll send you",'당신에게 보내 드릴게요'],['the revised schedule','수정된 일정을'],['this afternoon.','오늘 오후에']],
    [['Has anyone booked','예약한 사람이 있나요'],['the conference room','회의실을'],['yet?','이미']],
    [['Please leave','맡겨 주세요'],['your visitor pass','본인의 방문증을'],['at the front desk.','안내 데스크에']],
    [['The shipment','배송 물품은'],['should arrive','도착할 것으로 예상돼요'],['by the end of the week.','이번 주가 끝날 때까지']],
    [['Would you mind checking','확인해 주시겠어요'],['the invoice','청구서를'],['again?','다시 한번']],
    [['The last train','막차는'],['leaves','출발해요'],['in twenty minutes.','20분 뒤에']],
    [["We're still waiting",'우리는 아직 기다리고 있어요'],['for the test results.','시험 결과를']],
    [['Could you walk me through','저에게 차근차근 설명해 주시겠어요'],['the new procedure?','새 절차를']],
    [["Let's go over",'함께 검토해 봅시다'],['the changes','변경 사항을'],['before we start.','시작하기 전에']],
  ]
  demo.cards.forEach((line,i) => builtInChunks.set(line.en,short[i]))
  for (const x of raw) builtInChunks.set(x[0],x[4])
  const station = [
    ["I'm not asking you",'너에게 부탁하는 게 아니야'],
    ['to drive me all the way home;','나를 집까지 운전해 데려다 달라고'],
    ['I was just wondering if','그냥 ~인지 궁금했어'],
    ['you could drop me off at the station','네가 나를 역에 내려 줄 수 있다'],
    ["if you're headed that way anyway.",'어차피 그쪽으로 가는 길이라면'],
  ]
  builtInChunks.set(station.map(x => x[0]).join(' '),station)
}
function validChunks(en, parts) {
  return Array.isArray(parts) && parts.length > 0 && parts.length <= 100 &&
    parts.every(p => Array.isArray(p) && p.length === 2 &&
      p.every(s => typeof s === 'string' && s.trim() && s.length <= 600 && s === s.trim())) &&
    parts.map(p => p[0]).join(' ') === en
}
function chunksFor(line) {
  const parts = line.chunks ?? practicalParts(line)
  return validChunks(line.en,parts) ? reviewedWorkParts(line.en,parts) : null
}
