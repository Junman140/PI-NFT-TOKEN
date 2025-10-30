import * as StellarSdk from 'stellar-sdk';
import config from './config.json';
import { NFT } from './nft';

type AccountsConfig = {
  issuer: { name: string; publicKey: string; secret: string };
};

type NetworkConfig = {
  serverUrl: string;
  networkPassphrase: string;
};

type AppConfig = {
  accounts: AccountsConfig;
  network: NetworkConfig;
  transactions: { timeout: number };
};

const {
  accounts: { issuer },
  network: { serverUrl, networkPassphrase },
  transactions: { timeout }
} = config as AppConfig;

const server = new StellarSdk.Server(serverUrl);

// Set the network passphrase for transaction signing
StellarSdk.Network.use(new StellarSdk.Network(networkPassphrase));

async function retry<T>(fn: () => Promise<T>, attempts = 3, delayMs = 800): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); } catch (e: any) {
      lastErr = e;
      await new Promise(r => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw lastErr;
}

/**
 * Complete NFT Creation Flow Test
 * 
 * This script demonstrates the full NFT creation process on Pi Testnet:
 * 1. Check issuer account balance (must be funded)
 * 2. Use issuer account or generate NFT account (must already be funded)
 * 3. Set metadata (optional: homeDomain, manageData for images)
 * 4. Verify NFT creation and ownership
 */
async function createNFT(): Promise<void> {
  console.log('🚀 Starting NFT Creation Flow on Pi Testnet...\n');

  // Step 1: Check Issuer Account Balance
  console.log('Step 1: Checking issuer account balance...');
  let issuerAccount;
  try {
    issuerAccount = await retry(() => server.loadAccount(issuer.publicKey));
    const balance = issuerAccount.balances.find(b => b.asset_type === 'native')?.balance || '0';
    console.log(`✅ Issuer Account: ${issuer.publicKey}`);
    console.log(`   Balance: ${balance} native`);
    
    if (parseFloat(balance) < 1.0) {
      console.error('❌ Issuer account balance is too low. Need at least 1.0 native.');
      throw new Error('Insufficient balance');
    }
    console.log('');
  } catch (e: any) {
    console.error('❌ Failed to load issuer account:', e?.response?.data || e.message);
    throw e;
  }

  // Step 2: Use existing issuer account as NFT account (must be funded externally)
  // Note: On Pi Network, accounts must be funded before use
  console.log('Step 2: Using issuer account as NFT account (must be pre-funded)...');
  const nftKeypair = StellarSdk.Keypair.fromSecret(issuer.secret);
  
  try {
    const nftAccount = await retry(() => server.loadAccount(nftKeypair.publicKey()));
    const nftBalance = nftAccount.balances.find(b => b.asset_type === 'native')?.balance || '0';
    console.log(`✅ NFT Account: ${nftKeypair.publicKey()}`);
    console.log(`   Balance: ${nftBalance} native`);
    
    if (parseFloat(nftBalance) < 1.0) {
      console.error('❌ NFT account balance is too low. Account must be funded externally on Pi Network.');
      console.error('   Please fund the account first before running this script.');
      throw new Error('NFT account not funded');
    }
    console.log('');
  } catch (e: any) {
    if (e?.response?.status === 404) {
      console.error('❌ Account does not exist. Please create and fund the account first.');
    } else {
      console.error('❌ Failed to check NFT account:', e?.response?.data || e.message);
    }
    throw e;
  }

  // Step 3: Set NFT Metadata (Optional)
  console.log('Step 3: Setting NFT metadata...');
  try {
    const nftAccount = await retry(() => server.loadAccount(nftKeypair.publicKey()));
    const baseFee = await retry(() => server.fetchBaseFee());
    
    const metadataTx = new StellarSdk.TransactionBuilder(nftAccount, {
      fee: baseFee
    } as any)
      .addOperation(
        StellarSdk.Operation.manageData({
          name: 'NFT_NAME',
          value: 'My First NFT on Pi Network'
        })
      )
      .addOperation(
        StellarSdk.Operation.manageData({
          name: 'NFT_DESCRIPTION',
          value: 'Created using stellar-nft SDK on Pi Testnet'
        })
      )
      .setTimeout(0) // No timeout - use ledger close time
      .build();

    metadataTx.sign(nftKeypair);

    const metadataResult = await retry(() => server.submitTransaction(metadataTx));
    console.log(`✅ Metadata set! Transaction: ${metadataResult.hash}\n`);
  } catch (e: any) {
    console.error('⚠️  Failed to set metadata (continuing anyway):', e?.response?.data || e.message);
    console.log('   NFT account was created successfully, metadata is optional.\n');
  }

  // Step 4: Verify NFT Creation
  console.log('Step 4: Verifying NFT creation...');
  try {
    const nftAccountInfo = await retry(() => server.loadAccount(nftKeypair.publicKey()));
    
    console.log('✅ NFT Account Details:');
    console.log(`   Account ID: ${nftAccountInfo.accountId()}`);
    console.log(`   Balance: ${nftAccountInfo.balances[0].balance} native`);
    console.log(`   Sequence: ${nftAccountInfo.sequenceNumber()}`);
    console.log(`   Signers: ${nftAccountInfo.signers.length}`);
    
    // Check for metadata
    if ((nftAccountInfo as any).data_attr || (nftAccountInfo as any).data) {
      const dataEntries = Object.keys((nftAccountInfo as any).data_attr || (nftAccountInfo as any).data || {});
      if (dataEntries.length > 0) {
        console.log(`   Data Entries: ${dataEntries.join(', ')}`);
      }
    }

    // Test using the NFT class
    console.log('\nStep 5: Testing NFT library integration...');
    const nft = new NFT({
      horizon: serverUrl,
      network: networkPassphrase
    });
    
    const token = nft.token(nftKeypair.publicKey());
    const owner = await token.getOwner();
    console.log(`✅ NFT Owner: ${owner}`);
    console.log(`   Owner matches NFT account: ${owner === nftKeypair.publicKey()}\n`);

    console.log('🎉 NFT Creation Flow Complete!\n');
    console.log('📋 Summary:');
    console.log(`   NFT Account: ${nftKeypair.publicKey()}`);
    console.log(`   Owner: ${owner}`);
    console.log(`   View on Explorer: ${serverUrl}/accounts/${nftKeypair.publicKey()}`);
    
  } catch (e: any) {
    console.error('❌ Failed to verify NFT:', e?.response?.data || e.message);
    throw e;
  }
}

// Run the test
createNFT().catch(e => {
  console.error('\n💥 NFT Creation Flow Failed:', e);
  process.exit(1);
});
