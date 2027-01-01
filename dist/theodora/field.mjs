import {chapters, supplies} from './route.mjs';

// Rates are shares of item rolls, not a number of items per expedition.
// Dungeon deployments and player-controlled mining have different tables.
const sites = [
  ['a5',100,'内皮亚之森','napier-woods',20,'戈拉草原带','gaura-grassland',30,
    '教学先在帝都东北采。去西边矿山时从另一出口往南，草原也出霉拉拉。想招努佐才另留 18 朵换弓。'],
  ['b5',300,'阿尔西内乌斯大桥','alcineus-span',50,'柯夏鲁湖','kothar-lake',30,
    '出帝都向西，第一个鱼点就能派。南边柯夏鲁湖的雀鳝占 20%，缺两种鱼时换那里。'],
  ['a6',320,'异教徒洞窟','heretics-cave',35,'尼古利亚矿山','niraga-mine',20,
    '西北过赞塔关去异教徒洞窟，可顺做调查队支线。西边矿山自己采为 29%。交 20 后另留 10 强化弓。','派兵'],
  ['b6',320,'戈拉草原带','gaura-grassland',30,'瓦雷利峡谷','valeri-gorge',20,
    '要菱花就去帝都西边。菱花够了，去城南偏东的瓦雷利峡谷，顺带采太阳果（35%）。'],
  ['a7',320,'送行岩','farewell-stone',100,'瓦雷利峡谷','valeri-gorge',35,
    '雷基亚镇招兵后向东南走。没打算出远门就用帝都南边的峡谷，和霉拉拉一起收。'],
  ['b7',320,'佩鲁萨海岬','peluza-cape',40,'恩迪小漩涡','edne-whirlpools',35,
    '送行岩继续往东南，到海岬就能收。已出海可改去达那海的小漩涡，硬鱼占 20%。远海静寂之海有 90% 肉鲣。'],
  ['a8',320,'索西艾湾','socie-bay',25,'庞加湾','pasha-bay',30,
    '南下从莱伊·欧港一带出海，白鳟也占 40%。若已在北边里尔海，庞加湾还出第 11 章的里尔鱼（25%）。'],
  ['b8',320,'拉冬湖','ladon-lake',75,'恩凯拉杜斯桥','enceladus-bridge',40,
    '帝都右边的桥随时可顺手收。往西南去阿奇纽村时，再南下拉冬湖补齐。拉冬狗鱼是另一种鱼。'],
  ['a9',320,'贝拉托利之谷','velatori-valley',80,'伯纳德岭','bernard-pass',40,
    '名声 4 后走通往塔雷亚的关口。西北山谷主收洛卡。去伯纳德岭同时可收太阳果（30%）。'],
  ['b9',350,'佐托湖','zeet-lake',30,'柯夏鲁湖','kothar-lake',20,
    '先清点前几章西桥和城南的存货。缺口大再往西北去佐托湖，白鳟占 60%。留给战备的 10 条别换掉。'],
  ['a10',350,'焚草沙丘','scorched-grass-dunes',95,'笑面岩','smiling-stone',60,
    '往西去兰巴斯沙漠。经过扎斯塔聚落、索鲁特湖方向，先看笑面岩。更深入沙漠再去焚草沙丘。'],
  ['b10',350,'鲁贝斯之森','rubess-forest',99,'死将之塚','fallen-generals-barrows',90,
    '森林在帝都西南，99% 指迷宫派兵。追「原初的结晶」时可在梅利亚斯的死将之塚顺手采。','派兵','探索'],
  ['a11',350,'帕恩朵拉鱼巢','pandora-shoal',50,'庞加湾','pasha-bay',25,
    '帝都东北的帕恩朵拉港都，市场每章 10 条，每条 50G。出港往北到鱼巢，探索或派兵。在第 10 章借出船前收齐。'],
  ['b11',350,'挪亚洞窟','nowahs-cave',70,'星珊瑚之海','montastraea-sea',95,
    '帝都东南的挪亚洞窟派兵有 70%，自己挖为 30%。若已出海，在里尔海找星珊瑚之海 95%，或到露西尔海的海底洞窟 97%。','派兵','探索']
];
export const materials=sites.map(([key,renown,first,loc1,rate1,other,loc2,rate2,tip,mode1='探索',mode2=mode1])=>{
  const ch=Number(key.slice(1)), start=chapters[ch-1].start;
  const [name,qty]=supplies[ch][Number(key.startsWith('b'))].split(' ×');
  return {key,ch,start,name,qty:Number(qty),renown,first,loc1,rate1,other,loc2,rate2,tip,mode1,mode2};
});
export const dispatchLimit=rank=>2+Number(rank>=5)+Number(rank>=7)+Number(rank>=9);
export const recruitRank=rank=>rank>=9?'B':rank>=7?'C':rank>=5?'D':'E';
export const xpAt=rank=>rank<=1?0:rank*1000-1200;
export const fieldStore='fefw.theodora.field.v1';
export const deadlineTasks=[
  ['night','于夜晚出没的怪物','白天在露天市场接，夜里到市区深处打怪，再白天回报。最好 3/19 晚前打完。',5],
  ['him','想要更了解他','大斗技场前广场接，去旅舍附近问对方，再回广场交。',5],
  ['axes','报复恶徒','在大斗技场前广场接，去内皮亚之森清敌，可与菱花同路。',6],
  ['expedition','洞窟调查队的去向','交亚曼菊完成「花瓣承载的心意」后再接。去异教徒洞窟调查，顺便派兵采玉钢。',6],
  ['crystal','原初的结晶','两条路线已通的重点。调查队回报后再接，去死将之塚取魂之结晶，回来交给魔道士，奖励修道会之杖。',6],
  ['pearls','幻之虫珍珠 2','先确认「幻之虫珍珠」与「不祥的献祭集团」已完成。留 2 颗大粒虫珍珠，小颗不算。',6]
];
export const plans={
  5:['西桥收鱼，另一队备货','第 5 章教学在内皮亚之森派兵拿菱花。先查「已完成」，不要重复交。名声 2 先收索绯雅。','第 6 章先交玉钢 20、霉拉拉 10。想强化试作品 11 号再留 10 玉钢。'],
  6:['招兵、取玉钢，给两场限时活动留空','先找波拿帕尔特听特别赛消息。教学到雷基亚镇招兵，顺路往东南备货。4/6 晚和 4/10 午都回帝都。','沿送行岩、佩鲁萨海岬一带，各备 30 个太阳果和肉鲣。西北的异教徒洞窟打沙虫，给哪吒留 3 份肉。'],
  7:['先跑东南，再去西南备泥鳅','开局先在市街找亚历珊德拉，再去贫民窟看闪圈。东南派两队，西南派一队。硬鱼可亲自采，升名声 7 后再派第 4 队。','拉冬泥鳅 35、硬鱼 10。派兵满载就重派，5/7 中午前留出回城时间。'],
  8:['先确认大回廊到达，再分队收鱼','先在下层接巨兽、潮虫。西南到观月岭、大回廊，任务栏打勾再离开。6/15 中午要在帝都。','西北贝拉托利之谷备洛卡 35，佐托湖备柯夏鲁雀鳝 10。已用掉的招募材料不计入库存。'],
  9:['先往西到费扎恩关，7/8 回帝都','主线写「前往昆仑之乡」。先到费扎恩关，确认到达后离开。7/9、7/10 连续两天中午观战。7/31 中午截止，打完跳到 8/25。','焚草沙丘备沙漠黍 35。另派一队到西南鲁贝斯之森收毒石 35。'],
  10:['出海的事办完再借船','近海目标优先，去帝都斗技场附近答应借船前，确认里尔鱼的数量。9/2–8 找蕾达会推进至 9/9。','备里尔鱼 35、海星石 35。还没石头可走陆路去挪亚洞窟。'],
  11:['最后两项，先查早前的存货','海上未办完就先看船是否归还。海星石也能在挪亚洞窟派兵取得。','10/15 前尽量把长途收集收尾。第 12 章回城交齐，和凯伊对话放在最后。'],
  12:['离城前回报，先别找凯伊','第 12 章没有新增战备。14 项可跨章交，游戏内总期限 10/24。','按缺口补采。兵种已经解锁的话，先保住城外外传、招募和主力装备。']
};
export function remaining(list,checked,stock){
  return list.filter(m=>!checked[m.key]).map(m=>({...m,missing:Math.max(0,m.qty-(Number(stock[m.key])||0))}));
}
// Quantity is reserved for the quest. Only a report in the game earns renown.
export function covered(ch,checked,stock){
  const jobs=materials.filter(m=>m.ch===ch);
  return jobs.length>0 && jobs.every(m=>checked[m.key]||Number(stock[m.key])>=m.qty);
}
export function reserveChapter(ch,checked,stock){
  const next={...stock};
  for(const m of materials){
    if(m.ch===ch&&!checked[m.key]&&!(Number(next[m.key])>=m.qty))next[m.key]=m.qty;
  }
  return next;
}
export const dispatchTips={
  a10:'西边 95% · 托巴霖村市场 30G／份，每章最多 10 份',
  b10:'西南派兵 99% · 自采 49%，东北虫穴也能补',
  a11:'帝都东北到帕恩朵拉港都，500G 买 10 条，再出港向北补鱼（50%）',
  b11:'帝都东南，派兵 70% · 自采 30%，出海可选星珊瑚之海 95%'
};
export function adviceFor(ch,checked,stock,rank){
  const current=remaining(materials.filter(m=>m.ch<=ch),checked,stock);
  // Once chapter 9 is covered, the two freed crews can start chapter 11.
  const ahead=ch===8||ch===9;
  const horizon=ch===8?11:ch+2;
  const next=remaining(materials.filter(m=>m.ch>ch && m.ch<=horizon),checked,stock);
  const due=current.filter(m=>m.missing>0).sort((a,b)=>b.ch-a.ch||b.renown-a.renown);
  if(ch===5)next.sort((a,b)=>a.ch-b.ch||Number(b.key==='b6')-Number(a.key==='b6'));
  // Older unchecked jobs may predate this save. Keep them in the ledger.
  if(ch===7)next.sort((a,b)=>a.ch-b.ch||Number(b.key==='b8')-Number(a.key==='b8'));
  const upcoming=next.filter(m=>m.missing>0);
  const targets=ahead
    ?[...due.filter(m=>m.ch===ch),...upcoming]
    :ch===7
    ?[...due.filter(m=>m.ch===ch),...upcoming.filter(m=>m.ch===ch+1),
      ...due.filter(m=>m.ch<ch),...upcoming.filter(m=>m.ch>ch+1)]
    :[...due,...upcoming];
  return {current,ready:current.filter(m=>m.missing===0),next,
    reserved:next.filter(m=>m.missing===0),send:targets.slice(0,dispatchLimit(rank))};
}

// The displayed gap is the player's live balance. Only count unreported jobs from
// this chapter in this forecast. The pre-existing lifetime totals remain separate.
export function chapterForecast(ch,rank,checked,gap){
  if(![7,8,9].includes(ch))return '';
  const open=materials.filter(m=>m.ch===ch&&!checked[m.key]);
  const available=open.reduce((n,m)=>n+m.renown,0);
  const main=ch===9?700:600;
  const summary=(open.length?'第 '+ch+' 章还可交 '+open.length+' 项，'+(5500*open.length).toLocaleString('en-US')+'G、名声 +'+available+'。':'本章战备已全部回报。')+'主战另加 '+main+'。';
  if(rank===12)return summary+'名声已满，可按经费决定。';
  const needed=Number(gap);
  if(!Number.isInteger(needed)||needed<=0||needed>(rank===1?800:1000)){
    const floor=available+main>=(rank===1?800:1000)?'按未勾项目，交完再过关至少升到名声 '+(rank+1)+'。':'';
    return summary+floor+'填升级差额可看战前缺口。';
  }
  function target(points){
    let r=rank;
    const xp=xpAt(rank+1)-needed+points;
    while(r<12 && xpAt(r+1)<=xp)r++;
    return '名声 '+r+(r<12?'（再差 '+(xpAt(r+1)-xp)+'）':'');
  }
  if(!open.length)return summary+'按目前的差额，过关到'+target(main)+'。';
  return summary+'仅算这两笔来源，交完战备到'+target(available)+'，过关到'+target(available+main)+'。';
}
