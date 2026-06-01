import sha256 from "sha256";
import XXH from "xxhashjs";

export class HashManager {
  private static instance: HashManager;
  
  private constructor() {}
  
  public static getInstance(): HashManager {
    if (!HashManager.instance) {
      HashManager.instance = new HashManager();
    }
    return HashManager.instance;
  }
  
  public async sha256(data: Uint8Array): Promise<string> {
    return sha256(data);
  }
  
  public async sha256Stream(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<string> {
    const hash = sha256.create();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value);
    }
    
    return hash.digest("hex");
  }
  
  public xxhash32(data: Uint8Array, seed: number = 0): number {
    const hasher = XXH.h32(seed);
    hasher.update(Buffer.from(data));
    return hasher.digest();
  }
  
  public xxhash64(data: Uint8Array, seed: number = 0): string {
    const hasher = XXH.h64(seed);
    hasher.update(Buffer.from(data));
    return hasher.digest().toString(16);
  }
  
  public async hmacSha256(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, data);
    return new Uint8Array(signature);
  }
}