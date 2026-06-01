import { HashManager } from "./hash";
import { MerkleIntegrityValidator } from "./merkle-tree";

export class IntegrityVerifier {
  private hashManager: HashManager;
  private merkleValidator: MerkleIntegrityValidator;
  
  constructor() {
    this.hashManager = HashManager.getInstance();
    this.merkleValidator = new MerkleIntegrityValidator();
  }
  
  public async verifyChunk(data: Uint8Array, expectedHash: string): Promise<boolean> {
    const actualHash = await this.hashManager.sha256(data);
    return actualHash === expectedHash;
  }
  
  public async verifyFileManifest(manifest: any, signature: Uint8Array, publicKey: CryptoKey): Promise<boolean> {
    const encoder = new TextEncoder();
    const manifestData = encoder.encode(JSON.stringify(manifest));
    
    return await crypto.subtle.verify(
      {
        name: "RSASSA-PKCS1-v1_5",
        hash: "SHA-256"
      },
      publicKey,
      signature,
      manifestData
    );
  }
  
  public async detectPoisoningAttack(chunk: Uint8Array, expectedPattern: RegExp): Promise<boolean> {
    const chunkText = new TextDecoder().decode(chunk);
    const maliciousPatterns = [
      /<script/i,
      /onload=/i,
      /javascript:/i,
      /data:text\/html/i,
      /eval\(/i,
      /document\.write/i
    ];
    
    for (const pattern of maliciousPatterns) {
      if (pattern.test(chunkText)) {
        return true;
      }
    }
    
    if (expectedPattern && !expectedPattern.test(chunkText)) {
      return true;
    }
    
    return false;
  }
  
  public async validateMerkleProof(
    chunk: Uint8Array,
    index: number,
    proof: string[],
    rootHash: string
  ): Promise<boolean> {
    const chunkHash = await this.hashManager.sha256(chunk);
    let computedHash = chunkHash;
    
    for (const proofElement of proof) {
      const proofBuffer = Buffer.from(proofElement, "hex");
      const combined = Buffer.concat([
        Buffer.from(computedHash, "hex"),
        proofBuffer
      ]);
      computedHash = await this.hashManager.sha256(new Uint8Array(combined));
    }
    
    return computedHash === rootHash;
  }
}