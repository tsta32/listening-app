const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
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
    assert(await ev('allLines().length === 20 && allLines().every(l => chunksFor(l)?.length >= 2)'))
    assert(await ev('chunksFor(ten[3].lines[0]).length === 5'))
    await click('#chunks')
    assert.equal(await p.locator('#line0 .chunk').count(),3)
    await click('#literal')
    await p.reload()
    await wait('ready')
    assert(await ev('chunkMode && !literal && !ramp'))
    await click('#literal')
    assert.equal(await p.locator('#line0 .chunk small').count(),3)
    await click('#minusBig')
    assert(await ev('rate===0.75'))
    await click('#plusBig')
    assert(await ev('rate===1'))
    await click('#minus')
    await click('#minus')
    await click('#ramp')
    await click('#w0-1')
    await wait('run?.loop && range.chunk && !audio.paused')
    await wait("!!document.querySelector('#line0 .sounding')")
    assert.deepEqual(await ev('Array.from({length:6},(_,i)=>{if(i) finish();return audio.playbackRate})'),[.5,.625,.75,.875,1,1])
    await click('#w0-1')
    assert(await ev('!range && audio.playbackRate===0.8'))
    await click('#speed')
    await click('#w0-1')
    await ev('finish()')
    await click('#plus')
    assert(await ev('!ramp && rate===0.725 && audio.playbackRate===0.725'))
    await click('#w0-1')
    await click('#speed')
    assert(await ev('document.documentElement.scrollWidth <= innerWidth'))
    // Transfer requests are entirely mocked. No real token or user data.
    let transferTries=0,transferIds=[]
    await p.route('https://toeic-cloud-sync.tsta32.workers.dev/reading/send',async route=>{
      const data=route.request().postDataJSON()
      transferIds.push(data.id);transferTries++
      assert.deepEqual(Object.keys(data.items[0]).sort(),['at','expression','id','source'])
      await route.fulfill({status:transferTries===1?503:201,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({id:data.id})})
    })
    await ev("io('reading-transfer-token','rv1.'+'a'.repeat(64))")
    await click('#readingSelect')
    await click('#w0-1')
    await click('#readingPhrase')
    await click('#w0-3')
    await click('#w0-4')
    assert.equal(await ev('readingSelection.length'),2)
    assert.equal(await ev('!!range'),false)
    await click('#readingSend')
    await click('#readingConfirm')
    await wait('!readingBusy&&readingData().pending.length===1')
    assert.equal(await ev('readingSelection.length'),2)
    await click('#readingConfirm')
    await wait('!readingBusy&&readingData().sent.length===1')
    assert.equal(transferIds[0],transferIds[1])
    assert.equal(await ev('readingData().pending.length'),0)
    assert.equal(await ev('state.marks.length'),0)
    await ev("io('reading-transfer-token','')")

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
    await click('#chunks')
    await click('[data-check="0"]')
    await click('#chunks')
    await click('#packStar')
    assert(await ev("state.stars.includes('pack:sample0')"))
    assert.equal(await p.locator('#line0 [data-part]').count(),3)
    await click('#line0 [data-lo="3"] input')
    assert(await ev("!range && audio.paused && state.marks.at(-1).full===false"))
    await click('#line0 [data-lo="3"] input')
    await click('#line0 [data-lo="3"] input')
    assert.equal(await ev('state.marks.length'), 4)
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
    await click('#reviewHome .studyTabs button:last-child')
    await wait("reviewItems.length===1 && !$('reviewPlay').disabled")
    assert(await ev("$('reviewText').textContent==='the meeting' && $('reviewLiteral').textContent==='회의를'"))
    await click('#reviewPlay')
    await wait('reviewAudio.currentTime>.05')
    assert(await ev('Math.abs(reviewAudio.duration-(currentMark.b-currentMark.a))<0.001'))
    await click('#reviewRamp')
    await wait('reviewAudio.playbackRate===0.625')
    await click('#reviewRepeat')
    await click('#reviewScript [data-task=test]')
    assert(await ev("checkedQuiz && state.marks.filter(quizMark).length===1"))
    await click('nav button:nth-child(2)')
    await click('#reviewHome .studyTabs button:last-child')
    await click('#checkList')
    await click('#short')
    await wait('reviewItems.length===2')
    await click('#reviewNext')
    await wait("currentMark===state.marks[1] && !$('reviewPlay').disabled")
    await click('#reviewPlay')
    await wait('reviewAudio.currentTime>.05')
    await click('nav button:nth-child(1)')
    assert(await ev('reviewAudio.paused && pack.id==="sample1"'))
    await click('#savedPacks')
    await click('[data-saved="0"]')
    await wait('ready && pack.id==="sample0"')
    assert(await p.isChecked('#line0 [data-lo="3"] input'))
    await click('nav button:nth-child(3)')
    await click('#moreQuiz')
    await click('#gap')
    assert.deepEqual(await p.locator('#paper .silhouette').allTextContents(),['──','────','───'])
    assert(await p.isChecked('#onlineVoice'))
    await click('#onlineVoice')
    await click('#mic')
    await wait("document.querySelector('#mic').textContent.includes('종료')")
    await p.waitForTimeout(400)
    await click('#mic')
    await wait("!!document.querySelector('#recorded')")
    await p.fill('#answer', 'we move the')
    await click('#grade')
    await click('#bad')
    assert(
      await ev(
        'state.stats[state.marks[0].id].wrong===1&&!state.stats[state.marks[1].id]',
      ),
    )
    assert(await ev('state.stats[state.marks[0].id].dueAt-Date.now()>890000'))
    await click('[data-mode=due]')
    assert(
      await ev("document.querySelector('#listen+span').textContent==='1 / 1'"),
    )
    assert(!(await p.isChecked('#onlineVoice')))
    const target = await ev('excerpt(state.marks[1])')
    let nAI = 0
    await p.route(
      'https://memory-app-pronunciation-test.memory-app-voice-test.workers.dev/**',
      (r) =>
        r.fulfill({
          json: {
            transcript: target,
            assessment: {
              accuracy: 42,
              fluency: 55,
              words: [
                {
                  word: 'test',
                  accuracy: 42,
                  phonemes: [{ symbol: 't', accuracy: 42 }],
                },
              ],
            },
          },
        }),
    )
    await p.route('https://lively-wave-a149.tsta32.workers.dev/**', (r) => {
      nAI++
      return r.fulfill({
        json: { choices: [{ message: { content: '응답 <test>' } }] },
      })
    })
    await click('#onlineVoice')
    await p.fill('#voiceCode', '0'.repeat(64))
    await click('#mic')
    await wait("document.querySelector('#mic').textContent.includes('종료')")
    await p.waitForTimeout(400)
    await click('#mic')
    await wait(
      "document.querySelector('#result').textContent.includes('정확도 42')",
    )
    assert(await ev("readCredential(voiceStorageKey,validVoiceToken)==='0'.repeat(64) && $('voiceCode').hidden"))
    await click('#askLoop')
    assert.equal(nAI, 0)
    await p.fill('#askText', '설명')
    await click('#sendQuestion')
    await wait(
      "document.querySelector('#askHistory').textContent.includes('응답 <test>')",
    )
    assert.equal(nAI, 1)
    await click('#close')
    await click('#accept')
    assert(
      await ev(
        "state.stats[state.marks[1].id].stage===1 && !document.querySelector('#grade')",
      ),
    )
    await click('#full')
    assert(await ev("!!document.querySelector('#grade')"))
    await click('nav button:nth-child(4)')
    await p.fill(
      '#paste',
      JSON.stringify([
        {
          title: '테스트',
          lines: [{ en: 'How about that?', ko: '어때요?', tone: 'happy', blanks: ['How about'] }],
        },
      ]),
    )
    await click('#add')
    await wait("queue().length===11 && $('paste').value==='' ")
    const parts = [['How about','어때요'],['that?','그건']]
    await ev("applyChunks([{en:'How about that?',chunks:[['wrong','오류']]}])")
    assert(await ev('missingChunks().length === 1'))
    await p.fill('#paste',JSON.stringify({chunkUpdates:[{en:'How about that?',chunks:parts}]}))
    await click('#add')
    await wait("missingChunks().length === 0 && $('paste').value==='' ")
    await p.addScriptTag({ url: 'speech.js' })
    assert(await ev('!!SpeechSDK.SpeechSynthesizer'))
    assert(
      await ev(
        "align({en:'We agreed.'},[{text:'We',s:.2,d:.1},{text:'agreed',s:.4,d:.5}],1).ends[1]===.9",
      ),
    )
    await ev(
      "azure=async(x,k,voice)=>({voice,pcm:new Int16Array(48000).fill(1000)});$('key').value='not-a-real-key-000000'",
    )
    await click('#one')
    await wait('countClips()===1&&!busy')
    assert(await ev("readCredential(azureStorageKey,validAzureKey)==='not-a-real-key-000000' && $('key').value===''"))
    await ev('go(0); catalog()')
    await click('.samplePacks > summary')
    await click('.samplePacks .lesson:first-of-type summary')
    await click('[data-queue="0"]')
    assert(await ev("conversionIds.has('demo0') && pendingConversions().length===1 && countClips()===1"))
    assert.equal(await p.locator('[data-queue="0"]').getAttribute('aria-pressed'),'true')
    await click('[data-queue="0"]')
    assert(await ev("!conversionIds.has('demo0')"))
    await click('[data-queue="0"]')
    await click('[data-queue="1"]')
    await click('#catalogQueue')
    assert(await ev("conversionMode && generationQueue().map(l=>l.id).join(',')==='demo0,demo1'"))
    await click('[data-unqueue="demo1"]')
    assert(await ev("generationQueue().length===1 && generationQueue()[0].id==='demo0'"))
    // Direct sentence action still works independently of the selection.
    await ev('go(0); catalog()')
    await click('.samplePacks > summary')
    await click('.samplePacks .lesson:first-of-type summary')
    await click('[data-generate="0"]')
    assert(await ev("selectedLine.id==='demo0' && $('batch').hidden"))
    await click('#clearTarget')
    assert(await ev("selectedLine===null && conversionMode && !$('batch').hidden"))
    // Saved key is used without refilling the password field.
    await ev("azure=async(x,k,voice)=>{if(k!=='not-a-real-key-000000')throw Error('saved key missing');return {voice,pcm:new Int16Array(48000).fill(1000)}}")
    await click('#one')
    await wait('countClips()===2&&!busy')
    assert(await ev("!conversionIds.has('demo0') && generationQueue().length===0"))
    assert(await ev('(async()=> (await clipFor(demos[0].lines[0])).pcm.length===48000 && (await clipFor(demos[0].lines[0],true)).pcm.length===94800)()'))
    await click('#includeExisting')
    assert(await ev("generationQueue().length===19 && !generationQueue().some(azureVoice)"))
    await click('#includeExisting')
    if (!(await ev("$('conversionItems').open"))) await click('#conversionCount')
    await click('#allConversions')
    assert(await ev("pendingConversions().length===19 && generationQueue().length===19 && !generationQueue().some(azureVoice)"))
    await click('#clearConversions')
    assert(await ev("generationQueue().length===0 && !$('batch').hidden && $('batch').disabled"))
    await click('#defaultScope')
    await ev(`state.packs.push({id:uid(),title:'순서',lines:['First one.','Second one.'].map(en=>({en,ko:'예시',tone:'serious',id:uid()}))})
      selectedLine=state.packs.at(-1).lines[1]; updateManage()`)
    await p.fill('#key','not-a-real-key-000000')
    await click('#one')
    await wait('countClips()===3&&!busy')
    assert(await ev("(async()=> (await materialize(state.packs.at(-1))).rows[0].en==='Second one.')()"))
    const download = p.waitForEvent('download')
    await click('#backup')
    const path = await (await download).path()
    await wait(
      "document.getElementById('offline').textContent.includes('완료')",
    )
    await c.setOffline(true)
    await p.reload()
    await wait('ready')
    assert(await ev('countClips()===3&&state.marks.length===4'))
    assert(await ev("readCredential(voiceStorageKey,validVoiceToken)==='0'.repeat(64) && readCredential(azureStorageKey,validAzureKey)==='not-a-real-key-000000'"))
    assert(await ev("voiceToken==='0'.repeat(64)"))
    await click('#play')
    await wait('audio.currentTime>.1')
    const d = await b.newPage()
    d.on('dialog', (t) => t.accept())
    d.setDefaultTimeout(4500)
    await d.goto(p.url())
    await d.waitForFunction(() => ready)
    await d.setInputFiles('#file', path)
    await d.waitForFunction(
      () => countClips() === 3 && !!azureVoice(demos[0].lines[0]) && state.packs.at(-1).lines[1].ready && state.marks.length === 4 && state.marks[3].full === false && state.stars.includes("pack:sample0"),
    )
    assert(await d.evaluate(() => !readCredential(voiceStorageKey,validVoiceToken) && !readCredential(azureStorageKey,validAzureKey)))
    assert(
      await d.evaluate(
        () =>
          state.stats[state.marks[1].id].history[0].ok &&
          state.stats[state.marks[0].id].wrong === 1,
      ),
    )
    assert.deepEqual(await d.evaluate(() => allLines().find(l=>l.en==='How about that?').chunks),parts)
    // Sentence-wide silhouettes: all three meaning units stay visible.
    await click('nav button:nth-child(3)')
    await click('#byRandom')
    await click('#drawStart')
    assert(await ev("studySession.random && new Set(studySession.ids).size===studySession.ids.length && studySession.ids.length===10"))
    assert(await ev("!$('question').textContent.includes(demos[0].title) && $('chunkQuizKo').getAttribute('aria-pressed')==='false'"))
    await click('#examBack')
    await click('#packRows button:first-child')
    const row = i => '[data-chunk-row="'+i+'"]'
    const field = (i,j) => p.locator(row(i)+' input.part').nth(j)
    await wait("[...document.querySelectorAll('[data-row-submit]')].every(b=>!b.disabled)")
    assert(await ev("!studySession.random && studySession.ids[0]==='demo0'"))
    assert.equal(await p.locator('[data-chunk-row]').count(),3)
    assert.equal(await p.locator('#chunkRows input.part').count(),8)
    assert.equal(await p.locator(row(0)+' input.part').count(),3)
    assert(!(await p.locator('#chunkRows').textContent()).includes('Could we move'))
    assert(await p.isDisabled('#nextChunkSentence'))
    await field(0,0).fill('wrong')
    const meaningHidden = await ev("document.querySelector('.chunkQuizMeaning').hidden")
    await click('#chunkQuizKo')
    assert.equal(await ev("document.querySelector('.chunkQuizMeaning').hidden"),!meaningHidden)
    assert.equal(await field(0,0).inputValue(),'wrong')
    await click('#chunkQuizKo')
    assert.equal(await ev("document.querySelector('.chunkQuizMeaning').hidden"),meaningHidden)
    await click('#listen')
    await wait('sample.currentTime>0.05')
    assert(await ev('Math.abs(sample.duration-2)<0.01'))
    await click(row(0)+' [data-row-listen]')
    await wait("sampleId===chunkCards()[0].id && !sample.paused && sample.currentTime>0.05 && sample.duration<2")
    const wrongText = await ev('excerpt(chunkCards()[0])')
    await field(0,1).fill('we')
    await field(0,2).fill('move')
    await field(0,2).press('Enter')
    await wait(`document.querySelector(\'[data-chunk-row="0"]\').dataset.verdict===\'wrong\'`)
    assert(await ev("state.marks.length===5 && state.marks.at(-1).full===false && state.marks.at(-1).start===0 && state.marks.at(-1).end===2"))
    const addedId = await ev('state.marks.at(-1).id')
    assert.equal(await ev('excerpt(state.marks.at(-1))'),wrongText)
    assert.equal(await p.locator(row(0)+' input.part').count(),0)
    assert.equal(await p.locator(row(1)+' input.part').count(),2)
    assert.equal(await ev(`state.stats['${addedId}'].total`),1)
    await click(row(0)+' [data-reasons] summary')
    await click(row(0)+' [data-reasons] input:first-of-type >> nth=0')
    await click(row(0)+' [data-terms]')
    await click('#termWords button:first-child')
    await click('#termWords button:last-child')
    assert(await p.isDisabled('#termSend'))
    await p.fill('#termMeaning','표현 뜻')
    await p.fill('#termMemo','테스트 기록')
    await click('#termSave')
    await wait('state.notes?.length===1')
    await click('#examBack')
    await click('#resumeStudy')
    await wait("document.querySelector('[data-chunk-row]').dataset.verdict==='wrong'")
    assert.equal(await ev("state.stats[state.marks.at(-1).id].total"),1)
    await field(1,0).fill('the')
    await field(1,1).fill('meeting')
    await field(1,1).press('Space')
    await wait(`document.querySelector(\'[data-chunk-row="1"]\').dataset.verdict===\'correct\'`)
    assert.equal(await ev('state.marks.length'),5)
    await field(2,0).fill('wrong')
    await field(2,1).fill('Friday')
    await field(2,2).fill('morning')
    await click(row(2)+' [data-row-submit]')
    await wait(`document.querySelector(\'[data-chunk-row="2"]\').dataset.verdict===\'wrong\'`)
    assert.equal(await ev('state.marks.length'),6)
    await click(row(2)+' .correction summary')
    await click(row(2)+' [data-row-manual="true"]')
    await wait(`document.querySelector(\'[data-chunk-row="2"]\').dataset.verdict===\'correct\'`)
    assert.equal(await ev('state.marks.length'),5)
    assert(await ev("state.stats['chunk:demo0:5:7'].total===1 && state.stats['chunk:demo0:5:7'].wrong===0"))
    assert.equal(await p.locator('#chunkProgress').textContent(),'3 / 3줄 채점')
    assert(!(await p.isDisabled('#nextChunkSentence')))
    await click('#nextChunkSentence')
    await wait("[...document.querySelectorAll('[data-row-submit]')].every(b=>!b.disabled)")
    assert.equal(await p.locator('[data-chunk-row]').count(),3)
    // A row's voice-answer adapter must target that row, not its neighbors.
    await ev("record=(grade,expected)=>{$('answer').value=expected;grade('')}")
    await field(1,0).focus()
    await click(row(1)+' [data-row-mic]')
    await wait(`document.querySelector(\'[data-chunk-row="1"]\').dataset.verdict===\'correct\'`)
    assert.equal(await p.locator(row(0)+' input.part').count(),3)
    assert.equal(await p.locator(row(2)+' input.part').count(),2)
    await click('nav button:nth-child(2)')
    await click('#reviewHome .studyTabs button:last-child')
    await wait("reviewItems.some(m=>m.id==='"+addedId+"')")
    await p.reload()
    await wait('ready')
    assert(await ev("state.marks.some(m=>m.id==='"+addedId+"') && state.stats['"+addedId+"'].wrong===1"))
    await click('nav button:nth-child(4)')
    const newDownload = p.waitForEvent('download')
    await click('#backup')
    const newPath = await (await newDownload).path()
    const e = await b.newPage()
    e.on('dialog', dialog => dialog.accept())
    await e.goto(p.url())
    await e.waitForFunction(()=>ready)
    await e.setInputFiles('#file',newPath)
    await e.waitForFunction(id=>state.marks.some(m=>m.id===id)&&state.stats[id].wrong===1,addedId)
    assert(await e.evaluate(()=>state.notes.length===1&&state.notes[0].memo==='테스트 기록'&&state.stats[state.marks.at(-1).id].history[0].reasons[0]===0))
    await e.evaluate(()=>go(1))
    await e.click('#reviewHome .studyTabs button:nth-child(2)')
    await e.fill('#studySearch','테스트 기록')
    assert.equal(await e.locator('#noteList article').count(),1)
    await e.evaluate(()=>{state.stats[state.marks.at(-1).id].dueAt=Date.now()-1;reviewHome()})
    await e.click('#dueStart')
    assert.equal(await e.locator('[data-chunk-row]').count(),1)
    assert(await e.evaluate(()=>studySession.review && !$('paper').textContent.includes('Could we move') && $('listen').textContent.includes('구절')))
    // Queue failure retains the unfinished item, existing Azure audio is skipped.
    await click('nav button:nth-child(4)')
    await ev("toggleConversion(demos[0].lines[1]); toggleConversion(demos[0].lines[2]); azure=async(x,k,voice)=>{if(x.id==='demo2')throw Error('mock failure');return {voice,pcm:new Int16Array(48000).fill(1000)}}")
    await p.fill('#key','not-a-real-key-000000')
    await click('#continueApprox')
    await click('#batch')
    await wait("!busy && $('status').textContent.includes('mock failure')")
    assert(await ev("!conversionIds.has('demo1') && conversionIds.has('demo2') && generationQueue().length===1 && !!azureVoice(demos[0].lines[1]) && !azureVoice(demos[0].lines[2])"))
    await p.reload()
    await wait('ready')
    await click('nav button:nth-child(4)')
    assert(await ev("conversionMode && generationQueue().length===1 && generationQueue()[0].id==='demo2' && !conversionIds.has('demo1')"))
    await ev("azure=async(x,k,voice)=>({voice,pcm:new Int16Array(48000).fill(1000)})")
    await p.fill('#key','not-a-real-key-000000')
    await click('#continueApprox')
    await click('#batch')
    await wait("!busy && !!azureVoice(demos[0].lines[2])")
    assert(await ev("generationQueue().length===0 && !conversionIds.has('demo2')"))
    // Whole-conversion selection also survives interruption and reload.
    await click('#includeExisting')
    const remaining = await ev('generationQueue().length')
    assert(remaining > 0)
    await ev("azure=async()=>{throw Error('whole conversion interrupted')}")
    await p.fill('#key','not-a-real-key-000000')
    await click('#batch')
    await wait("!busy && $('status').textContent.includes('whole conversion interrupted')")
    assert.equal(await ev('pendingConversions().length'),remaining)
    await p.reload()
    await wait('ready')
    await click('nav button:nth-child(4)')
    assert.equal(await ev('generationQueue().length'),remaining)
    assert(await ev('conversionMode && !generationQueue().some(azureVoice)'))
    if (!(await ev("$('conversionItems').open"))) await click('#conversionCount')
    await click('#clearConversions')
    await p.reload()
    await wait('ready')
    assert.equal(await ev('pendingConversions().length'),0)
    // The separate test context restored from ZIP has no credentials.
    await d.evaluate(() => go(3))
    await d.fill('#voiceManageToken','1'.repeat(64))
    await d.click('#voiceReplaceToken')
    assert(await d.evaluate(() => voiceToken==='1'.repeat(64) && !readCredential(voiceStorageKey,validVoiceToken)))
    await d.click('#voiceForgetToken')
    assert(await d.evaluate(() => !voiceToken && !readCredential(voiceStorageKey,validVoiceToken)))
    await d.evaluate(() => {voiceToken='2'.repeat(64);saveCredential(voiceStorageKey,voiceToken,validVoiceToken);go(2,'extra')})
    let voiceStatus=429
    await d.route('https://memory-app-pronunciation-test.memory-app-voice-test.workers.dev/**',r=>r.fulfill({status:voiceStatus,json:{}}))
    const simulateVoice=()=>d.evaluate(async()=>{ $('take').innerHTML='<p></p>'; await assess(new Blob(),new AbortController(),'2'.repeat(64),()=>{},'test') })
    await simulateVoice()
    assert(await d.evaluate(() => readCredential(voiceStorageKey,validVoiceToken)==='2'.repeat(64)))
    voiceStatus=401
    await simulateVoice()
    assert(await d.evaluate(() => !readCredential(voiceStorageKey,validVoiceToken) && !voiceToken && !$('voiceCode').hidden))
    await d.evaluate(() => go(3))
    // Azure authentication refusal removes only the rejected saved key; no real request.
    await d.evaluate(() => saveCredential(azureStorageKey,'mock-azure-key-00001',validAzureKey))
    await d.addScriptTag({url:'speech.js'})
    await d.route('https://eastus.api.cognitive.microsoft.com/sts/v1.0/issueToken',r=>r.fulfill({status:401,body:'Unauthorized'}))
    await d.evaluate(async () => {try {await azure({en:'test',tone:'serious'},'mock-azure-key-00001','Ava')} catch(e){if(!e.message.includes('401'))throw e}})
    assert(await d.evaluate(() => !readCredential(azureStorageKey,validAzureKey)))
    await d.evaluate(() => {saveCredential(azureStorageKey,'mock-azure-key-00002',validAzureKey);updateAzureCredential()})
    await d.click('#azureForgetKey')
    assert(await d.evaluate(() => !readCredential(azureStorageKey,validAzureKey)))
    assert.deepEqual(errors, [])
    console.log(
      'PASS Playback, selection, overlap, reset, repeat, review, dictation, mocked synthesis, offline reload, ZIP restore',
    )
  } finally {
    await b.close()
  }
})()

