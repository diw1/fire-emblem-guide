import {chapters,dates,chapterAt,parseDate,stamp,md,teamModes,teamFor} from './route.mjs';
import {materials,dispatchLimit,recruitRank,fieldStore,plans,adviceFor,xpAt,chapterForecast,covered,dispatchTips} from './field.mjs';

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
let rank=[query.get('fame'),progress.fame,field.rank].map(Number).find(n=>valid(n,1,12)) || ([8,9].includes(ch)?7:ch===7?6:2);
const reportSignature=()=>materials.filter(m=>saved[m.key]).map(m=>m.key).join('.');
const gapForRank=()=>valid(field.gap,1,rank===1?800:1000) && field.rank===rank &&
  (![7,8,9].includes(ch) || (field.reported===reportSignature()&&field.gapChapter===ch))?field.gap:'';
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
const harvestAdvice={
  604:['大潮、暗夜的蓄积日','先查大回廊到达标记。还缺换剑用的拉冬狗鱼，可去拉冬湖凑到 3 条。鱼和植物加成，顺路即可。'],
  619:['大潮、玻璃辉节 · 鱼和矿石','在西北优先跑密信、买净化剑。若在东边，帕恩朵拉鱼巢补里尔鱼，或去挪亚洞窟补海星石。'],
  704:['大潮、暗夜的蓄积日','去费扎恩关途中，在焚草沙丘亲采沙漠黍。欧西利斯村已补净化剑，看时间决定是否绕路。'],
  718:['大潮、玻璃辉节','按库存补里尔鱼或海星石。还想买本月净化剑，可从西北绕到欧西利斯村。']
};
const harvests=all('[data-harvest]').map(box=>({box,original:[...box.childNodes]}));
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
  const current=[7,8,9].includes(ch), pair=ch===8||ch===9;
  $('jump78').hidden=!current;
  $('go78').href='#c'+(current?ch:7);
  $('branch78').href=ch===9?'#due89':ch===8?'#letter':'#port7';
  $('branch78').textContent=ch===9?'7/31 到期':ch===8?'密信选择':'港口到期任务';
  $('bladeJump').hidden=!pair;
  $('main78').href='#battle'+(current?ch:7);
  $('main78').textContent=ch===9?'通道与主战':'主战';
  $('go78').textContent='第 '+ch+' 章周计划';
  $('fieldPDF').href=pair?'./Theodora-89.pdf':current?'./Theodora-78.pdf':'./Theodora-field.pdf';
  $('fieldPDF').textContent=pair?'8、9 章 PDF ↓':current?'7、8 章 PDF ↓':'下载 PDF ↓';
  $('pairPDF').href=$('fieldPDF').href;
  $('pairPDF').textContent=$('fieldPDF').textContent;
  for(const a of all('.current-timing'))a.href=current?$('go78').href:'#timing';
  const order=ch===9?[9,8,7]:ch===8?[8,9,7]:[7,8,9];
  const placement=current?$('order'):$('clothes');
  if(placement.nextElementSibling!==$('c'+order[0]))
    placement.after(...order.map(i=>$('c'+i)));
  const bothWings=!!(saved.u8&&saved.u11), handedIn=!!(saved.a8&&saved.b8);
  $('openWings').textContent=bothWings?'双天翼兵已入队，检查上级票':'换章先收亚历珊德拉';
  $('firstWings').textContent=bothWings?'卡塔妮雅、亚历珊德拉都练枪 B 和飞行 C，名声 8 查看驭龙兵合格率。':'名声 6、支援 1，送鞑古扎鼠尾粟后邀请。卡塔妮雅查名声 7、支援 3。';
  const stocked=covered(9,saved,stock);
  $('ready89').hidden=!handedIn||stocked;
  $('stocked89').hidden=!handedIn||!stocked;
  $('crews9').hidden=stocked;
  for(const {box,original} of harvests){
    const [title,body]=harvestAdvice[box.dataset.harvest];
    if(stocked&&(handedIn||Number(box.dataset.harvest)>700))box.replaceChildren(node('b',title),body);
    else box.replaceChildren(...original);
  }
  $('initial89').hidden=handedIn;
  const needsGar=team.useAxe&&!saved.u15;
  $('stockGar').hidden=!needsGar;
  $('fishHold').textContent=needsGar?'大刀还没入队。先留 2 条，下面只填战备可用量。例如身上有 8 条，就填 6。':'只填战备可用量。已经交给大刀的鱼不用再扣。';
  $('bowNote9').textContent=team.useBow?(saved.u16?'皮特鲁已入队。箭 B 后考狙击手，与莉利安轮换。':'皮特鲁名声 7、支援 3。先接委托，再去艾基纳山取幻之津吉。不必准备三把铁弓。'):
    (saved.u9?'努佐已加入，箭 B、马术 D 考森林骑士。':'努佐名声 6、支援 1。下层酒馆买鱼酱 50G 送他，交普通铁弓 ×3。');
  $('axeNote9').textContent=team.useAxe?(saved.u15?'大刀已入队。练斧 B 考勇士，雀鳝只需战备的 10 条。':'大刀名声 5、支援 2。先在酒馆买微甜的烤点心 30G，交 2 条雀鳝。计入战备一共 12 条。'):'班迪兹名声 8、支援 1，送南洋冒险奇谭。若还在预选赛，等退赛后再谈。';
  $('bowShops').hidden=team.useBow||!!saved.u9;
  $('bowNote7').textContent=team.useBow?'你选了皮特鲁。名声 7、支援 3 后接本人委托，不用另收换弓的菱花。':
    '要招努佐，现在用菱花 ×6 在旺达尔商会换第二把普通铁弓。缺一把可查第 7 章起帝都武器店，原价 1,500G，普通版库存 1 把。';
  $('bowNote8').textContent=team.useBow?
    (saved.u16?'皮特鲁已加入，和莉利安轮换，练箭 B。':'你选了皮特鲁，名声 7、支援 3 后接委托，艾基纳山取幻之津吉，回城交付。不用留铁弓。'):
    '努佐第 9 章起能招，名声 6、支援 1。第三把普通铁弓用菱花 ×6 换。准备普通版共 3 把，另留鱼酱 1 份首礼。';
  const nextHire=firstUnmet(ch);
  if(current)$('fish').textContent=(team.useAxe?(saved.u15?'大刀已在队，雀鳝留给战备。':'要招大刀先留 2 条雀鳝，战备另留 10 条。'):'班迪兹名声 8、支援 1，若预选赛未结束等退赛后再谈。')+
    (nextHire?' '+nextHire:'')+(team.useBow?(saved.u16?'':' 皮特鲁用点心补到支援 3。'):saved.u9?' 努佐已入队。':' 努佐的普通铁弓与鱼酱分开留。');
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
  if(ch===8&&rank>=7)$('objective').textContent='西南先到大回廊，再去拉冬湖收泥鳅，留 3 条拉冬狗鱼换净化剑。6/15 中午回帝都，随后往西北取密信。';
  if(ch===8&&saved.a8&&saved.b8){
    $('heading').textContent='本章战备已交，提前派队';
    $('objective').textContent=(saved.u8&&saved.u11?'双天翼兵练枪 B、飞行 C。':'')+
      (progress.fog?'大回廊已经到过。':'先确认大回廊到达。')+
      (progress.cleanseTrade?'':'拉冬狗鱼够 3 条就去商会换净化剑。')+
      '西北收洛卡、雀鳝。西南派兵收毒石，沙漠黍可等七月西行。';
    $('forward').textContent='战备 640 点已计入当前名声。'+(rank===8?'距 9 还差 600 以内，过关开第五队。':'按当前库存调整派兵。');
  }
  if(ch===8&&saved.a8&&saved.b8&&covered(9,saved,stock)){
    $('heading').textContent='第 8 章已交，第 9 章已备齐';
    $('objective').textContent=(saved.u8&&saved.u11?'双天翼兵练枪 B、飞行 C。':'')+
      (progress.fog?'大回廊已经到过。':'先确认大回廊到达。')+
      (result.send.length?'第 10、11 章各两项，按下方缺口派队。还没到焚草沙丘就等七月西行。':'第 10、11 章都已备齐，可以收队。');
    $('forward').textContent='6/30 主战 +600，7/1 两项再加 670。'+(rank===8?'距升级差 600 以内，过关开第五队，否则七月交完也够。':'在帝都上层找波拿帕尔特交付。');
  }
  if(ch===9&&covered(9,saved,stock)){
    $('forward').textContent=(saved.a9&&saved.b9?'两项都已交。':'本章材料已齐，去帝都上层找波拿帕尔特。')+
      (result.send.length?'按库存派兵备第 10、11 章。':'第 10、11 章已备齐，收回出战队。');
  }
  if(ch===7&&rank>=7)$('objective').textContent='名声 7 可派 4 队。优先补本章两项，再收硬鱼和拉冬泥鳅。已够的先回帝都上层交付。';
  const out=$('orders');
  out.replaceChildren();
  if(ch===8&&result.reserved.some(m=>m.ch===9)){
    const pending=result.reserved.filter(m=>m.ch===9);
    const line=node('div',undefined,'readyline');
    line.append(node('b','7/1 待交　'),node('span',pending.map(m=>m.name+' ×'+m.qty).join('、')+'。帝都上层找波拿帕尔特。'));
    out.append(line);
  }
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
      [7,8,9].includes(ch) && m.key==='a8'?'南海 25% · 已在北海选庞加湾 30%':
      ch===8&&m.key==='b8'?'拉冬泥鳅 75% · 同处拉冬狗鱼 20%，留 3 条换剑':
      [8,9].includes(ch)&&m.key==='b9'&&teamFor(chosenMode()).useAxe&&!saved.u15?'雀鳝 30% · 给大刀另留 2 条，下面填扣除后库存':
      [8,9].includes(ch)&&dispatchTips[m.key]?dispatchTips[m.key]:
      m.mode1+' '+m.rate1+'%　备选 '+m.other;
    info.append(node('span',details));
    card.append(node('i',String(i+1).padStart(2,'0')),info,node('em','↓'));
    out.append(card);
  });
  if(!result.send.length)out.append(node('div','已备好本章和接下来要用的材料。实际交付后再勾选，主战前记得召回出战队。','readyline'));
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
  const current=[7,8,9].includes(ch);
  $('projection78').hidden=!current;
  $('projection78').textContent=current?chapterForecast(ch,rank,saved,gap.value)+(rank<12?' 交付后按游戏重新填写差额。':''):'';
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
    const report=card.querySelector('[data-shared]');
    report.disabled=m.ch>ch&&!checked;
    report.title=report.disabled?'第 '+m.ch+' 章开放后再勾选':'';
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
  if(rank!==prev||ch!==prevChapter&&[ch,prevChapter].some(x=>[7,8,9].includes(x)))$('gap').value='';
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
  if([7,8,9].includes(ch)&&/^[ab]\d+$/.test(key)&&!!saved[key]!==b.checked){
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
