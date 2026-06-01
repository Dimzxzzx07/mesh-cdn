import WebSocket from "ws";

const NUM_PEERS = 50;
const SIGNALING_URL = "ws://localhost:8080";
const ROOM_ID = "load-test-room";

async function runLoadTest() {
  console.log(`Starting load test with ${NUM_PEERS} peers...`);
  
  const peers = [];
  const startTime = Date.now();
  
  for (let i = 0; i < NUM_PEERS; i++) {
    const peerId = `peer-${i}`;
    const ws = new WebSocket(`${SIGNALING_URL}?peerId=${peerId}&roomId=${ROOM_ID}`);
    
    ws.on("open", () => {
      ws.send(JSON.stringify({ type: "register", peerId, roomId: ROOM_ID }));
    });
    
    ws.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "peers") {
        // Peer list received
      }
    });
    
    peers.push(ws);
  }
  
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  const connectedPeers = peers.filter(ws => ws.readyState === WebSocket.OPEN);
  const endTime = Date.now();
  
  console.log(`Load Test Results:`);
  console.log(`- Total peers: ${NUM_PEERS}`);
  console.log(`- Connected: ${connectedPeers.length}`);
  console.log(`- Success rate: ${((connectedPeers.length / NUM_PEERS) * 100).toFixed(2)}%`);
  console.log(`- Time taken: ${endTime - startTime}ms`);
  
  peers.forEach(ws => ws.close());
}

runLoadTest().catch(console.error);