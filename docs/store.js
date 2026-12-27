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
let db, state, demos, ten, notice
function toast(s) {
  clearTimeout(notice)
  $('toast').textContent = s
  $('toast').hidden = false
  notice = setTimeout(() => ($('toast').hidden = true), 3000)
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
  return [...demos, ...state.packs.filter((p) => p.lines[0]?.ready)]
}
function queue() {
  return state.packs.flatMap((p) => p.lines.filter((l) => !l.ready))
}
async function clipFor(x) {
  if (!x.id.startsWith('demo')) return io(x.id)
  const buffer = await (await fetch(x.id.slice(4) + '.pcm')).arrayBuffer()
  return { pcm: new Int16Array(buffer), t: x.t, approx: true }
}
async function materialize(pack) {
  let count = 0,
    parts = [],
    rows = []
  for (const x of pack.lines) {
    if (!x.ready) break
    const c = await clipFor(x)
    if (!c?.pcm.length) throw Error('저장 음원을 찾을 수 없어요.')
    if (!c.t) Object.assign(c, estimate(x, c))
    if (parts.length) count += hz * 0.28
    const s = count / hz
    parts.push([count, c.pcm])
    count += c.pcm.length
    rows.push({
      ...x,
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
  if (!local) await save()
  await loadPack(state.last, state.position || 0)
  updateManage()
}
