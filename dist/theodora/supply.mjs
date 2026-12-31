import {chapters,dates,chapterAt,parseDate,stamp,md,teamModes,teamFor} from './route.mjs';
import {materials,dispatchLimit,recruitRank,fieldStore,plans,adviceFor,xpAt,chapterForecast} from './field.mjs';

const $=id=>document.getElementById(id);
const all=q=>Array.from(document.querySelectorAll(q));
const daysKey='fefw.theodora.days.v1',guideKey='fefw.theodora.hard.14.v1';
function load(key){
  try{
    const t=JSON.parse(localStorage.getItem(key));
    if(t && typeof t==='object' && !Array.isArray(t))return t;
  }catch{$('warning').hidden=false;}
  return null;
}
function write(key,data){
  try{localStorage.setItem(key,JSON.stringify(data));}
  catch{$('warning').hidden=false;}
}
const valid=(n,a,b)=>Number.isInteger(Number(n)) && Number(n)>=a && Number(n)<=b;
const query=new URL(location.href).searchParams;
let progress=load(daysKey)||{};
const chosenMode=()=>[query.get('team'),progress.team].find(mode=>teamModes.includes(mode))||'original';
let saved=load(guideKey)??{u1:true,u2:true,u3:true};
let field=load(fieldStore)||{};
let stock=field.stock||{};
const preferredDay=parseDate(query.get('date')) ?? (dates.includes(progress.date)?progress.date:null);
const initial=Number(query.get('chapter')) || chapterAt(preferredDay)?.id || Number(progress.date?0:saved.hire);
let ch=valid(initial,5,12)?initial:5;
let rank=[query.get('fame'),progress.fame,field.rank].map(Number).find(n=>valid(n,1,12)) || ([7,8].includes(ch)?6:2);
const reportSignature=()=>materials.filter(m=>saved[m.key]).map(m=>m.key).join('.');
const gapForRank=()=>valid(field.gap,1,rank===1?800:1000) && field.rank===rank &&
  (![7,8].includes(ch) || (field.reported===reportSignature()&&field.gapChapter===ch))?field.gap:'';
let tag='all';
function node(type,text,cls=''){
  const n=document.createElement(type);
  n.className=cls;
  if(text!==undefined)n.textContent=text;
  return n;
}
function save(){
  field.rank=rank;
  field.stock=stock;
  field.gap=$('gap').value;
  field.reported=reportSignature();
  field.gapChapter=ch;
  write(fieldStore,field);
}
function firstUnmet(c){
  if(c===8&&!saved.u11)return '亚历珊德拉先送鞑古扎鼠尾粟，名声 6、支援 1 就能邀。';
  if(!saved.u13)return '哪吒名声 6、支援 2，给他留 3 份沙虫肉。';
  if(!saved.u8)return '卡塔妮雅名声 7、支援 3，达标就试邀。';
  return '';
}
function linkDay(){
  const u=new URL('./',location.href);
  if(preferredDay && ch===chapterAt(preferredDay)?.id)u.searchParams.set('date',stamp(preferredDay));
  else u.searchParams.set('chapter',ch);
  u.searchParams.set('fame',rank);
  const mode=chosenMode();
  if(mode!=='original')u.searchParams.set('team',mode);
  $('day').href=$('home').href=u.href;
  u.hash='early';
  $('earlylink').href=u.href;
  const team=teamFor(mode);
  const dinner=team.contacts.map(id=>team.members.find(m=>m.id===id)).filter(p=>p.bond>1 && p.first<=ch && !saved['u'+p.id] && (Number(progress['bond'+p.id])||1)<p.bond);
  $('mealTip').textContent=dinner.length?'先送首礼，女王优先带'+dinner.slice(0,2).map(p=>p.name).join('、')+'同桌。':'支援已够就先办交涉。';
  const bowNote=team.useBow?' 选了皮特鲁，免留换弓的 18 朵菱花。':' 决定招努佐，才要另留 18 朵菱花换弓。';
  $('fish').textContent=(saved.u15?'大刀已入队。库存只填交鱼后剩下的数量。':(team.useAxe?'已选大刀。':'想换下班迪兹，可先练大刀。')+'第 5 章送微甜的烤点心（30G），名声 5、支援 2，交 2 条柯夏鲁雀鳝。第 9 章战备另交 10 条。西桥收白鳟时顺手留，不够再去南边柯夏鲁湖。')+bowNote;
  const current=ch===7||ch===8, detail=ch===7||ch===8||ch===9;
  $('jump78').hidden=!detail;
  $('go78').href=ch===7?'#c7':'#c8';
  $('branch78').href=ch===7?'#port7':'#letter';
  $('branch78').textContent=ch===7?'港口到期任务':'密信选择';
  $('main78').href=ch===7?'#battle7':'#battle8';
  $('main78').textContent=ch===9?'上章雾战':'主战';
  $('go78').textContent=ch===9?'上章路线':'第 '+ch+' 章周计划';
  $('fieldPDF').href=detail?'./Theodora-78.pdf':'./Theodora-field.pdf';
  $('fieldPDF').textContent=detail?'7、8 章 PDF ↓':'下载 PDF ↓';
  for(const a of all('.current-timing'))a.href=detail?$('go78').href:'#timing';
  const lead=ch===7?'c7':'c8',other=ch===7?'c8':'c7';
  const placement=detail?$('order'):$('clothes');
  if(placement.nextElementSibling!==$(detail?lead:'c7'))
    placement.after($(detail?lead:'c7'),$(detail?other:'c8'));
  $('bowNote7').textContent=team.useBow?'你选了皮特鲁。名声 7、支援 3 后接本人委托，不用另收换弓的菱花。':
    '要招努佐，现在用菱花 ×6 在旺达尔商会换第二把普通铁弓。缺一把可查第 7 章起帝都武器店，原价 1,500G，普通版库存 1 把。';
  $('bowNote8').textContent=team.useBow?
    (saved.u16?'皮特鲁已加入，和莉利安轮换，练箭 B。':'你选了皮特鲁，名声 7、支援 3 后接委托，艾基纳山取幻之津吉，回城交付。不用留铁弓。'):
    '努佐第 9 章起能招，名声 6、支援 1。第三把普通铁弓用菱花 ×6 换。准备普通版共 3 把，另留鱼酱 1 份首礼。';
  const nextHire=firstUnmet(ch);
  if(current)$('fish').textContent=(team.useAxe?(saved.u15?'大刀已在队，雀鳝留给战备。':'要招大刀先留 2 条雀鳝，战备另留 10 条。'):'班迪兹名声 8、支援 1，若预选赛未结束等退赛后再谈。')+
    (nextHire?' '+nextHire:'')+(team.useBow?' 皮特鲁用点心补到支援 3。':' 努佐的普通铁弓与鱼酱分开留。');
  for(const a of all('#timing a, .chapter78 .schedule a, .read78')){

    const other=new URL(a.href);
    if(other.origin!==location.origin)continue;
    other.searchParams.set('fame',rank);
    if(mode!=='original')other.searchParams.set('team',mode);else other.searchParams.delete('team');
    a.href=other.href;
  }
}
function dispatch(){
  const limit=dispatchLimit(rank), chapter=chapters[ch-1];
  const result=adviceFor(ch,saved,stock,rank);
  const [headline,today,next]=plans[ch];
  const fifthDone=ch===5&&result.current.every(m=>!m.missing);
  $('heading').textContent=fifthDone?(result.ready.length?'本章已备齐，先回报':'战备已交，准备下一章'):headline;
  $('datehint').textContent=md(chapter.start)+' - '+md(chapter.end)+'　'+limit+' 个派兵位 · '+(ch===5?'第 6 章才可招新兵':'招募最高 '+recruitRank(rank)+' 阶')+'。章节按预览切换。';
  $('objective').textContent=fifthDone?'按未备齐的材料重新派队。别漏掉占卜和需要白天回报的支线。':today;
  $('forward').textContent=(ch<11?'下一章　':'收尾　')+next;
  if(ch===7&&rank>=7)$('objective').textContent='名声 7 可派 4 队。优先补本章两项，再收硬鱼和拉冬泥鳅。已够的先回帝都上层交付。';
  const out=$('orders');
  out.replaceChildren();
  if(result.ready.length){
    const ready=node('div',undefined,'readyline');
    ready.append(node('b','可以交付　'),node('span',result.ready.map(m=>m.name).join('、')+'，回帝都上层找波拿帕尔特。'));
    out.append(ready);
  }
  result.send.forEach((m,i)=>{
    const card=node('a',undefined,'dispatch');
    card.href='#mat-'+m.key;
    card.onclick=()=>filter('all');
    const kind=m.ch>ch?'备第 '+m.ch+' 章':m.ch<ch?'补第 '+m.ch+' 章':'本章';
    const info=node('div');
    info.append(node('small',kind+' · '+m.name+'还差 '+m.missing),node('b',ch===5&&m.key==='b6'?m.other:m.first));
    const details=ch===5 && m.key==='a5'?'教学若已交，点此勾掉再排':
      ch===5 && m.key==='b6'?'城南偏东，霉拉拉 20% 和太阳果 35%':
      ch===5 && m.key==='a6'?'经赞塔关，顺做洞窟调查':
      ch===5 && m.key==='b5'?'帝都正西第一个鱼点，白鳟 50%':
      ch===7 && m.key==='b8'?'拉冬湖 75% · 没到湖边先派帝都东桥 40%':
      [7,8].includes(ch) && m.key==='a8'?'南海 25% · 已在北海选庞加湾 30%':
      m.mode1+' '+m.rate1+'%　备选 '+m.other;
    info.append(node('span',details));
    card.append(node('i',String(i+1).padStart(2,'0')),info,node('em','↓'));
    out.append(card);
  });
  if(!result.send.length)out.append(node('div','本章及随后两章的材料已备好。完成交付后再勾选，别耽误限时事件。','readyline'));
  if(ch===5)out.append(node('div',(!saved.a5?'教学交过就勾选菱花，腾出一队提前收下章材料。':'')+'材料够了就换点，主战前召回要上场的军团兵。','orderhelp'));
  const gap=$('gap'), needed=Number(gap.value);
  gap.disabled=rank===12;gap.max=rank===1?800:1000;
  const reward=result.current.reduce((v,m)=>v+m.renown,0);
  const readyPoints=result.ready.reduce((v,m)=>v+m.renown,0);
  $('rankline').textContent='截至第 '+ch+' 章未勾 '+result.current.length+' 项，合计 '+(5500*result.current.length).toLocaleString('en-US')+'G、'+reward+' 名声';
  let forecast='';
  if(rank===12)forecast='名声已满，按金币缺口交即可。';
  else if(gap.value && !valid(gap.value,1,Number(gap.max)))forecast='请填任务菜单里的「还差」，范围 1 到 '+gap.max+'。';
  else if(needed){
    let projected=xpAt(rank+1)-needed+reward;
    let end=rank;
    while(end<12 && xpAt(end+1)<=projected)end++;
    forecast='按库存，现在可交 '+readyPoints+' 点。'+(end>rank?'未交项目全清可到名声 '+end+'。':'未交项目全清后，离名声 '+(rank+1)+' 还差 '+(needed-reward)+' 点。');
  }else forecast='填「距升级还差」后可估算等级。'+(rank===2?'名声 3 多一道菜单，名声 4 可考中级，名声 5 多一个派兵位。':rank<5?'名声 5 可同时派 3 队，并开放激励演讲。':rank<8?'名声 7 可派 4 队，名声 8 可考上级。':'名声 9 可派满 5 队。');
  const current=ch===7||ch===8;
  $('projection78').hidden=!current;
  $('projection78').textContent=current?chapterForecast(ch,rank,saved,gap.value)+' 交付后按游戏重新填写差额。':'';
  $('history78').hidden=!current;
  const totals=$('rankline').parentNode;
  if(current&&totals.parentNode!==$('history78'))$('history78').append(totals);
  if(!current&&totals.parentNode===$('history78'))$('order').append(totals);
  if(current)$('rankline').textContent='含旧章未勾项目共 '+result.current.length+' 项，合计 '+(5500*result.current.length).toLocaleString('en-US')+'G、'+reward+' 名声（不含主战）';
  $('forecast').textContent=forecast+(ch===5?' 教学的 100 点若已入账，请先勾菱花。':'');
}
function filter(value){
  tag=value;
  for(const b of all('#filters button'))b.setAttribute('aria-pressed',String(b.dataset.tag===tag));
  let visible=0;
  for(const m of materials){
    const card=$('mat-'+m.key);
    card.hidden=tag==='future'?m.ch<=ch||!!saved[m.key]:tag==='due'?m.ch>ch||!!saved[m.key]:false;
    if(!card.hidden)visible++;
  }
  $('none').hidden=visible>0;
}
function refresh(){
  $('chapter').value=String(ch);
  $('fame').value=String(rank);
  for(const box of all('input[data-shared]'))box.checked=!!saved[box.dataset.shared];
  for(const m of materials){
    const card=$('mat-'+m.key), input=$('n-'+m.key);
    const n=Math.max(0,m.qty-(Number(stock[m.key])||0)), checked=!!saved[m.key];
    if(input!==document.activeElement)input.value=stock[m.key]??'';
    input.disabled=checked;
    $('diff-'+m.key).textContent=checked?'已回报':!n?'已备齐':'缺 '+n;
    card.classList.toggle('checked',checked);
    card.classList.toggle('enough',!n&&!checked);
    card.classList.toggle('current',ch===m.ch);
  }
  $('delivered').textContent='已交 '+materials.filter(m=>saved[m.key]).length+' / 14';
  linkDay();
  dispatch();
  filter(tag);
}
function adjust(){
  const prev=rank,prevChapter=ch;
  rank=Number($('fame').value);
  ch=Number($('chapter').value);
  if(rank!==prev||ch!==prevChapter&&[ch,prevChapter].some(x=>[7,8].includes(x)))$('gap').value='';
  const u=new URL(location.href);
  u.searchParams.set('chapter',ch);
  u.searchParams.set('fame',rank);
  if(preferredDay && chapterAt(preferredDay)?.id!==ch)u.searchParams.delete('date');
  u.hash='';
  history.replaceState(null,'',u);
  save();
  refresh();
}
for(let i=5;i<=12;i++)$('chapter').add(new Option('第 '+i+' 章',i));
for(let i=1;i<=12;i++)$('fame').add(new Option('名声 '+i,i));
$('gap').value=gapForRank();
$('chapter').onchange=adjust;
$('fame').onchange=adjust;
$('gap').oninput=()=>{save();dispatch();};
for(const card of all('.mat')){
  const key=card.dataset.mat;
  card.id='mat-'+key;
  const input=$('n-'+key);
  input.oninput=()=>{
    if(input.value===''||!valid(input.value,0,999))delete stock[key];
    else stock[key]=Number(input.value);
    save();refresh();
  };
  input.onchange=()=>{input.value=stock[key]??'';};
}
for(const b of all('#filters button'))b.onclick=()=>filter(b.dataset.tag);
for(const b of all('input[data-shared]'))b.onchange=()=>{
  const key=b.dataset.shared;
  saved=load(guideKey)??saved;
  if([7,8].includes(ch)&&/^[ab]\d+$/.test(key)&&!!saved[key]!==b.checked){
    $('gap').value='';
    save();
  }
  if(b.checked)saved[key]=true;
  else delete saved[key];
  const old=b.getBoundingClientRect().top;
  write(guideKey,saved);
  refresh();
  if(!b.closest('[hidden]'))window.scrollBy(0,b.getBoundingClientRect().top-old);
};
function readBack(){
  progress=load(daysKey)||{};
  saved=load(guideKey)??saved;
  field=load(fieldStore)||{};
  stock=field.stock||{};
  $('gap').value=gapForRank();
  refresh();
}
window.addEventListener('storage',e=>{if([guideKey,fieldStore,daysKey].includes(e.key))readBack();});
window.addEventListener('pageshow',e=>{if(e.persisted)readBack();});
refresh();
document.documentElement.classList.add('ready');
if(location.hash && $(location.hash.slice(1)))requestAnimationFrame(()=>$(location.hash.slice(1)).scrollIntoView());
