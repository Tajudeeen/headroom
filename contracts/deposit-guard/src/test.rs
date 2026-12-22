use super::*;
use soroban_sdk::{testutils::Address as _, Vec};

#[contract]
struct Policy;
#[contractimpl]
impl Policy {
    pub fn floor(env: Env, owner: Address) -> Option<i128> {
        env.storage().instance().get(&owner)
    }
    pub fn set(env: Env, owner: Address, amount: i128) {
        env.storage().instance().set(&owner, &amount);
    }
}

#[contract]
struct Pool;
#[contractimpl]
impl Pool {
    pub fn submit(env: Env, from: Address, spender: Address, to: Address, requests: Vec<Request>) {
        assert_eq!(from, spender);
        assert_eq!(from, to);
        assert_eq!(requests.len(), 1);
        let req = requests.get(0).unwrap();
        assert_eq!(req.request_type, 0);
        token::Client::new(&env, &req.address).transfer(&from, &env.current_contract_address(), &req.amount);
    }
}

#[test]
fn guard_rejects_stale_quotes_and_preserves_cash() {
    let e = Env::default();
    e.mock_all_auths();
    let owner = Address::generate(&e);
    let asset = e.register_stellar_asset_contract_v2(Address::generate(&e)).address();
    let token = token::StellarAssetClient::new(&e, &asset);
    token.mint(&owner, &832050);
    let policy = e.register(Policy, ());
    let floor = PolicyClient::new(&e, &policy);
    let pool = e.register(Pool, ());
    let guard = e.register(DepositGuard, (&asset, &policy, &pool));
    let c = DepositGuardClient::new(&e, &guard);
    let attempt = |amount| c.try_deposit(&owner, &amount, &832050, &150000, &527500);
    assert_eq!(attempt(1), Err(Ok(GuardError::PlanMissing)));
    c.set_due(&owner, &None, &527500);
    assert_eq!(attempt(1), Err(Ok(GuardError::PlanMissing)));
    floor.set(&owner, &150000);
    assert_eq!(attempt(154551), Err(Ok(GuardError::CashNeeded)));
    assert_eq!(attempt(0), Err(Ok(GuardError::InvalidAmount)));
    assert_eq!(c.try_set_due(&owner, &None, &0), Err(Ok(GuardError::PlanChanged)));
    floor.set(&owner, &200000);
    assert_eq!(attempt(154550), Err(Ok(GuardError::PlanChanged)));
    floor.set(&owner, &150000);
    c.set_due(&owner, &Some(527500), &577500);
    assert_eq!(attempt(154550), Err(Ok(GuardError::PlanChanged)));
    assert_eq!(token.balance(&owner), 832050);
    c.deposit(&owner, &104550, &832050, &150000, &577500);
    assert_eq!(token.balance(&owner), 727500);
    assert_eq!(token.balance(&pool), 104550);
    assert_eq!(c.try_deposit(&owner, &1, &832050, &150000, &577500), Err(Ok(GuardError::PlanChanged)));
    assert_eq!(c.try_deposit(&owner, &1, &727500, &150000, &577500), Err(Ok(GuardError::CashNeeded)));
}
