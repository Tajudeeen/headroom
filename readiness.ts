type Extension = {
 address?: string
 networkPassphrase?: string
 error?: unknown
}

// A stored address selects a workspace. It does not establish signing authority.
export function signerState(expected: string, actual: Extension, testnet: string) {
 if (actual.error || !actual.address || !actual.networkPassphrase) return 'unavailable'
 if (actual.networkPassphrase !== testnet) return 'network'
 if (actual.address !== expected) return 'account'
 return 'matched'
}

export function assertSigner(expected: string, actual: Extension, testnet: string) {
 const state = signerState(expected, actual, testnet)
 if (state === 'network') throw Error('Select Stellar testnet in your extension, then retry.')
 if (state === 'account') throw Error('Your extension account changed. Switch back to the reviewed account before signing.')
 if (state !== 'matched') throw Error('Reconnect Varial or Freighter in Wallet before signing.')
}
