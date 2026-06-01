export class EncryptionManager {
  private static readonly ALGORITHM = "AES-GCM";
  private static readonly IV_LENGTH = 12;
  private static readonly TAG_LENGTH = 128;
  
  private key: CryptoKey | null;
  
  constructor() {
    this.key = null;
  }
  
  public async init(password: string, salt: Uint8Array): Promise<void> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    
    this.key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }
  
  public async encrypt(plaintext: Uint8Array): Promise<{ ciphertext: Uint8Array; iv: Uint8Array }> {
    if (!this.key) {
      throw new Error("Encryption not initialized");
    }
    
    const iv = crypto.getRandomValues(new Uint8Array(EncryptionManager.IV_LENGTH));
    
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
        tagLength: EncryptionManager.TAG_LENGTH
      },
      this.key,
      plaintext
    );
    
    return {
      ciphertext: new Uint8Array(ciphertext),
      iv: iv
    };
  }
  
  public async decrypt(ciphertext: Uint8Array, iv: Uint8Array): Promise<Uint8Array> {
    if (!this.key) {
      throw new Error("Encryption not initialized");
    }
    
    const plaintext = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
        tagLength: EncryptionManager.TAG_LENGTH
      },
      this.key,
      ciphertext
    );
    
    return new Uint8Array(plaintext);
  }
  
  public async generateSalt(): Promise<Uint8Array> {
    return crypto.getRandomValues(new Uint8Array(16));
  }
}