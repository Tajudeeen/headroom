use super::*;
use soroban_sdk::testutils::Address as _;

#[test]
fn pays_to_the_floor_and_rejects_further_spending() {
    let env = Env::default();
    env.mock_all_auths();
    let owner = Address::generate(&env);
    let recipient = Address::generate(&env);
    let asset = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    let token = token::StellarAssetClient::new(&env, &asset);
    token.mint(&owner, &100);
    let contract = env.register(ReservePolicy, (&asset,));
    let client = ReservePolicyClient::new(&env, &contract);

    client.set_floor(&owner, &30);
    client.pay(&owner, &recipient, &70);
    assert_eq!(token.balance(&owner), 30);
    assert_eq!(token.balance(&recipient), 70);
    assert_eq!(client.try_pay(&owner, &recipient, &1), Err(Ok(PolicyError::ReserveViolation)));
    assert_eq!(token.balance(&owner), 30);
    assert_eq!(token.balance(&recipient), 70);
}

#[test]
fn requires_a_wallet_specific_policy_and_valid_amount() {
    let env = Env::default();
    env.mock_all_auths();
    let owner = Address::generate(&env);
    let other = Address::generate(&env);
    let asset = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    let contract = env.register(ReservePolicy, (&asset,));
    let client = ReservePolicyClient::new(&env, &contract);

    assert_eq!(client.try_set_floor(&owner, &-1), Err(Ok(PolicyError::InvalidAmount)));
    client.set_floor(&owner, &10);
    assert_eq!(client.floor(&other), None);
    assert_eq!(client.try_pay(&other, &owner, &1), Err(Ok(PolicyError::PolicyMissing)));
    assert_eq!(client.try_pay(&owner, &other, &0), Err(Ok(PolicyError::InvalidAmount)));
    assert_eq!(client.try_pay(&owner, &owner, &1), Err(Ok(PolicyError::InvalidRecipient)));
}

#[test]
fn policy_updates_require_owner_authorization() {
    let env = Env::default();
    let owner = Address::generate(&env);
    let asset = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    let contract = env.register(ReservePolicy, (&asset,));
    let client = ReservePolicyClient::new(&env, &contract);
    assert!(client.try_set_floor(&owner, &10).is_err());
    assert_eq!(client.floor(&owner), None);
}
