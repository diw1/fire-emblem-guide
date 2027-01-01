import {readFile, readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chapters,dates,stamp,parseDate,chapterAt,weekday,week,people,orders,events,
  milestones,candidates,dueEvents,period,teamModes,teamFor,teamMilestones} from '../dist/theodora/route.mjs';

import {materials,adviceFor,covered,reserveChapter,dispatchLimit,recruitRank,xpAt,deadlineTasks,chapterForecast} from '../dist/theodora/field.mjs';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const dir='theodora/';
const files=['.nojekyll','icon.svg','index.html','styles.css','theodora'];
const queen=['Theodora-89.pdf','Theodora-78.pdf','Theodora-field.pdf','supply.html','supply.mjs','supply.css','field.mjs','Theodora-14.pdf','app.mjs','guide.html','index.html','insignia.svg','plan.css','route.mjs'];
assert.deepEqual((await readdir(root)).sort(),files.sort(),'Unexpected publishing artifact');
assert.deepEqual((await readdir(path.join(root,dir))).sort(),queen.sort(),'Check contents of the queen guide');
const assets=new Set([...files,...queen.map(f=>dir+f)]);
const docs=new Map();
const load=name=>readFile(path.join(root,name),'utf8');
const origin='https://guide.invalid/fire-emblem-guide/';
for(const name of assets){
  if(!/\.(html|css|svg|mjs)$/.test(name))continue;
  const src=await load(name);
  assert(!src.includes('\uFFFD'),name+' contains an invalid character');
  assert(!/(?:file:\/\/|[a-z]:\\Users\\|\bAppData\\)/i.test(src),name+' contains local paths');
  if(!name.endsWith('.html'))continue;
  const html=src.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,part=>part.split('>')[0]+'>');
  assert(html.startsWith('<!doctype html>'),name+' must use standards mode');
  assert(html.includes('lang="zh-CN"') && html.includes('name="viewport"'),'Language and mobile viewport required');
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,name+' duplicate HTML IDs');
  docs.set(name,{html,ids});
}
let checked=0;
for(const [name,{html,ids}] of docs){
  for(const [,ref] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
    checked++;
    const target=new URL(ref,new URL(name,origin));
    if(ref.startsWith('https://')){
      assert(target.hostname,'Invalid source URL '+ref);
      continue;
    }
    assert(target.href.startsWith(origin),'Project Pages links must be relative '+ref);
    let file=target.pathname.slice(new URL(origin).pathname.length);
    if(!file || file.endsWith('/'))file+='index.html';
    assert(assets.has(file),name+' missing asset '+file);
    if(target.hash)assert(docs.get(file)?.ids.includes(decodeURIComponent(target.hash.slice(1))),name+' broken anchor '+ref);
    if(target.searchParams.has('date'))assert(parseDate(target.searchParams.get('date'))!=null,'Bad date '+ref);
  }
  for(const [tag] of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))
    assert(tag.includes('noopener noreferrer'),'External target needs rel protection');
  for(const [,label] of html.matchAll(/\sfor="([^"]+)"/g))assert(ids.includes(label),'Label missing target '+label);
}
const kai=docs.get('index.html');
for(const section of ['direction','team','recruit','weekly','battle','sources'])assert(kai.ids.includes(section),'Missing Kai section '+section);
assert(kai.html.includes('阵容待对齐') && kai.html.includes('困难 / 经典'),'Kai route context missing');
const guide=docs.get(dir+'guide.html');
const plan=docs.get(dir+'index.html');
for(const id of ['jobs','deploy','other','hire','dlc'])assert(guide.ids.includes(id),'Missing '+id);
assert.equal(people.length,14);
assert.equal(new Set(people.map(p=>p.id)).size,14);
for(const p of people){
  assert(guide.ids.includes('unit'+p.id));
  assert(guide.html.includes('data-key="u'+p.id+'"'));
  if(p.first>=5){
    assert(p.gift && p.join && p.fame && p.bond);
    assert(guide.ids.includes('hire'+p.id));
    assert(guide.html.includes('data-key="g'+p.id+'"'));
  }
}
const stages=[...guide.html.matchAll(/data-ids="([\d,]+)"/g)].map(m=>m[1]);
assert.equal(stages.length,9);
for(const c of chapters){
  assert(dates.includes(c.start) && dates.includes(c.end),'Missing chapter dates');
  const stage=c.id<=3?0:c.id===4?1:c.id<=7?2:c.id-5;
  assert.equal(orders[c.id].join(','),stages[stage],'Different roster in chapter '+c.id);
}
assert.equal(dates.length,215);
for(const day of dates){
  assert.equal(parseDate(stamp(day)),day);
  assert(chapterAt(day));
}
for(const bad of ['2026-03-08','05-29','08-24','10-25','04-31','00-01'])assert.equal(parseDate(bad),null);
for(const [d,w] of [[308,4],[411,3],[416,1],[924,1],[1016,2]])assert.equal(weekday(d),w);
assert.equal(week(308),week(310));
assert.notEqual(week(310),week(311));
assert.equal(week(408),week(411));
assert.equal(week(415),week(416));
assert.deepEqual(milestones.map(m=>m[0]),[...plan.html.matchAll(/<li data-day="(\d+)">/g)].map(m=>Number(m[1])));
for(const [day,label,msg] of milestones)
  assert(plan.html.includes('?date='+stamp(day)+'"><time>'+label+'</time><span>'+msg+'</span>'),'Outdated timeline at '+day);
assert.equal(candidates(2).length,0);
assert.equal(candidates(307).length,0);
assert.equal(candidates(308).length,6);
assert.equal(candidates(701).length,9);
assert.equal(candidates(1100).length,0);
assert(!candidates(701,{u6:true}).some(p=>p.id===6));
assert(candidates(601,{g10:true},9,{10:3}).some(p=>p.id===10 && p.contacted && p.canFame && p.canBond));
for(const e of events)assert(dates.includes(e.start)&&dates.includes(e.end)&&e.start<=e.end);
assert.equal(dueEvents(406,{},{}).at(0).key,'duel');
assert.equal(dueEvents(1018,{},{}).at(-1).key,'cai');
assert(dueEvents(908,{},{}).some(e=>e.key==='leda'));
assert(!dueEvents(909,{},{}).some(e=>e.key==='leda'));
assert(!dueEvents(928,{},{}).some(e=>e.key==='returned'));
assert(dueEvents(928,{},{boat:true}).some(e=>e.key==='returned'));
assert.equal(week(321),week(322));
assert.notEqual(period(321),period(322));
assert.equal(period(322),period(323));
assert.equal(dueEvents(410,{},{}).at(0).key,'stands');
assert(!dueEvents(411,{},{}).some(e=>e.key==='stands'));
assert.deepEqual(events.filter(e=>e.key==='fortune').map(e=>e.start),[308,313,315,320]);
for(const mode of teamModes){
  const t=teamFor(mode),ids=t.members.map(p=>p.id);
  assert.equal(new Set(ids).size,14);
  assert.equal(new Set(t.contacts).size,9);
  assert(t.contacts.every(id=>ids.includes(id)));
  for(const order of Object.values(orders)){
    const mapped=order.map(t.swap);
    assert(mapped.every(id=>ids.includes(id)) && new Set(mapped).size===order.length);
  }
  assert.deepEqual(teamMilestones(t).map(m=>m[0]),milestones.map(m=>m[0]));
  assert(plan.html.includes('value="'+mode+'"'));
}
const early=teamFor('early').members;
assert(!candidates(308,{},2,{},early).some(p=>[9,14].includes(p.id)));
assert(candidates(308,{g15:true},5,{15:2},early).some(p=>p.id===15 && p.contacted && p.canFame && p.canBond));
assert(candidates(308,{g16:true},7,{16:3},early).some(p=>p.id===16 && p.contacted && p.canFame && p.canBond));
assert(!candidates(630,{},10).some(p=>p.id===9));
assert(candidates(701,{},6).some(p=>p.id===9));
const field=docs.get(dir+'supply.html');
for(const id of ['stock','timing','trails','army','towns','clothes'])assert(field.ids.includes(id));
const towns=field.html.split('class="towns-list">')[1].split('</div>')[0];
assert.equal(new Set([...towns.matchAll(/href="([^"]+)"/g)].map(m=>m[1])).size,29);
assert.deepEqual([1,2,4,5,6,7,8,9,12].map(dispatchLimit),[2,2,2,3,3,4,4,5,5]);
assert.deepEqual([2,5,7,9].map(recruitRank),['E','D','C','B']);
assert.deepEqual([1,2,3,9].map(xpAt),[0,800,1800,7800]);
assert.deepEqual([5,6].map(c=>deadlineTasks.filter(k=>k[3]===c).length),[2,4]);
assert.equal(new Set(materials.map(m=>m.key)).size,14);
assert.equal(materials.reduce((s,m)=>s+m.renown,0),4390);
assert.equal(materials.length*5500,77000);
for(const m of materials){
  const card=field.html.split('data-mat="'+m.key+'">')[1]?.split('</article>')[0];
  assert(card,'Missing material '+m.name);
  for(const needle of ['id="n-'+m.key+'"','data-shared="'+m.key+'"',m.name,'×'+m.qty,
    '名声 +'+m.renown,m.first,m.other,m.mode1+' '+m.rate1+'%',m.mode2+' '+m.rate2+'%',
    '/map/'+m.loc1+'/','/map/'+m.loc2+'/',m.tip])assert(card.includes(needle),m.name+' card mismatch '+needle);
  assert.equal(chapterAt(m.start).id,m.ch);
}
assert.deepEqual(adviceFor(5,{},{},2).send.map(m=>m.key),['b5','a5']);
assert.deepEqual(adviceFor(5,{a5:true},{},2).send.map(m=>m.key),['b5','b6']);
assert.deepEqual(adviceFor(5,{a5:true},{b5:20},2).ready.map(m=>m.key),['b5']);
assert.deepEqual(adviceFor(5,{a5:true},{b5:12},2).current.map(m=>m.missing),[8]);
assert.equal(adviceFor(12,Object.fromEntries(materials.map(m=>[m.key,true])),{},12).send.length,0);
// Theodora, chapters 7 and 8. Keep the Sunday and chapter-boundary gift resets distinct.
for(const [from,to] of [[420,421],[421,422],[528,601],[602,603]])assert.notEqual(period(from),period(to));
assert.equal(period(601),period(602));
for(const [d,skill] of [[507,'箭术 +15、重装术 +10'],[615,'斧术 +25、马术 +20'],[709,'剑术 +25、箭术 +20'],[710,'斧术 +15、格斗术 +10']]){
  const matches=events.filter(e=>e.key==='stand'+d);
  assert.equal(matches.length,1);
  assert.equal(matches[0].start,d);
  assert.equal(matches[0].end,d);
  assert(matches[0].text.includes(skill)&&matches[0].note==='12:00–17:59');
}
assert.deepEqual(events.filter(e=>e.key.startsWith('feast')).map(e=>e.start),[424,511,517,614,617,717,726]);
assert.deepEqual(events.filter(e=>e.key.startsWith('tide')).map(e=>e.start),[421,506,520,604,619,704,718]);
for(const n of [421,422,429,504,506,507,513,520,527,528,601,603,604,610,614,615,617,619,620,624,627,629,630,701,704,707,708,709,710,715,717,718,722,726,729,730,731])
  assert(milestones.some(m=>m[0]===n));
assert(milestones.every(([day],i)=>!i||milestones[i-1][0]<day));
assert.equal(candidates(528,{},6).some(p=>p.id===11),false);
assert(candidates(601,{},6).some(p=>p.id===11&&p.canFame&&p.canBond));
assert(candidates(421,{g13:true},6,{13:2}).some(p=>p.id===13&&p.canFame&&p.canBond));
assert(candidates(421,{},7,{8:3}).some(p=>p.id===8&&p.canFame&&p.canBond));
for(const id of ['c7','c8','battle7','battle8','port7','statues','letter','go78','fieldPDF','projection78'])assert(field.ids.includes(id));
assert(plan.ids.includes('choice78')&&plan.ids.includes('quick78'));
for(const snippet of ['恶徒的袭击','5/7 中午','6/15 中午','观月岭','1 → 3 → 2 → 1 → 3','未送达的密信','为了帝国的安全','阳炎的勋章','幻之虫珍珠','第 7、8 章 PDF'])
  assert(field.html.includes(snippet),'Missing '+snippet);
assert.deepEqual(adviceFor(7,{},{},6).send.map(m=>m.key),['a7','b7','b8']);
assert.deepEqual(adviceFor(7,{},{},7).send.map(m=>m.key),['a7','b7','b8','a8']);
assert.deepEqual(adviceFor(7,{a7:true},{},6).send.map(m=>m.key),['b7','b8','a8']);
assert.deepEqual(adviceFor(8,{},{},7).send.map(m=>m.key),['a8','b8','a9','b9']);
assert.deepEqual(adviceFor(8,{a8:true},{b8:35},7).send.slice(0,2).map(m=>m.key),['a9','b9']);
assert.match(chapterForecast(7,6,{},640),/交完战备到名声 7/);
assert.match(chapterForecast(7,6,{},641),/交完战备到名声 6（再差 1）.*过关到名声 7/);
assert.match(chapterForecast(7,6,{a7:true},1000),/过关到名声 6（再差 80）/);
assert.match(chapterForecast(8,7,{},100),/过关到名声 9/);
assert.match(chapterForecast(8,12,{},''),/名声已满/);
for(const id of ['c9','battle9','swords89','due89','later9','forest9','fishHold','bowNote9','axeNote9','pairPDF'])
  assert(field.ids.includes(id),'Missing field link '+id);
for(const word of ['欧西利斯村','贝尼拉关','马恩城郭','费扎恩关','迷途之森','翠岚宝珠','沙拉曼达','安宁之露','拉冬狗鱼','失踪马车的秘密','7/31 12:00'])
  assert(field.html.includes(word),'Missing '+word);
assert.deepEqual([630,701,708,715,722,729].map(weekday),[6,0,0,0,0,0]);
assert.notEqual(period(630),period(701));
assert.equal(dates[dates.indexOf(731)+1],825);
const dd=teamFor('dadao');
assert(dd.useAxe&&!dd.useBow&&dd.members.length===14);
assert(!candidates(630,{},8,{},dd.members).some(x=>x.id===9));
assert(candidates(701,{g9:true},8,{},dd.members).some(x=>x.id===9&&x.canFame&&x.canBond));
const handedIn={a8:true,b8:true};
const originalStock={a9:39,b9:2,a10:5};
const stocked9=reserveChapter(9,handedIn,originalStock);
assert.deepEqual(originalStock,{a9:39,b9:2,a10:5});
assert.deepEqual(stocked9,{a9:39,b9:10,a10:5});
assert.equal(covered(9,handedIn,originalStock),false);
assert.equal(covered(9,handedIn,stocked9),true);
assert.deepEqual(reserveChapter(9,{a9:true},{}),{b9:10});
const juneStock=adviceFor(8,handedIn,stocked9,8);
assert.deepEqual(juneStock.reserved.map(m=>m.key),['a9','b9']);
assert.deepEqual(juneStock.ready,[]);
assert.deepEqual(juneStock.send.map(m=>[m.key,m.missing]),[['a10',30],['b10',35],['a11',35],['b11',35]]);
assert.deepEqual(adviceFor(9,handedIn,stocked9,8).ready.map(m=>m.key),['a9','b9']);
assert.deepEqual(adviceFor(8,handedIn,{...stocked9,a11:35},9).send.map(m=>m.key),['a10','b10','b11']);
assert.deepEqual(adviceFor(8,handedIn,{...stocked9,b9:9},8).send.map(m=>m.key),['b9','a10','b10','a11']);
assert.deepEqual(adviceFor(8,handedIn,{},8).send.map(m=>m.key),['a9','b9','a10','b10']);
assert.deepEqual(adviceFor(8,handedIn,{},9).send.map(m=>m.key),['a9','b9','a10','b10','a11']);
assert.deepEqual(adviceFor(9,handedIn,{},8).send.map(m=>m.key),['b9','a9','a10','b10']);
assert.deepEqual(adviceFor(9,handedIn,{b9:10,a9:35},9).send.slice(0,4).map(m=>m.key),['a10','b10','a11','b11']);
assert.match(chapterForecast(8,8,handedIn,601),/过关到名声 8（再差 1）/);
assert.match(chapterForecast(8,8,handedIn,600),/过关到名声 9/);
assert.match(chapterForecast(9,8,{},670),/名声 \+670。主战另加 700.*交完战备到名声 9/);
assert.match(chapterForecast(9,8,{b9:true},321),/交完战备到名声 8（再差 1）/);
assert.match(chapterForecast(9,9,{a9:true,b9:true},700),/过关到名声 10/);
const sheet89=await readFile(path.join(root,dir,'Theodora-89.pdf'));
assert(sheet89.subarray(0,5).toString()==='%PDF-'&&sheet89.length>100000);
assert.equal((sheet89.toString('latin1').match(/\/Subtype \/Widget\b/g)||[]).length,65);
const sheet78=await readFile(path.join(root,dir,'Theodora-78.pdf'));
assert(sheet78.subarray(0,5).toString()==='%PDF-'&&sheet78.length>100000);
assert.equal((sheet78.toString('latin1').match(/\/Subtype \/Widget\b/g)||[]).length,53);
const companion=await readFile(path.join(root,dir,'Theodora-field.pdf'));
assert(companion.subarray(0,5).toString()==='%PDF-' && companion.length>100000);
const pdf=await readFile(path.join(root,dir,'Theodora-14.pdf'));
assert(pdf.subarray(0,5).toString()==='%PDF-' && pdf.length>200000);
assert((await load(dir+'plan.css')).includes('url(./insignia.svg)'));
console.log('PASS',docs.size,'pages,',checked,'links/assets,',dates.length,'time selections, 4 lineups of 14, 14 supplies, 29 towns, 4 PDFs, event & support rules.');
