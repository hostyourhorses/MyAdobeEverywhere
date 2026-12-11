import { AdobeAppAdapter, AdobeAppId, AdobeAppInfo } from './types';

const adapters = new Map<AdobeAppId, AdobeAppAdapter>();

const FUTURE_APPS: AdobeAppInfo[] = [
  { id: 'after-effects', name: 'Adobe After Effects', minVersion: 24, available: false },
  { id: 'photoshop', name: 'Adobe Photoshop', minVersion: 25, available: false },
  { id: 'illustrator', name: 'Adobe Illustrator', minVersion: 28, available: false }
];

export function registerAdobeApp(adapter: AdobeAppAdapter): void {
  adapters.set(adapter.info.id, adapter);
}

export function getAdobeAppAdapter(appId: AdobeAppId): AdobeAppAdapter | undefined {
  return adapters.get(appId);
}

export function listAdobeApps(): AdobeAppInfo[] {
  const registered = Array.from(adapters.values()).map((a) => a.info);
  const registeredIds = new Set(registered.map((r) => r.id));
  return [...registered, ...FUTURE_APPS.filter((f) => !registeredIds.has(f.id))];
}
