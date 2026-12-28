import {feedbackFields,sendFeedback} from './trial.js'
import {currentOraclePrice} from './oracle.ts'
import {createIcons,LayoutGrid,Wallet,ArrowUpRight,ShieldCheck,Activity,ChartNoAxesCombined,Landmark,Plus,SlidersHorizontal,ChevronDown,ChevronRight,Menu,X,Copy,Download,Check,Clock3,CalendarDays,Settings,Send,ArrowDownLeft,ArrowUpRight as Out,HandCoins,LockKeyhole,FlaskConical,CircleCheck,Info,TrendingUp,ScanLine,Fingerprint,BriefcaseBusiness,Layers,ReceiptText,RefreshCw,BookOpen,History,Coins,Bell} from 'lucide'
import {assess,cents,move,planPayment,depositTerms} from './engine.ts'
const icons={LayoutGrid,Wallet,ArrowUpRight,ShieldCheck,Activity,ChartNoAxesCombined,Landmark,Plus,SlidersHorizontal,ChevronDown,ChevronRight,Menu,X,Copy,Download,Check,Clock3,CalendarDays,Settings,Send,ArrowDownLeft,Out,HandCoins,LockKeyhole,FlaskConical,CircleCheck,Info,TrendingUp,ScanLine,Fingerprint,BriefcaseBusiness,Layers,ReceiptText,RefreshCw,BookOpen,History,Coins,Bell}
const $=selector=>document.querySelector(selector)
const paint=()=>createIcons({icons})
const icon=name=>'<i data-lucide="'+name+'"></i>'
const page=document.body.dataset.page,home=page==='index'
const route=name=>'/'+name+'/'
const money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const number=n=>money(n).slice(1)
const date=days=>{const d=new Date();d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const pretty=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const short=s=>esc(s.slice(0,5)+'…'+s.slice(-5))
const logo='<a class="brand" href="/" aria-label="Headroom home"><img src="/brand.svg" alt=""></a>'
const action=(label,id,symbol='',style='')=>'<button type="button" class="btn '+style+'" data-act="'+id+'">'+(symbol?icon(symbol):'')+label+'</button>'
const link=(label,path,style='',symbol='')=>'<a class="btn '+style+'" href="'+path+'">'+(symbol?icon(symbol):'')+label+'</a>'
const trying=page==='try'
let storageError=false
function readLocal(key){
 try{return localStorage.getItem(key)}
 catch{storageError=true;return null}
}
const mode=home||trying?'':readLocal('floatAddress')||''
function oracleQuote(){
 return currentOraclePrice(data.oracle,Math.floor(Date.now()/1000))
}
function oracleText(){
 const quote=oracleQuote()
 if(quote.status==='stale')return 'Stale quote · XLM unpriced'
 if(quote.status==='unavailable')return 'Feed unavailable · XLM unpriced'
 return '$'+quote.price.toFixed(5)+' · '+new Date(quote.timestamp*1000).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',timeZoneName:'short'})
}
function portfolio(){
 if(!live)return data
 const quote=oracleQuote()
 return {...data,price:quote.status==='live'?quote.price:0}
}
const key='floatline3-'+(mode||'demo')
const live=Boolean(mode)
const blank=()=>({cash:0,lent:0,cap:0,reserve:0,xlm:0,price:0,items:[],events:[],escrows:[],watchedEscrows:[]})
function sample(){
 const items=[['Team payroll',320000,2],['Studio rent',165000,5],['Cloud services',42500,9]].map(([name,amount,days],id)=>({id:String(id),name,amount,date:date(days),status:'Due'}))
 return {...blank(),cash:832050,lent:960000,cap:840000,xlm:2400,price:.2,reserve:150000,items,escrows:[{id:'a',name:'Website redesign',amount:120000,date:date(7),status:'Funded'}],events:[['Incoming payment',245000,0],['Deposit',150000,-2],['Design invoice',72000,-4],['Incoming payment',380000,-6]].map(([name,amount,day],id)=>({name,amount,date:date(day),id:String(id),kind:day===0||day===-6?'Received':day===-2?'Savings':'Payment'}))}
}
function storedPlan(){
 if(home||trying)return null
 try{
  const stored=JSON.parse(readLocal(key)||'null')
  if(stored!==null&&(!Array.isArray(stored.items)||!Array.isArray(stored.events)||!Array.isArray(stored.escrows)))throw Error()
  return stored
 }catch{storageError=true;return null}
}
let data=storedPlan()||(live?blank():sample())
let signer='checking'
let ready=!live,planReady=!live,error='',pending=false,period=7
function save(){
 if(trying||home)return
 try{
  if(storageError)throw Error()
  localStorage.setItem(key,JSON.stringify(data))
 }catch{
  storageError=true
  throw Error('Could not save this workspace. Check browser storage before continuing.')
 }
}
if(!live&&!home&&!storageError&&!trying&&readLocal(key)===null){
 try{save()}catch{storageError=true}
}
const receiptAmount=receipt=>String(receipt.stroops).padStart(8,'0').replace(/(\d{7})$/,'.$1')
function log(name,amount,kind,hash='',receipt){
 data.events.unshift({id:crypto.randomUUID(),name,amount,kind,hash,receipt,date:date(0)})
}
const nav=[['overview','Overview','LayoutGrid'],['savings','Savings','Landmark'],['payments','Payments','Send'],['simulator','Simulator','Activity'],['activity','Activity','History']]
function header(){
 if(trying)return '<header>'+logo+link('Guide','/guide/','ghost','BookOpen')+'</header>'
 const links=home?'<a href="#product">Product</a><a href="#how">How it works</a><a href="/guide/">Guide</a>':nav.map(([id,name,i])=>'<a href="'+route(id)+'" class="'+(id===page?'selected':'')+'">'+icon(i)+name+'</a>').join('')
 return `<header>${logo}<nav>${links}</nav><div class="right">${home?link('Open app','/overview/','lime','LayoutGrid'):link(live?short(mode):'Demo wallet','/wallet/','ghost','Wallet')+link('','/settings/','round ghost','Settings').replace('<a ','<a aria-label="Settings" ')}${action('','menu','Menu','round mobile ghost').replace('<button ','<button aria-label="Menu" ')}</div></header>`
}
function lineChart(){
 const points=period===7?[0,3,5,4,9,14,13,11,13,18,22,21,24,32,33,31,30,36,43,41,39,50,54,52,57,65]:[0,6,4,13,18,11,14,9,14,20,25,22,27,32,28,41,46,38,40,43,51,52,48,60,59,65]
 const d=points.map((n,i)=>[6+i*15,91-n*1.18])
 let path='M'+d[0]
 for(let i=1;i<d.length;i++){const [x,y]=d[i];path+=' C'+(x-8)+','+d[i-1][1]+' '+(x-7)+','+y+' '+x+','+y}
 const labels=Array.from({length:7},(_,i)=>new Date(date(-Math.round((6-i)*(period-1)/6))+'T12:00:00').toLocaleDateString('en-US',period===7?{weekday:'short'}:{month:'short',day:'numeric'}))
 return `<div class="chart"><svg viewBox="0 0 390 103" preserveAspectRatio="none" aria-label="Illustrative balance trend"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#42d399" stop-opacity=".32"/><stop offset="1" stop-color="#45c599" stop-opacity="0"/></linearGradient></defs>${labels.map((_,i)=>'<path stroke="#dce7e2" stroke-dasharray="3 5" d="M'+(6+i*62.5)+' 8v91"/>').join('')}<path fill="url(#wash)" d="${path} L381 103H6Z"/><path fill="none" stroke="#007e60" stroke-width="2.6" d="${path}"/><circle cx="381" cy="14.3" r="9" fill="#afe6d1"/><circle cx="381" cy="14.3" r="5" fill="#006b53" stroke="white" stroke-width="2"/></svg><div class="labels">${labels.map(x=>'<span>'+x+'</span>').join('')}</div></div>`
}
function gauge(ratio){
 return `<div class="gauge"><svg viewBox="0 0 230 125">${Array.from({length:53},(_,i)=>'<path transform="rotate('+(i*180/52-90)+' 115 113)" d="M115 7v19" stroke="'+(i/53<Math.min(1,ratio/2)?'hsl('+(93+i*1.5)+' 83% 71%)':'#ffffff2b')+'" stroke-width="3.6" stroke-linecap="round"/>').join('')}</svg><div><strong>${ratio==null?'—':Math.round(ratio*100)+'%'}</strong><small>${ratio==null?'No obligations':ratio>=1?'Covered':'Shortfall'}</small></div></div>`
}
const cardTitle=(i,title,end='')=>`<div class="cardtitle"><span class="ic">${icon(i)}</span>${title}<aside>${end}</aside></div>`
const value=n=>ready?money(n):'—'
function coverageNotice(a){
 if(!ready)return error?'Refresh your balances to see coverage.':'Checking balances…'
 if(!planReady)return 'Refresh your cash plan to see coverage.'
 if(live&&data.unset)return 'Set your reserve to see coverage.'
 if(live&&data.savedDue!==String(BigInt(a.due)*100000n))return 'Check your unpaid bills before estimating coverage.'
 return ''
}
function cards(){
 const a=assess(portfolio())
 const segments=[['Wallet',data.cash,'#008c70'],['Blend savings',data.lent,'#a6e57b'],['XLM',a.xlmValue,'#ffad66']]
 return `<div class="cards"><section>${cardTitle('Wallet','Total balance',live?'':action(period+' days','period','ChevronDown','tiny flip'))}<div class="amount">${value(a.total).replace(/(\.\d+)$/,'<em>$1</em>')}</div>
 ${live?'<p>Tracked USDC and priced XLM</p>'+link('View wallet','/wallet/','soft','Wallet'):`<div class="gain">${icon('TrendingUp')} ${period===7?'+8.24%':'+14.62%'} <span>past ${period} days · sample</span></div>${lineChart()}`}</section>
 <section>${cardTitle('Layers','Asset allocation')}<div class="stack">${segments.map(([,n,c])=>'<div style="background:'+c+';width:'+(ready?100*n/(a.total||1):0)+'%"></div>').join('')}</div>
 ${segments.map(([name,n,c])=>`<div class="row asset"><span class="dot" style="background:${c}"></span>${name}<b>${ready&&name==='XLM'&&!portfolio().price?'Unpriced':value(n)}</b></div>`).join('')}</section>
 <section class="dark">${cardTitle('ShieldCheck','Payment coverage',action('','coverage','Info','bare').replace('<button ','<button aria-label="About coverage" '))}${coverageNotice(a)?'<p>'+coverageNotice(a)+'</p>':gauge(a.coverage)+'<div class="row caption">'+(a.gap?money(a.gap)+' shortfall':a.required?money(a.required)+' committed':'No payments scheduled')+link('Stress test','/simulator/','tiny')+'</div>'}</section></div>`
}
function landing(){
 return `<div class="hero"><div class="stellar"><span class="star">✳</span> Built on Stellar</div><h1>Protect payroll before<br><em>earning yield.</em></h1><p>Set aside bills and emergency cash before lending USDC on Blend. If your saved plan changes before the deposit goes through, the Stellar contract rejects the old request.</p><div class="actions">${link('Try without a wallet','/try/','lime','LayoutGrid')}${link('Connect wallet','/wallet/','ghost','Wallet')}</div></div>
 <div id="product" class="preview"><div class="previewTop"><h2>Treasury overview</h2><span class="pill">Demo data</span><aside>${link('New payment','/payments/?new','primary','Plus')}</aside></div>${cards()}</div>
 <div id="how"><h2>How Headroom works</h2><div class="steps">${[['CalendarDays','Plan your payments','Add amounts and due dates, then set a cash reserve for unexpected costs.','payments'],['Landmark','Save the surplus','See how much USDC is free after commitments before you supply it to Blend.','savings'],['Activity','Check your coverage','Model a liquidity squeeze and see which payments would need more cash.','simulator']].map(([i,title,desc,p])=>`<a href="/${p}/">${icon(i)}<h3>${title}</h3><p>${desc}</p></a>`).join('')}</div></div>`
}
function heading(title,desc,buttons=''){
 return `<div class="heading"><div><a class="network" href="/wallet/"><s></s>${live?'Stellar testnet':'Demo workspace'}</a><h1>${title}</h1><p>${desc}</p></div><div class="actions">${buttons}</div></div>`
}
function rows(items,kind){
 return items.length?items.map(i=>`<button class="entry" data-act="${kind}:${i.id}"><span class="ic">${icon(kind==='event'?(i.kind==='Received'?'ArrowDownLeft':i.kind==='Savings'?'Landmark':'ArrowUpRight'):kind==='escrow'?'LockKeyhole':'ReceiptText')}</span><span class="who">${esc(i.name)}<small>${pretty(i.date)}${i.recipient?' · '+short(i.recipient):''}</small></span><span class="tag">${esc(i.status||i.kind)}</span><b>${i.kind==='Escrow'?'—':money(i.amount)}</b>${icon('ChevronRight')}</button>`).join(''):'<div class="empty">No entries here yet.</div>'
}
const pair=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
const due=()=>data.items.filter(i=>i.status==='Due').sort((a,b)=>a.date.localeCompare(b.date))
function paymentsPanel(all=false){
 return `<section><div class="row"><h2>${all?'Payment schedule':'Upcoming payments'}</h2>${all?action('Add payment','new','Plus','soft'):link('View all','/payments/','soft')}</div>${rows(all?[...due(),...data.items.filter(i=>i.status!=='Due')]:due().slice(0,4),'pay')}</section>`
}
function summary(a){
 if(!planReady)return '<section><h2>How much can I save?</h2>'+pair('In your wallet',value(data.cash))+pair('Unpaid bills on this device',money(a.due))+'<p>'+coverageNotice(a)+'</p></section>'
 const missing=live&&data.unset
 const needsReview=live&&ready&&data.savedDue!==String(BigInt(a.due)*100000n)
 return `<section><h2>How much can I save?</h2>${pair('In your wallet',value(data.cash))}${pair('Unpaid bills',money(a.due))}${pair('Emergency reserve',missing?'Not set':value(data.reserve))}<hr>${pair(a.toRecover?'Cash needed':'Free to save',missing||needsReview?'—':value(a.toRecover||a.investable))}
 <p>${needsReview?'Your bills need review. Check the total on this device against the one on Stellar.':live?'Only deposits made here check the saved total. Other apps can still spend your funds.':'Try the maximum, then add a $500 bill during review. No real money moves.'}</p>
 ${missing?link('Choose a reserve','/settings/','primary full'):needsReview?action('Check bill total','deposit','ShieldCheck','primary full'):a.toRecover&&a.recoverable?action('Review withdrawal','withdraw','ArrowDownLeft','soft full'):!a.investable?link(live?'Check wallet funding':'Review payments',live?'/wallet/':'/payments/','soft full'):action('Review a deposit','deposit','ShieldCheck','primary full')}</section>`
}
function overview(a){
 return heading(live?'Your cash plan':'Studio cash plan',!planReady?(error?'Your cash plan is unavailable.':'Checking your wallet…'):live&&data.unset?'Choose how much cash to keep for emergencies.':live&&data.savedDue!==String(BigInt(a.due)*100000n)?'Confirm your unpaid bills before saving.':a.toRecover?'You need '+money(a.toRecover)+' more in your wallet to cover bills and your reserve.':money(a.investable)+' left after bills and your reserve.',action('Export','export','Download','ghost')+action('New payment','new','Plus','lime'))+'<div class="split">'+summary(a)+paymentsPanel()+'</div>'+cards()
}
function savings(a){
 return heading('Savings','Check what you can deposit after bills and your reserve.',action('Withdraw','withdraw','ArrowDownLeft','ghost')+action('Deposit','deposit','Plus','lime'))+`<div class="split"><section>${cardTitle('Landmark','Blend V2 · USDC')}<div class="amount">${value(data.lent)}</div><p>USDC supplied without collateral</p><hr>${pair('Estimated recoverable',value(a.recoverable))}${pair('Pool utilization',ready?(live?(data.util*100).toFixed(2):'72.40')+'%':'—')}${pair('Variable supply APY',ready?(live?(data.apy*100).toFixed(2):'5.20')+'%':'—')}<p>${live?'The estimate excludes collateral. Each withdrawal needs a fresh simulation. Interest varies and deposits carry protocol risk.':'Sample rates and liquidity. Demo deposits move between balances without accruing interest.'}</p>${action('Check withdrawal','withdraw','ScanLine','soft')}</section>${summary(a)}</div>`
}
function payments(a){
 return heading('Payments','Track due dates and review each payment before sending.',link('Escrow lab','/escrow/','ghost','LockKeyhole')+action('New payment','new','Plus','lime'))+'<div class="split">'+paymentsPanel(true)+summary(a)+'</div>'
}
function simulator(){
 return heading('Stress simulator','Estimate how a liquidity squeeze or an unexpected expense affects your payments.',live?action('Refresh snapshot','refresh','RefreshCw','ghost'):'')+`<div class="split"><section><h2>Scenario</h2><p>${live?'Reflector XLM / USD · '+esc(ready?oracleText():'Checking price…'):'Demo XLM price · $0.20'}</p>${[['loss','Reduction in accessible savings','%'],['shock','XLM price drop','%'],['extra','Unexpected expense',' USDC']].map(([k,n,u])=>`<label>${n}<output id="${k}Out">0${u}</output><input type="range" id="${k}" ${k==='shock'&&live&&(!ready||!portfolio().price)?'disabled':''} min="0" max="${k==='extra'?Math.max(1000,Math.ceil((data.cash+data.lent)/100)):100}" value="0" step="${k==='extra'?10:1}"></label>`).join('')}${action('Reset scenario','clear','RefreshCw','soft')}</section><section class="dark" id="result"></section></div><section><h2>Payment forecast</h2><p>Payments use available USDC in date order after protecting the reserve. XLM is excluded until converted.</p><div id="forecast"></div></section>`
}
function forecast(){
 const inputs={}
 for(const k of ['loss','shock','extra']){inputs[k]=Number($('#'+k).value);$('#'+k+'Out').textContent=inputs[k]+(k==='extra'?' USDC':'%')}
 inputs.extra*=100
 const a=assess(portfolio(),inputs)
 if(coverageNotice(a)){
  $('#result').innerHTML='<h2>Estimated coverage</h2><p>'+coverageNotice(a)+'</p>'+link('Review cash plan','/overview/','lime')
  $('#forecast').textContent='Payment estimates will appear once your cash plan is ready.'
  return
 }
 $('#result').innerHTML='<h2>Estimated coverage</h2>'+gauge(ready?a.coverage:null)+pair('Portfolio value',value(a.total))+pair('XLM value',live&&!portfolio().price?'Unpriced':value(a.xlmValue))+pair('Accessible USDC',value(a.liquid))+pair('Required',money(a.required))+pair(a.gap?'Shortfall':'Surplus',value(Math.abs(a.liquid-a.required)))
 let balance=a.liquid-data.reserve-inputs.extra
 $('#forecast').innerHTML=due().map(i=>{balance-=i.amount;return pair(esc(i.name)+' · '+pretty(i.date),!ready?'—':balance>=0?'Covered':money(-balance)+' short')}).join('')||'<p>Add a scheduled payment to test coverage.</p>'
}

function readiness(a){
 if(!live)return ''
 const classic=mode.startsWith('G')
 const signerLabel={matched:'Testnet account matched',network:'Switch to testnet',account:'Switch to this account',unavailable:'Reconnect extension',checking:'Checking…'}
 const sync=planReady&&data.savedDue===String(BigInt(a.due)*100000n)
 const unknown=error?'Unavailable':'Checking…'
 const help=data.pending?link('Review pending activity','/activity/','soft full'):
  !planReady?(error?action('Retry checks','refresh','RefreshCw','soft full'):''):
  data.unset?link('Choose a reserve','/settings/','soft full'):
  !sync?action('Review bill total','deposit','ShieldCheck','soft full'):
  a.toRecover?link('Review available savings','/savings/','soft full'):
  link('Review payments','/payments/','soft full')
 return '<section class="readiness"><h2>Before you deposit</h2>'+
  pair('Signing wallet',classic?signerLabel[signer]:'Passkey + fee wallet')+
  pair('Network fees',classic?(ready?(data.xlm>0?'XLM present':'Add test XLM'):unknown):'Paid separately')+
  pair('Blend test USDC',ready?(data.cash?money(data.cash):'Fund wallet'):unknown)+
  pair('Cash reserve',planReady?(data.unset?'Not set':money(data.reserve)):unknown)+
  pair('Unpaid bills',planReady?(sync?'Total matched':'Review needed'):unknown)+
  '<p>Balances alone do not guarantee enough spendable XLM for fees. The extension account and network are checked again before signing.</p>'+
  (classic&&signer!=='matched'&&signer!=='checking'?action('Reconnect Varial / Freighter','freighter','Wallet','soft full'):'')+
  help+link('Setup and recovery guide','/guide/','soft full')+'</section>'
}
function wallet(a){
 return heading('Wallet','Connect to Stellar testnet or try the full cash planning flow with sample funds.')+`<div class="split"><section><h2>${live?'Connected account':'Connect a testnet wallet'}</h2>${live?`<p class="break">${esc(mode)}</p>${action('Copy address','copy','Copy','soft')}${pair('Blend test USDC',value(data.cash))}${pair('XLM',ready?data.xlm.toFixed(4):'—')}${pair('Reflector · XLM / USD',ready?oracleText():'Checking price…')}${pair('Collateral excluded',value(data.collateral||0))}${action('Refresh balances','refresh','RefreshCw','primary')}`:`<p>Use a Stellar testnet wallet, or create a passkey wallet and use Varial or Freighter to sign its fee-paying transactions.</p>${action('Create passkey wallet','create','Fingerprint','soft full')}${action('Use existing passkey','passkey','LockKeyhole','soft full')}${action('Connect Varial / Freighter','freighter','Wallet','primary full')}`}<p>Fund your wallet with the Blend test pool’s USDC asset. Passkey wallets use a separate Varial or Freighter account for testnet network fees.</p><a class="inline" href="https://testnet.blend.capital" target="_blank" rel="noreferrer">Open Blend testnet</a></section>${readiness(a)}<section class="dark"><h2>Demo workspace</h2><p>Explore Headroom with a sample treasury. Changes are saved in this browser, separate from your testnet account.</p>${link(live?'Disconnect and use demo':'Open demo','/overview/?demo','lime','LayoutGrid')}</section></div>`
}
function settings(){
 if(live&&!planReady)return heading('Settings','Verify your current reserve before editing.')+'<section><h2>Cash policy</h2><p>'+(error?'Your saved reserve could not be verified. Retry above.':'Checking Stellar…')+'</p>'+link('Manage wallet','/wallet/','soft')+'</section>'
 return heading('Settings','Manage the cash you want to keep available.')+`<div class="split"><section><h2>Cash policy</h2><form data-form="policy">${field('Minimum cash reserve (USDC)','amount','number',data.reserve/100)}<p>${live?'This is the cash you want to keep after paying bills. Sign to save it on Stellar.':'Headroom uses this demo reserve when checking payments and suggested deposits.'}</p><button class="btn primary">Save policy</button></form></section><section><h2>Workspace</h2><p>${live?short(mode):'Sample treasury · stored on this device'}</p>${link('Manage wallet','/wallet/','soft full','Wallet')}${live?action('View on-chain reserve','viewfloor','ShieldCheck','soft full'):''}${link('Guide','/guide/','soft full','BookOpen')}${!live?action('Reset demo','reset','RefreshCw','full soft'):''}</section></div>`
}
function unresolved(){
 return (data.unresolved||[]).map(p=>'<section><h2>Unverified '+esc(p.type)+'</h2><p>Check your wallet before repeating this action.</p>'+transactionLink(p)+'</section>').join('')
}
function transactionLink(p){
 return '<p class="break">'+esc(p.hash)+'</p><a class="btn soft full" target="_blank" rel="noreferrer" href="https://stellar.expert/explorer/testnet/tx/'+encodeURIComponent(p.hash)+'">View on Stellar Expert</a>'
}
function activity(){
 return heading('Activity','Review transfers and changes to your savings.',action('Export CSV','export','Download','lime'))+unresolved()+'<section><div class="row"><h2>Transaction history</h2><select id="filter" aria-label="Filter activity"><option>All</option><option>Plan</option><option>Payment</option><option>Savings</option><option>Received</option><option>Escrow</option></select></div><div id="history">'+rows(data.events,'event')+'</div></section>'
}
function escrow(){
 const watched=(data.watchedEscrows??[]).map(({id,title})=>
  '<div class="row">'+action(esc(title||short(id)),'openescrow:'+esc(id),'ScanLine','soft')+
  action('Unwatch','unwatch:'+esc(id),'X','tiny')+'</div>').join('')
 const demo=live?'':'<section><h2>Demo agreements</h2><p>Simulated milestones. Income enters the demo wallet after release.</p>'+rows(data.escrows,'escrow')+'</section>'
 return heading('Escrow lab','Experimental. Inspect existing testnet agreements or simulate a release with sample funds.',
  action('Inspect contract','inspectescrow','ScanLine','lime')+(live?'':action('New demo escrow','newescrow','Plus','ghost')))+
  '<section><h2>Watched contracts</h2><p>Inspect current balances and milestones on Stellar testnet. Escrow funds stay outside payment coverage.</p>'+
  (watched||'<div class="empty">No watched contracts.</div>')+
  action('Inspect sample contract','sampleescrow','ScanLine','soft')+'</section>'+demo
}
const trial={stage:'start',started:0,overLimit:0,seconds:0,sent:false}
let snapshot
function feedbackButton(){
 return trial.sent?'<p role="status">Thanks for your feedback.</p>':action('Give feedback','opinion','Send','soft full')
}
function practice(a){
 const done=trial.stage==='complete',changed=trial.stage==='changed'
 const next=trial.settled?'The studio paid every bill.':done?'Your bills are covered in this example.':changed?'A $500 bill just arrived.':'How much can the studio save?'
 const explanation=trial.settled?'After paying $5,775 in sample bills, the studio has '+money(data.cash)+' left, including the $1,500 emergency reserve.':done?'You deposited '+money(trial.amount)+'. You still have '+money(data.cash)+' in the wallet for bills and emergencies.':
  changed?'The old limit was $1,545.50. The new bill leaves '+money(a.investable)+' to save. No money has moved.':
  'Keep enough for payroll, rent and cloud services, plus $1,500 for emergencies. Try the maximum deposit and see what happens when another bill arrives.'
 return '<div class="practice"><div class="practice-intro"><p class="eyebrow">Practice with sample USDC · No wallet needed</p><h1>'+next+'</h1><p>'+explanation+'</p></div>'+
  '<section><h2>Studio cash plan</h2>'+pair('In the wallet',money(data.cash))+pair('Unpaid bills',money(a.due))+pair('Emergency reserve',money(data.reserve))+
  '<hr>'+pair('Free to save',money(a.investable))+
  (done?'':action(changed?'Review new amount':'Try a deposit','deposit','ShieldCheck','primary full'))+
  (done&&!trial.settled?action('Pay $5,775 in sample bills','settleDemo','Check','primary full'):'')+
  (done?'<div class="proof"><h2>What would happen on Stellar?</h2>'+
   '<p>This exercise used sample funds. Once you save the higher bill total, Headroom’s contract rejects the old deposit request. You review a new amount before signing.</p>'+
   '<p>In a separate testnet run, the old 300 USDC request failed simulation. A 250 USDC deposit and a 550 USDC payment left 200 USDC in reserve.</p>'+
   link('View testnet evidence','https://github.com/Tajudeeen/headroom#what-settled-on-stellar-testnet','soft full','ArrowUpRight')+'</div>':'')+
  feedbackButton()+'</section><div class="actions">'+link('Start over','/try/','soft','RefreshCw')+link('Open workspace','/overview/','soft','ArrowUpRight')+'</div></div>'
}

function render(){
 if(storageError){
  $('#app').innerHTML='<div class="wrap"><main><section><h1>Workspace unavailable</h1><p>Check browser storage and reload. We could not read or save your plan. Keep your existing data and check wallet history before retrying a payment.</p>'+link('Try with sample funds','/try/','primary')+'</section></main></div>'
  return
 }
 const a=assess(portfolio())
 const main={try:practice,index:landing,overview,savings,payments,simulator,activity,settings,wallet,escrow}[page](a)
 $('#app').innerHTML='<div class="wrap">'+header()+(error?'<div class="warning">'+esc(error)+action('Retry','refresh','','tiny')+'</div>':'')+(data.pending?'<div class="warning">Transaction awaiting confirmation '+action('Check status','reconcile','','tiny')+'</div>':'')+'<main>'+main+'</main><footer>'+logo+'<div><a href="/guide/">Guide</a><a href="/escrow/">Escrow lab</a><a href="/settings/">Settings</a></div><span>Stellar · '+(live?'Testnet':'Demo')+'</span></footer></div>'
 if(page==='simulator')forecast()
 paint()
}
function field(label,name,type='text',initial=''){
 return `<label>${label}<input required name="${name}" type="${type}" value="${esc(initial)}" ${type==='number'?'min="0" step="0.01" max="999999999" inputmode="decimal"':'maxlength="110"'}></label>`
}
const modal=$('dialog')
function show(title,content,form='',submit='Save'){
 modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+action('','close','X','round soft').replace('<button ','<button aria-label="Close" ')+'</div>'+(form?'<form data-form="'+form+'">'+content+'<button class="btn full primary">'+submit+'</button></form>':content)+'<p id="issue" role="alert"></p>'
 modal.setAttribute('aria-labelledby','dialog-title')
 modal.querySelector('h2').id='dialog-title'
 if(!modal.open)modal.showModal()
 else modal.querySelector('[aria-label="Close"]').focus()
 modal.scrollTop=0
 paint()
}
let timer
function toast(msg){
 $('#toast').textContent=msg
 $('#toast').classList.add('open')
 clearTimeout(timer)
 timer=setTimeout(()=>$('#toast').classList.remove('open'),3400)
}
const network=()=>import('./stellar.js')
async function refresh(){
 if(!live)return
 ready=false;planReady=false
 if(page==='wallet'&&mode.startsWith('G')){
  signer='checking'
  network().then(chain=>chain.checkExtension(mode)).catch(()=>'unavailable').then(result=>{
   signer=result
   if(!modal.open&&(ready||error))render()
  })
 }
 try{
  const chain=await network()
  const [wallet,policy]=await Promise.allSettled([chain.balances(mode),chain.readDepositPlan(mode)])
  if(wallet.status==='rejected')throw wallet.reason
  Object.assign(data,wallet.value)
  ready=true
  if(policy.status==='rejected')throw policy.reason
  const plan=policy.value
  const terms=depositTerms(plan,assess(data).due)
  Object.assign(data,{cash:terms.cash,reserve:terms.reserve??0,unset:terms.reserve===null,savedDue:plan.due})
  planReady=true;error=''
 }
 catch(e){error=ready?'Could not load your cash plan. You can still withdraw from Blend.':'Could not load Stellar balances. Check the connection and retry.'}
 if(!modal.open)render()
}
function check(type){
 if(ready&&!planReady&&type!=='Withdraw')throw Error('Refresh your cash plan and try again.')
 if(!ready)throw Error('Refresh your wallet and try again.')
 if(data.pending)throw Error('Check the pending transaction before continuing.')
}
function finalize(p){
 if(p.type==='EscrowRelease'||p.type==='EscrowFunding'){
  log(p.type==='EscrowFunding'?'Escrow funded':'Escrow funds released',0,'Escrow',p.hash,p.receipt)
  delete data.pending
  save()
  return
 }
 if(p.type==='EscrowMilestone'){
  log(p.change==='deliver'?'Escrow milestone delivered':'Escrow milestone approved',0,'Escrow',p.hash,p.receipt)
  delete data.pending
  save()
  return
 }
 if(p.type==='SetDue'){log('Bill total saved',p.amount,'Plan',p.hash,p.receipt);delete data.pending;save();return}
 if(p.type==='SetFloor'){
  log('Reserve saved',p.amount,'Plan',p.hash,p.receipt)
  data.reserve=p.amount
  delete data.pending
  save()
  return
 }
 const item=data.items.find(i=>i.id===p.id)
 if(p.type==='Payment'&&item)item.status='Paid'
 log(p.type==='Payment'?(item?.name||'USDC payment'):p.type,p.amount,p.type==='Payment'?'Payment':'Savings',p.hash,p.receipt)
 delete data.pending
 save()
}
async function execute(type,amount,item,plan){
 check(type)
 const p={type,amount,id:item?.id,recipient:item?.recipient,plan,guarded:live&&type!=='Withdraw'}
 if(live){
 try{
 const receipt=await (await network()).transact(mode,type,amount,p.recipient,false,(hash,expiry)=>{
 if(hash)data.pending={...p,hash,expiry}
 else delete data.pending
 save()
 },plan)
 Object.assign(p,{hash:receipt.hash,amount:receipt.amount,receipt})
 }catch(e){if(e.failed)delete data.pending;save();throw e}
 }else if(type==='Payment')data.cash-=amount
 else move(data,type,amount)
 finalize(p)
 if(trying&&type==='Deposit'){
  trial.stage='complete'
  trial.amount=amount
  trial.seconds=elapsed()
 }
 modal.close()
 render()
 toast(live?'Confirmed on Stellar testnet':'Demo transaction complete')
 await refresh()
}
async function paymentPlan(item){
 if(!live)return planPayment(data,item)
 const {floorCents}=await (await network()).readReserveFloor(mode)
 if(floorCents===null)throw Error('Set an on-chain reserve in Settings before paying.')
 return planPayment({...data,reserve:Math.max(data.reserve,floorCents)},item)
}
async function showPay(item){
 let note='',buttons=''
 if(item.status==='Due'&&data.unresolved?.some(p=>p.type==='Payment'&&p.id===item.id)){
  note='An earlier payment is unverified. Check Activity and your wallet before scheduling another payment.'
  buttons=link('Review Activity','/activity/','primary full')+action('Remove payment','remove:'+item.id,'','soft full')
 }else if(item.status==='Due'){
 try{
 check()
 const needed=await paymentPlan(item)
 note=needed?'Withdraw '+money(needed)+' first to protect your reserve. Review the payment again after withdrawal.':'Your wallet covers this payment and the reserve.'
 const current=assess(portfolio())
 if(current.gap)note+=' Other commitments remain underfunded.'
 if(live&&data.savedDue!==String(BigInt(current.due)*100000n))note+=' The saved bill total differs from this device. This payment checks the reserve only.'
 buttons=needed?action('Review withdrawal','withdraw:'+item.id,'Landmark','primary full'):action(live?'Sign testnet payment':'Confirm demo payment','send:'+item.id,'Send','primary full')
 }catch(e){note=e.message}
 if(!data.pending)buttons+=action('Remove payment','remove:'+item.id,'','soft full')
 }
 show('Payment details',pair('Payment',esc(item.name))+pair('Amount',money(item.amount))+pair('Due',pretty(item.date))+(item.recipient?'<p class="break">'+esc(item.recipient)+'</p>':'')+'<p>'+esc(note)+'</p>'+buttons)
}
let inspectedEscrow
let reviewedRelease
let reviewedFunding
async function showEscrow(id){
 reviewedRelease=undefined
 reviewedFunding=undefined
 const snapshot=await (await network()).inspectEscrow(id,live?mode:undefined)
 inspectedEscrow=snapshot
 const milestones=snapshot.milestones.map((milestone,index)=>
  pair(esc(milestone.description),milestone.accepted?'Approved':esc(milestone.status))+
  milestone.actions.map(change=>action(change==='deliver'?'Mark delivered':'Approve milestone','escrowreview:'+change+'-'+index,'Check','soft full')).join('')
 ).join('')
 return show(esc(snapshot.title||'Trustless Work escrow'),
  pair('Status',esc(snapshot.status))+pair('Contract balance',esc(snapshot.balance+' '+snapshot.symbol))+
  '<p class="break">Receiver '+esc(snapshot.receiver)+'</p>'+milestones+
  (snapshot.fundingReady?action('Review funding','escrowfund','Landmark','primary full'):'')+
  (snapshot.releaseReady?(snapshot.releaseConfigured?action('Review payout','escrowrelease','Send','primary full'):
   '<p>The testnet release fee address must be configured before signing a payout.</p>'):'')+
  link('View on Stellar Expert','https://stellar.expert/explorer/testnet/contract/'+esc(snapshot.id),'soft full')+
  (!(data.watchedEscrows??[]).some(record=>record.id===snapshot.id)?action('Watch contract','watchescrow','Plus','primary full'):''))
}
let quote
async function depositStep(stage,amount){
 check()
 const bills=assess(data).due
 const raw=n=>String(BigInt(n)*100000n)
 const plan=live?await (await network()).readDepositPlan(mode):
  {cash:raw(data.cash),reserve:raw(data.reserve),due:raw(bills)}
 const terms=depositTerms(plan,bills)
 data.cash=terms.cash
 if(terms.reserve===null)return show('Choose a cash reserve','<p>Set the amount you want left in your wallet after bills. You can choose zero.</p>'+link('Set reserve','/settings/','primary full'))
 data.reserve=terms.reserve
 if(live){data.savedDue=plan.due;data.unset=false}
 const previous=quote
 quote={plan,bills,amount}
 const breakdown=pair('In your wallet',money(data.cash))+pair('For unpaid bills',money(bills))+pair('For emergencies',money(data.reserve))+'<hr>'+pair('Free to save',money(terms.maximum))
 if(!terms.synced){
  const saved=plan.due===null?null:Number(BigInt(plan.due)/100000n)
  const lower=plan.due!==null&&BigInt(plan.due)>BigInt(bills)*100000n
  if(stage==='sync'&&previous?.bills===bills&&previous.plan.due===plan.due){
   if(lower&&!$('#lower-confirm')?.checked)throw Error('Check all unpaid bills before lowering the saved total.')
   await execute('SetDue',bills,null,plan)
   return depositStep('start')
  }
  return show('Check your unpaid bills',pair('Saved on Stellar',saved===null?'No total yet':money(saved))+pair('On this device',money(bills))+
   '<p>The bill total and reserve are public on Stellar. Bill names and dates stay in this browser. Check other devices for missing bills before signing. Saving the total moves no money.</p>'+
   (lower?'<p class="warning">This lowers the amount set aside. Check for bills saved on another device before you continue.</p><label class="consent"><input type="checkbox" id="lower-confirm"> I verified the remaining bills across devices.</label>':'')+
   link('Check payments','/payments/','soft full')+action(lower?'Lower total to '+money(bills):'Save total on Stellar','syncDue','ShieldCheck','primary full'))
 }
 const changed=stage==='confirm'&&(!previous||previous.amount!==amount||previous.bills!==bills||
  previous.plan.cash!==plan.cash||previous.plan.reserve!==plan.reserve||previous.plan.due!==plan.due)
 if(stage==='start'||stage==='sync'||changed||amount>terms.maximum||!terms.maximum){
  if(trying&&amount>terms.maximum&&!changed)trial.overLimit=Math.min(99,trial.overLimit+1)
  const message=changed&&trying?'The new bill lowers your limit by $500. Nothing moved. Check the updated amount below.':changed?'Your plan changed. Nothing moved. Review the new limit.':
   amount>terms.maximum?'That’s '+money(amount-terms.maximum)+' over your limit. Nothing moved.':''
  const content=(message?'<p role="alert">'+message+'</p>':'')+breakdown
  if(!terms.maximum)return show('Keep this cash available',content+'<p>There’s no extra cash to deposit right now.</p>'+link('Review payments','/payments/','soft full')+(live?link('Check wallet funding','/wallet/','soft full'):''))
  return show(changed?'Your limit changed':'How much can I save?',content+
   field('Deposit amount (USDC)','amount','number',message?Math.min(amount,terms.maximum)/100:'')+
   action('Use maximum','max:'+terms.maximum,'','soft tiny'),'review:deposit','Review deposit')
 }
 move({...data},'Deposit',amount)
 if(stage==='confirm'){
  try{return await execute('Deposit',amount,null,plan)}
  catch(e){
   if(live&&!data.pending&&/balance or plan changed|failed on Stellar/.test(e.message)){
    return show('Review your plan again','<p>The deposit did not go through. Check the latest balance and bills.</p>'+action('Check new limit','deposit','RefreshCw','primary full'))
   }
   throw e
  }
 }
 if(live)await (await network()).transact(mode,'Deposit',amount,null,true,undefined,plan)
 if(trying&&trial.stage==='start')trial.stage='review'
 if(trying&&trial.stage==='review'){
  render()
  return show('Review deposit',pair('Proposed deposit',money(amount))+pair('Left in wallet',money(data.cash-amount))+
   '<p>Before you confirm, the studio gets another bill. See how it changes your limit.</p>'+action('Add the $500 bill','extraBill','Plus','primary full'))
 }
 const example=!trying&&!live&&terms.maximum>=50000?action('Try adding a $500 bill','extraBill','','soft full'):''
 return show('Review deposit',pair('To Blend',money(amount))+pair('Left in wallet',money(data.cash-amount))+
  (live?pair('Saved bills',money(bills))+pair('Reserve',money(data.reserve))+
   '<p><strong>Bill total matched Stellar at review.</strong> Check for missing bills. Only deposits through Headroom check this plan. Other apps can still spend these funds.</p>':
   pair('Bills and reserve',money(bills+data.reserve)))+
  '<p>'+(live?'Lending on Blend can result in losses. Rates vary and withdrawals depend on available liquidity.':trying?'This deposit uses sample funds only.':'Demo only. Try adding a bill to see your limit change before you confirm.')+'</p>'+
  action(live?'Sign deposit':'Confirm deposit','Deposit:'+amount,'Check','primary full')+example)
}
function elapsed(){
 return trial.started?Math.min(86400,Math.round((performance.now()-trial.started)/1000)):0
}
async function handle(command,form){
 const [act,id]=command.split(':')
 if(trying&&act==='settleDemo'&&trial.stage==='complete'&&!trial.settled){
  const unpaid=due()
  if(assess(data).required>data.cash)throw Error('Keep enough cash for bills and the reserve.')
  for(const bill of unpaid){data.cash-=bill.amount;bill.status='Paid'}
  trial.settled=true
  render()
  return
 }
 if(trying&&act==='opinion'&&!trial.sent){
  snapshot={stage:trial.stage,seconds:trial.seconds||elapsed(),overLimit:trial.overLimit}
  return show('How did it go?',feedbackFields(snapshot.stage,snapshot.seconds,snapshot.overLimit),'feedback','Send feedback')
 }
 if(trying&&act==='feedback'&&!trial.sent&&snapshot){
  await sendFeedback(form,snapshot)
  trial.sent=true
  modal.close()
  render()
  toast('Feedback sent. Thank you!')
  return
 }
 if(trying&&act==='deposit'&&!trial.started)trial.started=performance.now()
 const item=data.items.find(i=>i.id===id)
 const a=assess(portfolio())
 if(act==='menu')return show('Menu',[...nav,['escrow','Escrow lab','LockKeyhole'],['settings','Settings','Settings'],['guide','Guide','BookOpen']].map(([p,n,i])=>link(n,route(p),'soft full',i)).join(''))
 if(act==='close'){modal.close();render();return}
 if(act==='period'){period=period===7?30:7;render();return}
 if(act==='coverage'&&coverageNotice(a))return show('Payment coverage','<p>'+coverageNotice(a)+'</p>')
 if(act==='coverage')return show('Payment coverage',pair('Wallet',value(data.cash))+pair('Estimated recoverable',value(a.recoverable))+pair('Payments and reserve',money(a.required))+'<p>Estimated available USDC divided by required cash. XLM and pending escrow releases are excluded. Liquidity can change before execution.</p>'+link('Run stress test','/simulator/','primary full'))
 if(act==='new'||act==='newescrow')return show(act==='new'?'New payment':'Demo agreement',field('Description','name')+(live?field('Recipient Stellar address','recipient'):'')+field('Amount (USDC)','amount','number')+field('Due date','date','date',date(1))+'<p>Saved for manual review. No automatic transfer.</p>',act==='new'?'schedule':'agreement',act==='new'?'Schedule payment':'Create demo escrow')
 if(act==='schedule'||act==='agreement'){
 const amount=cents(form.amount)
 if(!amount||!form.name.trim())throw Error('Enter a description and positive amount.')
 if(live&&(!/^[GC][A-Z2-7]{55}$/.test(form.recipient)||form.recipient===mode))throw Error('Enter a different Stellar G or C address.')
 if(live)(await network()).operation(mode,'Payment',amount,form.recipient)
 const entry={...form,amount,id:crypto.randomUUID(),status:act==='schedule'?'Due':'Funded'}
 if(act==='schedule')data.items.push(entry);else data.escrows.push(entry)
 save();location.href=act==='schedule'?'/payments/':'/escrow/';return
 }
 if(['pay','send','delete','remove'].includes(act)&&!item)throw Error('This payment changed. Reload your schedule.')
 if(act==='pay')return showPay(item)
 if(act==='remove'&&item?.status==='Due'&&!data.pending)return show('Remove payment?','<p>'+esc(item.name)+' will be removed from your commitments.</p>'+action('Remove','delete:'+id,'','primary full'))
 if(act==='delete'&&item.status==='Due'&&!data.pending)data.items=data.items.filter(i=>i!==item)
 if(act==='send'){
 if(data.unresolved?.some(p=>p.type==='Payment'&&p.id===item.id))return showPay(item)
 if(live)await refresh()
 check()
 if(await paymentPlan(item))return showPay(item)
 return execute('Payment',item.amount,item)
 }
 if(act==='viewfloor'&&live){
 const {contractId,floor}=await (await network()).readReserveFloor(mode)
 return show('On-chain reserve',pair('Testnet USDC floor',floor===null?'Unset':esc(floor+' USDC'))+
 '<p>This floor applies to payments sent through the reserve policy contract.</p>'+
 link('View policy on Stellar Expert','https://stellar.expert/explorer/testnet/contract/'+esc(contractId),'soft full'))
 }
 if(act==='inspectescrow')return show('Inspect testnet escrow',field('Soroban contract address','contract')+'<p>Enter a Trustless Work single-release contract.</p>','inspect','Read contract')
 if(act==='inspect'||act==='sampleescrow'||act==='openescrow'){
 const contract=act==='sampleescrow'?'CC2GJZ542YODRMWBM3IHDDIFSEYXK47A7X5Z35YDNJKYBKTUVMJNEP37':act==='openescrow'?id:form.contract.trim()
 return showEscrow(contract)
 }
 if(act==='escrowfund'&&live&&inspectedEscrow){
 check()
 const {reviewed}=await (await network()).prepareEscrowFunding(inspectedEscrow.id,mode)
 if(coverageNotice(assess(data)))throw Error(coverageNotice(assess(data)))
 if(BigInt(reviewed.amount)>BigInt(assess(portfolio()).investable)*100000n)
 throw Error('This deposit would use cash set aside for payments or the reserve.')
 reviewedFunding=reviewed
 return show('Review escrow funding',pair('Agreement',esc(reviewed.title))+
  pair('Testnet USDC deposit',receiptAmount({stroops:reviewed.amount}))+
  '<p class="break">Escrow '+esc(reviewed.escrow)+'</p><p class="break">Agreement receiver '+esc(reviewed.receiver)+'</p>'+
  '<p>Funding requires an on-chain reserve in Settings. The deposit stays in the agreement until release.</p>'+
  action('Sign funding','escrowfundsign','Check','primary full'))
 }
 if(act==='escrowfundsign'&&live&&reviewedFunding){
 const reviewed=reviewedFunding
 await refresh()
 check()
 if(coverageNotice(assess(data)))throw Error(coverageNotice(assess(data)))
 if(BigInt(reviewed.amount)>BigInt(assess(portfolio()).investable)*100000n)
 throw Error('This deposit would use cash set aside for payments or the reserve.')
 const p={type:'EscrowFunding',reviewed}
 try{
 const receipt=await (await network()).transactEscrowFunding(mode,reviewed,(hash,expiry)=>{
 if(hash)data.pending={...p,hash,expiry}
 else delete data.pending
 save()
 })
 finalize({...p,hash:receipt.hash,receipt})
 }catch(e){if(e.failed){delete data.pending;save()}throw e}
 toast('Escrow deposit confirmed on Stellar testnet')
 await refresh()
 return showEscrow(reviewed.escrow)
 }
 if(act==='escrowrelease'&&live&&inspectedEscrow){
 check()
 const {reviewed}=await (await network()).prepareEscrowRelease(inspectedEscrow.id,mode)
 reviewedRelease=reviewed
 const payouts=['Receiver','Platform fee','Trustless Work fee'].map((label,index)=>{
 const payout=reviewed.payouts[index]
 return pair(label,receiptAmount({stroops:payout.amount})+' USDC')+'<p class="break">'+esc(payout.recipient)+'</p>'
 }).join('')
 return show('Review escrow payout',payouts+action('Sign release','escrowreleasesign','Check','primary full'))
 }
 if(act==='escrowreleasesign'&&live&&reviewedRelease){
 check()
 const reviewed=reviewedRelease
 const p={type:'EscrowRelease',reviewed}
 try{
 const receipt=await (await network()).transactEscrowRelease(mode,reviewed,(hash,expiry)=>{
 if(hash)data.pending={...p,hash,expiry}
 else delete data.pending
 save()
 })
 finalize({...p,hash:receipt.hash,receipt})
 }catch(e){if(e.failed){delete data.pending;save()}throw e}
 toast('Escrow payout confirmed on Stellar testnet')
 await refresh()
 return showEscrow(reviewed.escrow)
 }
 if(act==='escrowreview'&&live&&inspectedEscrow){
 check()
 const [change,index]=id.split('-')
 const milestone=inspectedEscrow.milestones[Number(index)]
 if(!milestone?.actions.includes(change))return showEscrow(inspectedEscrow.id)
 return show(change==='deliver'?'Review milestone delivery':'Review milestone approval',
  pair('Agreement',esc(inspectedEscrow.title))+pair('Milestone',esc(milestone.description))+
  '<p>Review the testnet transaction in your wallet before signing.</p>'+
  action('Sign milestone update','escrowsign:'+id,'Check','primary full'))
 }
 if(act==='escrowsign'&&live&&inspectedEscrow){
 check()
 const [change,index]=id.split('-')
 const escrowId=inspectedEscrow.id
 const p={type:'EscrowMilestone',change}
 try{
 const receipt=await (await network()).transactEscrowMilestone(mode,escrowId,change,Number(index),(hash,expiry,expectedCall)=>{
 if(hash)data.pending={...p,hash,expiry,expectedCall}
 else delete data.pending
 save()
 })
 finalize({...p,hash:receipt.hash,receipt})
 }catch(e){if(e.failed){delete data.pending;save()}throw e}
 toast('Milestone confirmed on Stellar testnet')
 return showEscrow(escrowId)
 }
 if(act==='watchescrow'&&inspectedEscrow){
 const {id,title}=inspectedEscrow
 const watched=data.watchedEscrows??[]
 if(!watched.some(record=>record.id===id))data.watchedEscrows=[...watched,{id,title}]
 save();modal.close();render();toast('Contract added to watchlist');return
 }
 if(act==='unwatch'){
 data.watchedEscrows=(data.watchedEscrows??[]).filter(record=>record.id!==id)
 save();render();return
 }
 if(act==='escrow'){
 const record=data.escrows.find(i=>i.id===id)
 return show(esc(record.name),pair('Amount',money(record.amount))+pair('Status',record.status)+(record.status==='Released'?'':action(record.status==='Funded'?'Approve milestone':'Release demo funds','advance:'+id,'Check','primary full')))
 }
 if(act==='advance'&&!live){
 const record=data.escrows.find(i=>i.id===id)
 if(record.status==='Funded')record.status='Approved'
 else if(record.status==='Approved'){record.status='Released';data.cash+=record.amount;log(record.name,record.amount,'Received')}
 }
 if(act==='event'){
 const event=data.events.find(i=>i.id===id)
 return show('Transaction details',pair('Action',esc(event.name))+(event.kind==='Escrow'?'':pair(event.kind==='Plan'?'Saved amount':'Amount',money(event.amount)))+pair('Date',pretty(event.date))+(event.kind==='Plan'?'<p>Plan update only. No USDC moved.</p>':'')+(event.receipt?pair('Ledger',String(event.receipt.ledger))+(event.receipt.stroops?pair('Exact USDC',receiptAmount(event.receipt)):''):'')+(event.receipt?.escrow?'<p class="break">Escrow '+esc(event.receipt.escrow)+'</p>':'')+(event.receipt?.payouts?.length?event.receipt.payouts.map(({recipient,amount},i)=>
 pair(['Recipient','Platform fee','Trustless Work fee'][i],receiptAmount({stroops:amount})+' USDC')+'<p class="break">'+esc(recipient)+'</p>').join(''):'')+(event.hash?link('View transaction','https://stellar.expert/explorer/testnet/tx/'+esc(event.hash),'primary full'):'<p>Simulated transaction · Demo workspace</p>'))
 }
 if(act==='deposit')return depositStep('start')
 if(act==='syncDue'&&live)return depositStep('sync')
 if(act==='review'&&id==='deposit')return depositStep('review',cents(form.amount))
 if(act==='Deposit')return depositStep('confirm',Number(id))
 if(act==='extraBill'&&!live&&quote){
  if(trying)trial.stage='changed'
  data.items.push({name:'Extra bill (demo)',amount:50000,id:crypto.randomUUID(),date:date(1),status:'Due'})
  save()
  render()
  return depositStep('confirm',quote.amount)
 }
 if(act==='withdraw'){
  check('Withdraw')
  return show('Withdraw from Blend',pair('Estimated available',money(a.recoverable))+field('Amount (USDC)','amount','number',item?await paymentPlan(item)/100:'')+action('Use maximum','max:'+a.recoverable,'','soft tiny'),'review:withdraw','Review withdrawal')
 }
 if(act==='max'){$('dialog input').value=Number(id)/100;return}
 if(act==='review'&&id==='withdraw'){
  check('Withdraw')
  const amount=cents(form.amount)
  move({...data},'Withdraw',amount)
  if(live)await (await network()).transact(mode,'Withdraw',amount,null,true)
  return show('Review withdrawal',pair('From Blend',money(amount))+pair('Wallet after',money(data.cash+amount))+action(live?'Sign withdrawal':'Confirm withdrawal','Withdraw:'+amount,'Check','primary full'))
 }
 if(act==='Withdraw'){
  if(live)await refresh()
  check('Withdraw');move({...data},act,Number(id));return execute(act,Number(id))
 }
 if(act==='clear'){render();return}
 if(act==='policy'){
 check()
 const amount=cents(form.amount)
 if(live)return show('Review reserve update',pair('Minimum wallet balance',money(amount))+
  '<p>This reserve will be public on Stellar testnet. It applies to payments and deposits made through Headroom.</p>'+
  action('Sign reserve update','setfloor:'+amount,'ShieldCheck','primary full'))
 data.reserve=amount
 toast('Policy saved')
 }
 if(act==='setfloor'&&live)return execute('SetFloor',Number(id))
 if(act==='reset')return show('Reset workspace?','<p>Replace demo transactions and settings with the original sample.</p>'+action('Reset demo','confirmreset','','primary full'))
 if(act==='confirmreset'&&!live)data=sample()
 if(act==='retrywallet'){modal.close();return handle(id)}
 if(['freighter','create','passkey'].includes(act)){
 const address=await (await network()).connect(act)
 localStorage.setItem('floatAddress',address)
 location.href='/overview/';return
 }
 if(act==='copy'){await navigator.clipboard.writeText(mode);toast('Address copied');return}
 if(act==='refresh')return refresh()
 if(act==='reconcile'||act==='archive'){
 const p=data.pending
 if(!p||act==='archive'&&id!==p.hash)throw Error('Transaction changed. Refresh and check again.')
 if(act==='archive'&&form.suffix.trim()!==p.hash.slice(-6))throw Error('Check the last six characters of the transaction ID.')
 try{
 const item=data.items.find(i=>i.id===p.id)
 const chain=await network()
 const receipt=p.type==='EscrowRelease'
  ?await chain.confirmEscrowRelease(p.hash,p.expiry,p.reviewed)
  :p.type==='EscrowFunding'
  ?await chain.confirmEscrowFunding(p.hash,p.expiry,p.reviewed)
  :p.type==='EscrowMilestone'
  ?await chain.confirmEscrowMilestone(p.hash,p.expiry,p.expectedCall)
  :await chain.confirm(p.hash,{...p,id:mode,recipient:p.recipient??item?.recipient})
 finalize({...p,amount:receipt.amount,receipt})
 modal.close()
 }catch(e){
  if(e.code==='HISTORY_GAP'){
   if(act!=='archive')return show('Check your wallet history',
    '<p>Stellar no longer has enough recent history to confirm this '+esc(p.type)+' here. Check your wallet and the explorer. Repeating it could move funds twice.</p>'+
    transactionLink(p)+'<p>Archiving keeps this in Activity as unverified. It does not mark it paid or send it again.</p>'+
    field('After checking, enter the last six characters of the transaction ID','suffix'),'archive:'+p.hash,'Archive as unverified')
   data.unresolved=[p,...(data.unresolved||[])]
   delete data.pending
   save();modal.close();render()
   toast('Archived as unverified in Activity.')
   return refresh()
  }
  if(e.failed){delete data.pending;save();modal.close();render()}
  throw e
 }
 return refresh()
 }
 if(act==='export'){
 const csv=['Date,Activity,Category,USDC,Hash',...data.events.map(e=>[e.date,e.name,e.kind,e.receipt?.stroops?receiptAmount(e.receipt):e.kind==='Escrow'?'':(e.amount/100).toFixed(2),e.hash||''].map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))].join('\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='headroom-'+date(0)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
 }
 save();modal.close();render()
}
async function dispatch(act,form,button){
 if(pending)return
 pending=true
 const original=button?.innerHTML
 if(button&&['feedback','freighter','create','passkey','deposit','syncDue','Deposit','Withdraw','refresh','review','send','reconcile','archive','inspect','sampleescrow','openescrow','viewfloor','setfloor','pay','escrowsign','escrowrelease','escrowreleasesign','escrowfund','escrowfundsign'].includes(act.split(':')[0])){button.disabled=true;button.textContent='Checking…'}
 try{
 const update=async()=>{
 if(!home&&!trying){
 const stored=storedPlan()
 if(storageError){modal.close();render();return}
 const selected=readLocal('floatAddress')||''
 if(storageError){modal.close();render();return}
 if(selected!==mode){location.reload();return}
 if(stored)data=live?{...stored,...Object.fromEntries(['cash','lent','cap','xlm','price','oracle','apy','util','collateral','reserve','unset','savedDue'].map(k=>[k,data[k]]))}:stored
 }
 await handle(act,form)
 }
 if(!trying&&navigator.locks)await navigator.locks.request(key,update);else await update()
 }catch(e){
 const msg=(e.message||'Action failed. Please retry.').slice(0,240)
 if(storageError){modal.close();render()}else if(e.code==='WALLET_UNAVAILABLE'){
  show('Wallet unavailable','<p>'+esc(msg)+'</p>'+link('Try without a wallet','/try/','primary full')+
   link('Get Freighter','https://www.freighter.app/','soft full')+action('Try again','retrywallet:'+act,'RefreshCw','soft full'))
 }else if(modal.open&&$('#issue'))$('#issue').textContent=msg
 else toast(msg)
 }finally{pending=false;if(button){button.disabled=false;button.innerHTML=original}}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)dispatch(b.dataset.act,null,b)})
document.addEventListener('submit',e=>{e.preventDefault();dispatch(e.target.dataset.form,Object.fromEntries(new FormData(e.target)),e.submitter)})
document.addEventListener('input',e=>{if(e.target.type==='range')forecast()})
document.addEventListener('change',e=>{if(e.target.id==='filter'){$('#history').innerHTML=rows(data.events.filter(v=>e.target.value==='All'||v.kind===e.target.value),'event');paint()}})
modal.addEventListener('cancel',e=>{if(pending)e.preventDefault();else render()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('storage',e=>{if(!trying&&!home&&(e.key===null||e.key===key||e.key==='floatAddress')&&!pending)location.reload()})
if(storageError)render()
else if(!trying&&location.search==='?demo'){
 try{localStorage.removeItem('floatAddress');location.replace('/overview/')}
 catch{storageError=true;render()}
}
else{
 render()
 if(live)refresh()
 if(page==='payments'&&location.search==='?new'){history.replaceState(null,'',location.pathname);dispatch('new')}
}
function waves(){
 const canvas=$('#waves'),w=innerWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio)
 canvas.width=w*scale;canvas.height=h*scale
 const ctx=canvas.getContext('2d');ctx.scale(scale,scale)
 for(let i=0;i<72;i++){
 const t=i/71
 ctx.beginPath()
 for(let x=0;x<=w+3;x+=3){
 const u=x/w
 const y=h*(.52+.18*Math.sin(6.4*u-1.5+t*1.2)+.12*Math.sin(8.5*u+t*2.3)+.21*t-.10*u)
 if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
 }
 const grad=ctx.createLinearGradient(0,0,w,0)
 for(const [p,alpha] of [[0,.38],[.24,.12],[.43,.015],[.57,.015],[.8,.14],[1,.45]])grad.addColorStop(p,'rgba('+(i<35?'93,237,199':'184,255,134')+','+alpha+')')
 ctx.lineWidth=.85;ctx.strokeStyle=grad;ctx.stroke()
 }
}
waves();window.addEventListener('resize',waves)

