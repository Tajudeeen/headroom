import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, cents, move, planPayment } from './engine.js'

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
