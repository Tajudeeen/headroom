#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, vec, Address, Env,
    IntoVal, Map, Symbol, TryFromVal, Val,
};

#[contracttype]
enum Key {
    Asset,
    Policy,
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum FundingError {
    InvalidAgreement = 1,
    BalanceChanged = 2,
    ReserveViolation = 3,
    TransferMismatch = 4,
}

#[contract]
pub struct EscrowFunding;

#[contractimpl]
impl EscrowFunding {
    pub fn __constructor(env: Env, token: Address, policy: Address) {
        env.storage().instance().set(&Key::Asset, &token);
        env.storage().instance().set(&Key::Policy, &policy);
    }

    /// Fill exactly the reviewed shortfall. A concurrent deposit rolls back this call.
    pub fn fund(
        env: Env,
        owner: Address,
        escrow: Address,
        expected: Map<Symbol, Val>,
        reviewed_balance: i128,
        amount: i128,
    ) -> Result<(), FundingError> {
        let asset: Address = env.storage().instance().get(&Key::Asset).unwrap();
        let policy: Address = env.storage().instance().get(&Key::Policy).unwrap();
        let trustline: Map<Symbol, Val> = field(&env, &expected, symbol_short!("trustline"))?;
        let escrow_asset: Address = field(&env, &trustline, symbol_short!("address"))?;
        let total: i128 = field(&env, &expected, symbol_short!("amount"))?;
        let released: bool = field(&env, &expected, symbol_short!("released"))?;
        let dispute: Map<Symbol, Val> = field(&env, &expected, symbol_short!("dispute"))?;
        let disputed: bool = field(&env, &dispute, Symbol::new(&env, "is_disputed"))?;
        let resolved: bool = field(&env, &dispute, symbol_short!("resolved"))?;

        if released
            || disputed
            || resolved
            || asset != escrow_asset
            || owner == escrow
            || reviewed_balance < 0
            || amount <= 0
            || reviewed_balance.checked_add(amount) != Some(total)
        {
            return Err(FundingError::InvalidAgreement);
        }
        owner.require_auth();

        let token = token::Client::new(&env, &asset);
        if token.balance(&escrow) != reviewed_balance {
            return Err(FundingError::BalanceChanged);
        }
        let floor: Option<i128> = env.invoke_contract(
            &policy,
            &symbol_short!("floor"),
            vec![&env, owner.into_val(&env)],
        );
        let floor = floor.ok_or(FundingError::ReserveViolation)?;
        let balance = token.balance(&owner);
        if floor < 0 || balance < floor || amount > balance - floor {
            return Err(FundingError::ReserveViolation);
        }

        let _: Val = env.invoke_contract(
            &escrow,
            &Symbol::new(&env, "fund_escrow"),
            vec![
                &env,
                owner.into_val(&env),
                expected.into_val(&env),
                amount.into_val(&env),
            ],
        );
        if token.balance(&escrow) != total || token.balance(&owner) != balance - amount {
            return Err(FundingError::TransferMismatch);
        }
        Ok(())
    }
}

fn field<T: TryFromVal<Env, Val>>(
    env: &Env,
    fields: &Map<Symbol, Val>,
    key: Symbol,
) -> Result<T, FundingError> {
    let value = fields.get(key).ok_or(FundingError::InvalidAgreement)?;
    T::try_from_val(env, &value).map_err(|_| FundingError::InvalidAgreement)
}

#[cfg(test)]
mod test;
