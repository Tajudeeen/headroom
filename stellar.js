import {PoolV2,PoolContractV2} from '@blend-capital/blend-sdk'
import {Address,Account,Networks,Keypair,Contract,TransactionBuilder,Operation,contract,rpc,xdr,StrKey,nativeToScVal,scValToNative,humanizeEvents,hash as stellarHash} from '@stellar/stellar-sdk'
import deployments from './caatinga.artifacts.json' with { type: 'json' }
import { decodeEscrow, fundingShortfall, milestoneActions, releaseTerms, tokenAmount, verifyEscrowPayout } from './escrow.ts'
import { decodePrice } from './oracle.ts'
import { verifyTransfer, missingReceipt } from './settlement.ts'
import { assertSigner, signerState } from './readiness.ts'
import * as wallet from '@stellar/freighter-api'
const url='https://soroban-testnet.stellar.org'
const server=new rpc.Server(url,{timeout:30000})
const net={rpc:url,passphrase:Networks.TESTNET}
const poolId='CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF'
const usdc='CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU'
const policyId=deployments.networks.testnet.contracts.reserve_policy.contractId
const guardId=deployments.networks.testnet.contracts.deposit_guard.contractId
const fundingId=deployments.networks.testnet.contracts.escrow_funding?.contractId
const native='CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
const feed='CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63'
const addr=id=>new Address(id).toScVal()
const tx=(account,op)=>new TransactionBuilder(account,{fee:'10000',networkPassphrase:net.passphrase}).addOperation(op).setTimeout(120).build()
async function simulate(op,source){
 const draft=tx(source||new Account(Keypair.random().publicKey(),'0'),op)
 const sim=await server.simulateTransaction(draft)
 if(rpc.Api.isSimulationError(sim)){
  const invocation=op.body.invokeHostFunctionOp.hostFunction.invokeContract
  const target=invocation?.contractAddress&&Address.fromScAddress(invocation.contractAddress).toString()
  if(target===guardId){
   if(sim.error.includes('Error(Contract, #2)'))throw Error('Save your reserve and payment total before depositing.')
   if(sim.error.includes('Error(Contract, #3)'))throw Error('Your balance or plan changed. Close this review and check the new amount.')
   if(sim.error.includes('Error(Contract, #4)'))throw Error('This deposit would leave too little for your bills and reserve.')
  }
  if(target===policyId){
   if(sim.error.includes('Error(Contract, #2)'))throw Error('Set an on-chain reserve in Settings before paying.')
   if(sim.error.includes('Error(Contract, #3)'))throw Error('This payment would take your wallet below the on-chain reserve.')
  }
  if(target===fundingId){
   if(sim.error.includes('Error(Contract, #2)'))throw Error('The escrow balance changed. Inspect the agreement and review funding again.')
   if(sim.error.includes('Error(Contract, #3)'))throw Error('Set an on-chain reserve in Settings and keep enough USDC to cover it before funding.')
  }
 }
 if(!rpc.Api.isSimulationSuccess(sim)||!sim.result||sim.restorePreamble)throw Error('Stellar simulation failed. Check liquidity, trustlines and permissions before retrying.')
 return {draft,sim,value:scValToNative(sim.result.retval)}
}
async function read(id,method,...args){
 return (await simulate(new Contract(id).call(method,...args))).value
}
export async function readReserveFloor(owner) {
 const balance=await read(policyId,'floor',addr(owner))
 if(balance!=null&&typeof balance!=='bigint')throw Error('The policy returned an invalid floor.')
 const floorCents=balance==null?null:Number((balance+99999n)/100000n)
 if(floorCents!==null&&!Number.isSafeInteger(floorCents))throw Error('The on-chain reserve exceeds the supported range.')
 return {contractId:policyId,floor:balance==null?null:tokenAmount(balance,7),floorCents}
}
export async function readDepositPlan(owner){
 const [cash,reserve,due]=await Promise.all([
  read(usdc,'balance',addr(owner)),read(policyId,'floor',addr(owner)),read(guardId,'due',addr(owner))
 ])
 const exact=(value,optional=false)=>{
  if(optional&&value==null)return null
  if(typeof value!=='bigint'||value<0n||!Number.isSafeInteger(Number(value/100000n)))throw Error('Unable to verify your cash plan.')
  return value.toString()
 }
 return {cash:exact(cash),reserve:exact(reserve,true),due:exact(due,true)}
}

export function guardOperation(owner,type,cents,plan){
 if(!Number.isSafeInteger(cents)||cents<0||!plan)throw Error('Review your cash plan first.')
 const raw=n=>nativeToScVal(BigInt(n),{type:'i128'})
 const amount=raw(BigInt(cents)*100000n)
 const guard=new Contract(guardId)
 if(type==='SetDue')return guard.call('set_due',addr(owner),plan.due===null?xdr.ScVal.scvVoid():raw(plan.due),amount)
 if(type!=='Deposit'||!cents||[plan.cash,plan.reserve,plan.due].some(n=>n==null))throw Error('Save your reserve and payment total first.')
 return guard.call('deposit',addr(owner),amount,raw(plan.cash),raw(plan.reserve),raw(plan.due))
}
const releaseFeeDestination=process.env.HEADROOM_TW_TESTNET_FEE_ADDRESS??''
const validStellarAddress=id=>StrKey.isValidEd25519PublicKey(id)||StrKey.isValidContract(id)
const singleReleaseWasm='bc85dd1f2c66babe97eb30a36e12896d572351dc16edea69a85b8f9962f2aae7'
async function escrowCode(id){
 const bytes=await server.getContractWasmByContractId(id)
 return Buffer.from(stellarHash(bytes)).toString('hex')===singleReleaseWasm?bytes:null
}
export async function inspectEscrow(id,actor) {
 if(!StrKey.isValidContract(id))throw Error('Enter a valid Stellar contract address.')
 const raw=await read(id,'get_escrow')
 const snapshot=decodeEscrow(id,raw)
 if(!StrKey.isValidContract(snapshot.token))throw Error('The escrow token address is invalid.')
 const [balance,decimals,symbol]=await Promise.all([
  read(snapshot.token,'balance',addr(id)),
  read(snapshot.token,'decimals'),
  read(snapshot.token,'symbol'),
 ])
 if(typeof balance!=='bigint'||typeof symbol!=='string')throw Error('Unable to read the escrow token balance.')
 const writable=actor&&await escrowCode(id).catch(()=>null)
 const milestones=snapshot.milestones.map((milestone,index)=>{
 const approvals=raw.milestones[index]?.approvals
 const accepted=Number.isSafeInteger(approvals?.approval_count)&&Number.isSafeInteger(approvals?.target)&&
  approvals.target>0&&approvals.approval_count>=approvals.target
 return {...milestone,accepted,actions:writable?milestoneActions(raw,actor,index):[]}
 })
 const releaseReady=Boolean(writable&&snapshot.token===usdc&&releaseTerms(raw,actor,balance))
 const fundingReady=Boolean(fundingId&&writable&&actor!==id&&snapshot.token===usdc&&fundingShortfall(raw,balance))
 return {...snapshot,milestones,fundingReady,releaseReady,releaseConfigured:validStellarAddress(releaseFeeDestination),balance:tokenAmount(balance,decimals),symbol}
}
export async function prepareEscrowMilestone(id,actor,change,index){
 if(!StrKey.isValidContract(id))throw Error('Enter a valid Stellar contract address.')
 const [code,raw]=await Promise.all([escrowCode(id),read(id,'get_escrow')])
 if(!code)throw Error('This contract version is read-only in Headroom.')
 if(!milestoneActions(raw,actor,index).includes(change))throw Error('This wallet cannot perform that action in the current milestone state.')
 const client=await contract.Client.fromWasm(code,{
  contractId:id,rpcUrl:url,networkPassphrase:net.passphrase,server,
 })
 const method=change==='deliver'?'change_milestone_status':'approve_milestones'
 const params=change==='deliver'
  ?{service_provider:actor,updates:[{milestone_index:index,new_status:'completed',new_evidence:undefined}]}
  :{approver:actor,milestone_indices:[index]}
 return new Contract(id).call(method,...client.spec.funcArgsToScVals(method,params))
}

export async function transactEscrowMilestone(actor,id,change,index,track){
 const op=await prepareEscrowMilestone(id,actor,change,index)
 const submitted=await submitWalletOperation(actor,op,(hash,expiry)=>track(hash,expiry,op.body.invokeHostFunctionOp.hostFunction.toXdr('base64')))
 return confirmEscrowMilestone(submitted.hash,submitted.expiry,op.body.invokeHostFunctionOp.hostFunction.toXdr('base64'))
}

export async function confirmEscrowMilestone(hash,expiry,expectedCall){
 const receipt=await findReceipt(hash,expiry)
 verifyEscrowCall(receipt,expectedCall)
 return {hash,ledger:receipt.ledger}
}
function verifyEscrowCall(receipt,expectedCall){
 const envelope=TransactionBuilder.fromXDR(receipt.envelopeXdr,net.passphrase)
 const transaction=envelope.innerTransaction??envelope
 if(transaction.operations.length!==1||transaction.operations[0]?.func?.toXdr('base64')!==expectedCall)
 throw Error('The ledger transaction does not match the reviewed escrow action.')
}
export async function prepareEscrowFunding(id,actor){
 if(!fundingId||!StrKey.isValidContract(id)||!validStellarAddress(actor)||actor===id)
 throw Error('Select a supported testnet escrow and funding wallet.')
 const [code,state,balance]=await Promise.all([
  escrowCode(id),simulate(new Contract(id).call('get_escrow')),read(usdc,'balance',addr(id)),
 ])
 if(!code)throw Error('This escrow contract version is read-only in Headroom.')
 const snapshot=decodeEscrow(id,state.value)
 const amount=snapshot.token===usdc?fundingShortfall(state.value,balance):null
 if(!amount)throw Error('A shortfall in an open testnet USDC escrow is required.')
 const i128=value=>nativeToScVal(value,{type:'i128'})
 const operation=new Contract(fundingId).call('fund',addr(actor),addr(id),state.sim.result.retval,i128(balance),i128(amount))
 const reviewed={escrow:id,token:usdc,actor,receiver:snapshot.receiver,title:snapshot.title,
  amount:amount.toString(),balance:balance.toString(),call:operation.body.invokeHostFunctionOp.hostFunction.toXdr('base64')}
 return {operation,reviewed}
}

export async function transactEscrowFunding(actor,reviewed,track){
 const current=await prepareEscrowFunding(reviewed.escrow,actor)
 if(current.reviewed.call!==reviewed.call)throw Error('Escrow terms or balance changed. Review funding again.')
 const submitted=await submitWalletOperation(actor,current.operation,track)
 return confirmEscrowFunding(submitted.hash,submitted.expiry,current.reviewed)
}

export async function confirmEscrowFunding(hash,expiry,reviewed){
 const receipt=await findReceipt(hash,expiry)
 verifyEscrowCall(receipt,reviewed.call)
 const amount=verifyTransfer(humanizeEvents(receipt.events.contractEventsXdr.flat()),{
  token:reviewed.token,from:reviewed.actor,to:reviewed.escrow,stroops:BigInt(reviewed.amount),
 })
 return {hash,ledger:receipt.ledger,stroops:amount.toString(),escrow:reviewed.escrow}
}

export async function prepareEscrowRelease(id,actor,feeDestination=releaseFeeDestination){
 if(!StrKey.isValidContract(id)||!validStellarAddress(feeDestination))throw Error('A supported escrow and a configured Trustless Work testnet fee address are required.')
 const [code,raw]=await Promise.all([escrowCode(id),read(id,'get_escrow')])
 if(!code)throw Error('This escrow contract version is read-only in Headroom.')
 const snapshot=decodeEscrow(id,raw)
 if(snapshot.token!==usdc)throw Error('Headroom releases escrows in its configured testnet USDC asset.')
 const balance=await read(snapshot.token,'balance',addr(id))
 const terms=releaseTerms(raw,actor,balance)
 if(!terms||terms.net<=0n||[terms.receiver,terms.platform,feeDestination].includes(id))throw Error('Release requires the authorized wallet, full funding, and all milestone approvals.')
 const operation=new Contract(id).call('release_funds',addr(actor),addr(feeDestination))
 const reviewed={
  escrow:id,token:terms.token,call:operation.body.invokeHostFunctionOp.hostFunction.toXdr('base64'),
  payouts:[
   {recipient:terms.receiver,amount:terms.net.toString()},
   {recipient:terms.platform,amount:terms.platformFee.toString()},
   {recipient:feeDestination,amount:terms.providerFee.toString()},
  ],
 }
 return {operation,reviewed}
}

export async function transactEscrowRelease(actor,reviewed,track){
 const current=await prepareEscrowRelease(reviewed.escrow,actor)
 if(JSON.stringify(current.reviewed)!==JSON.stringify(reviewed))throw Error('Escrow payout changed. Open the escrow and review it again.')
 const submitted=await submitWalletOperation(actor,current.operation,track)
 return confirmEscrowRelease(submitted.hash,submitted.expiry,reviewed)
}

export async function confirmEscrowRelease(hash,expiry,reviewed){
 const receipt=await findReceipt(hash,expiry)
 verifyEscrowCall(receipt,reviewed.call)
 verifyEscrowPayout(humanizeEvents(receipt.events.contractEventsXdr.flat()),reviewed.token,reviewed.escrow,reviewed.payouts)
 return {hash,ledger:receipt.ledger,payouts:reviewed.payouts}
}
export async function reflectorPrice(){
 try{
 const asset=xdr.ScVal.scvVec(['Other','XLM'].map(s=>nativeToScVal(s,{type:'symbol'})))
 const [tick,decimals]=await Promise.all([read(feed,'lastprice',asset),read(feed,'decimals')])
 return decodePrice(tick,decimals,Math.floor(Date.now()/1000))
 }catch{
 return {status:'unavailable'}
 }
}
export async function price(){
 const quote=await reflectorPrice()
 if(quote.status!=='live')throw Error('Price feed unavailable or stale')
 return quote.price
}
const unit=n=>Number(n/100000n)
async function walletBalances(id) {
 if (!id.startsWith('G')) return Promise.all([read(usdc,'balance',addr(id)),read(native,'balance',addr(id))])
 const response = await fetch('https://horizon-testnet.stellar.org/accounts/'+id,{signal:AbortSignal.timeout(15000)})
 if (response.status===404) return [0n,0n]
 if (!response.ok) throw Error('Unable to read the testnet account')
 const {balances} = await response.json()
 const token = balances.find(b=>b.asset_code==='USDC'&&b.asset_issuer==='GATALTGTWIOT6BUDBCZM3Q4OQ4BO2COLOAZ7IYSKPLC2PMSOPPGF5V56')
 const xlm = balances.find(b=>b.asset_type==='native')
 const stroops = entry=>BigInt((entry?.balance||'0.0000000').replace('.',''))
 return [stroops(token),stroops(xlm)]
}
export async function balances(id){
 const [pool,[cash,xlm],rate]=await Promise.all([PoolV2.load(net,poolId),walletBalances(id),reflectorPrice()])
 const user=await pool.loadUser(id)
 const reserve=pool.reserves.get(usdc)
 const lent=user.getSupply(reserve)
 const available=reserve.totalSupply()-reserve.totalLiabilities()-1n
 return {cash:unit(cash),xlm:Number(xlm)/1e7,price:rate.status==='live'?rate.price:0,oracle:rate,lent:unit(lent),cap:Math.max(0,unit(available)),util:reserve.getUtilizationFloat(),apy:reserve.estSupplyApy,collateral:unit(user.getCollateral(reserve))}
}
async function passkey(){
 const {SmartAccountKit,IndexedDBStorage}=await import('smart-account-kit')
 const storage=new IndexedDBStorage()
 const kit=new SmartAccountKit({rpcUrl:url,networkPassphrase:net.passphrase,storage,accountWasmHash:'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1',webauthnVerifierAddress:'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F'})
 return {kit,storage}
}
async function activeExtension(){
 const [account,network]=await Promise.all([wallet.getAddress(),wallet.getNetwork()])
 return {address:account.address,networkPassphrase:network.networkPassphrase,error:account.error||network.error}
}
export async function checkExtension(id){
 return signerState(id,await activeExtension(),net.passphrase)
}
async function freighterAddress(){
 const {isConnected}=await wallet.isConnected()
 if(!isConnected)throw Object.assign(Error('We couldn’t detect Freighter or Varial. Open this page in a browser with the extension enabled, or try the sample studio.'),{code:'WALLET_UNAVAILABLE'})
 const {address,error}=await wallet.requestAccess()
 if(error||!address)throw Error('Connect a funded Varial or Freighter testnet account to sign and pay network fees.')
 if((await wallet.getNetwork()).networkPassphrase!==net.passphrase)throw Error('Select Stellar testnet in your wallet and try again.')
 return address
}

export async function connect(method){
 if(method==='freighter')return freighterAddress()
 const {kit,storage}=await passkey()
 if(method==='create'){
 const feePayer=await freighterAddress()
 const {contractId,credentialId,relayerPayload}=await kit.createWallet('Headroom','Headroom testnet',{autoSubmit:false})
 if(!relayerPayload)throw Error('Could not prepare the passkey wallet deployment.')
 const operation=Operation.invokeHostFunction({
  func:xdr.HostFunction.fromXdr(relayerPayload.func,'base64'),
  auth:relayerPayload.auth.map(entry=>xdr.SorobanAuthorizationEntry.fromXdr(entry,'base64')),
 })
 const submitted=await submitWithFreighter(feePayer,operation)
 await connectDeployedWallet(kit,storage,{contractId,credentialId,relayerPayload},submitted)
 if(kit.contractId!==contractId)throw Error('The deployed wallet could not be connected. Try using your existing passkey.')
 return contractId
 }
 await kit.connectWallet()
 if(!kit.contractId)await kit.connectWallet({prompt:true})
 if(!kit.contractId)throw Error('No Headroom wallet was found on this device.')
 return kit.contractId
}
export async function connectDeployedWallet(kit,storage,creation,submission){
 const receipt=await findReceipt(submission.hash,submission.expiry)
 const transaction=TransactionBuilder.fromXDR(receipt.envelopeXdr,net.passphrase)
 const confirmed=transaction.innerTransaction??transaction
 if(confirmed.operations.length!==1||
   confirmed.operations[0].func?.toXdr('base64')!==creation.relayerPayload.func)
 throw Error('The confirmed deployment does not match the wallet creation request.')
 await storage.update(creation.credentialId,{
  contractId:creation.contractId,
  deploymentStatus:'confirmed',
  creationTransactionHash:submission.hash,
  creationLedger:receipt.ledger,
 })
 // The SDK validates birth provenance, accepted code, and the current signer.
 await kit.connectWallet({contractId:creation.contractId,credentialId:creation.credentialId})
}
export function operation(id,type,cents,recipient){
 if(!Number.isSafeInteger(cents)||cents<=0)throw Error('Enter a positive USDC amount.')
 if(!['Payment','Withdraw'].includes(type))throw Error('Unsupported transaction type.')
 const amount=BigInt(cents)*100000n
 if(type==='Payment')return new Contract(usdc).call('transfer',addr(id),addr(recipient),nativeToScVal(amount,{type:'i128'}))
 return xdr.Operation.fromXDR(new PoolContractV2(poolId).submit({from:id,spender:id,to:id,requests:[{address:usdc,amount,request_type:1}]}),'base64')
}
export function reserveOperation(id,type,cents,recipient){
 if(!Number.isSafeInteger(cents)||cents<0||(type==='Payment'&&cents===0))throw Error('Enter a valid USDC amount.')
 const amount=nativeToScVal(BigInt(cents)*100000n,{type:'i128'})
 const policy=new Contract(policyId)
 if(type==='SetFloor')return policy.call('set_floor',addr(id),amount)
 if(type==='Payment')return policy.call('pay',addr(id),addr(recipient),amount)
 throw Error('Unsupported reserve operation.')
}

async function submitWithFreighter(feePayer,op,track=()=>{}){
 const source=await server.getAccount(feePayer)
 const {draft,sim}=await simulate(op,source)
 const prepared=rpc.assembleTransaction(draft,sim).build()
 assertSigner(feePayer,await activeExtension(),net.passphrase)
 const sign=await wallet.signTransaction(prepared.toXDR(),{networkPassphrase:net.passphrase,address:feePayer})
 if(sign.error||!sign.signedTxXdr)throw Error('Transaction was not signed by the testnet fee payer.')
 const signed=TransactionBuilder.fromXDR(sign.signedTxXdr,net.passphrase)
 if(String(signed.hash())!==String(prepared.hash()))throw Error('Signed transaction differs from the preview.')
 const hash=Buffer.from(signed.hash()).toString('hex')
 const expiry={submittedAt:Math.floor(Date.now()/1000),maxTime:Number(prepared.timeBounds?.maxTime)}
 track(hash,expiry)
 const response=await server.sendTransaction(signed)
 if(!['PENDING','DUPLICATE'].includes(response.status)){track('');throw Error('Stellar rejected the transaction. Refresh balances and retry.')}
 return {hash,expiry}
}

export async function authorizePasskeyOperation(kit,op){
 const invocation=op.body.invokeHostFunctionOp.hostFunction.invokeContract
 const assembled=await contract.AssembledTransaction.buildWithOp(op,{
  contractId:Address.fromScAddress(invocation.contractAddress).toString(),
  method:invocation.functionName.toString(),
  networkPassphrase:net.passphrase,rpcUrl:url,server,timeoutInSeconds:120,
  parseResultXdr:value=>value,
 })
 if(!rpc.Api.isSimulationSuccess(assembled.simulation))throw Error('The passkey transaction could not be simulated.')
 const signed=await kit.sign(assembled)
 const operation=signed.built?.operations[0]
 if(!operation?.auth?.length)throw Error('The passkey did not authorize this operation.')
 return Operation.invokeHostFunction({func:operation.func,auth:operation.auth})
}

export async function transact(id,type,cents,recipient,preview=false,track=()=>{},plan){
 const saving=type==='Deposit'||type==='SetDue'
 const guarded=saving||type==='Payment'||type==='SetFloor'
 const op=saving?guardOperation(id,type,cents,plan):guarded?reserveOperation(id,type,cents,recipient):operation(id,type,cents,recipient)
 const classic=id.startsWith('G')
 if(preview){
  await simulate(op,classic?await server.getAccount(id):undefined)
  return true
 }
 const {hash,expiry}=await submitWalletOperation(id,op,track)
 return confirm(hash,{id,type,amount:cents,recipient,expiry,guarded,plan})
}

async function submitWalletOperation(id,op,track){
 const classic=id.startsWith('G')
 let authorized=op
 const feePayer=classic?id:await freighterAddress()
 if(!classic){
  const {kit}=await passkey()
  await kit.connectWallet()
  if(kit.contractId!==id)throw Error('Reconnect this passkey wallet before signing.')
  await simulate(op)
  authorized=await authorizePasskeyOperation(kit,op)
 }
 return submitWithFreighter(feePayer,authorized,track)
}

async function findReceipt(hash,expiry){
 for(let i=0;i<16;i++){
 const r=await server.getTransaction(hash)
 if(r.status==='SUCCESS')return r
 if(r.status==='NOT_FOUND'){
  const state=missingReceipt(r,expiry)
  if(state==='unknown')throw Object.assign(Error('This transaction is outside the available history.'),{code:'HISTORY_GAP'})
  if(state==='expired')throw Object.assign(Error('The transaction expired without settling. You can review and try again.'),{failed:true})
 }
 if(r.status==='FAILED')throw Object.assign(Error('Transaction failed on Stellar.'),{failed:true})
 await new Promise(resolve=>setTimeout(resolve,1500))
 }
 throw Error('Awaiting network confirmation. Check the pending transaction before continuing.')
}
export async function confirm(hash,expected){
 const r=await findReceipt(hash,expected.expiry)
 const {id,type,amount,recipient}=expected
 if(expected.guarded||type==='SetFloor'){
 const envelope=TransactionBuilder.fromXDR(r.envelopeXdr,net.passphrase)
 const confirmed=envelope.innerTransaction??envelope
 const actual=confirmed.operations[0]?.func
 const requested=type==='Deposit'||type==='SetDue'
  ?guardOperation(id,type,amount,expected.plan):reserveOperation(id,type,amount,recipient)
 const expectedCall=requested.body.invokeHostFunctionOp.hostFunction
 if(confirmed.operations.length!==1||actual?.toXdr('base64')!==expectedCall.toXdr('base64'))throw Error('The ledger transaction differs from the requested reserve operation.')
 if(type==='SetFloor'||type==='SetDue')return {hash,amount,ledger:r.ledger}
 }
 const from=type==='Withdraw'?poolId:id
 const to=type==='Payment'?recipient:type==='Withdraw'?id:poolId
 const events=humanizeEvents(r.events.contractEventsXdr.flat())
 const stroops=verifyTransfer(events,{token:usdc,from,to,stroops:BigInt(amount)*100000n,allowPartial:type==='Withdraw'})
 return {hash,amount:unit(stroops),stroops:stroops.toString(),ledger:r.ledger}
}
