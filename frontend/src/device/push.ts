import type { PushDeviceInput } from '../api/types'
import { isAppleMobile, isInstalled } from './install'

/** Whether this browser can show notifications, and if not, what is missing. */
export type PushSupport = 'ready' | 'install' | 'insecure' | 'unsupported'

export function pushSupport(): PushSupport {
  // iOS has notifications only for apps on the Home Screen, from version 16.4.
  if (isAppleMobile() && !isInstalled()) return 'install'
  if (!window.isSecureContext) return 'insecure'
  const complete = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  return complete ? 'ready' : 'unsupported'
}

export async function registerWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register('/sw.js')
  } catch (cause) {
    // The site works without it, only notifications and the offline page are missing.
    console.warn('The service worker was not registered', cause)
  }
}

/** The subscription of this browser, if it was made for the current key of the server. */
export async function currentSubscription(serverKey: string): Promise<PushSubscription | null> {
  const worker = await navigator.serviceWorker.getRegistration()
  const subscription = await worker?.pushManager.getSubscription()
  if (!subscription) return null
  const key = subscription.options.applicationServerKey
  return key && toBase64Url(key) === serverKey ? subscription : null
}

/** Asks for the permission when needed. Has to be called from a click. */
export async function askPermission(): Promise<boolean> {
  return (await Notification.requestPermission()) === 'granted'
}

export async function subscribeDevice(serverKey: string): Promise<PushSubscription> {
  const current = await currentSubscription(serverKey)
  if (current) return current
  const { pushManager } = await navigator.serviceWorker.ready
  // A subscription for an older key of the server blocks a new one.
  await (await pushManager.getSubscription())?.unsubscribe()
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey })
}

/** What the server needs to reach this device. */
export function deviceAddress(
  subscription: PushSubscription,
): Pick<PushDeviceInput, 'endpoint' | 'keys'> {
  const key = (name: PushEncryptionKeyName) => toBase64Url(subscription.getKey(name)!)
  return { endpoint: subscription.endpoint, keys: { p256dh: key('p256dh'), auth: key('auth') } }
}

function toBase64Url(value: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
