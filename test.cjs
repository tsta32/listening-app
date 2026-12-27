const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const c = await b.newContext({ viewport: { width: 393, height: 850 } }),
      p = await c.newPage()
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('dialog', (d) => d.accept())
    p.setDefaultTimeout(4500)
    const click = (s) => p.click(s),
      ev = (s) => p.evaluate(s),
      wait = async (s) => {
        for (let i = 0; i < 80; i++) {
          if (await ev(s)) return
          await p.waitForTimeout(50)
        }
        throw Error(s)
      }
    await p.goto('http://127.0.0.1:8174/')
    await wait('ready')
    await p.screenshot({ path: '/tmp/loop-initial.png' })
    await click('#plus')
    await click('#single')
    await click('#play')
    await wait('audio.currentTime>.12')
    await click('#play')
    await click('#select')
    await click('#w0-1')
    await click('#w0-3')
    await p.screenshot({ path: '/tmp/loop-sel.png' })
    await click('#keep')
    await click('#select')
    await click('#w0-3')
    await click('#w0-4')
    await click('#keep')
    await click('[data-check="0"]')
    assert.equal(await ev('state.marks.length'), 3)
    await click('#ab')
    await click('#next')
    assert(await ev('!range&&at(now())===1'))
    await click('#whole')
    await click('#ab')
    await click('#next')
    await wait('ready&&!range&&pack.id==="sample1"')
    await click('#single')
    await click('#play')
    await ev('seek(rows[0].e-.15)')
    await wait('audio.paused&&now()<.05')
    await click('#repeat')
    await click('#play')
    await ev('seek(rows[0].e-.15)')
    await wait('!audio.paused&&now()<.5')
    await click('nav button:nth-child(2)')
    await click('[data-task=listen]')
    await wait('sample.currentTime>.1')
    await click('nav button:nth-child(3)')
    await p.fill('#answer', 'we move the')
    await click('#grade')
    await click('#bad')
    assert(
      await ev(
        'state.stats[state.marks[0].id].wrong===1&&!state.stats[state.marks[1].id]',
      ),
    )
    await click('nav button:nth-child(4)')
    await p.fill(
      '#paste',
      JSON.stringify([
        {
          title: '테스트',
          lines: [{ en: 'How about that?', ko: '어때요?', tone: 'happy' }],
        },
      ]),
    )
    await click('#add')
    await wait('queue().length===11')
    await p.addScriptTag({ url: 'speech.js' })
    assert(await ev('!!SpeechSDK.SpeechSynthesizer'))
    assert(
      await ev(
        "align({en:'We agreed.'},[{text:'We',s:.2,d:.1},{text:'agreed',s:.4,d:.5}],1).ends[1]===.9",
      ),
    )
    await ev(
      "azure=async()=>({pcm:new Int16Array(48000).fill(1000)});$('key').value='not-a-real-key-000000'",
    )
    await click('#one')
    await wait('countClips()===1&&!busy')
    const download = p.waitForEvent('download')
    await click('#backup')
    const path = await (await download).path()
    await wait(
      "document.getElementById('offline').textContent.includes('완료')",
    )
    await c.setOffline(true)
    await p.reload()
    await wait('ready')
    assert(await ev('countClips()===1&&state.marks.length===3'))
    await click('#play')
    await wait('audio.currentTime>.1')
    const d = await b.newPage()
    d.on('dialog', (t) => t.accept())
    d.setDefaultTimeout(4500)
    await d.goto(p.url())
    await d.waitForFunction(() => ready)
    await d.setInputFiles('#file', path)
    await d.waitForFunction(
      () => countClips() === 1 && state.marks.length === 3,
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS Playback, selection, overlap, reset, repeat, review, dictation, mocked synthesis, offline reload, ZIP restore',
    )
  } finally {
    await b.close()
  }
})()
