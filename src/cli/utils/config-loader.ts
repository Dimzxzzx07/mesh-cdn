import fs from "fs";
import path from "path";
import { MeshCDNConfig } from "../../types/config-types";

export class ConfigLoader {
  private static instance: ConfigLoader;
  private configCache: Map<string, MeshCDNConfig>;

  private constructor() {
    this.configCache = new Map();
  }

  public static getInstance(): ConfigLoader {
    if (!ConfigLoader.instance) {
      ConfigLoader.instance = new ConfigLoader();
    }
    return ConfigLoader.instance;
  }

  public loadConfig(configPath?: string): MeshCDNConfig {
    const defaultConfig: MeshCDNConfig = {
      signalingUrl: "wss://signaling.meshcdn.com",
      tracker: true,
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

    const finalPath = configPath || path.join(process.cwd(), "mesh-cdn.json");
    
    if (this.configCache.has(finalPath)) {
      return this.configCache.get(finalPath)!;
    }

    if (fs.existsSync(finalPath)) {
      try {
        const rawConfig = fs.readFileSync(finalPath, "utf-8");
        const userConfig = JSON.parse(rawConfig);
        const mergedConfig = { ...defaultConfig, ...userConfig };
        this.configCache.set(finalPath, mergedConfig);
        return mergedConfig;
      } catch (error) {
        console.error("Failed to load config file:", error);
        return defaultConfig;
      }
    }

    return defaultConfig;
  }

  public saveConfig(config: MeshCDNConfig, configPath?: string): void {
    const finalPath = configPath || path.join(process.cwd(), "mesh-cdn.json");
    fs.writeFileSync(finalPath, JSON.stringify(config, null, 2));
    this.configCache.set(finalPath, config);
  }

  public validateConfig(config: MeshCDNConfig): boolean {
    if (config.maxPeers < 1 || config.maxPeers > 50) return false;
    if (config.chunkSize < 1024 || config.chunkSize > 65536) return false;
    if (config.cacheSize < 1048576 || config.cacheSize > 1073741824) return false;
    if (config.retryAttempts < 1 || config.retryAttempts > 10) return false;
    if (config.timeoutMs < 5000 || config.timeoutMs > 120000) return false;
    if (config.bandwidthLimit < 1048576 || config.bandwidthLimit > 104857600) return false;
    return true;
  }
}