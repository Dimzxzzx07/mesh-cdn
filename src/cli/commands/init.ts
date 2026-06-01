import fs from "fs";
import path from "path";

export async function initCommand(options: { force: boolean }): Promise<void> {
  const configPath = path.join(process.cwd(), "mesh-cdn.json");
  
  if (fs.existsSync(configPath) && !options.force) {
    console.log("Configuration file already exists. Use --force to overwrite.");
    return;
  }
  
  const config = {
    version: "1.0.0",
    signalingUrl: "wss://signaling.meshcdn.com",
    maxPeers: 10,
    chunkSize: 16384,
    encryptionEnabled: true,
    compressionEnabled: true,
    stunServers: ["stun:stun.l.google.com:19302"],
    turnServers: [],
    cacheSize: 524288000,
    cacheExpiry: 604800000,
    retryAttempts: 3,
    timeoutMs: 30000,
    enableMetrics: true,
    debugMode: false,
    allowedFileTypes: ["jpg", "jpeg", "png", "webp", "mp4"],
    maxFileSize: 104857600,
    integrityCheck: true,
    poisoningProtection: true,
    bandwidthLimit: 10485760,
    priorityStrategy: "speed"
  };
  
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log("Configuration file created: " + configPath);
}
