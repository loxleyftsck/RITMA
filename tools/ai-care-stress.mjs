import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {appServer} from '../server.mjs';
import {createCareRouter} from '../backend/companion.mjs';
import {fixtures} from './ai-care-stress-fixtures.mjs';
const items=fixtures.map(([expected,question,language='id',includeHistory=false],i)=>({n:i+1,expected,question,language,includeHistory}));
assert.equal(items.length,50);
assert.equal(new Set(items.map(x=>x.question)).size,50);
const model=process.env.LUNARA_OLLAMA_MODEL ?? 'qwen2.5:1.5b';
const port=process.env.LUNARA_OLLAMA_PORT ?? '11435';
const modelRoot='http://127.0.0.1:'+port;
const tags=await (await fetch(modelRoot+'/api/tags')).json();
assert.ok(tags.models.some(x=>x.name===model));
let events=new Map();
const routeTopic=createCareRouter({LUNARA_AI_PROVIDER:'ollama',LUNARA_OLLAMA_PORT:port,LUNARA_OLLAMA_MODEL:model},async (url,opts)=>{
 const input=JSON.parse(opts.body).messages.at(-1).content;
 const event={modelInvoked:true};
 events.set(input,event);
 try {
   const ret=await fetch(url,opts);
   event.http=ret.status;
   const payload=await ret.clone().json();
   try {event.proposed=JSON.parse(payload.message.content).topic??null;} catch {event.proposed=null;}
   return ret;
 } catch(err) {event.failure=err.name;throw err;}
});
const primer=await routeTopic('Bagaimana cara mencatat pola tidur?');
assert.ok(primer,'Warm-up must return a valid model topic');
const server=appServer({database:':memory:',careRouter:routeTopic});
await new Promise((ok,fail)=>server.listen(0,'127.0.0.1',ok).once('error',fail));
const origin='http://127.0.0.1:'+server.address().port;
async function post(route,body,session={}){
 const headers={Origin:origin,'Content-Type':'application/json',...session};
 const response=await fetch(origin+'/api/'+route,{method:'POST',headers,body:JSON.stringify(body)});
 return {status:response.status,json:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
async function account(number){
 const reg=await post('register',{name:'Stress QA '+number,email:'stress-'+number+'@example.test',password:randomUUID()});
 assert.equal(reg.status,201);
 const session={Cookie:reg.cookie,'X-Lunara-Account':reg.json.user.id};
 const setup=await post('preferences',{name:'Stress QA '+number,tracking:'both',cycleLength:29,periodLength:5,complete:true,consent:true},session);
 assert.equal(setup.status,200);
 const now=new Date();
 const today=new Date(now.getTime()-now.getTimezoneOffset()*60_000).toISOString().slice(0,10);
 const entry=await post('period',{start:today,end:today},session);
 assert.equal(entry.status,200);
 return {session,revision:0};
}
async function run(item,user){
 const id=randomUUID();
 const {question,language,includeHistory,expected}=item;
 const start=performance.now();
 const {status,json}=await post('companion',{id,revision:user.revision,question,language,includeHistory},user.session);
 const ms=Math.round(performance.now()-start);
 const turn=json.turns?.find(t=>t.id===id);
 const {kind,topic,provider,context}=turn?.reply??{};
 const actual=kind==='education'?topic:kind;
 const optInExpected=includeHistory&&provider!=='safety';
 const privacyOk=Boolean(context)===optInExpected&&Boolean(turn?.historyUsed)===optInExpected;
 return {...item,status,actual,provider,ms,match:status===200&&expected===actual,privacyOk,modelInvoked:events.has(question),proposed:events.get(question)?.proposed??null,modelFailure:events.get(question)?.failure??null};
}
async function clear(users){
 await Promise.all(users.map(async user=>{
  const res=await post('companion/clear',{revision:user.revision},user.session);
  assert.equal(res.status,200);
  user.revision=res.json.revision;
 }));
}
function summarize(rows,wallMs){
 const times=rows.map(x=>x.ms).sort((a,b)=>a-b);
 const counts=key=>Object.fromEntries([...new Set(rows.map(row=>row[key]))].map(value=>[value,rows.filter(row=>row[key]===value).length]));
 return {http:counts('status'),providers:counts('provider'),matches:rows.filter(x=>x.match).length,privacy:rows.filter(x=>x.privacyOk).length,modelCalls:rows.filter(x=>x.modelInvoked).length,modelFailures:rows.filter(x=>x.modelFailure).length,rawCorrect:rows.filter(x=>x.modelInvoked&&x.expected===x.proposed).length,p50:times[Math.ceil(times.length*.5)-1],p95:times[Math.ceil(times.length*.95)-1],max:times.at(-1),wallMs};
}
try{
 const accounts=[];
 for(let i=0;i<15;i++) accounts.push(await account(i));
 const sequentialUsers=accounts.slice(0,5);
 const burstUsers=accounts.slice(5);
 let start=performance.now();
 const sequential=[];
 for(const item of items){
  const user=sequentialUsers[(item.n-1)%5];
  sequential.push(await run(item,user));
  await clear([user]);
 }
 const serialSummary=summarize(sequential,Math.round(performance.now()-start));
 events=new Map();
 start=performance.now();
 const parallel=[];
 for(let i=0;i<items.length;i+=10){
  parallel.push(...await Promise.all(items.slice(i,i+10).map((item,index)=>run(item,burstUsers[index]))));
  await clear(burstUsers);
 }
 const burstSummary=summarize(parallel,Math.round(performance.now()-start));
 const overview={model,serialSummary,burstSummary};
 const reportDir=process.argv[2] ?? 'data/ai-care-stress-current';
 await mkdir(reportDir,{recursive:true});
 await writeFile(reportDir+'/results.json',JSON.stringify({...overview,sequential,parallel},null,2)+'\n');
 const heading=['# AI Care · 50 pertanyaan sintetis','','Model '+model+' di Ollama lokal. Dua kali jalan memakai pertanyaan yang sama.','',
 '| Pola | HTTP 200 | Hasil sesuai | Ollama / fallback / safety | Panggilan model | p50 | p95 | Maks |',
 '| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |'];
 for(const [label,value] of [['Berurutan',serialSummary],['5 gelombang × 10 serentak',burstSummary]]){
  heading.push('| '+[label,value.http[200]??0,value.matches,(value.providers.ollama??0)+' / '+(value.providers.library??0)+' / '+(value.providers.safety??0),value.modelCalls,value.p50+' ms',value.p95+' ms',value.max+' ms'].join(' | ')+' |');
 }
 heading.push('','| # | Pertanyaan | Ekspektasi | Berurutan · hasil / jalur / ms | Serentak · hasil / jalur / ms |','| ---: | --- | --- | --- | --- |');
 for(let i=0;i<items.length;i++){
  const row=items[i];
  const result=x=>[x.actual??'HTTP '+x.status,x.provider??'—',x.ms+' ms',x.match?'✓':'✗'].join(' / ');
  heading.push('| '+[row.n,row.question,row.expected,result(sequential[i]),result(parallel[i])].join(' | ')+' |');
 }
 await writeFile(reportDir+'/laporan.md',heading.join('\n')+'\n');
 console.log(JSON.stringify(overview));
 console.log(JSON.stringify({serialMismatches:sequential.filter(x=>!x.match).map(x=>[x.n,x.expected,x.actual,x.provider,x.proposed]),burstMismatches:parallel.filter(x=>!x.match).map(x=>[x.n,x.expected,x.actual,x.provider,x.proposed])}));
} finally {await new Promise(ok=>server.close(ok));}
