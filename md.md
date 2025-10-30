Add real values in src/config.json:
asset.homeDomain: your domain (if you have one)
asset.imageUrl: full IPFS/HTTP URL to your image
asset.imageCid: IPFS CID (will auto-convert to gateway URL)
Rebuild and run: pnpm run build && node lib/setMetadata.js