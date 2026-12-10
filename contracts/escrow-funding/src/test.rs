use super::*;
use soroban_sdk::testutils::Address as _;

#[contract]
struct TestPolicy;

#[contractimpl]
impl TestPolicy {
    pub fn floor(_env: Env, _owner: Address) -> Option<i128> {
        Some(25)
    }
}

#[contract]
struct TestEscrow;

#[contractimpl]
impl TestEscrow {
    pub fn fund_escrow(env: Env, owner: Address, expected: Map<Symbol, Val>, amount: i128) {
        let trustline: Map<Symbol, Val> =
            field(&env, &expected, symbol_short!("trustline")).unwrap();
        let asset: Address = field(&env, &trustline, symbol_short!("address")).unwrap();
        owner.require_auth();
        token::Client::new(&env, &asset).transfer(&owner, &env.current_contract_address(), &amount);
    }
}

#[test]
fn funding_keeps_the_reserve_and_rejects_a_stale_balance() {
    let env = Env::default();
    env.mock_all_auths();
    let owner = Address::generate(&env);
    let issuer = Address::generate(&env);
    let asset = env.register_stellar_asset_contract_v2(issuer).address();
    let policy = env.register(TestPolicy, ());
    let escrow = env.register(TestEscrow, ());
    let guard = env.register(EscrowFunding, (&asset, &policy));
    let client = EscrowFundingClient::new(&env, &guard);
    let token = token::Client::new(&env, &asset);
    let mint = token::StellarAssetClient::new(&env, &asset);

    let trustline: Map<Symbol, Val> =
        Map::from_array(&env, [(symbol_short!("address"), asset.into_val(&env))]);
    let dispute: Map<Symbol, Val> = Map::from_array(
        &env,
        [
            (Symbol::new(&env, "is_disputed"), false.into_val(&env)),
            (symbol_short!("resolved"), false.into_val(&env)),
        ],
    );
    let expected = Map::from_array(
        &env,
        [
            (symbol_short!("trustline"), trustline.into_val(&env)),
            (symbol_short!("dispute"), dispute.into_val(&env)),
            (symbol_short!("released"), false.into_val(&env)),
            (symbol_short!("amount"), 100_i128.into_val(&env)),
        ],
    );

    mint.mint(&owner, &124);
    assert_eq!(
        client.try_fund(&owner, &escrow, &expected, &0, &100),
        Err(Ok(FundingError::ReserveViolation))
    );
    assert_eq!(token.balance(&escrow), 0);

    mint.mint(&owner, &1);
    client.fund(&owner, &escrow, &expected, &0, &100);
    assert_eq!(token.balance(&escrow), 100);
    assert_eq!(token.balance(&owner), 25);

    assert_eq!(
        client.try_fund(&owner, &escrow, &expected, &0, &100),
        Err(Ok(FundingError::BalanceChanged))
    );
    assert_eq!(token.balance(&escrow), 100);
}
