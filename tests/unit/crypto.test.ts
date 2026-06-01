import { HashManager } from "../../src/core/crypto/hash";
import { EncryptionManager } from "../../src/core/crypto/encryption";
import { MerkleIntegrityValidator } from "../../src/core/crypto/merkle-tree";

describe("Crypto Module", () => {
  let hashManager: HashManager;
  let encryptionManager: EncryptionManager;
  let merkleValidator: MerkleIntegrityValidator;

  beforeEach(() => {
    hashManager = HashManager.getInstance();
    encryptionManager = new EncryptionManager();
    merkleValidator = new MerkleIntegrityValidator();
  });

  test("SHA256 hash should produce correct length", async () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const hash = await hashManager.sha256(data);
    expect(hash).toHaveLength(64);
  });

  test("AES encryption and decryption should work", async () => {
    const plaintext = new Uint8Array([65, 66, 67, 68, 69]);
    const password = "test-password";
    const salt = await encryptionManager.generateSalt();
    
    await encryptionManager.init(password, salt);
    const { ciphertext, iv } = await encryptionManager.encrypt(plaintext);
    const decrypted = await encryptionManager.decrypt(ciphertext, iv);
    
    expect(decrypted).toEqual(plaintext);
  });

  test("Merkle tree should verify chunks correctly", () => {
    const chunks = [
      new Uint8Array([1, 2, 3]),
      new Uint8Array([4, 5, 6]),
      new Uint8Array([7, 8, 9])
    ];
    
    const rootHash = merkleValidator.buildTree(chunks);
    expect(rootHash).toBeDefined();
    expect(rootHash.length).toBeGreaterThan(0);
  });
});