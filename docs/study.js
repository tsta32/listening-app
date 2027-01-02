'use strict'
try {localStorage.removeItem('loop.study.session.v1')} catch {}
const drawKey = 'loop.study.draw.v1'
function drawPreferences(){
  try {
    const p=JSON.parse(localStorage.getItem(drawKey))
    return {scope:['전체','미학습'].includes(p?.scope)?p.scope:'전체',count:['5','10','20','50','전체'].includes(p?.count)?p.count:'10'}
  } catch {return {scope:'전체',count:'10'}}
}
let studySession, studySpeed = 1
const graded = m => !!state.stats[m.id]?.tested
const finishedGroup = g => g.parts.every(graded)
const untouched = g => !g.parts.some(graded)
function shuffled(groups) {
  const a = groups.slice()
  for(let i=a.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function examPanel(mode) {
  $('studyHome').hidden=mode!=='home'
  $('extraQuiz').hidden=mode!=='extra'
  $('question').hidden=mode==='home'
  $('examHeading').hidden=mode==='run'
  $('examBack').hidden=mode==='home'
}
function studyHome(random=false) {
  cancelVoice();stopSample()
  studySession=null
  examPanel('home')
  $('question').replaceChildren()
  const groups=chunkGroups(), done=groups.filter(finishedGroup).length
  const el=$('studyHome')
  el.innerHTML='<div class="studyTabs"><button id="byPack">문제별 시험</button><button id="byRandom">랜덤 시험</button></div>'+
    '<article id="studySummary"></article><div id="packRows"></div><button class="wideStudy" id="practicalList">실전 청취 · 내용 확인</button><button id="moreQuiz">보조 시험 · 구간 / 핵심 빈칸</button>'
  on('byPack',!random);on('byRandom',random)
  click('byPack',()=>studyHome());click('byRandom',()=>studyHome(true))
  click('practicalList',practicalList)
  click('moreQuiz',()=>{examPanel('extra');$('gap').click()})
  const summary=$('studySummary')
  if(random) {
    summary.innerHTML='<label>출제 범위<select id="drawScope"><option>전체</option><option>미학습</option></select></label><label>출제 구절 수<select id="drawCount"><option>5</option><option selected>10</option><option>20</option><option>50</option><option>전체</option></select></label><button class="blue wideStudy" id="drawStart"></button>'
    const prefs=drawPreferences()
    $('drawScope').value=prefs.scope
    $('drawCount').value=prefs.count
    const pool=()=>chunkCards().map(m=>({parts:[m]})).filter([()=>true,untouched][$('drawScope').selectedIndex])
    const count=()=>Math.min(Number($('drawCount').value)||Infinity,pool().length)
    function update(){
      $('drawStart').textContent=count()?'랜덤 시험 시작 · '+count()+'구절':'출제 가능한 구절이 없어요'
      $('drawStart').disabled=!count()
    }
    $('drawScope').onchange=$('drawCount').onchange=()=>{
      try {localStorage.setItem(drawKey,JSON.stringify({scope:$('drawScope').value,count:$('drawCount').value}))} catch {toast('출제 설정을 저장하지 못했어요.')}
      update()
    }
    update();click('drawStart',()=>beginStudy(shuffled(pool()).slice(0,count()),true))
    return
  }
  summary.innerHTML='<div class="row"><b>학습 진행률</b><strong>'+done+' / '+groups.length+'문장</strong></div><progress value="'+done+'" max="'+(groups.length||1)+'"></progress><div class="studyTabs" id="packFilter">'+['전체','미학습','진행 중','완료'].map(x=>'<button>'+x+'</button>').join('')+'</div>'
  const packs=library().map(p=>({p,list:groups.filter(g=>g.parts[0].pid===p.id)})).filter(x=>x.list.length)
  const buttons=[...$('packFilter').children]
  function list(i){
    buttons.forEach((b,j)=>b.classList.toggle('on',i===j))
    const host=$('packRows');host.replaceChildren()
    for(const {p,list} of packs){
      const complete=list.filter(finishedGroup).length
      const status=complete===list.length?3:list.every(untouched)?1:2
      if(i&&i!==status)continue
      const initial=list.flatMap(g=>g.parts).map(m=>state.stats[m.id]).filter(s=>s?.tested&&typeof s.firstOK==='boolean').map(s=>s.firstOK)
      const accuracy=initial.length?' · 첫 정답률 '+Math.round(100*initial.filter(Boolean).length/initial.length)+'%':''
      const b=document.createElement('button')
      b.className='packEntry'
      b.innerHTML='<b>'+esc(p.title)+'</b><span>'+complete+' / '+list.length+'</span><small>'+buttons[status].textContent+accuracy+'</small>'
      b.onclick=()=>beginStudy(status===2?list.filter(g=>!finishedGroup(g)):list,false)
      host.append(b)
    }
    if(!host.children.length)host.textContent=groups.length?'해당하는 문제가 없어요.':'관리에서 음원과 직독직해 자료를 준비하세요.'
  }
  buttons.forEach((b,i)=>b.onclick=()=>list(i));list(0)
}
function beginStudy(groups,random=false,review=false){
  if(!groups.length)return
  chunkQuizTranslation=false
  studySession={ids:groups.map(g=>review||random?chunkKey(g.parts[0]):g.parts[0].lid),index:0,random,byChunk:random,review,since:Date.now()}
  if(review)studySession.plan=groups
  studySpeed=1
  if(page!==2)go(2,'study')
  else showStudy()
}
function showStudy(){
  stopSample();cancelVoice()
  const s=studySession
  examPanel('run')
  const lookup=new Map(s.review?reviewCards().map(m=>[chunkKey(m),{parts:[m]}]):s.byChunk?chunkCards().map(m=>[chunkKey(m),{parts:[m]}]):chunkGroups().map(g=>[g.parts[0].lid,g]))
  while(s.index<s.ids.length&&!lookup.has(s.ids[s.index]))s.index++
  if(s.index===s.ids.length){
    const review=s.review
    studySession=null
    $('question').innerHTML='<h2>'+ (review?'오답 재시험':'시험')+' 종료</h2><button id="returnHome" class="blue wideStudy">'+(review?'오답 재시험 목록':'시험 목록')+'</button>'
    click('returnHome',()=>{if(review){go(1);reviewHome(0)}else studyHome(s.random)})
    return
  }
  q=s.index
  $('question').innerHTML='<div id="paper"></div>'
  const item=s.plan?.[q]||lookup.get(s.ids[q])
  if(s.review)studySpeed=1
  renderChunkQuiz(item,s.ids.length,null,m=>state.stars.includes(m.id))
  window.scrollTo(0,0)
}
click('examBack',()=>{if(studySession?.review){go(1);reviewHome(0)}else studyHome(!!studySession?.random)})
window.addEventListener('pageshow',e=>{if(e.persisted&&page===2&&studySession)studySession.review?go(1):studyHome(!!studySession.random)})
function reviewCards(){
  const cards=new Map(chunkCards().map(m=>[chunkKey(m),m]))
  for(const m of state.marks)if(m.full===false&&!cards.has(chunkKey(m)))cards.set(chunkKey(m),m)
  return [...cards.values()].filter(m=>graded(m)||state.marks.includes(m))
}
function attemptLabel(ok){return ok?'정답 기록 완료':'오답 · 오답 목록 등록'}
function wrongCards(){
  return reviewCards().filter(m=>state.stats[m.id]?.wrongActive)
    .sort((a,b)=>(state.stats[b.id]?.wrongAt||0)-(state.stats[a.id]?.wrongAt||0))
}
async function changeWrong(m,task){
  const s=state.stats[m.id]
  if(!s||task!=='dismiss-wrong'||!confirm('오답 목록에서 해제할까요? 표시한 취약점은 유지돼요.'))return
  const old=s.wrongActive;s.wrongActive=false
  try{await save();if(page===1&&wrongPracticeActive)review()}
  catch{s.wrongActive=old}
}
async function toggleReviewExcluded(m,keepPicker=false){
  const s=state.stats[m.id]
  if(!s)return
  const old=s.reviewExcluded;s.reviewExcluded=!old
  try{await save();if(page===1){if(wrongPracticeActive)review(keepPicker);else reviewHome(0)}}
  catch{s.reviewExcluded=old}
}
let wrongPracticeActive=false, wrongReason=-1
function weaknessCards(kind){
  return kind===0?reviewCards().filter(m=>state.stats[m.id]?.translationBlocked):
    kind===1?reviewCards().filter(m=>state.stats[m.id]?.pronunciationBlocked):wrongCards()
}
function reviewHome(tab=3,kind=-1,chosenId){
  stopReview();stopSample()
  const host=$('reviewHome')
  wrongPracticeActive=tab===3;wrongReason=kind
  $('manualReview').hidden=tab!==2&&tab!==3
  host.innerHTML='<div class="studyTabs">'+['오답 연습','오답 재시험','표현장','오답대책실'].map((t,i)=>'<button class="'+([3,0,1,4][i]===tab?'on':'')+'">'+t+'</button>').join('')+'</div><div id="reviewBody"></div>'
  ;[...host.firstChild.children].forEach((b,i)=>b.onclick=()=>reviewHome([3,0,1,4][i]))
  if(tab===3){
    reviewHidden=false;reviewTranslation=true
    review()
    if(chosenId){const m=reviewItems.find(x=>x.id===chosenId);if(m)selectReview(m)}
    return
  }
  if(tab===2){review();return}
  if(tab===1)return notebook()
  const body=$('reviewBody')
  if(tab===4){
    for(const [kind,title] of [[-1,'오답 구절'],[1,'발음모름 · 안 들린 부분'],[0,'해석안됨 · 바로 직역 안 됨']]){
      const list=weaknessCards(kind)
      const card=document.createElement('article')
      const head=document.createElement('div');head.className='row'
      const label=document.createElement('b');label.textContent=title
      const count=document.createElement('strong');count.textContent=list.length+'구절'
      head.append(label,count);card.append(head)
      if(kind>=0){
        const total=list.reduce((n,m)=>n+(state.stats[m.id][kind===0?'translationWords':'highlightedWords']?.length||tokens({en:excerpt(m)}).length),0)
        const info=document.createElement('small');info.textContent='표시한 단어 '+total+'개 (전체 표시 포함)';card.append(info)
      }
      for(const m of list){
        const b=document.createElement('button');b.className='weaknessEntry'
        paintMarkedWords(m,b,null)
        b.onclick=()=>reviewHome(3,kind,m.id)
        card.append(b)
      }
      if(!list.length){const empty=document.createElement('p');empty.className='info';empty.textContent='등록된 구절 없음';card.append(empty)}
      body.append(card)
    }
    return
  }
  const all=wrongCards(), eligible=all.filter(m=>!state.stats[m.id]?.reviewExcluded),excluded=all.filter(m=>state.stats[m.id]?.reviewExcluded)
  body.innerHTML='<article class="dueCard"><small>오답 재시험 대상</small><h2>'+eligible.length+'구절</h2><button id="dueStart" class="blue wideStudy" '+(!eligible.length?'disabled':'')+'>오답 재시험 시작</button></article>'
  click('dueStart',()=>beginStudy(eligible.map(m=>({parts:[m]})),false,true))
  if(excluded.length){
    const list=document.createElement('details');list.id='excludedReview';list.innerHTML='<summary>재시험 제외 · '+excluded.length+'구절</summary>'
    for(const m of excluded){
      const row=document.createElement('p');row.className='row'
      const label=document.createElement('span');label.textContent=excerpt(m)
      const button=document.createElement('button');button.textContent='다시 포함';button.onclick=()=>toggleReviewExcluded(m)
      row.append(label,button);list.append(row)
    }
    body.append(list)
  }
  if(state.marks.some(m=>m.full==null)){
    body.insertAdjacentHTML('beforeend','<button id="savedRanges" class="wideStudy">저장한 A–B 구간</button>')
    click('savedRanges',()=>{reviewType=0;reviewHome(2)})
  }
}
// Migrate membership before discarding legacy counts and scheduling fields.
function migrateStats(stats){
  let changed=false
  for(const s of Object.values(stats||{})){
    if('total' in s||'wrong' in s||'history' in s||'stage' in s||'dueAt' in s||'lastWrong' in s||'wrongExcluded' in s){
      if(s.tested==null)s.tested=!!(s.total||s.history?.length)
      if(s.firstOK==null&&s.total&&s.history?.length===s.total)s.firstOK=s.history.at(-1).ok
      if(s.lastResult==null&&typeof s.history?.[0]?.ok==='boolean')s.lastResult=s.history[0].ok
      if(s.wrongActive==null)s.wrongActive=!!(s.wrong>0&&!s.wrongExcluded)
      if(s.wrongActive&&s.wrongAt==null)s.wrongAt=s.lastWrong?.time||s.history?.find(h=>!h.ok)?.time||0
      for(const k of ['total','wrong','history','stage','dueAt','lastWrong','wrongExcluded'])delete s[k]
      changed=true
    }
    if(s.highlightedWords?.length&&s.pronunciationBlocked==null){s.pronunciationBlocked=true;changed=true}
  }
  return changed
}
const markFields={sound:['pronunciationBlocked','highlightedWords'],meaning:['translationBlocked','translationWords']}
function paintMarkedWords(m,host,mode,onWord,classes=[]){
  const s=state.stats[m.id]||{}
  const has=(kind,i)=>{const [flag,words]=markFields[kind];return !!s[flag]&&(!s[words]?.length||s[words].includes(i))}
  host.replaceChildren()
  tokens({en:excerpt(m)}).forEach((word,i)=>{
    if(i)host.append(' ')
    const w=document.createElement(mode?'button':'span')
    w.className='reviewWord '+(classes[i]||'')
    w.textContent=word
    w.classList.toggle('markSound',has('sound',i))
    w.classList.toggle('markMeaning',has('meaning',i))
    if(mode){w.type='button';w.dataset.highlightWord=String(i);w.setAttribute('aria-pressed',String(s[markFields[mode][1]]?.includes(i)||false));w.onclick=()=>onWord(i)}
    host.append(w)
  })
}
function markControls(m,box,wordsHost,classes=[]){
  let mode=null,busy=false
  box.className='markControls'
  box.innerHTML='<div class="markTools"><button data-mark="meaning">해석안됨</button><button data-clear="meaning" aria-label="해석 표시 지우기">×</button><button data-mark="sound">발음모름</button><button data-clear="sound" aria-label="발음 표시 지우기">×</button></div>'
  function render(){
    const s=state.stats[m.id]||{}
    for(const kind of Object.keys(markFields)){
      const b=box.querySelector('[data-mark="'+kind+'"]'),clear=box.querySelector('[data-clear="'+kind+'"]')
      b.setAttribute('aria-pressed',String(!!s[markFields[kind][0]]));b.classList.toggle('editing',mode===kind)
      clear.hidden=!s[markFields[kind][0]]
      b.disabled=clear.disabled=busy
    }
    paintMarkedWords(m,wordsHost,mode,i=>{if(!busy)update(mode,'word',i)},classes)
  }
  async function update(kind,action,i){
    if(busy)return
    const s=state.stats[m.id]??={},[flag,words]=markFields[kind]
    const before={...s},oldMode=mode
    if(action==='clear'){delete s[flag];delete s[words];if(mode===kind)mode=null}
    else if(action==='word'){
      const next=new Set(s[words]||[]);if(next.has(i))next.delete(i);else next.add(i)
      s[flag]=true;s[words]=[...next].sort((a,b)=>a-b)
    }else{
      mode=mode===kind?null:kind
      if(!s[flag])s[flag]=true
      else{render();return}
    }
    busy=true;render()
    try{await save()}catch{state.stats[m.id]=before;mode=oldMode}
    finally{busy=false;if(box.isConnected)render()}
  }
  for(const kind of Object.keys(markFields)){
    box.querySelector('[data-mark="'+kind+'"]').onclick=()=>update(kind,'mode')
    box.querySelector('[data-clear="'+kind+'"]').onclick=()=>update(kind,'clear')
  }
  render()
}
function noteKey(n){return JSON.stringify([n.lid,n.start,n.end,n.indices])}
function mergeNotes(current,incoming,known){
  check(Array.isArray(incoming))
  const notes=new Map()
  for(const n of incoming){
    const l=known.get(n.lid)?.[1]
    check(l&&Number.isInteger(n.start)&&Number.isInteger(n.end)&&n.start>=0&&n.end>=n.start&&n.end<tokens(l).length&&
      Array.isArray(n.indices)&&n.indices.length>0&&n.indices.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=n.end-n.start&&(!i||v>n.indices[i-1]))&&
      typeof n.meaning==='string'&&n.meaning.length<=2000&&typeof n.memo==='string'&&n.memo.length<=4000&&typeof n.star==='boolean'&&typeof n.variant==='boolean')
    notes.set(noteKey(n),{lid:n.lid,start:n.start,end:n.end,indices:n.indices,meaning:n.meaning,memo:n.memo,star:n.star,variant:n.variant})
  }
  for(const n of current)notes.set(noteKey(n),n)
  return [...notes.values()]
}
function noteMark(n){
  const p=library().find(p=>p.lines.some(l=>l.id===n.lid))
  if(!p)return
  const m={pid:p.id,lid:n.lid,start:n.start,end:n.end,variant:n.variant,full:false}
  m.id=checkedPart(source(m),m.start,m.end)?.id||chunkKey(m)
  return m
}
const cleanTerm=w=>w.replace(/^[“"‘(]+|[.,!?:;”"’)]+$/g,'')
const phraseOf=(m,indices)=>{const words=tokens({en:excerpt(m)});return indices.map(i=>cleanTerm(words[i])).join(' ')}
async function playNote(m,b){
  try{if(page===1)reviewAudio.pause();await prepareChunk(m);await listen(m,b)}catch{toast('구절 음원을 열지 못했어요.')}
}
function notebook(){
  const body=$('reviewBody')
  body.innerHTML='<input type="search" id="studySearch" placeholder="표현·뜻·메모 검색"><div class="studyTabs">'+['전체','단어','숙어'].map(t=>'<button>'+t+'</button>').join('')+'</div><div id="noteList"></div>'
  let filter=0
  const buttons=[...body.querySelectorAll('button')]
  function draw(){
    buttons.forEach((b,i)=>b.classList.toggle('on',i===filter))
    const host=$('noteList');host.replaceChildren()
    for(const n of (state.notes||[]).slice().reverse()){
      const m=noteMark(n)
      if(!m||![true,n.indices.length===1,n.indices.length>1][filter])continue
      const term=phraseOf(m,n.indices)
      if(![term,n.meaning,n.memo].join(' ').toLowerCase().includes($('studySearch').value.toLowerCase().trim()))continue
      const item=document.createElement('article')
      item.innerHTML='<div class="row"><button class="termOpen">'+esc(term)+'</button></div><p>'+esc(n.meaning||n.memo||excerpt(m))+'</p><div class="row"><small>'+(state.stats[m.id]?.wrongActive?'오답 구절':'')+'</small><button>▶ 구절 듣기</button></div>'
      const [edit,play]=item.querySelectorAll('button')
      edit.onclick=()=>editNote(m,n,true)
      play.onclick=()=>playNote(m,play)
      host.append(item)
    }
    if(!host.children.length)host.textContent='표시할 표현이 없어요.'
  }
  buttons.forEach((b,i)=>b.onclick=()=>{filter=i;draw()})
  $('studySearch').oninput=draw;draw()
}
function editNote(m,original,allowContext=false){
  const words=tokens({en:excerpt(m)})
  let indices=original?.indices.slice()||[], existing
  sheet('표현 정리','<div id="termWords">'+words.map(w=>'<button>'+esc(w)+'</button>').join(' ')+'</div><h2 id="termTitle"></h2><div class="row"><button id="termPlay">▶ 구절 듣기</button><button id="termDict">사전 검색 ↗</button><button id="termAI">AI 분석</button></div><label>뜻<textarea id="termMeaning" maxlength="2000" rows="2"></textarea></label><label>메모<textarea id="termMemo" maxlength="4000" rows="3"></textarea></label><div class="row"><button class="blue" id="termSave">표현장 저장</button><button id="termSend">Memory 전송</button></div><small id="termHint"></small>')
  const buttons=[...$('termWords').children]
  const term=()=>phraseOf(m,indices)
  const contiguous=()=>indices.every((j,i)=>!i||indices[i-1]+1===j)
  function draw(){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(indices.includes(i))))
    $('termTitle').textContent=term()||'단어나 숙어를 선택하세요'
    existing=state.notes?.find(n=>noteKey(n)===noteKey({...m,indices}))
    $('termMeaning').value=existing?.meaning||''
    $('termMemo').value=existing?.memo||''
    for(const id of ['termSave','termAI','termDict'])$(id).disabled=!term()
    $('termSend').disabled=!term()||!contiguous()
    $('termHint').textContent=contiguous()?'사전 검색 시 선택한 표현이 네이버 영어사전에 전달돼요.':'떨어진 단어는 표현장에만 저장할 수 있어요.'
  }
  buttons.forEach((b,i)=>b.onclick=()=>{
    if(($('termMeaning').value!==(existing?.meaning||'')||$('termMemo').value!==(existing?.memo||''))&&!confirm('선택을 바꾸면 저장하지 않은 뜻과 메모가 사라져요. 계속할까요?'))return
    indices=indices.includes(i)?indices.filter(x=>x!==i):[...indices,i].sort((a,b)=>a-b)
    draw()
  })
  draw()
  click('termDict',()=>window.open('https://en.dict.naver.com/#/search?query='+encodeURIComponent(term()),'_blank','noopener,noreferrer'))
  click('termPlay',()=>playNote(m,$('termPlay')))
  async function persist(){
    const n={lid:m.lid,start:m.start,end:m.end,variant:!!m.variant,indices:indices.slice(),meaning:$('termMeaning').value,memo:$('termMemo').value,star:existing?.star||false}
    const old=state.notes||[]
    state.notes=[...old.filter(x=>noteKey(x)!==noteKey(n)),n]
    try{await save()}catch{state.notes=old;return}
    existing=n
    if(page===1&&$('noteList'))notebook()
    return n
  }
  click('termSave',async()=>{if(await persist()){closeSheet();toast('표현장에 저장했어요.')}})
  click('termAI',async()=>{
    const n=await persist()
    if(!n)return
    askLoop(m,allowContext,term(),n)
  })
  click('termSend',async()=>{
    const batch={version:1,id:uid(),items:[{id:uid(),at:Date.now(),expression:term(),source:(allowContext?source(m).en:excerpt(m)).trim()}]}
    try{validateReadingHistory({sent:[],pending:[batch]})}catch{return toast('원문에 이어진 120자 이내의 표현을 선택하세요.')}
    if(await persist())confirmReading(batch)
  })
}
