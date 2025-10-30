import * as StellarSdk from 'stellar-sdk';
import config from './config.json';

type AccountsConfig = {
  issuer: { name: string; publicKey: string; secret: string };
};

type NetworkConfig = {
  serverUrl: string;
  networkPassphrase: string;
};

type AssetConfig = {
  code: string;
  imageUrl?: string;
  imageCid?: string;
  homeDomain?: string;
};

type TransactionsConfig = {
  timeout: number;
};

type AppConfig = {
  accounts: AccountsConfig;
  network: NetworkConfig;
  asset: AssetConfig;
  transactions: TransactionsConfig;
};

const {
  accounts: { issuer },
  network: { serverUrl, networkPassphrase },
  asset: { code: assetCode, imageUrl, imageCid, homeDomain },
  transactions: { timeout }
} = config as AppConfig;

const server = new StellarSdk.Server(serverUrl);

// Set the network passphrase for transaction signing
StellarSdk.Network.use(new StellarSdk.Network(networkPassphrase));

async function retry<T>(fn: () => Promise<T>, attempts = 3, delayMs = 800): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw lastErr;
}

async function main(): Promise<void> {
  const issuingAccount = await retry(() => server.loadAccount(issuer.publicKey));

  const baseFee = await retry(() => server.fetchBaseFee());
  const txBuilder = new StellarSdk.TransactionBuilder(
    issuingAccount,
    ({ fee: baseFee, networkPassphrase } as any)
  );

  let operationCount = 0;

  if (homeDomain && homeDomain.length > 0 && homeDomain !== 'example.com') {
    txBuilder.addOperation(
      StellarSdk.Operation.setOptions({
        homeDomain
      })
    );
    operationCount++;
  }

  if (imageUrl && imageUrl.length > 0 && !imageUrl.includes('<CID>') && !imageUrl.includes('<')) {
    txBuilder.addOperation(
      StellarSdk.Operation.manageData({
        name: `${assetCode}:image`,
        value: imageUrl
      })
    );
    operationCount++;
  }

  if (imageCid && imageCid.length > 0 && !imageCid.includes('<CID>') && !imageCid.includes('<')) {
    txBuilder.addOperation(
      StellarSdk.Operation.manageData({
        name: `${assetCode}:ipfs`,
        value: imageCid
      })
    );
    operationCount++;
  }

  // If no operations were added, skip transaction
  if (operationCount === 0) {
    console.log('ℹ️  No metadata to set (all fields are placeholders or empty).');
    return;
  }

  const tx = txBuilder.setTimeout(timeout * 2).build(); // Double timeout for safety
  tx.sign(StellarSdk.Keypair.fromSecret(issuer.secret));

  try {
    const res = await retry(() => server.submitTransaction(tx));
    // eslint-disable-next-line no-console
    console.log('✅ Metadata set:', res.hash);
  } catch (e: any) {
    // eslint-disable-next-line no-console
    console.error('❌ Failed to set metadata:', e?.response?.data || e);
  }
}

main();


