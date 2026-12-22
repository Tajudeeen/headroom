import {test} from 'vitest'
import assert from 'node:assert/strict'
import { assess, cents, move, planPayment } from './engine'

const invoice = { amount: 70000, status: 'Due' }
const treasury = () => ({
  cash: 30000, lent: 100000, cap: 80000, reserve: 20000,
  xlm: 1000, price: .12, items: [invoice],
})

test('cash, recoverable savings and XLM are accounted for separately', () => {
  const start = treasury()
  assert.equal(assess(start).total, 142000)
  assert.equal(assess(start).liquid, 110000)
  assert.equal(assess(start, { loss: 75 }).gap, 40000)
  assert.equal(assess(start, { shock: 75 }).liquid, 110000)
})

test('payment review preserves the cash reserve', () => {
  const start = treasury()
  assert.equal(planPayment(start, invoice), 60000)
  assert.throws(() => move(start, 'Deposit', 1), /committed cash/)
  move(start, 'Withdraw', 60000)
  assert.equal(planPayment(start, invoice), 0)
  assert.equal(start.cash - invoice.amount, start.reserve)
})

test('withdrawals respect estimated pool liquidity and cents stay exact', () => {
  const start = treasury()
  assert.throws(() => move(start, 'Withdraw', 80001), /available liquidity/)
  assert.equal(cents('999999999.99'), 99999999999)
  assert.throws(() => cents('2.001'))
})

import { depositTerms } from './engine'

test('missing reserve, stale schedule and fresh devices cannot quote a deposit', () => {
  const plan = { cash: '9990000000', reserve: '9990000000', due: '0' }
  assert.equal(depositTerms(plan, 0).maximum, 0)
  assert.equal(depositTerms({ ...plan, reserve: null }, 0).maximum, 0)
  assert.equal(depositTerms({ ...plan, reserve: '0', due: null }, 0).maximum, 0)
  assert.equal(depositTerms({ ...plan, reserve: '0', due: '50000000' }, 0).synced, false)
  assert.throws(() => depositTerms({ ...plan, reserve: '-1' }, 0))
})

test('a new bill changes the deposit limit, even with a previous quote', () => {
  const plan = { cash: '83205000000', reserve: '15000000000', due: '52750000000' }
  assert.equal(depositTerms(plan, 527500).maximum, 154550)
  assert.equal(depositTerms(plan, 577500).maximum, 0)
  assert.equal(depositTerms({ ...plan, due: '57750000000' }, 577500).maximum, 104550)
  assert.equal(depositTerms({ ...plan, reserve: '15000000001' }, 527500).maximum, 154549)
})
