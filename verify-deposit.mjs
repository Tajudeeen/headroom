// Read-only. Stellar RPC has limited history. Use Explorer for older receipts.
import { confirm } from './stellar.js'
import assert from 'node:assert/strict'

const id = 'GDIOKHBUBGGC5RSSE4NJKID6H2SCBYWABDQE7ZUVBRJL6ENMAX2LUPWD'
const recipient = 'GAH2TQU3PFGTFRYUB4L564F7WUR3BGWWC6MGLUDH2RJ3WFLVAOHABGZN'
const plan = { cash: '10000000000', reserve: '2000000000', due: '5500000000' }

const deposit = await confirm('7eb993848cc788e03b39ee3288218168c1a424a41392efef03f02a4d39e14d44',
  { id, type: 'Deposit', amount: 25000, guarded: true, plan })
const payment = await confirm('c1e4fa31197ad934384281ffd08a9098ae13b73646353920fa9b75e367776223',
  { id, type: 'Payment', amount: 55000, guarded: true, recipient })

assert.equal(deposit.ledger, 6389831)
assert.equal(payment.ledger, 6389832)
assert.equal(BigInt(plan.cash) - BigInt(deposit.stroops) - BigInt(payment.stroops), BigInt(plan.reserve))
console.log('Verified both calls and USDC transfers. 1,000 − 250 − 550 = 200 test USDC.')
