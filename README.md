# Stellar NFT SDK for Pi Network

A TypeScript SDK for creating and managing NFTs (Non-Fungible Tokens) on the Pi Network testnet using the Stellar blockchain protocol.

## 🎯 Overview

This SDK allows you to create, manage, and interact with NFTs on Pi Network's testnet. In Stellar/Pi's architecture, each NFT is represented as a unique account with custom metadata stored on-chain.

## 📁 Project Structure

### Source Code (`src/`)
- **TypeScript source files** - All the SDK code you write and maintain
- **`config.json`** - Configuration for network, accounts, and asset settings
- **`nft.ts`** - Main NFT class for interacting with NFTs
- **`token.ts`** - Token class representing individual NFTs
- **`transactions.ts`** - Transaction builders for NFT operations
- **`sign.ts`** - Transaction signing utilities
- **`setMetadata.ts`** - Script to set metadata on NFT accounts
- **`createNFT.ts`** - Complete NFT creation flow test script

### Compiled Output (`lib/`)
- **Why `lib/` exists**: TypeScript doesn't run directly in Node.js
- **What it contains**: JavaScript files compiled from `src/` TypeScript files
- **How it's created**: Run `pnpm run build` to compile `src/` → `lib/`
- **When it updates**: Automatically when you rebuild after code changes

⚠️ **Important**: Always edit files in `src/`, then rebuild. The `lib/` folder is generated automatically.

## 🚀 Quick Start

### Installation

```bash
pnpm install
```

### Configuration

Edit `src/config.json` with your Pi Testnet credentials:

```json
{
  "network": {
    "serverUrl": "https://api.testnet.minepi.com",
    "networkPassphrase": "Pi Testnet"
  },
  "accounts": {
    "issuer": {
      "publicKey": "G...",
      "secret": "S..."
    }
  }
}
```

### Build

Compile TypeScript to JavaScript:

```bash
pnpm run build
```

This compiles `src/` → `lib/` and copies `src/config.json` → `lib/config.json`.

## 🎨 Complete NFT Creation Flow

### Understanding NFTs on Pi Network

In Stellar/Pi architecture:
- **Each NFT = One Account**: Every NFT is a unique Stellar account with its own keypair
- **Ownership = Signers**: The account owner is the account's signer (weight = 1)
- **Metadata = Data Entries**: NFT attributes stored via `manageData` operations
- **Images = IPFS URLs**: Store images on IPFS, reference via `manageData` entries

### Step-by-Step NFT Creation

1. **Check Account Balance** - Verify the issuer account has sufficient balance (≥1.0 native)
2. **Use Pre-Funded Account** - Accounts must be funded externally on Pi Network (cannot fund via script)
3. **Set Metadata** - Add name, description, image URL via `manageData`
4. **Verify NFT** - Check account details and ownership
5. **Transfer Ownership** - Change signers to transfer the NFT (optional)

### Run the Complete Flow Test

```bash
pnpm run build
pnpm run create-nft
```

This script demonstrates the entire process:
- ✅ Checks issuer account balance
- ✅ Verifies NFT account is funded (accounts must be pre-funded on Pi Network)
- ✅ Sets metadata (name, description)
- ✅ Verifies ownership
- ✅ Tests SDK integration

**Note**: On Pi Network, accounts cannot be funded programmatically. You must fund accounts externally (via Pi wallet or faucet) before running this script.

## 📖 Usage Examples

### Create an NFT Instance

```typescript
import { NFT } from './lib/nft';

const nft = new NFT({
  horizon: 'https://api.testnet.minepi.com',
  network: 'Pi Testnet'
});
```

### Interact with an NFT

```typescript
// Get NFT by account ID
const token = nft.token('GABC123...');

// Get the owner
const owner = await token.getOwner();
console.log('Owner:', owner);

// Get metadata
const metadata = await token.getMetadata();
console.log('Metadata:', metadata);

// Get image URL
const imageUrl = await token.getImageUrl();
console.log('Image:', imageUrl);
```

### Set NFT Metadata

```bash
# Edit src/config.json with your values
# Then build and run:
pnpm run build
node lib/setMetadata.js
```

The script will:
- Set `homeDomain` if provided (for TOML-based metadata)
- Set `manageData` entries for image URL (`MEME:image`)
- Set `manageData` entries for IPFS CID (`MEME:ipfs`)

### Transfer an NFT

```typescript
import { NFT } from './lib/nft';
import * as StellarSdk from 'stellar-sdk';

const nft = new NFT({
  horizon: 'https://api.testnet.minepi.com',
  network: 'Pi Testnet'
});

const token = nft.token('NFT_ACCOUNT_ID');
const currentOwnerKeys = StellarSdk.Keypair.fromSecret('CURRENT_OWNER_SECRET');
const newOwnerAddress = 'G...';

await token.transfer(currentOwnerKeys, newOwnerAddress);
```

## 🔧 Development Workflow

1. **Edit Source Code**: Make changes in `src/`
2. **Build**: Run `pnpm run build` to compile to `lib/`
3. **Test**: Run scripts from `lib/` (e.g., `node lib/createNFT.js`)
4. **Repeat**: Cd back to step 1

### Why Not Run TypeScript Directly?

- Node.js executes JavaScript, not TypeScript
- `lib/` folder is the compiled JavaScript output
- Running `node lib/createNFT.js` executes the compiled code
- TypeScript provides type safety during development

## 📝 Image Metadata

NFT images can be referenced in two ways:

### Option 1: On-Chain Data Entries (Current Implementation)
- Store image URL or IPFS CID via `manageData` operations
- Accessible via `token.getImageUrl()` method
- Limited to 64 bytes per entry
- Set via `setMetadata.ts` script

### Option 2: IPFS + Signed Metadata (Advanced)
- Upload image to IPFS
- Create signed JSON metadata with image URL
- Store CID in account's federation server
- More flexible, supports full JSON metadata

## 🔗 Useful Links

- **Pi Testnet Explorer**: https://api.testnet.minepi.com/
- **Stellar Docs**: https://developers.stellar.org/
- **Account Viewer**: `https://api.testnet.minepi.com/accounts/{ACCOUNT_ID}`

## 📄 License

MIT

---

**Note**: This SDK is configured for Pi Network Testnet. Make sure you're using testnet accounts and have testnet Pi for transactions.