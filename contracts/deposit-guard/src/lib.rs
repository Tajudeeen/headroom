#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, vec,
    Address, Env, IntoVal, Val,
};

#[contracttype]
enum Key {
    Asset,
    Policy,
    Pool,
    Due(Address),
}

#[contracttype]
pub struct Request {
    pub address: Address,
    pub amount: i128,
    pub request_type: u32,
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum GuardError {
    InvalidAmount = 1,
    PlanMissing = 2,
    PlanChanged = 3,
    CashNeeded = 4,
    TransferMismatch = 5,
}

#[contract]
pub struct DepositGuard;

#[contractimpl]
impl DepositGuard {
    pub fn __constructor(env: Env, token: Address, policy: Address, pool: Address) {
        let store = env.storage().instance();
        store.set(&Key::Asset, &token);
        store.set(&Key::Policy, &policy);
        store.set(&Key::Pool, &pool);
    }

    pub fn due(env: Env, owner: Address) -> Option<i128> {
        env.storage().persistent().get(&Key::Due(owner))
    }

    // Only the total is published. Reject a stale update from another device.
    pub fn set_due(env: Env, owner: Address, previous: Option<i128>, total: i128) -> Result<(), GuardError> {
        owner.require_auth();
        if total < 0 {
            return Err(GuardError::InvalidAmount);
        }
        let key = Key::Due(owner);
        let store = env.storage().persistent();
        if store.get(&key) != previous {
            return Err(GuardError::PlanChanged);
        }
        store.set(&key, &total);
        let ttl = env.storage().max_ttl().min(120_960);
        store.extend_ttl(&key, ttl.min(17_280), ttl);
        Ok(())
    }

    pub fn deposit(env: Env, owner: Address, amount: i128, cash: i128, reserve: i128, due: i128) -> Result<(), GuardError> {
        owner.require_auth();
        if amount <= 0 || reserve < 0 || due < 0 || cash < 0 {
            return Err(GuardError::InvalidAmount);
        }
        let store = env.storage().instance();
        let asset: Address = store.get(&Key::Asset).unwrap();
        let policy: Address = store.get(&Key::Policy).unwrap();
        let pool: Address = store.get(&Key::Pool).unwrap();
        let token = token::Client::new(&env, &asset);
        let floor: Option<i128> = env.invoke_contract(&policy, &symbol_short!("floor"), vec![&env, owner.into_val(&env)]);
        let committed = Self::due(env.clone(), owner.clone()).ok_or(GuardError::PlanMissing)?;
        let before = token.balance(&owner);
        if floor.ok_or(GuardError::PlanMissing)? != reserve || committed != due || before != cash {
            return Err(GuardError::PlanChanged);
        }
        if amount > cash || reserve > cash - amount || due > cash - amount - reserve {
            return Err(GuardError::CashNeeded);
        }
        let requests = vec![&env, Request { address: asset, amount, request_type: 0 }];
        let id = owner.into_val(&env);
        let _: Val = env.invoke_contract(&pool, &symbol_short!("submit"), vec![&env, id, id, id, requests.into_val(&env)]);
        if token.balance(&owner) != before - amount {
            return Err(GuardError::TransferMismatch);
        }
        Ok(())
    }
}

#[cfg(test)]
mod test;
