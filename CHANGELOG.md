# Changelog

## [1.0.0] - 2026-06-1

### Added
- Initial release of MeshCDN
- P2P WebRTC mesh network implementation
- Signaling server for peer coordination
- Service Worker integration for transparent caching
- Chunk-based file transfer with 16KB default chunk size
- AES-256-GCM encryption for secure transfers
- Merkle tree integrity verification
- Poisoning attack detection and prevention
- NAT traversal with STUN/TURN support
- IndexedDB storage with LRU eviction policy
- CLI tools for initialization and bundling
- Comprehensive TypeScript typings
- Browser and Node.js support

### Security
- End-to-end encryption for all transferred chunks
- Integrity verification using SHA-256 hashes
- Peer reputation system to mitigate poisoning attacks
- Rate limiting on signaling server

### Performance
- Automatic mesh topology optimization
- Bandwidth-aware peer selection
- Chunk-level deduplication
- Background revalidation for stale cache