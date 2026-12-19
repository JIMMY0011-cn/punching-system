export type DeviceKind = 'huawei' | 'apple' | 'other'

export interface DeviceInfo {
  kind: DeviceKind
  label: string
}

/**
 * 按设备决定默认数据来源：
 * - iPhone / iPad → Apple 健康
 * - 华为 / 荣耀 / HarmonyOS → 华为运动健康
 * - 其他 → 微信运动截图
 *
 * 网页无法直接读取 HealthKit / 华为运动健康，真实接入需要原生 App；
 * 这里只负责选择默认入口，用户也可以手动切换。
 */
export function detectDevice(): DeviceInfo {
  const ua = navigator.userAgent

  if (/iPhone|iPod/i.test(ua)) return { kind: 'apple', label: 'iPhone' }

  const isIPad =
    /iPad/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1)
  if (isIPad) return { kind: 'apple', label: 'iPad' }

  if (/HUAWEI|HONOR|HarmonyOS/i.test(ua)) return { kind: 'huawei', label: '华为设备' }

  return { kind: 'other', label: '其他设备' }
}
