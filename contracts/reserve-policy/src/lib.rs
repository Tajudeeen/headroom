#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, token, Address, Env};

const MIN_TTL: u32 = 17_280;
const TARGET_TTL: u32 = 120_960;

#[contracttype]
enum Key {
    Token,
    Floor(Address),
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum PolicyError {
    InvalidAmount = 1,
    PolicyMissing = 2,
    ReserveViolation = 3,
    InvalidRecipient = 4,
}

#[contract]
pub struct ReservePolicy;

#[contractimpl]
impl ReservePolicy {
    /// The trusted Stellar asset contract is pinned at deployment.
    pub fn __constructor(env: Env, token: Address) {
        env.storage().instance().set(&Key::Token, &token);
    }

    /// Values use the token's smallest unit. For USDC this is 10^-7 USDC.
    pub fn set_floor(env: Env, owner: Address, floor: i128) -> Result<(), PolicyError> {
        owner.require_auth();
        if floor < 0 {
            return Err(PolicyError::InvalidAmount);
        }
        let key = Key::Floor(owner);
        env.storage().persistent().set(&key, &floor);
        extend_lifetime(&env, &key);
        Ok(())
    }

    pub fn floor(env: Env, owner: Address) -> Option<i128> {
        env.storage().persistent().get(&Key::Floor(owner))
    }

    /// Authorizes and sends one payment. The contract never holds user funds.
    pub fn pay(env: Env, owner: Address, recipient: Address, amount: i128) -> Result<(), PolicyError> {
        owner.require_auth();
        if amount <= 0 {
            return Err(PolicyError::InvalidAmount);
        }
        if owner == recipient || recipient == env.current_contract_address() {
            return Err(PolicyError::InvalidRecipient);
        }
        let key = Key::Floor(owner.clone());
        let floor: i128 = env.storage().persistent().get(&key).ok_or(PolicyError::PolicyMissing)?;
        let asset: Address = env.storage().instance().get(&Key::Token).ok_or(PolicyError::PolicyMissing)?;
        let token = token::Client::new(&env, &asset);
        let balance = token.balance(&owner);
        if balance < floor || amount > balance - floor {
            return Err(PolicyError::ReserveViolation);
        }
        token.transfer(&owner, &recipient, &amount);
        extend_lifetime(&env, &key);
        Ok(())
    }
}

fn extend_lifetime(env: &Env, key: &Key) {
    // Respect the network's current maximum TTL.
    let target = TARGET_TTL.min(env.storage().max_ttl());
    let threshold = MIN_TTL.min(target);
    env.storage().instance().extend_ttl(threshold, target);
    env.storage().persistent().extend_ttl(key, threshold, target);
}

#[cfg(test)]
mod test;
