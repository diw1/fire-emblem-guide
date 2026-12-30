import { chapters, supplies, rounds, orders, quests, dates, teamModes, teamFor, teamMilestones,
  stamp, parseDate, chapterAt, isDay, md, dayLabel, week, weekday, dayNo, period,
  dueEvents, candidates } from './route.mjs';

import {materials,deadlineTasks,dispatchLimit} from './field.mjs';

const $ = id=>document.getElementById(id);
const guideKey='fefw.theodora.hard.14.v1', daysKey='fefw.theodora.days.v1';
let local=true;
function read(key){
  try{
    const v=JSON.parse(localStorage.getItem(key));
    return v && typeof v==='object' && !Array.isArray(v)?v:null;
  }catch{local=false;return null;}
}
// The printable guide tracks these two under its additional recruits.
const oldSlots=[[15,'alt大刀'],[16,'alt皮特鲁']];
function readParty(){
  const party=read(guideKey) ?? {u1:true,u2:true,u3:true};
  for(const [id,key] of oldSlots)if(party[key])party['u'+id]=party['g'+id]=true;
  return party;
}
let saved=readParty();
let progress=read(daysKey) ?? {};
const query = new URL(location.href).searchParams;
const qChapter=chapters.find(c=>c.id===Number(query.get('chapter')));
const inRange=(c,day)=>c && dates.includes(day) && chapterAt(day).id===c.id;
const fromURL=parseDate(query.get('date')) ?? (inRange(qChapter,progress.date)?progress.date:qChapter?.start);
const qFame=Number(query.get('fame'));
if(Number.isInteger(qFame) && qFame>=1 && qFame<=12)progress.fame=qFame;
let d=fromURL ?? (dates.includes(progress.date)?progress.date:2);
let chapter=chapterAt(d);
let tick=0;
// Carry forward an old same-week check only if it belongs to this chapter.
function migratePeriod(){
  if(story() || period(d)===week(d))return;
  for(const id of bondIds){
    if(progress['firstDay'+id] && chapterAt(progress['firstDay'+id])?.id===chapter.id && progress['firstWeek'+id]===week(d)){
      progress['firstWeek'+id]=period(d);
      progress[weekKey(id)]=true;
    }
    if(progress['givenOn'+id] && chapterAt(progress['givenOn'+id])?.id===chapter.id && progress[weekKey(id,week(d))])
      progress[weekKey(id)]=true;
  }
}
let team,people,contactOrder,byId,bondIds,milestones;
function setTeam(mode){
  progress.team=teamModes.includes(mode)?mode:'original';
  team=teamFor(progress.team);
  people=team.members;
  contactOrder=team.contacts;
  byId=Object.fromEntries(people.map(p=>[p.id,p]));
  bondIds=contactOrder.filter(id=>byId[id].bond>1);
  milestones=teamMilestones(team);
}
setTeam(query.get('team')||progress.team);
const skills={
  1:'枪 → 重装步兵 → 卫士',2:'斧 → 重装步兵 → 铁甲骑兵',3:'黑魔法 → 萨满巫师 → 先知',
  4:'箭 → 弓箭手 → 狙击手',5:'枪、马术 → 骑甲鸵兵 → 荣光骑士',6:'白魔法 → 牧师 → 主教',
  7:'黑魔法、马术 → 萨满巫师 → 神鸵兵',8:'枪、飞行 → 天翼兵 → 驭龙兵',
  9:'箭、马术 → 弓箭手 → 森林骑士',10:'白魔法、马术 → 牧师 → 游唱诗人',
  11:'枪、飞行 → 天翼兵 → 驭龙兵',12:'格斗 → 斗拳手 → 勇士',
  13:'剑 → 恶棍 → 游侠',14:'箭、马术 → 战车兵',
  15:'斧 → 土匪 → 勇士',16:'箭 → 弓箭手 → 狙击手'
};
const shared = key=>/^(?:[ug]\d+|[ab]\d+|o[1-3]|poem|poemdone|golden|shirt[1-4]|bow[0-3])$/.test(key);
const owner = key=>shared(key)?saved:progress;
const done = key=>!!owner(key)[key];
const weekKey=(id,w=period(d))=>'week-'+w+'-gift'+id;
const support=()=>Object.fromEntries(bondIds.map(id=>[id,Number(progress['bond'+id])||1]));
const fame=()=>Number(progress.fame)||0;
const need=p=>'名声 '+p.fame+' · 支援 '+p.bond;
const points=rank=>rank>1?rank*1000-1200:0;
const story=()=>!isDay(d);
function node(tag,cls,txt){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(txt!=null)e.textContent=txt;
  return e;
}
function link(label,url,cls){
  const a=node('a',cls,label);
  a.href=url;
  return a;
}
function tell(text){
  $('notice').textContent=text;
  clearTimeout(tick);
  tick=setTimeout(()=>{$('notice').textContent='';},2300);
}
function store(updateGuide=false){
  progress.date=d;
  for(const [id,key] of oldSlots){
    if(saved['u'+id])saved[key]=true;
    else delete saved[key];
  }
  if(updateGuide){
    const c=chapter.id;
    saved.hire=String(c<=4?1:Math.min(c,12));
    saved.phase=String(c<=3?0:c===4?1:c<=7?2:c-5);
  }
  try{
    localStorage.setItem(daysKey,JSON.stringify(progress));
    localStorage.setItem(guideKey,JSON.stringify(saved));
  }catch{local=false;}
  $('warning').hidden=local;
  if(!local)$('warning').textContent='浏览器未开放本地保存。可先看清单，关闭网页前请另存进度。';
}
function urlFor(day){
  const u=new URL('./',location.href);
  u.searchParams.set('date',stamp(day));
  if(progress.team!=='original')u.searchParams.set('team',progress.team);
  return u.href;
}
function pinScroll(token){
  const find=()=>Array.from(document.querySelectorAll('[data-token]')).find(n=>n.dataset.token===token);
  const before=find();
  const y=before?.getBoundingClientRect().top;
  const focus=before && before===document.activeElement;
  paint();
  const after=find();
  if(!after || !before)return;
  if(focus)after.focus({preventScroll:true});
  if(y>=0 && y<innerHeight)window.scrollBy(0,after.getBoundingClientRect().top-y);
}
function mark(key,checked,token){
  if(checked)owner(key)[key]=true;
  else delete owner(key)[key];
  if(key==='fortune')progress.fortuneDay=checked?d:null;
  if(/^u\d+$/.test(key) && checked){
    const id=Number(key.slice(1));
    if(id>5)saved['g'+id]=true;
    tell(byId[id].name+'已入队');
  }
  const weekly=/^week-\d+-gift(\d+)$/.exec(key);
  if(weekly)progress['givenOn'+weekly[1]]=checked?d:null;
  if(/^g\d+$/.test(key)){
    const n=key.slice(1),tag='firstWeek'+n;
    if(checked){
      progress[tag]=period(d);
      progress['firstDay'+n]=d;
      progress[weekKey(n)]=true;
    }else{
      if(progress[tag]!=null)delete progress[weekKey(n,progress[tag])];
      delete progress[tag];
    }
  }
  store();
  pinScroll(token);
}
function choose(day,top=false){
  if(!dates.includes(day))return;
  d=day;
  chapter=chapterAt(day);
  migratePeriod();
  store(true);
  history.replaceState(null,'',urlFor(day));
  paint();
  if(top){
    window.scrollTo({top:0,behavior:'instant'});
    $('chapter').focus({preventScroll:true});
  }
}
function nextSteps(){
  const steps=milestones.filter(([day])=>day>d);
  if(chapter.id>=5 && chapter.id<=12){
    const more=bondIds.filter(id=>byId[id].first<=chapter.id && !done('u'+id) && (!done('g'+id) || support()[id]<byId[id].bond));
    if(more.length){
      const sunday=dates.find(n=>n>d && n<=chapter.end && weekday(n)===0);
      if(sunday && !steps.some(m=>m[0]===sunday)){
        const birthday=more.map(i=>byId[i]).find(p=>p.birthday>=sunday && week(p.birthday)===week(sunday));
        const tip=birthday?'周次刷新。给'+birthday.name+'留到 '+md(birthday.birthday)+' 再送。':
          '周次刷新，检查'+more.map(id=>byId[id].name).join('、')+'的礼物与聚餐。';
        steps.push([sunday,md(sunday)+' 周日',tip]);
      }
    }
    if(d<chapter.end && !steps.some(m=>m[0]===chapter.end))
      steps.push([chapter.end,md(chapter.end)+' 主战前','出发前交委托，核对下章要留的装备和材料。']);
  }
  return steps.filter(([n])=>!([313,315].includes(n) && done('fortune') && n!==313))
    .sort((a,b)=>a[0]-b[0]);
}
function dayLink([day,label,text]){
  const a=link('',urlFor(day),'previewlink');
  a.dataset.day=day;
  a.append(node('time','',label),node('span','',text));
  return a;
}
function renderTeam(){
  $('team').hidden=false;
  $('teamChoice').value=progress.team;
  $('unit15').classList.toggle('active',team.useAxe);
  $('unit16').classList.toggle('active',team.useBow);
  const note=team.useAxe?(done('u15')?'大刀已入队，剩下的雀鳝留给第 9 章战备。':'大刀替班迪兹。'+(done('g15')?'和女王同桌补到支援 2。':'第 5 章起送 30G 点心。')+'名声 5、支援 2，留 2 条雀鳝。'):'班迪兹名声 8、支援 1 可试邀，急用前排可换大刀。';
  $('teamNote').textContent=note+(team.useBow?' 皮特鲁替努佐，免留铁弓。':' 莉利安继续主弓，努佐第 9 章再收。');
  for(const li of $('timeline').children){
    const item=milestones.find(m=>m[0]===Number(li.dataset.day));
    if(item)li.querySelector('span').textContent=item[2];
  }
}
function updateAddress(){
  const here=new URL(location.href);
  if(fame())here.searchParams.set('fame',fame());else here.searchParams.delete('fame');
  if(progress.team!=='original')here.searchParams.set('team',progress.team);else here.searchParams.delete('team');
  history.replaceState(null,'',here.href);
}
function init(){
  $('teamChoice').onchange=e=>{
    setTeam(e.target.value);
    migratePeriod();
    store();updateAddress();paint();
    tell('已切换阵容，其他人的进度仍保留');
  };
  for(const c of chapters)$('chapter').add(new Option(c.label,c.id));
  $('fame').add(new Option('按章节',0));
  for(let i=1;i<=12;i++)$('fame').add(new Option('名声 '+i,i));
  $('chapter').onchange=e=>choose(chapters.find(c=>c.id===Number(e.target.value)).start);
  $('date').onchange=e=>choose(Number(e.target.value));
  $('prev').onclick=()=>choose(dates[dates.indexOf(d)-1]);
  $('next').onclick=()=>choose(dates[dates.indexOf(d)+1]);
  $('fame').onchange=e=>{progress.fame=Number(e.target.value);store();updateAddress();paint();};
  $('trim').onclick=()=>{progress.trim=!progress.trim;store();paint();};
  $('advance').onclick=()=>choose(nextSteps()[0]?.[0],true);
  $('share').onclick=async()=>{
    try{await navigator.clipboard.writeText(urlFor(d));tell('已复制链接，只包含游戏进度位置');}
    catch{window.prompt('复制当天链接',urlFor(d));}
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-day], #timeline li[data-day] a');
    if(!a || e.altKey||e.metaKey||e.shiftKey||e.ctrlKey||e.button)return;
    e.preventDefault();
    choose(Number(a.dataset.day ?? a.closest('li').dataset.day),true);
  });
  const update=()=>{
    if(local)saved=readParty();
    progress=read(daysKey) ?? progress;
    setTeam(progress.team);
    paint();
  };
  window.addEventListener('storage',e=>{if([guideKey,daysKey].includes(e.key))update();});
  window.addEventListener('pageshow',e=>{if(e.persisted)update();});
  migratePeriod();
  store(true);
  paint();
  document.documentElement.classList.add('ready');
  if(location.hash && $(location.hash.slice(1)))requestAnimationFrame(()=>$(location.hash.slice(1)).scrollIntoView());
}
function selectors(){
  const c=chapter.id;
  $('chapter').value=c;
  $('date').replaceChildren();
  if(story())$('date').add(new Option(c===13?'进入战争篇':'剧情战',d));
  else for(const x of dates.filter(x=>chapterAt(x)===chapter))$('date').add(new Option(dayLabel(x),x));
  $('date').value=d;
  document.querySelector('.selects').classList.toggle('story',story());
  $('datecaption').textContent=story()?'切换进度':'游戏内日期';
  $('date').hidden=story();
  $('prev').textContent=story()?'‹ 上一章':'‹';
  $('next').textContent=story()?'下一章 ›':'›';
  $('date').disabled=story();
  $('prev').disabled=d===dates[0];
  $('next').disabled=d===dates.at(-1);
  $('prev').title=$('prev').ariaLabel=story()?'上一章':'上一可行动日';
  $('next').title=$('next').ariaLabel=story()?'下一章':'下一可行动日';
  $('fame').disabled=story();
  $('fame').value=story()?0:fame();
  const hint=story()?(c<=3?'按剧情推进，第 4 章开始选日期。':'战争篇按出击场次推进，普通挖角已结束。'):
    c===4?'3/1–3/7　先拿装备和军团兵。3/8 开始送礼。':
    '本轮 '+fromNo(period(d))+'–'+fromNo(Math.min(dayNo(chapter.end),week(d)+6))+'　'+(weekday(d)===0?'今天周日，次数刷新。':d===chapter.start?'换章后检查新一轮次数。':'礼物每人一次，周日或换章刷新。')+
    (fame()?fame()===12?' 名声已满。':' 下一级累计需 '+points(fame()+1).toLocaleString('en-US')+' 点。':' 填入名声可调整招募提醒。');
  $('datehint').textContent=hint;
  $('dayno').textContent=chapter.label+(story()?'　/　剧情行动':'　/　'+dayLabel(d));
  $('daytitle').textContent=chapter.title;
  let plan=chapter.plan;
  if(team.useBow && c===6)$('daytitle').textContent='招西洛可，备皮特鲁';
  if((team.useAxe||team.useBow)&&c===9){
    $('daytitle').textContent=team.useBow?'七人出击，双法打虫':'收努佐，七人出击';
    plan=(team.useBow?'皮特鲁':'努佐')+'与莉利安轮换，两个法师优先打摆动幅度大的虫。第 9 章只有 7 席。';
  }
  if(d>406 && d<=410)plan='先别走远，4/10 中午要在帝都观战。检查洞窟调查、原初的结晶和幻之虫珍珠 2。';
  if(d>410 && d<=420)plan='抓紧处理第 6 章到期的支线。战备材料不够可以跨章再交。下一章记得给哪吒留 3 份沙虫肉。';
  if(chapter.id===12 && done('cai'))plan='对话已完成。按当前日期检查剩余的交涉和装备，离城前把物品分到个人背包。';
  $('opening').textContent=plan;
  $('trim').textContent=progress.trim?'显示已办':'隐藏已办';
  $('trim').setAttribute('aria-pressed',!!progress.trim);
  const next=nextSteps()[0];
  $('advance').hidden=!next;
  if(next)$('advance').textContent=(c<=3?'下一章 · ':'下一节点 · ')+next[1]+' →';
  document.title=(story()?chapter.label:md(d))+' '+$('daytitle').textContent+' · 女王线行动表';
  let nearest=milestones.filter(m=>m[0]<=d).at(-1)[0];
  for(const li of $('timeline').children){
    if(Number(li.dataset.day)===nearest)li.firstElementChild.setAttribute('aria-current','step');
    else li.firstElementChild.removeAttribute('aria-current');
  }
}
function fromNo(n){
  // Only calendar dates use day indices. This also covers a week crossing a chapter gap.
  const t=new Date(Date.UTC(2001,0,n));
  return (t.getUTCMonth()+1)+'/'+t.getUTCDate();
}

function row(key,title,detail='',badge='',tone=''){
  return {key,title,detail,badge,tone};
}
function section(title,items,tip='',url=null){
  if(!items.length)return;
  const checked=items.filter(item=>done(item.key)).length;
  if(progress.trim && checked===items.length)return;
  const group=node('section','step');
  const h=node('div','grouphead');
  h.append(node('h3','',title),node('span','count',checked+' / '+items.length));
  if(url)h.append(link('详情 ↗',url));
  group.append(h);
  if(tip)group.append(node('p','tip',tip));
  for(const item of items){
    const {key,title,detail,badge,tone}=item;
    if(progress.trim && done(key))continue;
    const label=node('label','todo '+tone+(done(key)?' complete':''));
    const box=node('input');
    box.type='checkbox';
    box.checked=done(key);
    box.dataset.token='action-'+key;
    box.dataset.key=key;
    box.onchange=()=>mark(key,box.checked,box.dataset.token);
    const body=node('span','item');
    const head=node('span','itemhead');
    if(badge)head.append(node('span','badge',badge));
    head.append(node('strong','',title));
    body.append(head);
    if(detail)body.append(node('span','detail',detail));
    label.append(box,body);
    group.append(label);
  }
  $('topics').append(group);
}
function alertLine(title,body,style=''){
  const note=node('div','notice '+style);
  note.append(node('b','',title),node('span','',body));
  $('pinned').append(note);
}
function calendarTasks(){
  $('pinned').replaceChildren();
  const due=dueEvents(d,saved,progress);
  if(isDay(d) && d===chapter.end && chapter.id<12)
    alertLine('本章最后一个自由行动日','先交付已做完的委托，检查出击人数。下一段从 '+md(chapters[chapter.id].start)+' 开始。');
  if(d>=308 && d<=321 && fame()===1 && !done('u6'))
    alertLine('先把名声升到 2','累计需要 800 点。完成支线后回城报告，给索绯雅送迦梅尔奶，补上第六人。');
  const special=[],last=[];
  for(const item of due){
    if(item.unit || (item.key==='fortune' && done('fortune') && progress.fortuneDay!==d))continue;
    const late=item.key==='cai'||item.key==='leda';
    if(!done(item.key)){
      if(late)alertLine(item.key==='cai'?'凯伊留到最后再找':'先别急着找蕾达',item.text,'critical');
      if(item.key==='duel')alertLine('今晚 18:00 回水晶宫','最迟 23:59。先找波拿帕尔特，再找门卫，赢得 500 名声。','critical');
      if(item.key==='stands')alertLine('中午 12:00 先观战','去帝都斗技场柜台，别直接推进到 18:00。全员枪术经验 +15、马术经验 +10。','critical');
      if(item.end===d && !late && (item.key.startsWith('stand') && item.key!=='stands'))alertLine('今天到期',item.title+'。'+item.note+'。');
    }
    (late?last:special).push(row(item.key,item.title,item.text,item.note,late?'delay':'event'));
  }
  if([313,315,320].includes(d)&&!done('fortune'))
    alertLine(d===320?'今天是本章最后一次占卜机会':'今天去看占卜剧情','看日历「古怪的占卜师」，去帝都市街旅舍东北找爱娜特莉亚。','critical');
  if(d>=318 && d<=320 && !done('night'))alertLine('夜间任务要留出白天回报的时间','「于夜晚出没的怪物」白天接、夜里打、白天交。3/21 中午进入主战。');
  if(d>=407 && d<=409 && !done('stands'))alertLine('4/10 中午要回帝都','斗技场柜台选「观战」。18:00 前结束，留在城里还能接上 4/11 的生日。');
  if(d>=418 && d<=420 && deadlineTasks.some(([k,,,end])=>end===6 && !done(k)))alertLine('第 6 章支线对照游戏日志','任务链先回报再接后续。最迟主战前办完，前两线已完成且日志里没有的可略过。');
  if(d>=401 && d<406 && !progress.duel)alertLine('4/6 晚上要回城','留出路程，提前找波拿帕尔特谈话。');
  if(d>=1016 && d<1018 && !progress.orchel && !progress.cai)alertLine('10/18 再办第二场外传','现在先找法毕欧，欧露赫露的任务还没开放。');
  section('今日限时',special);
  return last;
}
function chapterTasks(){
  const c=chapter.id;
  const todo=rounds[c].filter(([k])=>{
    if(k==='duelTalk')return d<406;
    if(k==='boat')return d<909;
    if(k==='jump')return d<728;
    if(k==='orbs')return d<913;
    if(k==='license' && fame() && fame()<8)return false;
    if(k==='late')return people.some(p=>!saved['u'+p.id]);
    return true;
  }).map(([key,title,detail])=>row(key,title,team.useAxe?detail.replace('班迪兹','大刀'):detail));
  if(c===4){
    const i=todo.findIndex(x=>x.key==='clothes');
    todo.splice(i,1,...[
      ['剑斗王服装 → 莉利安','力量 +1'],['阿加尔塔制服 → 波拿帕尔特','魔力 +1'],
      ['太阳神祭礼服 → 托比亚斯','技巧 +1'],['哈尔·哈里礼服 → 莱桑达','速度 +1']
    ].map(([n,b],i)=>row('shirt'+(i+1),n,'',b)));
    todo.unshift(row('formation','先完成军团兵教学','用计策同时牵制几个敌人，队友再逐个收尾。骑兵不能配军团兵，优先交给前排步兵。'),row('u4','莉利安加入后，先练箭','第 4 章教学入队，无需送礼。'),
      row('u5','莱桑达加入后，练枪和马术','第 4 章教学入队，无需送礼。'));
  }
  if(!team.useBow && c>=6 && c<=8 && !saved.u9)todo.push(row('iron'+c,'用菱花 ×6 换普通铁弓 ×1',
    '第 6、7、8 章各换一把，留给努佐。当前已记 '+[6,7,8].filter(i=>progress['iron'+i]).length+' / 3 把。别卖掉或锻造。','第 '+(c-5)+' 把'));
  if(c===13)todo.push(row('bow3','第三部再把试作品 11 号升到 +3','战魂石 ×10 和 3,000G，射程增至 2–3。','第三部'));
  if(c===4){
    const outfits=todo.filter(x=>x.key.startsWith('shirt'));
    section('本章先办',todo.filter(x=>!outfits.includes(x)),'','./guide.html#dlc');
    section('分配四套服装',outfits,'整备 → 更改外观。四套服装都不增加重量。','./guide.html#dlc');
  }else section(c<=3?'按顺序打这一关':c===13?'战前整备':'本章先办',todo);
}
function recruitment(){
  const c=chapter.id;
  const active=candidates(d,saved,fame(),support(),people);
  if(c<5 || c>12)return;
  const gifts=[],weekly=[],hires=[],meal=[],pending=[];
  const pointsById=support();
  const questsToShow=[];
  for(const id of contactOrder){
    const p=active.find(x=>x.id===id);
    if(!p)continue;
    const thisWeek=progress['firstWeek'+id]===period(d) && p.contacted;
    const isBirthday=p.birthday===d;
    const reserve=p.birthday>d && week(p.birthday)===week(d);
    const key=weekKey(id);
    const skipGiftForBirthday=reserve && !done(key) && (!p.contacted || !p.canBond);
    if(skipGiftForBirthday)alertLine('本周先给'+p.name+'留一次礼物',md(p.birthday)+' 生日当天再送'+p.gift+'。'+(p.contacted?'现在可以先和女王聚餐。':'先把礼物备好。'));
    if(isBirthday && !(p.canBond && p.contacted)){
      if(done(key) && progress['givenOn'+id]!==d && progress['firstDay'+id]!==d)
        alertLine(p.name+'生日 · 本周已送礼','本周不能重复送，今天改去聚餐。');
      else if(!done(key))alertLine('今天是'+p.name+'的生日','送'+p.gift+'，再和女王同桌吃饭。');
    }
    if(!p.contacted || thisWeek){
      gifts.push(row('g'+id,p.name+' · '+p.gift,
        (skipGiftForBirthday?'留到 '+md(p.birthday)+' 再送。':'')+p.shop,
        (isBirthday&&!done(key)?'生日 · ':'')+need(p)));
    }
    if(p.contacted && !p.canBond){
      if(!thisWeek && !skipGiftForBirthday)
        weekly.push(row(key,p.name+' · '+p.gift,p.shop,(isBirthday?'生日 · ':'')+'支援 '+pointsById[id]+' → '+p.bond));
      meal.push(p);
    }
    if(!p.contacted)continue;
    if(p.canFame && p.canBond){
      if(quests[id])questsToShow.push(p);
      const stepsDone=!quests[id] || done(quests[id].at(-1)[0]);
      if(stepsDone)hires.push(row('u'+id,'邀请'+p.name+'入队',p.join,need(p)));
    }else{
      const missing=[];
      if(!p.canFame)missing.push(fame()?'名声 '+fame()+' → '+p.fame:'建议第 '+p.target+' 章，名声 '+p.fame);
      if(!p.canBond)missing.push('支援 '+pointsById[id]+' → '+p.bond);
      pending.push(p.name+'　'+missing.join('，'));
    }
  }
  section('首礼与交涉门槛',gifts,'先送礼再邀请。每人每周只能送一次，首礼也算。推荐礼物缺货时，可先用普通礼物开交涉。','./guide.html#hire');
  if(meal.length){
    const targets=meal.map(p=>p.name);
    weekly.push(row('meal-'+period(d),'旅舍聚餐 · 女王＋'+targets.slice(0,2).join('＋'),
      (targets.length>2?'还有'+targets.slice(2).join('、')+'。有剩余菜单再分桌，女王每桌都要在。':'')+'每道菜单每周一次。用完次数后，按游戏中的数字更新下方支援。','本周'));
  }
  section('本周补支援',weekly,'先送礼，再聚餐。周日或换章刷新，达标就停。','#ranks');
  for(const p of questsToShow){
    section(p.name+' · '+need(p),quests[p.id].map(x=>row(...x)),
      p.id===10?'三件事要分三次接，交一件再接下一件。':p.id===16?'先接委托，取回幻之津吉后再交付。':'先交涉接下委托，别直接去拿抄本。',p.id===16?'#unit16':'./guide.html#hire'+p.id);
  }
  section('现在核对并邀请',hires,(fame()?'按你选的名声和支援列出。':'按计划章节提醒，先核实游戏里的数字。')+'看到正式入队后再勾选。','./guide.html#hire');
  if(pending.length){
    const pane=node('section','step hold');
    pane.append(node('h3','','还差什么'));
    for(const p of pending)pane.append(node('p','',p));
    pane.append(link('更新支援等级 ↓','#ranks'));
    $('topics').append(pane);
  }
  if(!active.length && people.every(p=>saved['u'+p.id]))
    section('全员已到齐',[row('partyCheck','核对出击队和技能','优先给下一场要出击的人分配武器和考试票。')],'','./guide.html#deploy');
}

function beforeBattle(){
  const c=chapter.id;
  const tips={
    4:['城内周活动做完再出发','主战结束后检查谁到 10 级。第 5 章要用名声 2 招治疗，记得回城交支线。'],
    5:['派兵采集的主力先召回','能带 6 人。给索绯雅留一席。主战等下雨停炮，利用空档清路障，雨停前补好前排。'],
    6:['检查第一把普通铁弓','铁弓先收好给努佐。去异教徒洞窟打沙虫，给哪吒留 3 份肉。'],
    7:['确认亚历珊德拉剧情已推进','下月要招两名飞兵。先把两人的礼物和飞行训练需要的武器留好。'],
    8:['核对三把普通铁弓','下章给努佐。少了就去查武器店库存，每把原价 1,500G。'],
    9:['七人出击，先做完七月交涉','下一段直接到 8/25。尽量在本章凑齐奥琳琵娅的支援 3。'],
    10:['出击前清点宝珠携带位','双飞各空一格，提前查好撤退路线。未完成的长途任务留到下一章优先办。'],
    11:['长途任务收尾，准备离城','10/16 开始先找法毕欧。城外外传、招人和采购都完成后再找凯伊。']
  };
  if(team.useBow){
    tips[6]=['给皮特鲁和卡塔妮雅补支援','不用换铁弓。去异教徒洞窟打沙虫，给哪吒留 3 份肉。'];
    tips[8]=['先确认皮特鲁的委托','名声 7、支援 3，再接任务去艾基纳山。已入队就留足箭术训练。'];
  }
  if(tips[c] && (c<=5 || dayNo(chapter.end)-dayNo(d)<=3))
    section('主战前',[row('before'+c,...tips[c])],'','./guide.html#deploy');
}
function battlePrep(){
  const id=chapter.id;
  if(!supplies[id])return;
  const todo=materials.filter(m=>m.ch===id).map(m=>row(m.key,'交付 '+m.name+' ×'+m.qty,
    m.first+'（'+m.mode1+' '+m.rate1+'%）或'+m.other+'（'+m.mode2+' '+m.rate2+'%）。'+m.tip,
    '名声 +'+m.renown));
  let tip=supplies[id][2];
  if(team.useBow&&id===5)tip='先核对教学菱花。已选皮特鲁，不需要为努佐多收 18 朵。';
  if(team.useAxe&&[5,6,7,8,9].includes(id)&&!done('u15'))tip+=' 招大刀另留 2 条雀鳝，与第 9 章的 10 条分开。';
  section('本章战备',todo,'每项 5,500G，可以跨章交。'+tip,fieldUrl('stock'));
}
function fieldUrl(anchor=''){
  const url=new URL('./supply.html',location.href);
  url.searchParams.set('chapter',Math.min(12,Math.max(5,chapter.id)));
  if(isDay(d) && chapter.id>=5)url.searchParams.set('date',stamp(d));
  if(progress.team!=='original')url.searchParams.set('team',progress.team);
  if(fame())url.searchParams.set('fame',fame());
  url.hash=anchor;
  return url.href;
}
function notices(){
  const c=chapter.id;
  $('brief').hidden=c<4||c>12;
  $('fieldlink').href=fieldUrl();
  $('gearlink').href=fieldUrl('clothes');
  $('briefGo').href=fieldUrl();
  if(c===4){
    $('briefTitle').textContent='扩充票第二弹 · 四套服装';
    $('briefText').textContent='自由行动进鞑古席翁自动收到。整备 → 更改外观，四件可分别穿。';
    $('briefGo').href=fieldUrl('clothes');
    $('briefGo').textContent='服装怎么拿 →';
  }else if(c>=5&&c<=12){
    const nr=materials.filter(m=>m.ch<=c&&!done(m.key)).length;
    $('briefTitle').textContent=(fame()?'名声 '+fame()+' · 可同时派 '+dispatchLimit(fame())+' 队':'战备增强 · 每章两项')+'　'+nr+' 项未勾';
    $('briefText').textContent=c===5?'西桥白鳟，东南峡谷备下章材料。看占卜、买亚曼菊，3/21 中午前回报。':
      c===6?(d<=406?'4/6 晚特别赛，4/10 中午观战。':d<=410?'4/10 斗技场观战。':'先交第 6 章限时任务。')+'招兵先去雷基亚镇，异教徒洞窟派兵收玉钢。':
      '已交的战备在两边同步。查采集点、下章备货和士兵招募。';
    $('briefGo').textContent=c<=6?'看路线、限时和招兵 →':'派兵与路线 →';
  }
}
function sideQuests(){
  const c=chapter.id;
  if(c>=5 && c<=7){
    const meat=[];
    if(!saved.u13){
      const token=c===7?'worm':'wormVisit'+c;
      meat.push(row(token,'去异教徒洞窟打沙虫',
        '从赞塔关到沃丹岭停一下，往北进洞。亲自打普通敌群，沙虫会混在里面。清完就勾本章，换章后再来。','第 '+c+' 章'));
    }
    if(c>=6)meat.push(row('portMeat','港口老人 · 令人怀念的苦味',
      '3/22 起到帝都下层港口接，5/28 主战前交 5 份。按任务日志决定是否做。奖励太阳石 ×2、3,000G 和 80 名声。','可选'));
    const tip=saved.u13?'哪吒已入队，只看支线是否还在。':done('portMeat')?'哪吒还要 3 份，名声 6、支援 2。':'哪吒先留 3 份。另做港口支线才需再攒 5 份。单章不保证凑齐。';
    section('沙虫肉 · 换章刷新',meat,tip,fieldUrl('worm'));
  }
  if(c!==5&&c!==6)return;
  const list=deadlineTasks.filter(t=>t[3]===c).map(([key,name,tip])=>row(key,name,tip,c===5?'3/21 前':'4/20 前'));
  section(c===5?'本章到期的城内委托':'主战前要回报的支线',list,'前两线已完成的共通任务可能自动结算，按本线日志查漏。',fieldUrl('timing'));
  if(c===5){
    section('提前接第三条路线的支线',[
      row('startPearls','查「幻之虫珍珠」和「不祥的献祭集团」','后者去日落堡垒。两项都做过，再看「幻之虫珍珠 2」是否出现。'),
      row('startCave','先交亚曼菊，再接洞窟调查','第 6 章结束前还要交「原初的结晶」，别等第 7 章才去买花。')
    ],'',fieldUrl('trails'));
  }
}
function roster(){
  const current=people.filter(p=>done('u'+p.id)).length;
  $('tally').textContent=current;
  $('roster').replaceChildren();
  for(const p of people){
    const k='u'+p.id;
    const b=node('button',done(k)?'joined':'',p.name);
    b.type='button';
    b.dataset.token='roster-'+k;
    b.setAttribute('aria-pressed',String(done(k)));
    b.title=(done(k)?'已加入，点按可撤销':p.first<=4?'第 '+p.first+' 章剧情加入':need(p));
    b.onclick=()=>mark(k,!done(k),b.dataset.token);
    $('roster').append(b);
  }
  const count=chapter.id<=3?3:chapter.id===4?5:14;
  $('roster').nextElementSibling.textContent=count===3?'开局三人按剧情预选。后续点人名即可标记或撤销入队。':progress.team==='original'?'点人名标记或撤销入队，与招募表共用进度。':'点人名标记或撤销入队。切换阵容会保留每人的记录。';
  const filters=support();
  const focus=document.activeElement?.id;
  $('ranks').hidden=chapter.id<5 || chapter.id>12;
  $('supports').replaceChildren();
  for(const id of bondIds){
    const p=byId[id], key='bond'+id;
    const l=node('label','rank');
    l.append(node('span','',p.name),node('small','',done('u'+id)?'已入队':'目标 '+p.bond));
    const s=node('select');
    s.id=key;
    s.setAttribute('aria-label',p.name+'的支援等级');
    for(let n=1;n<=5;n++)s.add(new Option('支援 '+n,n));
    s.value=filters[id];
    s.onchange=()=>{progress[key]=Number(s.value);store();paint();};
    l.append(s);
    $('supports').append(l);
  }
  if(focus && /^bond\d+$/.test(focus))$(focus)?.focus({preventScroll:true});
}
function overview(){
  $('preview').replaceChildren();
  const steps=nextSteps().slice(0,3);
  for(const m of steps)$('preview').append(dayLink(m));
  if(!steps.length)$('preview').append(link('查两路分队和训练方案 →','./guide.html#deploy'));
  $('battle').replaceChildren();
  if(chapter.id===13)$('battle').append(node('p','micro','首战上前 10 人，第二章起上 14 人。'));
  for(const id of orders[chapter.id].map(team.swap)){
    const a=link('',(id>14?'':'./guide.html')+'#unit'+id,'build');
    a.append(node('b','',byId[id].name),node('span','',skills[id]));
    $('battle').append(a);
  }
  if(chapter.id>=5 && chapter.id<=12){
    const subs=[];
    if(team.useAxe && chapter.id<=7)subs.push('打慢速物理兵可用大刀换莱桑达，赶路时换回来。');
    if(team.useBow && chapter.id<=10)subs.push('远射地图让皮特鲁和莉利安轮换。');
    $('battle').append(node('p','micro',subs.join('')+'暂未入队的席位先用同职能队员替代。点名字看详细转职。'));
  }
}
function paint(){
  selectors();
  renderTeam();
  notices();
  $('topics').replaceChildren();
  const last=calendarTasks();
  chapterTasks();
  recruitment();
  sideQuests();
  battlePrep();
  beforeBattle();
  section('全部办完再对话',last);
  if(!$('topics').children.length)$('topics').append(node('p','allclear','本阶段的清单已勾完。按游戏进度切换章节或日期。'));
  roster();
  overview();
}
init();
