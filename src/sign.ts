import StellarSdk from 'stellar-sdk';

// Use any-cast to avoid SDK typing differences across versions
const envelopeType: Buffer = (StellarSdk as any).xdr.EnvelopeType.envelopeTypeTx().toXDR();

const transactionHash = (tx: StellarSdk.Transaction, networkId: Buffer): Buffer =>
    StellarSdk.hash(
        Buffer.concat([
            networkId,
            envelopeType,
            (tx as any).tx.toXDR()
        ])
    );

export function sign(
    tx: StellarSdk.Transaction,
    keypair: StellarSdk.Keypair,
    networkId: Buffer
): void {
    const hash = transactionHash(tx, networkId);
    const sig = keypair.signDecorated(hash);
    (tx as any).signatures.push(sig);
}
