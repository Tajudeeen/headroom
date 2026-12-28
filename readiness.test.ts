import { expect, it } from 'vitest'
import { assertSigner, signerState } from './readiness'

const active = {address:'reviewed', networkPassphrase:'test'}
it('accepts the reviewed signer on the selected network',()=>{
 expect(signerState('reviewed',active,'test')).toBe('matched')
 expect(()=>assertSigner('reviewed',active,'test')).not.toThrow()
})
it('rejects account or network drift before signing',()=>{
 expect(()=>assertSigner('different',active,'test')).toThrow(/account changed/)
 expect(()=>assertSigner('reviewed',active,'other')).toThrow(/testnet/)
})
it('does not trust partial or failed extension reads',()=>{
 for(const state of [{},{address:'reviewed'},{...active,error:'locked'}]){
  expect(()=>assertSigner('reviewed',state,'test')).toThrow(/Reconnect/)
 }
})
