export type PeerOS = 'windows' | 'linux' | 'macos' | 'android';

export type SessionMode =
  | 'desktop'
  | 'file-transfer'
  | 'view-camera'
  | 'terminal'
  | 'tcp-tunneling';

export type VerificationMethod =
  | 'use-temporary-password'
  | 'use-permanent-password'
  | 'use-both-passwords';

export type ApproveMode = 'password' | 'click' | 'password-click';

export type ThemeMode = 'light' | 'dark' | 'system';

export type SettingsTab =
  | 'general'
  | 'security'
  | 'network'
  | 'display'
  | 'config';

export interface Peer {
  id: string;
  alias: string;
  hostname: string;
  username: string;
  platform: PeerOS;
  online: boolean;
  tags: string[];
  favorite: boolean;
  discovered?: boolean;
  lastConnected?: string;
  note?: string;
}

export interface PortForwardRule {
  id: string;
  localPort: number;
  remoteHost: string;
  remotePort: number;
  active: boolean;
  bytesTransferred: string;
}

export interface SessionTab {
  tabId: string;
  peer: Peer;
  mode: SessionMode;
  loginMethod: 'password' | 'request-approval';
  quality: 'best' | 'balanced' | 'low';
  viewStyle: 'adaptive' | 'original' | 'stretch';
  muted: boolean;
  recording: boolean;
  connectedAt: number;
  displayIndex: number;
  tunnels: PortForwardRule[];
}

export interface IncomingConnection {
  id: string;
  peerId: string;
  peerName: string;
  platform: PeerOS;
  ip: string;
  mode: SessionMode;
  authType: 'password' | 'click';
  startedAt: number;
  cmWindowHidden: boolean;
  trayIconHidden: boolean;
}

export interface RustDeskOptions {
  // General
  theme: ThemeMode;
  enableHardwareCodec: boolean;
  confirmCloseTab: boolean;
  language: string;
  // Security & Fork Options (BirukMan/rustdesk)
  verificationMethod: VerificationMethod;
  approveMode: ApproveMode;
  permanentPasswordSet: boolean;
  permanentPasswordHash: string;
  allowHideCm: boolean;
  hideTray: boolean;
  denyLanDiscovery: boolean;
  directServer: boolean;
  directAccessPort: string;
  keepAwakeDuringIncoming: boolean;
  allowOnlyConnWindowOpen: boolean;
  ipWhitelist: string;
  idWhitelist: string;
  autoDisconnectTimeout: number;
  // Network
  customRendezvousServer: string;
  relayServer: string;
  apiServer: string;
  serverKey: string;
  socksProxy: string;
  // Display
  defaultViewStyle: 'adaptive' | 'original' | 'stretch';
  defaultQuality: 'best' | 'balanced' | 'low';
  showRemoteCursor: boolean;
  showQualityMonitor: boolean;
  // Service
  stopService: boolean;
}

export interface HostState {
  hostId: string;
  oneTimePassword: string;
  svcStatus: 'ready' | 'connecting' | 'notReady';
  videoConnCount: number;
}
