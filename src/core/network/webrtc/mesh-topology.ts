import { EventEmitter } from "events";

export class MeshTopologyManager extends EventEmitter {
  private adjacencyMatrix: Map<string, Map<string, number>>;
  private nodeDegrees: Map<string, number>;
  private maxDegree: number;
  private superPeers: Set<string>;
  private clusterHeads: Map<string, Set<string>>;
  
  constructor(maxDegree: number = 10) {
    super();
    this.adjacencyMatrix = new Map();
    this.nodeDegrees = new Map();
    this.maxDegree = maxDegree;
    this.superPeers = new Set();
    this.clusterHeads = new Map();
  }
  
  public addNode(nodeId: string): void {
    if (!this.adjacencyMatrix.has(nodeId)) {
      this.adjacencyMatrix.set(nodeId, new Map());
      this.nodeDegrees.set(nodeId, 0);
    }
  }
  
  public removeNode(nodeId: string): void {
    const neighbors = this.adjacencyMatrix.get(nodeId);
    if (neighbors) {
      for (const neighborId of neighbors.keys()) {
        const neighborNeighbors = this.adjacencyMatrix.get(neighborId);
        if (neighborNeighbors) {
          neighborNeighbors.delete(nodeId);
          this.updateDegree(neighborId, -1);
        }
      }
    }
    
    this.adjacencyMatrix.delete(nodeId);
    this.nodeDegrees.delete(nodeId);
    this.superPeers.delete(nodeId);
    this.clusterHeads.delete(nodeId);
  }
  
  public addEdge(nodeA: string, nodeB: string, weight: number = 1): boolean {
    if (this.getDegree(nodeA) >= this.maxDegree || this.getDegree(nodeB) >= this.maxDegree) {
      return false;
    }
    
    if (!this.adjacencyMatrix.has(nodeA)) {
      this.addNode(nodeA);
    }
    if (!this.adjacencyMatrix.has(nodeB)) {
      this.addNode(nodeB);
    }
    
    const neighborsA = this.adjacencyMatrix.get(nodeA)!;
    const neighborsB = this.adjacencyMatrix.get(nodeB)!;
    
    if (!neighborsA.has(nodeB)) {
      neighborsA.set(nodeB, weight);
      neighborsB.set(nodeA, weight);
      this.updateDegree(nodeA, 1);
      this.updateDegree(nodeB, 1);
      return true;
    }
    
    return false;
  }
  
  public removeEdge(nodeA: string, nodeB: string): void {
    const neighborsA = this.adjacencyMatrix.get(nodeA);
    const neighborsB = this.adjacencyMatrix.get(nodeB);
    
    if (neighborsA && neighborsA.has(nodeB)) {
      neighborsA.delete(nodeB);
      neighborsB?.delete(nodeA);
      this.updateDegree(nodeA, -1);
      this.updateDegree(nodeB, -1);
    }
  }
  
  private updateDegree(nodeId: string, delta: number): void {
    const currentDegree = this.nodeDegrees.get(nodeId) || 0;
    this.nodeDegrees.set(nodeId, currentDegree + delta);
  }
  
  public getDegree(nodeId: string): number {
    return this.nodeDegrees.get(nodeId) || 0;
  }
  
  public getNeighbors(nodeId: string): string[] {
    const neighbors = this.adjacencyMatrix.get(nodeId);
    return neighbors ? Array.from(neighbors.keys()) : [];
  }
  
  public getEdgeWeight(nodeA: string, nodeB: string): number {
    const neighbors = this.adjacencyMatrix.get(nodeA);
    return neighbors?.get(nodeB) || 0;
  }
  
  public updateEdgeWeight(nodeA: string, nodeB: string, weight: number): void {
    const neighborsA = this.adjacencyMatrix.get(nodeA);
    const neighborsB = this.adjacencyMatrix.get(nodeB);
    
    if (neighborsA && neighborsA.has(nodeB)) {
      neighborsA.set(nodeB, weight);
      neighborsB?.set(nodeA, weight);
    }
  }
  
  public electSuperPeers(): string[] {
    const allNodes = Array.from(this.nodeDegrees.keys());
    allNodes.sort((a, b) => (this.nodeDegrees.get(b) || 0) - (this.nodeDegrees.get(a) || 0));
    
    const numSuperPeers = Math.max(1, Math.floor(allNodes.length / 20));
    this.superPeers.clear();
    
    for (let i = 0; i < Math.min(numSuperPeers, allNodes.length); i++) {
      this.superPeers.add(allNodes[i]);
    }
    
    return Array.from(this.superPeers);
  }
  
  public formClusters(): Map<string, Set<string>> {
    this.clusterHeads.clear();
    const assignedNodes = new Set<string>();
    
    for (const superPeer of this.superPeers) {
      const cluster = new Set<string>();
      cluster.add(superPeer);
      assignedNodes.add(superPeer);
      
      const neighbors = this.getNeighbors(superPeer);
      for (const neighbor of neighbors) {
        if (!assignedNodes.has(neighbor) && this.superPeers.size > 0) {
          cluster.add(neighbor);
          assignedNodes.add(neighbor);
        }
      }
      
      this.clusterHeads.set(superPeer, cluster);
    }
    
    for (const node of this.nodeDegrees.keys()) {
      if (!assignedNodes.has(node) && !this.superPeers.has(node)) {
        const closestSuperPeer = this.findClosestSuperPeer(node);
        if (closestSuperPeer) {
          const cluster = this.clusterHeads.get(closestSuperPeer);
          if (cluster) {
            cluster.add(node);
            assignedNodes.add(node);
          }
        }
      }
    }
    
    return this.clusterHeads;
  }
  
  private findClosestSuperPeer(nodeId: string): string | null {
    let closestSuperPeer: string | null = null;
    let minDistance = Infinity;
    
    for (const superPeer of this.superPeers) {
      const distance = this.calculateDistance(nodeId, superPeer);
      if (distance < minDistance) {
        minDistance = distance;
        closestSuperPeer = superPeer;
      }
    }
    
    return closestSuperPeer;
  }
  
  private calculateDistance(nodeA: string, nodeB: string): number {
    const weight = this.getEdgeWeight(nodeA, nodeB);
    if (weight > 0) {
      return 1 / weight;
    }
    
    const neighborsA = this.getNeighbors(nodeA);
    for (const neighbor of neighborsA) {
      if (this.getNeighbors(neighbor).includes(nodeB)) {
        return 2;
      }
    }
    
    return Infinity;
  }
  
  public optimizeTopology(): void {
    for (const node of this.nodeDegrees.keys()) {
      if (this.getDegree(node) > this.maxDegree) {
        const neighbors = this.getNeighbors(node);
        neighbors.sort((a, b) => this.getEdgeWeight(node, b) - this.getEdgeWeight(node, a));
        
        const toRemove = neighbors.slice(this.maxDegree);
        for (const removeNode of toRemove) {
          this.removeEdge(node, removeNode);
        }
      }
    }
    
    this.electSuperPeers();
    this.formClusters();
  }
  
  public getRoutingPath(source: string, target: string): string[] {
    const visited = new Set<string>();
    const queue: Array<{ node: string; path: string[] }> = [{ node: source, path: [source] }];
    
    while (queue.length > 0) {
      const { node, path } = queue.shift()!;
      
      if (node === target) {
        return path;
      }
      
      if (visited.has(node)) {
        continue;
      }
      
      visited.add(node);
      const neighbors = this.getNeighbors(node);
      
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          queue.push({ node: neighbor, path: [...path, neighbor] });
        }
      }
    }
    
    return [];
  }
  
  public getClusterForNode(nodeId: string): Set<string> | null {
    if (this.superPeers.has(nodeId)) {
      return this.clusterHeads.get(nodeId) || null;
    }
    
    for (const [superPeer, cluster] of this.clusterHeads.entries()) {
      if (cluster.has(nodeId)) {
        return cluster;
      }
    }
    
    return null;
  }
  
  public getNetworkMetrics(): NetworkMetrics {
    let totalConnections = 0;
    let maxDegree = 0;
    let avgDegree = 0;
    
    for (const degree of this.nodeDegrees.values()) {
      totalConnections += degree;
      maxDegree = Math.max(maxDegree, degree);
    }
    
    avgDegree = totalConnections / this.nodeDegrees.size;
    
    return {
      nodeCount: this.nodeDegrees.size,
      totalConnections: totalConnections / 2,
      maxDegree: maxDegree,
      avgDegree: avgDegree,
      superPeerCount: this.superPeers.size,
      clusterCount: this.clusterHeads.size
    };
  }
}

interface NetworkMetrics {
  nodeCount: number;
  totalConnections: number;
  maxDegree: number;
  avgDegree: number;
  superPeerCount: number;
  clusterCount: number;
}