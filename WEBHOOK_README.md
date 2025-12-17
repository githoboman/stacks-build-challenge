# Hiro Webhook Handler for Stacks Contracts

This project includes a webhook handler for Hiro hooks to monitor events on the deployed Stacks contracts.

## Contracts Deployed

All contracts are deployed on Stacks testnet at address: `ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E`

- doaa
- escrow-contract
- reputation-system
- simple-market-place
- staking-contract
- streak-counter
- token-timelock

## Setting Up Hiro Hook

1. Sign up for a Hiro account at [hiro.so](https://hiro.so).
2. Create a new webhook in the Hiro dashboard or via API.
3. Set the webhook URL to your deployed endpoint (e.g., `https://yourdomain.com/webhook`).
4. Configure filters:
   - Network: Testnet
   - Contract ID: `ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E.streak-counter` (for example)
   - Event Type: Contract Call

## Running the Webhook Handler

1. Install dependencies: `npm install`
2. Run the handler: `npm run webhook`
3. The server will listen on port 3000 (or PORT env var).

## Example Event Payload

When a `check-in` function is called on the streak-counter contract, you'll receive a payload like:

```json
{
  "type": "contract_call",
  "contract_call": {
    "contract_id": "ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E.streak-counter",
    "function_name": "check-in",
    "function_args": [],
    "sender": "ST...",
    "txid": "0x..."
  }
}
```

## Extending the Handler

Modify `webhook-handler.js` to handle different contracts and events. For example, add logic for DAO proposals, escrow disputes, etc.