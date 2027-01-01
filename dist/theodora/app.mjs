import { chapters, supplies, rounds, orders, quests, dates, teamModes, teamFor, teamMilestones,
  stamp, parseDate, chapterAt, isDay, md, dayLabel, week, weekday, dayNo, period,
  dueEvents, candidates } from './route.mjs';

import {materials,deadlineTasks,dispatchLimit,fieldStore,covered,reserveChapter,adviceFor,dispatchTips} from './field.mjs';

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
let stock=read(fieldStore)?.stock||{};
const supplied9=()=>covered(9,saved,stock);
function materialStatus(m){
  if(done(m.key)||stock[m.key]==null)return '';
  const missing=Math.max(0,m.qty-(Number(stock[m.key])||0));
  return missing?'还缺 '+missing:'备齐待交';
}
const query = new URL(location.href).searchParams;
const qChapter=chapters.find(c=>c.id===Number(query.get('chapter')));
const inRange=(c,day)=>c && dates.includes(day) && chapterAt(day).id===c.id;
const fromURL=parseDate(query.get('date')) ?? (inRange(qChapter,progress.date)?progress.date:qChapter?.start);
// A catch-up link merges only the confirmed chapter 8 hand-ins and recruits.
// Remove the preset after the first load so later manual changes survive reloads.
const catchUp=query.get('done')==='a8,b8,u8,u11' && chapterAt(fromURL)?.id===8;
if(catchUp){
  for(const key of ['a8','b8','u8','g8','u11','g11'])saved[key]=true;
  progress.bond8=Math.max(Number(progress.bond8)||1,3);
}
// Apply the stock preset once per save. Keep later edits and actual hand-ins.
if(catchUp&&query.get('ready')==='9'&&!progress.stock9Applied){
  stock=reserveChapter(9,saved,stock);
  try{
    localStorage.setItem(fieldStore,JSON.stringify({...read(fieldStore),stock}));
    progress.stock9Applied=true;
  }catch{local=false;}
}
const qFame=catchUp?Math.max(Number(progress.fame)||0,8):Number(query.get('fame'));
if(Number.isInteger(qFame) && qFame>=1 && qFame<=12)progress.fame=qFame;
let d=fromURL ?? (dates.includes(progress.date)?progress.date:2);
if(catchUp&&dates.includes(progress.date)&&progress.date>d)d=progress.date;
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
  if(fame())u.searchParams.set('fame',fame());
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
function stockMilestone([day,label,text]){
  if(day===601&&done('u8')&&done('u11'))text='双飞已入队，查上级票、接巨兽和潮虫，先到大回廊';
  if(day===604&&done('a8')&&done('b8'))text='硬鱼和泥鳅已交，趁大潮补狗鱼或去西北备洛卡';
  if(supplied9()){
    if(day===604)text='大潮和植物加成，先看大回廊到达标记。'+(done('cleanseTrade')?'顺路采集即可':'缺狗鱼再去拉冬湖');
    if(day===619)text='人在西北先取密信、买净化剑。鱼和矿石只在顺路时补';
    if(day===624)text=(team.useBow||done('u9')?'':'给努佐留普通铁弓 3 把、鱼酱 1 份。')+'检查上级考试和解毒剂';
    if(day===718)text='鱼、矿石有加成，顺路查里尔鱼和海星石。有空去迷途之森拿宝珠';
  }
  return [day,label,text];
}
function nextSteps(){
  const steps=milestones.filter(([day])=>day>d).map(stockMilestone);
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
  const note=team.useAxe?(done('u15')?'大刀已入队，剩下的雀鳝留给第 9 章战备。':'大刀替班迪兹。'+(done('g15')?'和女王同桌补到支援 2。':'酒馆买微甜的烤点心 30G。')+'名声 5、支援 2，留 2 条雀鳝。'):'班迪兹名声 8、支援 1 可试邀，急用前排可换大刀。';
  $('teamNote').textContent=note+(team.useBow?' 皮特鲁替努佐，免留铁弓。':done('u9')?chapter.id===9?' 努佐已入队，可与莉利安同上双弓。':' 努佐已入队，和莉利安轮换。':chapter.id>=9?' 努佐可邀。送鱼酱，交普通铁弓 ×3。':' 莉利安继续主弓，努佐第 9 章再收。');
  for(const li of $('timeline').children){
    const item=milestones.find(m=>m[0]===Number(li.dataset.day));
    if(item)li.querySelector('span').textContent=stockMilestone(item)[2];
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
    if(local){
      saved=readParty();
      stock=read(fieldStore)?.stock||{};
    }
    progress=read(daysKey) ?? progress;
    setTeam(progress.team);
    paint();
  };
  window.addEventListener('storage',e=>{if([guideKey,daysKey,fieldStore].includes(e.key))update();});
  window.addEventListener('pageshow',e=>{if(e.persisted)update();});
  migratePeriod();
  store(true);
  paint();
  if(catchUp){
    const url=new URL(urlFor(d));
    url.searchParams.set('fame',fame());
    url.hash=location.hash;
    history.replaceState(null,'',url.href);
  }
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
  if(c===9){
    plan=julyPlan();
    $('daytitle').textContent=d===701&&supplied9()&&(!done('a9')||!done('b9'))?'先交战备，再往西到费扎恩关':d===709?'今天看预赛，明天再来':d===710?'中午看特别对决':
      !done('gate9')?'先到费扎恩关，看到勾再走':d>=729?'回报后进双通道，红门前拿箱':
      d>=722?'先交七月到期任务':d>=715?'打战帖，查虫珍珠':d>710?'清北线，回报再接任务':d>=707?'回帝都连看两场':'备沙漠黍，回城交涉';
  }
  if(d>406 && d<=410)plan='先别走远，4/10 中午要在帝都观战。检查洞窟调查、原初的结晶和幻之虫珍珠 2。';
  if(d>410 && d<=420)plan='抓紧处理第 6 章到期的支线。战备材料不够可以跨章再交。下一章记得给哪吒留 3 份沙虫肉。';
  if(chapter.id===12 && done('cai'))plan='对话已完成。按当前日期检查剩余的交涉和装备，离城前把物品分到个人背包。';
  if(c===7||c===8){
    plan=weeklyPlan();
    $('daytitle').textContent=c===7?
      d===507?'中午看预赛':d>=525?'回城交支线，准备白银骑士团战':!done('alley')?'先见亚历珊德拉，再去贫民窟':d<=506?'备战第七章，补哪吒支援':'交港口任务，备下章的鱼':
      d===615?'中午看预赛':d>=627?'大回廊雾战与迷途之森':!done('fog')?(done('u11')?'先去大回廊，确认到达':'收飞兵，先到大回廊'):d>=620&&d<624&&!done('osiris8')?'西北取信，顺路买净化剑':!progress.letter78?'跑完鱼酱任务，再决定密信交给谁':supplied9()?'准备雾战，核对出战队':'准备雾战和第九章战备';
  }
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
// A weekly route is a suggestion. Calendar deadlines, the player's task log and
// already reported objectives take precedence over an itinerary.
function julyPlan(){
  if(d===731)return done('gate9')?'12:00 截止。南侧休息点往南拿箱，北侧红门前先取安宁之露。击倒首领取矿，接着直接到 8/25。':'先看剩余回合。没到过费扎恩关就立刻赶去，已到过就核对任务标记。12:00 截止。';
  if(d===709)return done('stand709')?'第一场已看。留在帝都，补支援和整备。7/10 中午再来。':'12:00 去大斗技场前看预赛。看完留在帝都，明天中午还有一场。';
  if(d===710&&!done('stand710'))return '12:00 看「白发鬼对死亡宣告者」。错过昨天也能看今天的，看完再向北出发。';
  if(d>=729)return '最后一轮。复查费扎恩关 ✓，先交风弓和密信两条任务链，再练兵送礼。建议 7/30 回报完，7/31 中午截止。';
  if(d===707||d===708)return '优先回帝都。7/9、7/10 连续两天 12:00 在大斗技场前选「观战」。先交战备，再训练和聚餐。';
  if(d===701){
    const left=materials.filter(m=>m.ch===9&&!done(m.key));
    const delivery=left.length?'去帝都上层找波拿帕尔特交'+left.map(m=>m.name+' ×'+m.qty).join('、')+'。':'战备已交。';
    return delivery+(team.useBow?'皮特鲁与莉利安轮换。':done('u9')?'努佐已加入，练箭术和马术。':'给努佐鱼酱，交 3 把普通铁弓。')+'办完送礼、观剧，再往西到费扎恩关。';
  }
  if(!done('gate9'))return '先查「前往昆仑之乡」进度。帝都向西，经凯恩关、索鲁特北关到焚草沙丘以西的费扎恩关。到过即可离开，先别启动主线。';
  if(d<707)return '任务已打勾。西边焚草沙丘备沙漠黍，托巴霖村可补 10 份。净化剑在西北另一条路，建议 7/8 前回城。';
  if(d<715)return '先看 7/31 到期清单。交过战帖 1，去中层广场接战帖 2，北上达玛先海岬。买拉朗可顺访帕恩朵拉港都。';
  if(d<722)return '战帖 2 回报后查「幻之虫珍珠 3」，两种合计 8 颗。7/17 半价练兵，7/18 钓鱼、采矿。有空再回迷途之森。';
  if(d<726)return '先清 7/31 到期的旧任务。已结案再去南边法乌努斯之森，西南鲁贝斯之森派兵补毒石。奥琳琵娅每办完一趟要回城再接。';
  return '现在优先回报。密信二选一，已交一边就收手。可延到 9/16 的支线先放一放，7/29 还有最后一轮活动。';
}
function weeklyPlan(){
  const c=chapter.id;
  if(c===7){
    if(d===528)return '中午进主战。先交 5/28 到期支线，召回要出击的军团兵。三名牧师倒齐后才能打亚历珊德拉。';
    if(d>=525)return '建议 5/27 前交完港口、日落堡垒和亚曼菊的任务。5/28 中午开战，战备缺料可留到下章。';
    if(d===507&&!done('stand507'))return '这轮先观战。中午去大斗技场找接待员，别把时间推到 18:00。';
    if(d>=504&&d<=506&&!done('stand507'))return '给 5/7 中午留出回城时间。先清近处的委托，再决定是否去异教徒洞窟。';
    if(d===421)return (done('alley')?'已看过隐藏事件。':'先找亚历珊德拉，去贫民窟看闪圈。')+'今天的送礼、训练和聚餐先用掉，明天周日又刷新。';
    if(d<429)return '东南先走雷基亚镇、送行岩、佩鲁萨海岬。沿路留意日落堡垒和亚曼菊。缺泥鳅先派到帝都东桥。';
    if(d<=506)return '西南先取梅古雷兹之沙，回港口报告再去留赞堡垒。顺路到阿奇纽村、拉冬湖，回帝都检查老人委托。';
    if(d<513)return '看港口委托还差多少肉。' + (done('u13')?'哪吒已入队，按支线需要补。':'哪吒先留 3 份。')+'缺肉再去西北异教徒洞窟，东北索纳伊岭打完战帖记得回报。';
    if(d<520)return '回报约帕和战帖后，去贫民窟接奇石委托。能拿风弓和雕像任务。若 5/28 到期任务未完，先办那些。';
    return '本周先收尾港口任务，核对太阳果和肉鲣。泥鳅 35、硬鱼 10 可以留到 6 月再补。';
  }
  if(d===630)return done('fog')?'雾战限 20 回合。三处装置分开用，击破努佐两管血。战后按蝴蝶数 1 → 3 → 2 → 1 → 3 走。':'先看剩余回合与任务栏，大回廊还没打勾就立即前往。逾期未到有重玩本章的风险。';
  if(d>=627)return '复查大回廊到达 ✓，给前排带解毒剂，召回出战队。鱼酱与密信来不及可留到 7/31 前回报。';
  if(d===615&&!done('stand615'))return '本轮先去大斗技场观战，再处理密信或收集。看完还可以继续在城里办事。';
  if(d>=612&&d<=614&&!done('stand615'))return '先留够回城时间。6/14 祭典可半价训练、聚餐，次日 12:00 去大斗技场。';
  const both=done('a8')&&done('b8');
  if(both&&done('u8')&&done('u11')&&d<610){
    return (!done('fog')?'下层先接巨兽、潮虫。西南观月岭打巨兽，再到大回廊确认到达 ✓。':'大回廊已到。回城报告巨兽，再去东北虫穴清潮虫。')+
      (done('cleanseTrade')?'':'拉冬狗鱼够 3 条就去旺达尔商会换净化剑。')+'上级票优先看主力的合格率。';
  }
  if(d<603)return (done('u11')?'飞兵已入队。':'先送鞑古扎鼠尾粟，邀亚历珊德拉。')+
    (team.useBow?'下层接巨兽、潮虫。':'下层接巨兽、潮虫，查普通铁弓。')+
    (done('cleanseTrade')?'':'拉冬狗鱼留 3 条换净化剑。')+'本轮城内活动先做，6/3 又刷新。';
  if(!done('fog'))return '第一趟先到帝都西南，观月岭打巨兽，再到托利托帕特尔大回廊。看主线目的地打勾后再离开。';
  if(d<610&&both)return '本章战备已交。回城报告巨兽，再去东北虫穴清潮虫。'+(supplied9()?'提前派队备第 10、11 章。':'西北路上开始收洛卡和雀鳝。');
  if(d<610)return '大回廊已经到过。拉冬湖同时收泥鳅和狗鱼，顺路在莱伊·欧港买缺的鱼酱，出海补硬鱼。回城报告巨兽任务。';
  if(d<617)return '东北虫穴打潮虫，巨兽、潮虫两项都回报。中层旅舍交鱼酱 ×5，再接密信。6/14 留在帝都。';
  if(d>=620&&d<624&&!done('osiris8'))return '还在西北就经贝尼拉关去马恩城郭找喜欢占卜的男性，向西到欧西利斯村买净化剑。六月、七月各能买一把，单价 3,000G。';
  if(d<624&&both&&progress.letter78)return '密信和战备已交。优先让两名飞兵练枪术和飞行，按库存重新派队，出战前收回军团兵。';
  if(d<624)return progress.letter78?'密信已交，检查硬鱼与泥鳅。第 9 章先备西北两项。':'密信任务接到手再去西北无人仓库。先查「幻之虫珍珠」第一件，回城交给一方，建议留档，另一路会关闭。';
  if(both&&supplied9())return '最后一轮周活动。第 9 章两项已备齐，留到 7/1。清点解毒剂，召回出战队。6/30 雾战限 20 回合。';
  return '最后一轮周活动。备好洛卡 35 和柯夏鲁雀鳝 10，清点解毒剂。6/30 雾战限 20 回合。';
}
function midAlerts(){
  const c=chapter.id;
  if(c===7){
    if(!done('alley')&&(d===421||d>=525))
      alertLine('仅第 7 章 · 恶徒的袭击','中层市街道具店上方先和亚历珊德拉说话，再去下层贫民窟，靠近小地图上闪动的圆圈。','critical');
    if(d>=524 && ['thieves7','portMeat','sunset7','flower7'].some(k=>!done(k)))
      alertLine('5/28 中午前核对游戏日志','检查盗贼、老人、献祭集团、亚曼菊四件。土壤调查本身可晚交，但会卡住港口后续。');
    if(d===504 && team.useAxe && done('u15'))alertLine('今天是大刀生日','已入队，可用微甜的烤点心补支援，随手送即可。');
  }
  if(c===8&&!done('fog'))alertLine('6/30 前必须到过大回廊','萨拉基亚站往东偏北，主线「前往托利托帕特尔大回廊」打勾就能离开。到期还没去过可能要重玩本章。','critical');
  if(c===9&&!done('gate9'))alertLine('7/31 中午前必须到过费扎恩关','帝都以西、托巴霖村附近。任务栏目标打勾就能离开。已到过请在「本章先办」勾选。','critical');
  if(d>=705&&d<=708&&(!done('stand709')||!done('stand710')))alertLine('7/8 回城，连续两天中午观战','7/9 剑术 +25、箭术 +20。7/10 斧术 +15、格斗术 +10。两场分别去接待员处办理。');
  for(const [day,back,title,bonus] of [[507,504,'5/7','箭术 +15、重装术 +10'],[615,612,'6/15','斧术 +25、马术 +20'],[709,709,'7/9','剑术 +25、箭术 +20'],[710,710,'7/10','斧术 +15、格斗术 +10']]){
    if(done('stand'+day))continue;
    if(d>=back&&d<day)alertLine(title+' 中午要在帝都','建议前一天回城。大斗技场接待员选「观战」，全员'+bonus+'。');
    if(d===day)alertLine('12:00–17:59 · 先去观战','大斗技场前接待员 → 观战。全员'+bonus+'。若已过时，直接看下一项。','critical');
  }
  if(c===9&&d>=722){
    const left=['sunFruit9','soil7','shadow9','blade9','fruit7','duelist7','ore7'].filter(k=>!done(k)).length;
    if(left)alertLine('7/31 截止 · 还有 '+left+' 条旧委托未勾','先查已完成记录。已继承的可直接勾掉。交约帕、战帖后才能接奇石。密信另查下方选择。');
  }
  if(c===9&&!progress.letter78&&d>=724)alertLine('7/31 前看密信任务','巨兽与潮虫回报 → 旅舍交 5 份鱼酱 → 接任务去无人仓库。选好收信人再交。');
  if(c===10&&progress.letter78==='knight'&&!done('assassin10'))alertLine('骑士线 · 9/16 前完成暗杀','「其名为达·米纳」和密信都要先完成。暗杀逾期会断开阳炎的勋章。','critical');
}

function weeklyWork(){
  const c=chapter.id;
  if(![7,8,9].includes(c))return;
  const rank=fame(), weekId=period(d);
  const active=people.filter(p=>p.bond>1&&p.first<=c&&!done('u'+p.id)&&(support()[p.id]||1)<p.bond);
  const focus=active.sort((a,b)=>Number(a.fame>rank)-Number(b.fame>rank)||a.fame-b.fame);
  const first=focus[0]?.name;
  const work=[];
  if((c===8||c===9)&&rank>=7)work.push(row('theatre78','剧场接待员 · 首次对话','有「在剧场享受感动的时光」就交，名声 +10。','名声 7'));
  if((c===8||c===9)&&rank>=8)work.push(row('spa78','公共浴场接待员 · 首次对话','对话完成「在公共浴场收获美丽与健康」，名声 +10。周日和节日可看特别温泉。','名声 8'));
  const play=d<=610?'盗贼马斯卡利纳':d<=627?'被诅咒的戒指':d<=714?'与你重逢':'亚拉格的七试炼';
  const training=c===7?'女王枪 B → 卫士，莉利安箭 B → 狙击手，索绯雅白 B → 主教。哪吒剑 C → 恶棍，剑 B → 游侠。':c===9?
    (team.useBow?'皮特鲁箭 B 考狙击手。':'努佐箭 B、马术 D 考森林骑士。')+
    (team.useAxe?'大刀斧 B 考勇士。':'莉利安箭 B 考狙击手。')+'缺票先给主力。索绯雅白 B 考主教，之后练白 A。':
    (team.useAxe?'大刀斧 C 转土匪，斧 B 转勇士。':'')+(done('u8')&&done('u11')?'双天翼兵练枪 B、飞行 C，卡塔妮雅优先考驭龙兵。':'两名飞兵先到枪 C、飞行 D，再冲枪 B、飞行 C。')+'托比亚斯补斧 B、重装 E+、马术 D。';
  work.push(row('training78-'+weekId,'训练先补转职差距，再聚餐',training+(rank>=9?' 名声 9 开第 5 队。':rank>=7?' 名声 7 起训练倍率 2.5 倍。':' 快升名声 7 时先交战备再训练。'),'本轮'));
  if((c===8||c===9)&&rank>=7)work.push(row('play78-'+weekId,first?'女王与'+first+'一起观剧':'本周剧场 · 查支援或出演',
    '今天演《'+play+'》。'+(first?'未入队也能邀，优先选感想相同的两人。':'支援够了就先查交涉。')+(rank>=8?'本轮看戏和出演二选一。':'名声 8 可出演。'),'本轮'));
  work.push(row('send78-'+weekId,'情报 → 派兵情报，满载就收回重派',
    '野外优先回复或解毒计策的队，看获得量旁的上升标记。D 阶最多 10／相性好 12，C 阶 14／16。途中也要查，不必等周日。','巡查'));
  section('本周训练和采集',work,'周日 0 点、换章各刷新一次城内活动。训练周六也半价，聚餐等周日或节日。',fieldUrl('order'));
}
function letterChoice(){
  const pane=$('choice78');
  pane.replaceChildren();
  pane.hidden=false;
  const label=node('label','','密信交给了谁？');
  label.htmlFor='recipient';
  const select=node('select');
  select.id='recipient';
  select.dataset.token='choice-letter';
  for(const [v,t] of [['','还没交 · 不预选'],['knight','下层港口 · 可疑的骑士'],['captain','上层游乐区 · 百夫长丹尼艾鲁']])select.add(new Option(t,v));
  select.value=progress.letter78||'';
  select.onchange=()=>{
    if(select.value)progress.letter78=select.value;
    else delete progress.letter78;
    store();
    pinScroll('choice-letter');
    tell(progress.letter78?'已记录交信对象，会在后续章节提醒':'已清除网页上的交信记录');
  };
  pane.append(label,node('p','tip','游戏里只能交一方，建议交前另存档。这里仅记录结果，改选不会改变游戏。'),
    node('p','tip','先在已完成任务中查第 4 章「幻之虫珍珠」第一件。前两线已完成的共通任务可继承。若各线都错过，后续可能断掉，建议交百夫长。'),
    node('p','letter-pick','前置齐就选骑士 · 1,000G、名声 +30。第 10 章完成暗杀，后续可拿阳炎的勋章，剑、弓命中至少 5 伤害。'),
    node('p','letter-other','百夫长 · 名声 +200、中级考试票证。后续「不能干涉的交易」拿乌兹钢 ×2。'),select);
  const follow=progress.letter78==='knight'?'已记骑士线。第 10 章 9/16 前要完成「没有理由的暗杀」。':progress.letter78==='captain'?'已记百夫长线。第 10–11 章查「不能干涉的交易」。':'先做鱼酱任务，任务出现后再拿信。';
  pane.append(node('p','tip',follow),link('看两条路线的前置和奖励 ↗',fieldUrl('letter')));
}
function extraQuests(){
  const c=chapter.id;
  if(c===7){
    section('先交港口任务 · 5/28 前',[
      row('soil7','港口士兵 → 梅古雷兹聚落残迹','取梅古雷兹之沙，回报「聚落残迹的土壤调查」。本身到第 9 章，但先交才能接盗贼。','+50'),
      row('thieves7','港口村民 → 留赞堡垒','接「击退阿奇纽的盗贼」，打完回报得约帕 ×5。留一枚给贫民窟市民。','+30'),
      row('portMeat','港口老人 → 令人怀念的苦味','先完成盗贼委托。交沙虫肉 ×5 换太阳石 ×2、3,000G。'+(done('u13')?'哪吒已入队。':'缺肉先给哪吒留 3 份，老人只用多出来的。'),'+80'),
      row('sunset7','不祥的献祭集团 · 日落堡垒','上层下参道神官接，击败希西娅的秘印，回报得黑魔术指南书。','+50'),
      row('flower7','花瓣承载的心意 · 亚曼菊 ×1','中层市街接。亚曼村市场 50G，买好回报。上一章的洞窟调查已过期。','+50')
    ],'第三条线可能已结算共通任务，先对照游戏日志。建议 5/27 回报，别压到主战。',fieldUrl('port7'));
  }
  if(c===8||c===9){
    section('旧委托查漏 · 7/31 前回报',[
      row('sunFruit9','提振精神的树果 · 中层市街男仆','阳光花园首次探索有恩黎艾特。已用掉可查梅西利纳大农园市场，原价 1,000G。交 1 颗。','+50'),
      row('soil7','聚落残迹的土壤调查 · 下层港口士兵','接任务后去梅古雷兹聚落残迹取沙，再回报。后续盗贼、老人两项已在 5/28 截止。','+50'),
      row('shadow9','蠢动的异形之影 · 上层下参道西侧神官','去死将之塚打倒怪物，回报拿玉钢。顺路收毒石。','+80'),
      row('blade9','赫赫有名的必杀剑 · 中层露天摊街剑斗士','交必杀剑 ×1，雷基亚镇武器店 3,000G。还给你 4,000G 和铁斧。这里不要交净化剑。','+30')
    ],'先看已完成记录，继承的直接勾掉。风弓和密信两条链也在 7/31 到期。',fieldUrl('due89'));
  }
  if([7,8,9].includes(c)){
    section('接力拿风弓 · 7/31 前',[
      row('fruit7','贫民窟市民 · 给约帕 ×1','优先用盗贼任务的奖励。不够去阿奇纽村市场 500G。完成「游子思念的味道」得醋渍球根，可送哪吒。','+50'),
      row('duelist7','中层广场 · 天下无双的战帖','找可疑男子，去东北索纳伊岭打倒真剑众，回报后再接下一步。','+50'),
      row('ore7','贫民窟罗语 · 开采奇石的委托','前两项都回报，再接任务去西南库加大森林带找乌拉诺矿 ×3。回来换风弓。','+80'),
      row('sculpt7','「传奇雕刻家的遗产」· 先接任务','交矿后去上层下参道找帝国兵。雕像可分趟取，交齐得马术、重装术、飞行术指南书各一本。','10/24 前')
    ],'先接委托再找材料。前两项顺序不限，雕像的期限更晚。',fieldUrl('statues'));
  }
  if(c>=7&&c<=12&&done('sculpt7')){
    section('四座雕像 · 可分趟收',[
      row('statueWest','西 · 戈拉草原带','找茱拉雕像。'),
      row('statueNorth','北 · 乌兹纳岭','找卡拉雕像。'),
      row('statueSouth','南 · 布隆提斯湖','找幽·法丝雕像。'),
      row('statueEast','东 · 索雷尔神殿主殿','找芙托娜雕像。'),
      row('statueReport','上层下参道找帝国兵回报','收齐交付拿 5,000G、100 名声和三本指南书。')
    ],'可留到 10/24 离城前，跑其他任务时顺路取。',fieldUrl('statues'));
  }
  if(c===8||c===9){
    if(!progress.letter78)section('密信前置 · 7/31 前',[
      row('beast8','下层旺达尔商会 → 观月岭','接「全身长满毛的巨兽」，往西南打暴食巨兽，回来向旅行商人报告。','+80'),
      row('bugs8','下层西侧士兵 → 虫穴','接「驱除潮虫的委托」，往东北打完回报。虫珍珠先留着，第 9 章另有任务。','+50'),
      row('garum8','中层旅舍富豪 · 交鱼酱共 5 份','前两项都回报才出现「鱼酱、鱼酱、鱼酱！」。普通鱼酱可重复，酒馆每章 3 份，缺量去港口。奖励 8,000G 和混合药。','+100'),
      row('warehouse8','接密信委托 → 无人仓库','接到委托再去西北，在无人仓库探索拿「盖有红印的密信」。回城交信前另存档。','别先交')
    ],(c===8?'先确认大回廊已到达。':'先确认费扎恩关已到达。')+'密信只能交一方。',fieldUrl('letter'));
    letterChoice();
  }
  if(c>=8&&c<=10){
    const later=[row('tools8','失窃的咒术道具 · 中层广场门前','找咒术道具商人，接任务去秘奥祭坛，打哈尔·哈里战士拿旧道具。交还得白魔术指南书、1,500G。','+80')];
    if(c>=9)later.push(
      row('duelist9','天下无双的战帖 2 · 中层广场','先回报战帖 1。找可疑男子接第二封，往北去达玛先海岬打真剑众，回城交差。','+50'),
      row('pearls9','幻之虫珍珠 3 · 曼达朗商人','先查「幻之虫珍珠 2」与战帖 2 的完成记录。普通、大粒合计 8 颗，回报拿 10,000G 和雷石 ×2。','+50'),
      row('forestQuest9','有人消失的森林 · 下层贫民窟猎人','接委托后去南边法乌努斯之森打缠影咒术师团，回报拿 4,000G、霉拉拉 ×3。','+50'));
    section('有余力再办 · 9/16 前回报',later,c===10?'本章结束前回报。':'先处理 7/31 到期项。进入第 10 章后仍能接着办。',fieldUrl('later9'));
  }
  if(c>=9&&c<=11)section('顺路办 · 10/15 前回报',[
    row('tavern9','第三条线 · 不来酒馆的酒客','前两线已过第一部，先回报虫珍珠 3。找下层酒馆门前店员，去菲那渔村和嘉斯托洛说话，回来拿鲜红赤烧。','+50'),
    row('laran9','神明吃的东西 · 上层茱拉神殿','问参拜者，去帕恩朵拉港都买拉朗 ×1，3,000G。回报给 6,000G 和东方漆黑绢。','+50')
  ],'拉朗可在北上打战帖 2 时买。酒客委托要先把前置交掉。',fieldUrl('later9'));
  if(c>=10&&c<=12&&progress.letter78){
    const items=[];
    const knight=progress.letter78==='knight';
    if(c===10||(!knight&&c===11))items.push(row('damina10','先交「其名为达·米纳」','核对「幻之虫珍珠」第一件。下层贫民窟接「巨鸟出现了！」，布隆提斯湖打完回报。上层下参道接委托，交达·米纳装备合计 2 件。'));
    if(knight&&c===10)items.push(row('assassin10','本章务必完成「没有理由的暗杀」','下层升降机接待员附近找骑士。去姆兹拉尸洞打倒伊诺并回报，过章会断掉勋章支线。','9/16 前'));
    if(knight&&c===11)items.push(row('key11','完成「充满回忆的家」','先做「讨伐狂暴的魔像」，再接任务。贝涅托那许村买翼狮子钥匙 8,000G。','10/15 前'));
    if(knight&&c>=11)items.push(row('medal11','回收不明物品的委托','确认第 10 章的暗杀和「充满回忆的家」都已完成，再到伊亚佩托斯大洞窟取女爵的宝剑，交付拿阳炎的勋章。','10/24 前'));
    if(!knight&&c<=11)items.push(row('trade10','完成「不能干涉的交易」','去梅拉库岭击败供货者，交弗拉玛，获得乌兹钢 ×2。','10/15 前'));
    section('密信后续 · '+(knight?'骑士线':'百夫长线'),items,'按你在第 8、9 章记录的交信对象显示。',fieldUrl('letter'));
  }
}


function calendarTasks(){
  $('pinned').replaceChildren();
  const due=dueEvents(d,saved,progress);
  midAlerts();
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
      if(item.end===d && !late && (item.key.startsWith('stand') && item.key!=='stands' && ![507,615,709,710].includes(d)))alertLine('今天到期',item.title+'。'+item.note+'。');
    }
    const prepDone=done('a8')&&done('b8')&&supplied9();
    const tip=prepDone&&item.key==='tide604'?
      (done('cleanseTrade')?'已换净化剑。':'缺拉冬狗鱼再去拉冬湖，留 3 条换净化剑。')+'先确认大回廊到达，今天不用绕去西北采洛卡。':
      prepDone&&['tide619','tide718'].includes(item.key)?
      '顺路去帕恩朵拉鱼巢补里尔鱼，或去挪亚洞窟补海星石。亲自探索一次共 10 件，混合点看实际收获。人在西北就先办密信、净化剑。':
      prepDone&&item.key==='tide704'?'先确认到达费扎恩关，缺沙漠黍可去焚草沙丘亲采。里尔鱼没够再顺路出海。':
      item.key==='tide604'&&done('a8')&&done('b8')?
      '硬鱼和泥鳅已交。'+(done('cleanseTrade')?'':'若缺拉冬狗鱼，拉冬湖有 20%。')+'西北贝拉托利之谷探索洛卡，一次合计 10 件。':
      item.key==='tide619'&&done('a8')&&done('b8')?'西北取信时到佐托湖补雀鳝，备齐后去马恩城郭问欧西利斯村。':item.text;
    (late?last:special).push(row(item.key,item.title,tip,item.note,late?'delay':'event'));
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
  if(c===7&&fame()>=8)todo.push(row(...rounds[8].find(([k])=>k==='license')));
  if(c===9&&fame()>=8&&!done('license'))todo.push(row(...rounds[8].find(([k])=>k==='license')));
  if(c===8&&fame()>=8&&done('u8')&&done('u11'))todo.push(row('wings8','双天翼兵 · 先看枪术、飞行，再用上级票',
    '卡塔妮雅优先。两人沿用枪术，目标枪 B、飞行 C。驭龙兵也接受斧 B。35 级是推荐值，看合格率再考。抢票时先给常上场的人，另一位继续天翼兵。'));
  if(c===8&&!done('garum8')&&!progress.letter78)todo.push(row('fish8','核对鱼酱库存，预留 5 份','酒馆礼物商人每章 3 份，每份原价 50G。缺额可第 9 章再买，先别拿去送人。'));
  if(c===8&&!team.useBow&&!done('u9'))todo.push(row('bowKit8','清点行囊 · 3 把普通铁弓和 1 份首礼','7/1 努佐用。漏换可看帝都武器店的普通版，或去利贝拉村 750G 一把、欧连斯镇每把 1,125G、每章两把。少一把还可在七月补换。鱼酱另外留一份，不能挪用任务的 5 份。'));
  if(c===9&&!team.useBow&&!done('u9'))todo.push(row('bowKit9','努佐 · 下层酒馆先买一份鱼酱，核对铁弓 ×3','名声 6、支援 1。查行囊后再补缺口。商会本章菱花 ×6 可换一把，帝都武器店普通版 1,500G 限一把，欧连斯镇 1,125G／把、每章两把。'));
  if(!team.useBow && c>=6 && c<=8 && !saved.u9)todo.push(row('iron'+c,'旺达尔商会 · 菱花 ×6 换普通铁弓 ×1',
    '第 6、7、8 章各换一把。已勾兑换 '+[6,7,8].filter(i=>progress['iron'+i]).length+' 次。另买的看行囊，凑够 3 把就停，先别锻造。'+(c>=7?'漏换查帝都武器店，普通版 1,500G，库存 1 把。':''),'第 '+(c-5)+' 把'));
  if(c===13)todo.push(row('cleanseWar2','战争篇第 2 章 · 先截住东侧带剑帝国兵','敌人会撤退，开局先查掉落标记。阿格里斯关之战可拿净化剑＋1。'),
    row('cleanseWar6','战争篇第 6 章 · 与莱菈之战','中部偏西查修道会兵掉落的净化剑＋1。救世篇欧西利斯村另有净化剑＋2，5,000G 一把。'));
  if(c===9)todo.push(row('stock10','第 10 章提前备 · 沙漠黍 35、毒石 35','往西过关到焚草沙丘采沙漠黍。西南鲁贝斯之森派队收毒石，缺量看东北虫穴。先收本章缺的，再把空队调过去。'));
  if(c===10&&!done('ring10'))todo.push(row('ring10','可选 · 再进北侧通道','第 9 章第一次进北侧通道只有安宁之露。现在回去可找幻影戒指。'));
  if(c===13)todo.push(row('bow3','第三部再把试作品 11 号升到 +3','战魂石 ×10 和 3,000G，射程增至 2–3。','第三部'));
  if(c===4){
    const outfits=todo.filter(x=>x.key.startsWith('shirt'));
    section('本章先办',todo.filter(x=>!outfits.includes(x)),'','./guide.html#dlc');
    section('分配四套服装',outfits,'整备 → 更改外观。四套服装都不增加重量。','./guide.html#dlc');
  }else section(c<=3?'按顺序打这一关':c===13?'战前整备':'本章先办',todo,'',[7,8,9].includes(c)?fieldUrl('c'+c):null);
  if(c===8||c===9){
    const swords=[
      row('cleanseTrade','旺达尔商会 · 拉冬狗鱼 ×3 换净化剑','下层港口，先看库存。第 6 章起只有一把，已换就勾。拉冬湖有泥鳅 75%、狗鱼 20%，另可去神谕瀑布 20% 或布隆提斯湖 15%。','一次'),
      row('osiris'+c,'欧西利斯村武器店 · '+(c===8?'六月':'七月')+'一把','帝都西北，贝尼拉关需名声 6。到马恩城郭找喜欢占卜的男性，向正西到村里。顺便问小孩子标出拜纳绿洲。'+(c===8?'本章建议 6/19 钓鱼后再去。':'村里已补货。7/9 只观战，场上那把拿不到。'),'3,000G')
    ];
    section('净化剑 · 按需收集',swords,'商会兑换跨章共用一次，村里每章一把。已有足够的剑就略过。',fieldUrl('swords89'));
    if(c===9)section('可选 · 回迷途之森',[
      row('orb9','跟蓝蝴蝶走三次，到第四区开箱','这次不数蝴蝶。拿翠岚宝珠后离开，错过也可下章再来。')
    ],'本次回访和法乌努斯之森的猎人委托是两处不同地点。',fieldUrl('forest9'));
  }
}
function recruitment(){
  const c=chapter.id;
  const active=candidates(d,saved,fame(),support(),people);
  if(c<5 || c>12)return;
  const gifts=[],weekly=[],hires=[],meal=[],pending=[];
  const pointsById=support();
  const questsToShow=[];
  const priority=c===7?[13,8,15,16,10]:c===8?[11,8,15,13,16,10]:c===9?[9,15,10,8,11,13,16]:[];
  for(const id of new Set([...priority,...contactOrder])){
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
    7:['确认隐藏剧情和到期委托','5/28 中午前检查「恶徒的袭击」、港口支线和出击军团兵。下章才招亚历珊德拉。'],
    8:['核对三把普通铁弓','下章给努佐。少了就去查武器店库存，每把原价 1,500G。'],
    9:['七人出击，先做完七月交涉','7/31 中午进入主线，战后直接跳到 8/25。先交到期支线，复查关口打勾。奥琳琵娅名声 9、支援 3，三趟来不及可留到下章。'],
    10:['出击前清点宝珠携带位','双飞各空一格，提前查好撤退路线。未完成的长途任务留到下一章优先办。'],
    11:['长途任务收尾，准备离城','10/16 开始先找法毕欧。城外外传、招人和采购都完成后再找凯伊。']
  };
  if(team.useBow){
    tips[6]=['给皮特鲁和卡塔妮雅补支援','不用换铁弓。去异教徒洞窟打沙虫，给哪吒留 3 份肉。'];
    tips[8]=['先确认皮特鲁的委托','名声 7、支援 3，再接任务去艾基纳山。已入队就留足箭术训练。'];
  }
  if(tips[c] && (c<=5 || dayNo(chapter.end)-dayNo(d)<=3))
    section('主战前',[row('before'+c,...tips[c]),...(
      c===7?[row('priests7','六人出击，分路拆掉三名牧师','四名友军管左边，主力打中右。尽量同回合收掉第 2、3 名。女王最大 HP 会掉，退后轰土。'),row('alex7','破盾后留火力打第二管','首领下马招增援，优先集火她。女王、迪托利希、蕾达都要保住。')]:
      c===8?[
        row('antidote8','八人出击，解毒剂给前排','20 回合内击败努佐。飞兵避开毒弓，先处理法师，给努佐第二管留输出。'),
        row('fan8a','第 1 回合 · 开起点旁上方装置','第 2 回合左上猎兵由 5 人减至 3 人。'),
        row('fan8b','第 7 回合前 · 开左边装置','最晚第 6 回合开。右下烈风诅咒师由 4 人减至 2 人。'),
        row('fan8c','第 12 回合前 · 接战努佐队或开下方装置','最晚第 11 回合二选一，起点左边不再刷 3 名猎兵。'),
        row('forest8','战后问波拿帕尔特，迷途之森按数量走','蝴蝶数 1、3、2、1、3。对应左、右、左、左、右。翠岚宝珠等七月再来。')]:
      c===9?[
        row('south9','费扎恩关开主线 → 南侧通道两箱','带解毒剂、重装特效武器。休息点往南的岔路别漏，收齐沙拉曼达、档案Ζ，再由东北出口进昆仑之乡。'),
        row('north9','村里交谈 → 北侧通道 · 红门前取安宁之露','按探测器红光找路，先拿箱并整备。靠近红门直接触发战斗，幻影戒指留到下章。'),
        row('boss9','先清附近变异个体，最后再碰首领','选红色大幅摆动的虫看黄色范围。优先物理打低防目标，免得低魔防前排连吃魔法和毒。触碰首领会引全场，留足行动打三管，夺矿即可。')]:
      [])],'',[7,8,9].includes(c)?fieldUrl('battle'+c):'./guide.html#deploy');
}
function battlePrep(){
  const id=chapter.id;
  if(!supplies[id])return;
  const todo=materials.filter(m=>m.ch===id).map(m=>row(m.key,'交付 '+m.name+' ×'+m.qty,
    materialStatus(m)==='备齐待交'?'备齐待交。去帝都上层找波拿帕尔特，报告后再打勾。':
    (materialStatus(m)?materialStatus(m)+'。':'')+m.first+'（'+m.mode1+' '+m.rate1+'%）或'+m.other+'（'+m.mode2+' '+m.rate2+'%）。'+m.tip,
    '名声 +'+m.renown));
  let tip=supplies[id][2];
  if(team.useBow&&id===5)tip='先核对教学菱花。已选皮特鲁，不需要为努佐多收 18 朵。';
  if(id===8&&done('a8')&&done('b8'))tip='本章已交完，640 点已计入现有名声。第 8 章主战再加 600，够升级就开下一档。';
  else if(id===8)tip='两项共 +640，主战另 +600。硬鱼、泥鳅够了，就调队到贝拉托利之谷收洛卡 35、佐托湖收雀鳝 10。';
  if(id===9)tip='两项共 +670，主战另 +700。'+(supplied9()?'按库存派队，先备第 10 章的沙漠黍和毒石，再备里尔鱼和海星石。':'收齐转焚草沙丘收沙漠黍 35、鲁贝斯之森派兵收毒石 35。');
  if(team.useAxe&&[5,6,7,8,9].includes(id)&&!done('u15'))tip+=' 招大刀另留 2 条雀鳝，与第 9 章的 10 条分开。';
  section('本章战备',todo,'每项 5,500G，可以跨章交。'+tip,fieldUrl('stock'));
  if(id===8&&done('a8')&&done('b8')){
    const next=adviceFor(id,saved,stock,fame()||7).send;
    const jobs=next.map(m=>row('prep8-'+m.key,m.first+' · '+m.name+' 还缺 '+m.missing,
      dispatchTips[m.key]||m.mode1+' '+m.rate1+'%。'+
        (m.key==='b9'&&team.useAxe&&!done('u15')?'大刀另留 2 条，先扣再填库存。':m.tip),
      '备第 '+m.ch+' 章'));
    section('提前派兵 · 满载就收回重派',jobs,
      (supplied9()?'第 9 章两项已备齐，7/1 再交。沙丘未开就等七月西行。':'')+
      '勾选只记已派队。在详情页填库存，够数就会换点。',fieldUrl('order'));
  }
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
  const quick=$('quick78');
  quick.hidden=![7,8,9].includes(c);
  if(!quick.hidden){
    const print=link(c===7?'7、8 章 PDF ↓':'8、9 章 PDF ↓',c===7?'./Theodora-78.pdf':'./Theodora-89.pdf');
    print.download='';
    quick.replaceChildren(link('派兵和库存',fieldUrl('order')),
      ...(c===7?[link('港口任务',fieldUrl('port7'))]:[link('净化剑',fieldUrl('swords89')),link(c===8?'密信二选一':'7/31 到期',fieldUrl(c===8?'letter':'due89'))]),
      link('主战打法',fieldUrl('battle'+c)),print);
  }
  $('gearlink').href=fieldUrl('clothes');
  $('briefGo').href=fieldUrl();
  if(c===4){
    $('briefTitle').textContent='扩充票第二弹 · 四套服装';
    $('briefText').textContent='自由行动进鞑古席翁自动收到。整备 → 更改外观，四件可分别穿。';
    $('briefGo').href=fieldUrl('clothes');
    $('briefGo').textContent='服装怎么拿 →';
  }else if([7,8,9].includes(c)){
    const extra=c===9?(team.useBow?'皮特鲁与莉利安轮换。':done('u9')?'努佐箭 B、马术 D 考森林骑士。':'努佐名声 6、支援 1，鱼酱首礼，交普通铁弓 ×3。'):
      c===7?(done('u13')?'哪吒已入队。':'哪吒名声 6、支援 2，先留肉 3。'):
      (done('u11')?'亚历珊德拉已入队。':'亚历珊德拉名声 6、支援 1。');
    const left=materials.filter(m=>m.ch===c&&!done(m.key));
    $('briefTitle').textContent=(fame()?'名声 '+fame()+' · 可派 '+dispatchLimit(fame())+' 队':'战备与招募')+'　'+
      (left.length?left.map(m=>m.name+(materialStatus(m)?' '+materialStatus(m):' ×'+m.qty)).join('、'):'本章战备已交');
    $('briefText').textContent=extra+(fame()===6?(done('u8')?'名声 7 开第 4 队，招募最高 C 阶。':'名声 7 开第 4 队，卡塔妮雅支援 3 就能邀。'):fame()===7?'名声 8 可考上级，优先练女王、莉利安和索绯雅。':fame()===8?'先查王都美盖拉的上级票。名声 9 开第 5 队。':fame()>=9?(done('u10')?'支援够了就把活动留给主力。':'奥琳琵娅支援 3 可接三趟委托。'):'先收本章材料，再给下章备货。');
    if(c===8&&done('a8')&&done('b8')){
      const need=adviceFor(c,saved,stock,fame()||7).send;
      const wings=done('u8')&&done('u11')?'双天翼兵已入队，练枪 B、飞行 C。':extra;
      $('briefText').textContent=(supplied9()?'洛卡 35、柯夏鲁雀鳝 10 已备齐，7/1 去帝都上层找波拿帕尔特。':'')+
        (need.length?'按库存还缺 '+need.map(m=>m.name+' '+m.missing).join('、')+'。':'第 9 至 11 章都已备齐，可收队。')+
        wings+(fame()===8?'距名声 9 若还差 600 以内，本章主战就够。':'');
    }
    $('briefGo').href=fieldUrl('c'+c);
    $('briefGo').textContent='第 '+c+' 章路线和地图 →';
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
    if(c===6)meat.push(row('portMeat','港口老人 · 令人怀念的苦味',
      '下层港口先交土壤调查和击退盗贼，再接老人委托，5/28 主战前交 5 份。按任务日志决定是否做。奖励太阳石 ×2、3,000G 和 80 名声。','可选'));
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
  const lineup=orders[chapter.id].map(team.swap).map(id=>{
    if(![8,9].includes(chapter.id))return id;
    if(team.useAxe&&done('u15')&&id===2)return 15;
    if(chapter.id===9&&id===7&&!team.useBow&&done('u9'))return 9;
    return id;
  });
  for(const id of lineup){
    const a=link('',(id>14?'':'./guide.html')+'#unit'+id,'build');
    a.append(node('b','',byId[id].name),node('span','',skills[id]));
    $('battle').append(a);
  }
  if(chapter.id>=5 && chapter.id<=12){
    const subs=[];
    if(team.useAxe && chapter.id<=7)subs.push('打慢速物理兵可用大刀换莱桑达，赶路时换回来。');
    if(team.useAxe&&chapter.id===8)subs.push(done('u15')?'大刀换托比亚斯，主动收尾，进雾前防法师。':'大刀入队后可替托比亚斯主动收尾。');
    if(chapter.id===9)subs.push((team.useAxe&&done('u15')?'大刀主动出手，魔防低的人远离虫群。':'')+
      (!team.useBow&&done('u9')?'这队先上双弓。若缺魔法，就用西洛可换一名弓手。':'')+'看低防目标，用物理打出范围伤害。');
    if(team.useBow && chapter.id<=10)subs.push('远射地图让皮特鲁和莉利安轮换。');
    $('battle').append(node('p','micro',subs.join('')+'暂未入队的席位先用同职能队员替代。点名字看详细转职。'));
  }
}
function paint(){
  selectors();
  renderTeam();
  notices();
  $('topics').replaceChildren();
  $('choice78').hidden=true;
  const last=calendarTasks();
  chapterTasks();
  const closing=[7,8,9].includes(chapter.id)&&dayNo(chapter.end)-dayNo(d)<=3;
  if(closing)beforeBattle();
  if([7,8,9].includes(chapter.id))battlePrep();
  recruitment();
  weeklyWork();
  sideQuests();
  extraQuests();
  if(![7,8,9].includes(chapter.id))battlePrep();
  if(!closing)beforeBattle();
  section('全部办完再对话',last);
  if(!$('topics').children.length)$('topics').append(node('p','allclear','本阶段的清单已勾完。按游戏进度切换章节或日期。'));
  roster();
  overview();
}
init();
