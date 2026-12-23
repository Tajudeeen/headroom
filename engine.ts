export type Payment = { amount: number; status: string };

export interface Treasury {
 cash: number;
 lent: number;
 cap: number;
 reserve: number;
 xlm: number;
 price: number;
 items: readonly Payment[];
}

export interface StressScenario {
 loss?: number;
 extra?: number;
 shock?: number;
}

// Every cash amount is an integer number of USDC cents. Network reads round down.
export function cents(value: string | number){
 const s=String(value).trim()
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(s))throw Error('Enter an amount with up to two decimal places.')
 const [whole, fraction = ""] = s.split(".");
 return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export function assess(data: Treasury, { loss=0,extra=0,shock=0 }: StressScenario={}){
 const due=data.items.filter(i=>i.status==='Due').reduce((sum,i)=>sum+i.amount,0)
 const required=data.reserve+due+extra
 const recoverable=Math.floor(Math.min(data.lent,data.cap)*(100-loss)/100)
 const liquid=data.cash+recoverable
 const xlmValue=Math.round(data.xlm*data.price*(100-shock))
 return {due,required,recoverable,liquid,xlmValue,total:data.cash+data.lent+xlmValue,
 coverage:required?liquid/required:null,investable:Math.max(0,data.cash-required),
 gap:Math.max(0,required-liquid),toRecover:Math.max(0,required-data.cash)}
}
export function planPayment(data: Treasury,item: Payment){
 if(item.status!=='Due')throw Error('This payment has already been processed.')
 const withdrawal=Math.max(0,item.amount+data.reserve-data.cash)
 if(withdrawal>assess(data).recoverable)throw Error('The available savings cannot cover this payment and the cash reserve.')
 return withdrawal
}
export function move(data: Treasury,type: "Deposit" | "Withdraw",amount: number){
 if(!Number.isSafeInteger(amount)||amount<=0)throw Error('Enter an amount above zero.')
 const deposit=type==='Deposit'
 const limit=deposit?assess(data).investable:assess(data).recoverable
 if(amount>limit)throw Error(deposit?'This would use committed cash. Reduce the deposit.':'This exceeds available liquidity.')
 const delta=deposit?amount:-amount
 data.cash-=delta
 data.lent+=delta
 data.cap+=delta
}

// Compare the exact ledger values, even when two balances display the same cents.
export type CashPlan = { cash: string; reserve: string | null; due: string | null }
export function depositTerms(plan: CashPlan, bills: number) {
 const valid = (n: string) => /^\d+$/.test(n) && BigInt(n) <= BigInt(Number.MAX_SAFE_INTEGER) * 100000n
 if (!Number.isSafeInteger(bills) || bills < 0 || !valid(plan.cash) ||
     (plan.reserve !== null && !valid(plan.reserve)) || (plan.due !== null && !valid(plan.due))) {
   throw Error('Check your balance and payment amounts.')
 }
 const cash = Number(BigInt(plan.cash) / 100000n)
 const reserve = plan.reserve === null ? null : Number((BigInt(plan.reserve) + 99999n) / 100000n)
 const synced = plan.due === String(BigInt(bills) * 100000n)
 const maximum = reserve === null || !synced ? 0 : Math.max(0, cash - reserve - bills)
 return { cash, reserve, synced, maximum }
}
