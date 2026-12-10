import {PoolV2,PoolContractV2} from '@blend-capital/blend-sdk'
import {Address,Account,Networks,Keypair,Contract,TransactionBuilder,rpc,xdr,StrKey,nativeToScVal,scValToNative,humanizeEvents} from '@stellar/stellar-sdk'
import deployments from './caatinga.artifacts.json' with { type: 'json' }
import { decodeEscrow, tokenAmount } from './escrow.ts'
import { verifyTransfer } from './settlement.ts'
import * as wallet from '@stellar/freighter-api'
const url='https://soroban-testnet.stellar.org'
const server=new rpc.Server(url,{timeout:30000})
const net={rpc:url,passphrase:Networks.TESTNET}
const poolId='CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF'
const usdc='CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU'
const native='CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
const feed='CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63'
const addr=id=>new Address(id).toScVal()
const tx=(account,op)=>new TransactionBuilder(account,{fee:'10000',networkPassphrase:net.passphrase}).addOperation(op).setTimeout(120).build()
async function simulate(op,source){
 const draft=tx(source||new Account(Keypair.random().publicKey(),'0'),op)
 const sim=await server.simulateTransaction(draft)
 if(!rpc.Api.isSimulationSuccess(sim)||!sim.result||sim.restorePreamble)throw Error('Stellar simulation failed. Check liquidity, trustlines and permissions before retrying.')
 return {draft,sim,value:scValToNative(sim.result.retval)}
}
async function read(id,method,...args){
 return (await simulate(new Contract(id).call(method,...args))).value
}
export async function readReserveFloor(owner) {
 const {contractId}=deployments.networks.testnet.contracts.reserve_policy
 const balance=await read(contractId,'floor',addr(owner))
 if(balance!=null&&typeof balance!=='bigint')throw Error('The policy returned an invalid floor.')
 return {contractId,floor:balance==null?null:tokenAmount(balance,7)}
}
export async function inspectEscrow(id) {
 if(!StrKey.isValidContract(id))throw Error('Enter a valid Stellar contract address.')
 const snapshot=decodeEscrow(id,await read(id,'get_escrow'))
 if(!StrKey.isValidContract(snapshot.token))throw Error('The escrow token address is invalid.')
 const [balance,decimals,symbol]=await Promise.all([
  read(snapshot.token,'balance',addr(id)),
  read(snapshot.token,'decimals'),
  read(snapshot.token,'symbol'),
 ])
 if(typeof balance!=='bigint'||typeof symbol!=='string')throw Error('Unable to read the escrow token balance.')
 return {...snapshot,balance:tokenAmount(balance,decimals),symbol}
}
export async function price(){
 const asset=xdr.ScVal.scvVec(['Other','XLM'].map(s=>nativeToScVal(s,{type:'symbol'})))
 const [tick,decimals]=await Promise.all([read(feed,'lastprice',asset),read(feed,'decimals')])
 const age=Date.now()/1000-Number(tick?.timestamp)
 if(!(tick?.price>0n&&age>=-60&&age<=1200))throw Error('Price feed unavailable or stale')
 return Number(tick.price)/10**decimals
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
 const [pool,[cash,xlm],rate]=await Promise.all([PoolV2.load(net,poolId),walletBalances(id),price().catch(()=>0)])
 const user=await pool.loadUser(id)
 const reserve=pool.reserves.get(usdc)
 const lent=user.getSupply(reserve)
 const available=reserve.totalSupply()-reserve.totalLiabilities()-1n
 return {cash:unit(cash),xlm:Number(xlm)/1e7,price:rate,lent:unit(lent),cap:Math.max(0,unit(available)),util:reserve.getUtilizationFloat(),apy:reserve.estSupplyApy,collateral:unit(user.getCollateral(reserve))}
}
async function passkey(){
 const {SmartAccountKit,IndexedDBStorage}=await import('smart-account-kit')
 return new SmartAccountKit({rpcUrl:url,networkPassphrase:net.passphrase,storage:new IndexedDBStorage(),accountWasmHash:'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1',webauthnVerifierAddress:'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F',relayerUrl:'https://smart-account-relayer-proxy.sdf-ecosystem.workers.dev'})
}
export async function connect(method){
 if(method==='freighter'){
 const {address,error}=await wallet.requestAccess()
 if(error||!address)throw Error('Open this page in a browser with Varial or Freighter installed and approve access.')
 if((await wallet.getNetwork()).networkPassphrase!==net.passphrase)throw Error('Select Stellar testnet in your wallet and try again.')
 return address
 }
 const kit=await passkey()
 if(method==='create'){
 const r=await kit.createWallet('Headroom','Headroom testnet',{autoSubmit:true})
 if(!kit.contractId) {
 const submission=r.submitResult
 if(submission&&!submission.success){
  const receipt=submission.hash?' Transaction '+submission.hash+'.':''
  throw Error('Wallet deployment could not be confirmed: '+submission.error.message+receipt)
 }
 throw Error('Deployment is pending. Try connecting your existing passkey shortly.')
 }
 return r.contractId
 }
 await kit.connectWallet()
 if(!kit.contractId)await kit.connectWallet({prompt:true})
 if(!kit.contractId)throw Error('No Headroom wallet was found on this device.')
 return kit.contractId
}
export function operation(id,type,cents,recipient){
 if(!Number.isSafeInteger(cents)||cents<=0)throw Error('Enter a positive USDC amount.')
 if(!['Payment','Deposit','Withdraw'].includes(type))throw Error('Unsupported transaction type.')
 const amount=BigInt(cents)*100000n
 if(type==='Payment')return new Contract(usdc).call('transfer',addr(id),addr(recipient),nativeToScVal(amount,{type:'i128'}))
 return xdr.Operation.fromXDR(new PoolContractV2(poolId).submit({from:id,spender:id,to:id,requests:[{address:usdc,amount,request_type:type==='Deposit'?0:1}]}),'base64')
}
export async function transact(id,type,cents,recipient,preview=false,track=()=>{}){
 const op=operation(id,type,cents,recipient)
 const source=id.startsWith('G')?await server.getAccount(id):undefined
 const {draft,sim}=await simulate(op,source)
 if(preview)return true
 let hash, expiry
 if(source){
 const prepared=rpc.assembleTransaction(draft,sim).build()
 const sign=await wallet.signTransaction(prepared.toXDR(),{networkPassphrase:net.passphrase,address:id})
 if(sign.error||!sign.signedTxXdr)throw Error('Transaction was not signed.')
 const signed=TransactionBuilder.fromXDR(sign.signedTxXdr,net.passphrase)
 if(String(signed.hash())!==String(prepared.hash()))throw Error('Signed transaction differs from the preview.')
 hash=Buffer.from(signed.hash()).toString('hex')
 expiry={submittedAt:Math.floor(Date.now()/1000),maxTime:Number(prepared.timeBounds?.maxTime)}
 track(hash,expiry)
 const response=await server.sendTransaction(signed)
 if(!['PENDING','DUPLICATE'].includes(response.status)){track('');throw Error('Stellar rejected the transaction. Refresh balances and retry.')}
 }else{
 const kit=await passkey()
 await kit.connectWallet()
 if(kit.contractId!==id)throw Error('Reconnect this passkey wallet before signing.')
 const args=op.body.invokeHostFunctionOp.hostFunction.invokeContract.args
 const result=type==='Payment'?await kit.transfer(usdc,recipient,cents/100):await kit.executeAndSubmit(poolId,'submit',args)
 hash=result.hash
 if(hash)track(hash)
 if(!result.success&&!hash)throw Error(result.error.message)
 }
 return confirm(hash,{id,type,amount:cents,recipient,expiry})
}
export async function confirm(hash, expected){
 for(let i=0;i<16;i++){
 const r=await server.getTransaction(hash)
 if(r.status==='SUCCESS'){
 const {id,type,amount,recipient}=expected
 const from=type==='Withdraw'?poolId:id
 const to=type==='Payment'?recipient:type==='Withdraw'?id:poolId
 const events=humanizeEvents(r.events.contractEventsXdr.flat())
 const stroops=verifyTransfer(events,{token:usdc,from,to,stroops:BigInt(amount)*100000n,allowPartial:type==='Withdraw'})
 return {hash,amount:unit(stroops),stroops:stroops.toString(),ledger:r.ledger}
 }
 const expiry=expected.expiry
 if(r.status==='NOT_FOUND'&&expiry?.maxTime>0&&Number(r.latestLedgerCloseTime)>expiry.maxTime&&Number(r.oldestLedgerCloseTime)<=expiry.submittedAt)
 throw Object.assign(Error('The transaction expired without settling. You can review and try again.'),{failed:true})
 if(r.status==='FAILED')throw Object.assign(Error('Transaction failed on Stellar.'),{failed:true})
 await new Promise(resolve=>setTimeout(resolve,1500))
 }
 throw Error('Awaiting network confirmation. Check the pending transaction before continuing.')
}
