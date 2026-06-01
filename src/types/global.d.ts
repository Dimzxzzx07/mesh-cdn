declare module "*.wasm" {
  const content: ArrayBuffer;
  export default content;
}

declare module "simple-peer" {
  import { EventEmitter } from "events";
  
  interface SimplePeerOptions {
    initiator?: boolean;
    channelConfig?: RTCDataChannelInit;
    channelName?: string;
    config?: RTCConfiguration;
    offerOptions?: RTCOfferOptions;
    answerOptions?: RTCAnswerOptions;
    sdpTransform?: (sdp: string) => string;
    stream?: MediaStream;
    streams?: MediaStream[];
    trickle?: boolean;
    allowHalfTrickle?: boolean;
    objectMode?: boolean;
  }
  
  interface SimplePeer extends EventEmitter {
    destroy(onError?: (err?: Error) => void): void;
    signal(data: string | object): void;
    send(data: any): void;
    addStream(stream: MediaStream): void;
    removeStream(stream: MediaStream): void;
    addTrack(track: MediaStreamTrack, stream: MediaStream): void;
    removeTrack(track: MediaStreamTrack, stream: MediaStream): void;
    replaceTrack(track: MediaStreamTrack, stream: MediaStream): void;
    address(): { port: number; family: string; address: string };
    readonly connected: boolean;
    readonly destroyed: boolean;
  }
  
  interface SimplePeerConstructor {
    new (opts?: SimplePeerOptions): SimplePeer;
    (opts?: SimplePeerOptions): SimplePeer;
    readonly WEBRTC_SUPPORT: boolean;
  }
  
  const SimplePeer: SimplePeerConstructor;
  export = SimplePeer;
}

interface Window {
  MeshCDN: any;
  meshCDNInstance: any;
  msCrypto?: Crypto;
}

interface ServiceWorkerGlobalScope {
  __meshCDN__: any;
  registration: ServiceWorkerRegistration;
  skipWaiting(): Promise<void>;
  clients: Clients;
}

interface Crypto {
  randomBytes(length: number): Uint8Array;
  subtle: SubtleCrypto;
}