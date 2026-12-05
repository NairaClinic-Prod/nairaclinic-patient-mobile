export type QualityTier = 'hd' | 'sd' | 'low' | 'audio';

// The server's pick for where the picture starts, from the line test and past calls on this network.
export type QualityPreset = { startTier: QualityTier; reason: string; statsEveryMs: number };

export type CallToken = {
  token: string;
  topic: string;
  userName: string;
  seatTakenOver?: boolean;
  quality?: QualityPreset;
};

export type NetworkHint = {
  platform?: 'ios' | 'android';
  networkType?: string;
  cellularGen?: '2g' | '3g' | '4g' | '5g';
  probeKbps?: number;
  rttMs?: number;
};

export type CallStatsSample = {
  atMs: number;
  sendTier: QualityTier;
  recvTier: QualityTier;
  sendP?: number;
  recvP?: number;
  sendFps?: number;
  recvFps?: number;
  sendLossPct?: number;
  recvLossPct?: number;
  latencyMs?: number;
  jitterMs?: number;
  audioOnly: boolean;
};

export type CallStatsBody = Omit<NetworkHint, 'probeKbps' | 'rttMs'> & {
  device?: string;
  samples: CallStatsSample[];
};

export type TokenBody = NetworkHint & {
  // Identifies this device's seat in the call.
  sessionId: string;
  device: string;
  displayName?: string;
  // Set after the device that holds the seat approved this one taking over.
  requestId?: string;
};

export type PresenceEvent = 'joined' | 'left' | 'ping';

export type HandoverRequest = { requestId: string; device: string };

export type PresenceReply = {
  seatMoved?: boolean;
  handoverRequest?: { requestId?: string; device?: string } | null;
};

export type HandoverStatus = {
  status?: 'pending' | 'accepted' | 'rejected' | 'expired' | 'unknown';
};

export type HandoverDecision = 'accept' | 'reject';

export type ChatMessage = {
  id: string;
  senderRole: 'doctor' | 'patient' | 'system';
  senderName: string;
  text?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  createdAt: string;
  // Only on this phone: the message could not be sent.
  failed?: boolean;
};
