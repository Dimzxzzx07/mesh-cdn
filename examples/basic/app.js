import { MeshCDN } from "../../dist/client/mesh-cdn.js";

let meshCDN = null;
let isInitialized = false;

export async function initMeshCDN() {
  if (isInitialized) return meshCDN;
  
  meshCDN = new MeshCDN({
    signalingUrl: process.env.SIGNALING_URL || "wss://signaling.meshcdn.com",
    tracker: true,
    maxPeers: 10,
    chunkSize: 16384,
    encryptionEnabled: true,
    compressionEnabled: true,
    enableMetrics: true,
    debugMode: process.env.NODE_ENV === "development",
    allowedFileTypes: ["jpg", "jpeg", "png", "webp", "mp4"],
    integrityCheck: true,
    poisoningProtection: true
  });
  
  await meshCDN.initialize();
  await meshCDN.registerServiceWorker();
  
  isInitialized = true;
  console.log("MeshCDN initialized successfully");
  
  return meshCDN;
}

export async function loadViaMesh(url) {
  if (!isInitialized) {
    await initMeshCDN();
  }
  
  const response = await fetch(url);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export async function getMeshStats() {
  if (!meshCDN) return null;
  return {
    peerCount: meshCDN.peerManager?.getPeerCount() || 0,
    isConnected: meshCDN.signalingClient?.isConnected() || false
  };
}