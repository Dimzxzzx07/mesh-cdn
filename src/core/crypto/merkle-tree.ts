import MerkleTree from "merkletreejs";
import sha256 from "sha256";

export class MerkleIntegrityValidator {
  private tree: MerkleTree | null;
  private leaves: Buffer[];
  
  constructor() {
    this.tree = null;
    this.leaves = [];
  }
  
  public buildTree(chunks: Uint8Array[]): string {
    this.leaves = chunks.map(chunk => Buffer.from(sha256(chunk), "hex"));
    this.tree = new MerkleTree(this.leaves, sha256, { isBitcoinTree: false });
    return this.tree.getRoot().toString("hex");
  }
  
  public verifyChunk(chunk: Uint8Array, index: number, proof: string[]): boolean {
    const chunkHash = Buffer.from(sha256(chunk), "hex");
    const proofBuffers = proof.map(p => Buffer.from(p, "hex"));
    
    if (!this.tree) {
      return false;
    }
    
    return this.tree.verify(proofBuffers, chunkHash, index, this.leaves);
  }
  
  public getProof(index: number): string[] {
    if (!this.tree) {
      return [];
    }
    
    const proof = this.tree.getProof(this.leaves[index]);
    return proof.map(node => node.data.toString("hex"));
  }
  
  public getRoot(): string {
    return this.tree ? this.tree.getRoot().toString("hex") : "";
  }
}