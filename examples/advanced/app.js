import { MeshCDN } from "../../dist/client/mesh-cdn.js";

let meshCDN = null;
let startTime = null;
let statsInterval = null;

const elements = {
  peerCount: document.getElementById("peerCount"),
  cacheSize: document.getElementById("cacheSize"),
  chunksCached: document.getElementById("chunksCached"),
  uptime: document.getElementById("uptime"),
  initBtn: document.getElementById("initBtn"),
  loadVideoBtn: document.getElementById("loadVideoBtn"),
  loadImageBtn: document.getElementById("loadImageBtn"),
  clearCacheBtn: document.getElementById("clearCacheBtn"),
  destroyBtn: document.getElementById("destroyBtn"),
  videoPlayer: document.getElementById("videoPlayer"),
  imageDisplay: document.getElementById("imageDisplay"),
  placeholder: document.getElementById("placeholder"),
  peerList: document.getElementById("peerList"),
  logContainer: document.getElementById("logContainer")
};

function addLog(message, type = "info") {
  const entry = document.createElement("div");
  entry.className = `log-entry log-${type}`;
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
  elements.logContainer.appendChild(entry);
  elements.logContainer.scrollTop = elements.logContainer.scrollHeight;
}

function updateStats() {
  if (!meshCDN) return;
  
  const peerManager = meshCDN.peerManager;
  const peerCount = peerManager ? peerManager.getPeerCount() : 0;
  elements.peerCount.textContent = peerCount;
  
  if (startTime) {
    const uptimeSec = Math.floor((Date.now() - startTime) / 1000);
    elements.uptime.textContent = `${uptimeSec}s`;
  }
  
  const peerListHtml = [];
  if (peerManager) {
    const peers = peerManager.getAllPeers();
    peers.forEach(peer => {
      peerListHtml.push(`<div class="peer-item"><span>${peer.peerId.substring(0, 12)}...</span><span>Latency: ${peer.latency}ms</span></div>`);
    });
  }
  elements.peerList.innerHTML = peerListHtml.join("") || "<div class='peer-item'>No peers connected</div>";
}

elements.initBtn.addEventListener("click", async () => {
  try {
    addLog("Initializing MeshCDN...", "info");
    
    meshCDN = new MeshCDN({
      signalingUrl: "wss://signaling.meshcdn.com",
      tracker: true,
      maxPeers: 15,
      chunkSize: 16384,
      encryptionEnabled: true,
      compressionEnabled: true,
      integrityCheck: true,
      poisoningProtection: true,
      enableMetrics: true,
      debugMode: true,
      allowedFileTypes: ["jpg", "jpeg", "png", "webp", "mp4"],
      maxFileSize: 100 * 1024 * 1024,
      priorityStrategy: "speed"
    });

    await meshCDN.initialize();
    await meshCDN.registerServiceWorker();
    
    startTime = Date.now();
    statsInterval = setInterval(updateStats, 2000);
    
    addLog("MeshCDN initialized successfully!", "success");
    elements.loadVideoBtn.disabled = false;
    elements.loadImageBtn.disabled = false;
    elements.clearCacheBtn.disabled = false;
    elements.destroyBtn.disabled = false;
    elements.initBtn.disabled = true;
  } catch (error) {
    addLog(`Failed to initialize: ${error.message}`, "error");
  }
});

elements.loadVideoBtn.addEventListener("click", async () => {
  const videoUrl = "https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4";
  elements.placeholder.style.display = "none";
  elements.imageDisplay.style.display = "none";
  elements.videoPlayer.style.display = "block";
  elements.videoPlayer.src = videoUrl;
  addLog(`Loading video via MeshCDN: ${videoUrl}`, "info");
});

elements.loadImageBtn.addEventListener("click", async () => {
  const imageUrl = "https://picsum.photos/800/600?random=" + Date.now();
  elements.placeholder.style.display = "none";
  elements.videoPlayer.style.display = "none";
  elements.imageDisplay.style.display = "block";
  elements.imageDisplay.src = imageUrl;
  addLog(`Loading image via MeshCDN: ${imageUrl}`, "info");
});

elements.clearCacheBtn.addEventListener("click", async () => {
  if (meshCDN && meshCDN.dbManager) {
    await meshCDN.dbManager.clear();
    addLog("Cache cleared successfully", "success");
  }
});

elements.destroyBtn.addEventListener("click", async () => {
  if (meshCDN) {
    await meshCDN.destroy();
    meshCDN = null;
    startTime = null;
    if (statsInterval) clearInterval(statsInterval);
    addLog("MeshCDN destroyed", "info");
    elements.loadVideoBtn.disabled = true;
    elements.loadImageBtn.disabled = true;
    elements.clearCacheBtn.disabled = true;
    elements.destroyBtn.disabled = true;
    elements.initBtn.disabled = false;
    elements.peerCount.textContent = "0";
    elements.cacheSize.textContent = "0 MB";
    elements.chunksCached.textContent = "0";
  }
});

setInterval(updateStats, 5000);