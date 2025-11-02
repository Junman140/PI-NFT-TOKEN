# NFT Minting & Frontend Integration Guide

## Table of Contents
1. [Understanding NFTs on Pi Network](#understanding-nfts-on-pi-network)
2. [NFT Architecture Overview](#nft-architecture-overview)
3. [Minting Process Explained](#minting-process-explained)
4. [Frontend Requirements](#frontend-requirements)
5. [Data Structures](#data-structures)
6. [Frontend Integration Guide](#frontend-integration-guide)

---

## Understanding NFTs on Pi Network

### What is an NFT on Pi Network?

On Pi Network (which uses Stellar's protocol), an **NFT is not a separate asset type** - it's a **unique Stellar account** with special characteristics:

- **Each NFT = One Account**: Every NFT has its own Stellar account with a unique account ID (starting with `G...`)
- **Ownership = Account Signers**: The owner of the NFT is the account's signer (the person who controls the account's private key)
- **Metadata = Data Entries**: NFT attributes (name, description, image) are stored as `manageData` operations on the account
- **Transfer = Signer Change**: To transfer an NFT, you change the account's signers (remove old owner, add new owner)

### Key Differences from Traditional NFTs

| Traditional NFTs | Pi Network NFTs |
|-----------------|-----------------|
| Token ID in smart contract | Account ID is the NFT identifier |
| Owner stored in contract | Owner is account's signer |
| Metadata in JSON on IPFS | Metadata in account's data entries |
| Transfer via contract call | Transfer via signer modification |

---

## NFT Architecture Overview

### Account Structure

Every NFT account contains:

```
Account ID: GABC123... (56 characters)
├── Balance: Native currency (Pi) for transaction fees
├── Signers:
│   └── [Owner Account]: weight = 1 (Hong controls this account)
├── Data Entries (manageData):
│   ├── NFT_NAME: "My Awesome NFT"
│   ├── NFT_DESCRIPTION: "This is a description"
│   ├── MEME:image: "https://ipfs.io/ipfs/Qm..."
│   └── MEME:ipfs: "Qm..." (IPFS CID)
└── Sequence Number: Used for transaction ordering
```

### How Ownership Works

1. **Account Creation**: A new account is created (or existing account is used)
2. **Signer Setup**: The account's signer is set to the owner's public key
3. **Ownership Verification**: To verify ownership, check if an account's signer matches a specific public key
4. **Transfer**: Change the account's signer from old owner to new owner

---

## Minting Process Explained

### Step-by-Step Minting Flow

#### 1. **Account Preparation**
   - **Requirement**: Account must already exist and be funded with native currency (≥1.0 Pi)
   - **Why**: Accounts cannot be created programmatically on Pi Network; they must be funded externally
   - **Action**: User funds their account via Pi wallet or testnet faucet

#### 2. **Metadata Preparation**
   - Prepare NFT metadata:
     - **Name**: Short identifier for the NFT
     - **Description**: Detailed description
     - **Image URL**: IPFS gateway URL or direct HTTPS link
     - **IPFS CID**: Optional, for decentralized storage
   - **Format**: Data entries are stored as key-value pairs (base64 encoded)

#### 3. **Transaction Building**
   - Create a Stellar transaction with `manageData` operations:
     ```
     Transaction:
     ├── Source: NFT Account (the account that becomes the NFT)
     ├── Operations:
     │   ├── manageData(name="NFT_NAME", value="My NFT")
     │   ├── manageData(name="NFT_DESCRIPTION", value="Description...")
     │   ├── manageData(name="MEME:image", value="https://...")
     │   └── manageData(name="MEME:ipfs", value="Qm...")
     └── Fee: Network fee (typically 0.00001 Pi)
     ```

#### 4. **Transaction Signing**
   - Sign the transaction with the NFT account's private key
   - This proves ownership and authorizes the metadata update

#### 5. **Transaction Submission**
   - Submit signed transaction to Pi Network Horizon API
   - Wait for transaction confirmation
   - Transaction hash is the proof of minting

#### 6. **Verification**
   - Query the account to verify metadata was set
   - Check account data entries
   - Verify ownership (signer matches expected owner)

### Minting Requirements Checklist

- [ ] Account exists and is funded (≥1.0 native currency)
- [ ] Account has sufficient balance for transaction fees
- [ ] Private key for the NFT account is available
- [ ] Metadata is prepared (name, description, image URL)
- [ ] Network connection to Pi Testnet Horizon API

---

## Frontend Requirements

### What Your Frontend Needs to Do

#### 1. **Account Management**
   - **Display Account Information**:
     - Account ID (the NFT identifier)
     - Current balance
     - Owner address
     - Transaction history
   
   - **Account Operations**:
     - Load account details from Horizon API
     - Check if account exists
     - Verify account balance

#### 2. **NFT Display**
   - **Show NFT Details**:
     - NFT name (from data entry `NFT_NAME`)
     - NFT description (from data entry `NFT_DESCRIPTION`)
     - NFT image (from data entry `MEME:image` or construct from `MEME:ipfs`)
     - Owner address (from account signers)
     - Account ID (the unique NFT identifier)
     - Mint date (from account creation or first data entry)

   - **Handle Data Encoding**:
     - Data entries are base64 encoded
     - Decode base64 to get original string values
     - Handle missing or empty data gracefully

#### 3. **Transaction Handling**
   - **Build Transactions**:
     - Create transaction envelopes (XDR format)
     - Add operations (manageData, setOptions for transfers)
     - Set transaction timeouts
     - Calculate fees

   - **Sign Transactions**:
     - Use user's private key (stored securely)
     - Sign transaction envelope
     - Generate transaction hash

   - **Submit Transactions**:
     - POST to Horizon API `/transactions` endpoint
     - Handle transaction responses
     - Display transaction hash
     - Wait for confirmation

#### 4. **User Interaction**
   - **Minting Interface**:
     - Form for NFT metadata (name, description)
     - Image upload/preview
     - Mint button
     - Transaction status indicator

   - **Viewing Interface**:
     - NFT gallery/list
     - Individual NFT detail page
     - Owner verification display

   - **Transfer Interface**:
     - Form for recipient address
     - Transfer confirmation
     - Transaction status

---

## Data Structures

### Account Response (from Horizon API)

```json
{
  "id": "GABC123...",
  "account_id": "GABC123...",
  "sequence": "92221052448407553",
  "balances": [
    {
      "balance": "99.9800000",
      "asset_type": "native"
    }
  ],
  "signers": [
    {
      "weight": 1,
      "key": "GABC123...",
      "type": "ed25519_public_key"
    }
  ],
  "data": {
    "NFT_NAME": "TXkgTkZU...",           // base64 encoded
    "NFT_DESCRIPTION": "RGVzY3JpcHRpb24uLi4=",  // base64 encoded
    "MEME:image": "aHR0cHM6Ly9pcGZzLmlvL2lwZnMv..." // base64 encoded URL
  },
  "subentry_count": 2,
  "last_modified_time": "2025-10-30T23:54:04Z"
}
```

### Data Entry Decoding

Data entries in the `data` object are **base64 encoded strings**. To display them:

```javascript
// Decode base64 to string
function decodeDataEntry(base64Value) {
  return Buffer.from(base64Value, 'base64').toString('utf-8');
}

// Example usage
const nftName = decodeDataEntry(account.data.NFT_NAME);
// Result: "My NFT"
```

### Transaction Envelope (XDR)

Transactions are submitted as base64-encoded XDR (Stellar's transaction format):

```
POST /transactions
Content-Type: application/x-www-form-urlencoded

tx=AAAAAMdUDQNwAF/8quGkXeNgM+6gBJ24aZc4Vp+y5hoIigIu...
```

---

## Frontend Integration Guide

### 1. **Connecting to Pi Network**

#### API Endpoint
```
Horizon API: https://api.testnet.minepi.com
Network Passphrase: "Pi Testnet"
```

#### Basic Connection
```javascript
// Initialize connection to Pi Network
const horizonUrl = 'https://api.testnet.minepi.com';
const networkPassphrase = 'Pi Testnet';
```

### 2. **Loading NFT Account Data**

#### Fetch Account Information
```
GET /accounts/{account_id}
```

**Response Handling**:
- Parse account JSON response
- Extract `data` object for metadata
- Decode base64 encoded values
- Extract `signers` array for ownership
- Display balance, sequence, etc.

#### Example Flow:
1. User provides NFT account ID (or scan QR code)
2. Frontend calls: `GET https://api.testnet.minepi.com/accounts/{account_id}`
3. Parse response and extract:
   - `data.NFT_NAME` → decode → display name
   - `data.NFT_DESCRIPTION` → decode → display description
   - `data.MEME:image` → decode → display image URL
   - `signers[0].key` → display owner address
   - `balances[0].balance` → display balance

### 3. **Displaying NFT Metadata**

#### Required Data Extraction:

```javascript
// Pseudo-code for NFT display
function displayNFT(accountData) {
  const nft = {
    accountId: accountData.id,
    owner: accountData.signers[0].key,
    balance: accountData.balances[0].balance,
    name: decodeBase64(accountData.data.NFT_NAME),
    description: decodeBase64(accountData.data['NFT_DESCRIPTION']),
    imageUrl: getImageUrl(accountData.data),
    mintDate: accountData.last_modified_time
  };
  
  // Display in UI
  renderNFT(nft);
}

function getImageUrl(data) {
  // Priority: Direct image URL > IPFS gateway URL
  if (data['MEME:image']) {
    return decodeBase64(data['MEME:image']);
  }
  if (data['MEME:ipfs']) {
    const cid = decodeBase64(data['MEME:ipfs']);
    return `https://ipfs.io/ipfs/${cid}`;
  }
  return null; // No image available
}
```

### 4. **Building Minting Transactions**

#### Required Steps:

1. **Load Account Sequence**:
   ```
   GET /accounts/{account_id}
   → Extract sequence number
   ```

2. **Fetch Base Fee**:
   ```
   GET /fee_stats
   → Use fee_charged.p99 or default to 100 stroops
   ```

3. **Build Transaction**:
   - Create transaction builder
   - Add `manageData` operations for each metadata field
   - Set timeout (0 for no timeout, or seconds since epoch)
   - Build transaction envelope

4.rijk **Sign Transaction**:
   - Use account's private key
   - Sign the transaction envelope
   - Generate transaction hash

5. **Submit Transaction**:
   ```
   POST /transactions
   Content-Type: application/x-www-form-urlencoded
   tx={base64_xdr_envelope}
   ```

#### Transaction Building Flow:

```javascript
// Pseudo-code for minting
async function mintNFT(accountSecret, metadata) {
  // 1. Load account
  const account = await loadAccount(accountId);
  
  // 2. Get fee
  const fee = await getBaseFee();
  
  // 3. Build transaction
  const transaction = buildTransaction({
    sourceAccount: account,
    operations: [
      manageData('NFT_NAME', metadata.name),
      manageData('NFT_DESCRIPTION', metadata.description),
      manageData('MEME:image', metadata.imageUrl)
    ],
    fee: fee,
    timeout: 0
  });
  
  // 4. Sign
  transaction.sign(accountSecret);
  
  // 5. Submit
  const result = await submitTransaction(transaction);
  
  return result.hash;
}
```

### 5. **Handling Transaction Responses**

#### Success Response:
```json
{
  "hash": "c4b81b05cd46a0e31dbb0429f21595456c8daaa1ecce54d5bd88d3b0f726989b",
  "ledger": 21510656,
  "envelope_xdr": "...",
  "result_xdr": "..."
}
```

**Frontend Actions**:
- Display success message
- Show transaction hash
- Link to transaction explorer
- Refresh NFT data to show new metadata

#### Error Response:
```json
{
  "type": "transaction_failed",
  "title": "Transaction Failed",
  "status": 400,
  "extras": {
    "result_codes": {
      "transaction": "tx_too_late"
    }
  }
}
```

**Frontend Actions**:
- Display error message
- Explain error code to user
- Suggest retry if applicable
- Log error for debugging

### 6. **Transaction Status & Confirmation**

#### Check Transaction Status:
```
GET /transactions/{hash}
```

**Response States**:
- **Success**: `successful: true` → Transaction confirmed
- **Failed**: `successful: false` → Transaction failed, check `result_codes`
- **Pending**: Not yet in ledger → Keep polling

#### Confirmation Strategy:
1. After submission, immediately show "Pending"
2. Poll transaction endpoint every 2-3 seconds
3. When `successful: true` → Show "Confirmed"
4. Update UI with new account state

### 7. **Ownership Verification**

#### Check if User Owns NFT:
```javascript
function verifyOwnership(accountData, userPublicKey) {
  const owner = accountData.signers.find(s => s.weight === 1);
  return owner && owner.key === userPublicKey;
}
```

**Frontend Use Cases**:
- Show "Transfer" button only if user owns NFT
- Display "You own this NFT" badge
- Enable metadata editing for owners only

### 8. **Transferring NFTs**

#### Transfer Flow:
1. Load current NFT account
2. Verify current owner matches sender
3. Build transaction with `setOptions` operations:
   - Remove current owner as signer (weight = 0)
   - Add recipient as signer (weight = 1)
4. Sign with current owner's key
5. Submit transaction
6. Verify transfer succeeded

**Important**: Transfer changes account ownership, so the recipient must control the new signer key.

### 9. **Image Handling**

#### Image Sources:
1. **Direct URL** (`MEME:image`):
   - Decode base64 to get URL
   - Display directly: `<img src={decodedUrl} />`

2. **IPFS CID** (`MEME:ipfs`):
   - Decode base64 to get CID
   - Construct gateway URL: `https://ipfs.io/ipfs/{cid}`
   - Display: `<img src={gatewayUrl} />`

3. **Fallback**:
   - Show placeholder if no image
   - Handle broken image URLs gracefully

#### Image Upload (Pre-Minting):
- User uploads image file
- Frontend can:
  - Upload to IPFS (if IPFS service integrated)
  - Get IPFS CID
  - Or use direct image hosting URL
- Store URL/CID for minting transaction

### 10. **Error Handling**

#### Common Errors & Frontend Responses:

| Error Code | Meaning | Frontend Action |
|-----------|---------|----------------|
| `tx_too_late` | Transaction timeout | Retry with fresh sequence number |
| `tx_bad_seq` | Sequence number mismatch | Reload account, retry |
| `tx_insufficient_balance` | Not enough balance | Show balance error, suggest funding |
| `op_data_name_too_long` | Data name > 64 chars | Validate input length |
| `op_data_value_too_long` | Data value > 64 chars | Validate input length, use IPFS for large data |

#### User-Friendly Error Messages:
```javascript
const errorMessages = {
  'tx_too_late': 'Transaction timed out. Please try again.',
  'tx_bad_seq': 'Account state changed. Refreshing...',
  'tx_insufficient_balance': 'Insufficient balance. Please fund your account.',
  'op_data_name_too_long': 'Metadata key too long (max 64 characters).',
  'op_data_value_too_long': 'Metadata value too long (max 64 characters). Use IPFS for large content.'
};
```

---

## Frontend Checklist

### Required Features:

- [ ] **Account Loading**: Fetch and display account information
- [ ] **Data Decoding**: Decode base64 data entries to readable strings
- [ ] **Image Display**: Show NFT images from URLs or IPFS CIDs
- [ ] **Transaction Building**: Create transaction envelopes with manageData operations
- [ ] **Transaction Signing**: Sign transactions with user's private key (secure storage)
- [ ] **Transaction Submission**: POST transactions to Horizon API
- [ ] **Status Tracking**: Poll transaction status until confirmed
- [ ] **Error Handling**: Display user-friendly error messages
- [ ] **Ownership Verification**: Check if user owns an NFT
- [ ] **Transfer Support**: Build and submit transfer transactions

### Recommended Features:

- [ ] **NFT Gallery**: Display list of NFTs
- [ ] **Search/Filter**: Find NFTs by account ID or metadata
- [ ] **Transaction History**: Show transaction history for NFT accounts
- [ ] **QR Code Generation**: Generate QR codes for NFT account IDs
- [ ] **Image Upload**: Upload images to IPFS or image hosting
- [ ] **Metadata Validation**: Validate metadata before minting
- [ ] **Balance Checking**: Show account balance and fee estimates
- [ ] **Network Status**: Display network connection status

---

## Security Considerations

### Private Key Management

**NEVER**:
- Store private keys in plain text
- Send private keys to your backend server
- Display private keys in UI
- Commit private keys to version control

**DO**:
- Use secure key storage (browser extension, encrypted storage)
- Sign transactions client-side only
- Use wallet integrations where possible
- Implement key derivation if needed

### Transaction Validation

- Always validate transaction before signing
- Show transaction summary to user before submission
- Verify account balance before submitting
- Handle transaction failures gracefully
- Implement retry logic for transient errors

---

## API Reference Summary

### Horizon API Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/accounts/{id}` | GET | Load account data |
| `/transactions` | POST | Submit transaction |
| `/transactions/{hash}` | GET | Check transaction status |
| `/fee_stats` | GET | Get network fees |
| `/accounts/{id}/transactions` | GET | Get transaction history |

### Network Configuration

```javascript
const NETWORK_CONFIG = {
  horizon: 'https://api.testnet.minepi.com',
  passphrase: 'Pi Testnet',
  networkId: 'Pi Testnet' // For signing
};
```

---

## Example Integration Flow

### Complete Minting Flow:

```
User Action → Frontend → Pi Network → Response → UI Update
    │            │            │            │            │
    ├─> Fill form            │            │            │
    │   (name, desc, img)     │            │            │
    │                         │            │            │
    ├─> Click "Mint"          │            │            │
    │                         │            │            │
    │   ┌─────────────────────┘            │            │
    │   │ Load account                     │            │
    │   │ GET /accounts/{id}               │            │
    │   └──────────────────────┬───────────┘            │
    │                         │                         │
    │   ┌─────────────────────┘                         │
    │   │ Build transaction                             │
    │   │ (manageData operations)                       │
    │   └──────────────────────┬────────────────────────┘
    │                         │
    │   ┌─────────────────────┘
    │   │ Sign transaction
    │   │ (client-side)
    │   └──────────────────────┬
    │                         │
    │   ┌─────────────────────┘
    │   │ Submit transaction
    │   │ POST /transactions
    │   └──────────────────────┬
    │                         │
    │                         ├─> Transaction hash
    │                         │
    │   ┌─────────────────────┘
    │   │ Poll status
    │   │ GET /transactions/{hash}
    │   └──────────────────────┬
    │                         │
    │                         ├─> Confirmed!
    │                         │
    │   ┌─────────────────────┘
    │   │ Refresh account
    │   │ GET /accounts/{id}
    │   └──────────────────────┬
    │                         │
    │                         └─> Display NFT with metadata
```

---

## Summary

### Key Takeaways:

1. **NFT = Account**: Each NFT is a unique Stellar account on Pi Network
2. **Metadata = Data Entries**: NFT attributes stored as base64-encoded data entries
3. **Ownership = Signers**: Account signer determines ownership
4. **Transfer = Signer Change**: Modify account signers to transfer NFT

### Frontend Must Handle:

- ✅ Loading account data from Horizon API
- ✅ Decoding base64 data entries
- ✅ Building and signing transactions
- ✅ Submitting transactions
- ✅ Tracking transaction status
- ✅ Displaying NFTs with metadata and images
- ✅ Verifying ownership
- ✅ Handling errors gracefully

### Next Steps:

1. Choose your frontend framework/library
2. Implement Horizon API client
3. Build transaction construction utilities
4. Create UI components for NFT display
5. Implement minting interface
6. Add transaction status tracking
7. Test on Pi Testnet
8. Deploy to production

---

**Note**: This guide focuses on the conceptual understanding and requirements. Implementation details will vary based on your chosen technology stack.
