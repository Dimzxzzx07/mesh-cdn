import { PeerManager } from "../../src/core/network/webrtc/peer-manager";
import { MeshTopologyManager } from "../../src/core/network/webrtc/mesh-topology";

describe("Network Module", () => {
  let peerManager: PeerManager;
  let topologyManager: MeshTopologyManager;

  beforeEach(() => {
    peerManager = new PeerManager(10);
    topologyManager = new MeshTopologyManager(10);
  });

  test("PeerManager should initialize correctly", () => {
    expect(peerManager.getPeerCount()).toBe(0);
    expect(peerManager.isFull()).toBe(false);
  });

  test("TopologyManager should add nodes correctly", () => {
    topologyManager.addNode("node1");
    topologyManager.addNode("node2");
    topologyManager.addEdge("node1", "node2", 1);
    
    expect(topologyManager.getDegree("node1")).toBe(1);
    expect(topologyManager.getNeighbors("node1")).toContain("node2");
  });

  test("Super peer election should work", () => {
    for (let i = 0; i < 20; i++) {
      topologyManager.addNode(`node${i}`);
    }
    
    const superPeers = topologyManager.electSuperPeers();
    expect(superPeers.length).toBeGreaterThan(0);
    expect(superPeers.length).toBeLessThanOrEqual(20);
  });
});