export const BRIDGE_CHANNEL = 'reelflow:v1';

export interface GuardStatePayload {
  enabled: boolean;
  backgroundPlay: boolean;
  backgroundPlayStories: boolean;
  dmDrawerOpen: boolean;
}

export type BridgeMessage =
  | {
      channel: typeof BRIDGE_CHANNEL;
      type: 'SYNC_GUARD_STATE';
      payload: GuardStatePayload;
    }
  | {
      channel: typeof BRIDGE_CHANNEL;
      type: 'REQUEST_GUARD_STATE';
    };

export function isBridgeMessage(data: unknown): data is BridgeMessage {
  if (!data || typeof data !== 'object') return false;
  const msg = data as Record<string, unknown>;
  if (msg.channel !== BRIDGE_CHANNEL) return false;
  if (msg.type === 'REQUEST_GUARD_STATE') return true;
  if (msg.type === 'SYNC_GUARD_STATE' && msg.payload && typeof msg.payload === 'object') {
    const p = msg.payload as Record<string, unknown>;
    return (
      typeof p.enabled === 'boolean' &&
      typeof p.backgroundPlay === 'boolean' &&
      typeof p.backgroundPlayStories === 'boolean' &&
      typeof p.dmDrawerOpen === 'boolean'
    );
  }
  return false;
}

export function postGuardState(payload: GuardStatePayload): void {
  const message: BridgeMessage = {
    channel: BRIDGE_CHANNEL,
    type: 'SYNC_GUARD_STATE',
    payload,
  };
  window.postMessage(message, window.location.origin);
}

export function requestGuardState(): void {
  const message: BridgeMessage = {
    channel: BRIDGE_CHANNEL,
    type: 'REQUEST_GUARD_STATE',
  };
  window.postMessage(message, window.location.origin);
}
