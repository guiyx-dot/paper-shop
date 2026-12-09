import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { FOLLOW_UP_GRANT, GIFT_PACK_ID, INITIAL_GRANTS, PRODUCTS, giftPackItemsForRedeem } from './data'
import { adjustStock, catalogProduct } from './catalog'
import { pointsExpireDate } from './points-expiry'
import type { CouponHold, GiftPackHold, Grant, HomeLayout, LedgerEntry, Order, PayMethod, PayQuote, Product, Screen } from './types'

export const CONSUMER_KEY = 'points-mall-demo-v7'
export const HOME_LAYOUT_KEY = 'points-mall-home-layout'
export const GOLD_PRODUCT_ID = 'gold'
export const COUPON_PRODUCT_IDS = ['alipay', 'alipay-plus', 'wechat'] as const

function loadHomeLayout(): HomeLayout {
  const raw = sessionStorage.getItem(HOME_LAYOUT_KEY)
  if (raw === 'labor') return raw
  return 'flat'
}

type Persisted = {
  grants: Grant[]
  points: number
  quotas: Record<string, number>
  orders: Order[]
  ledger: LedgerEntry[]
  hasEverClaimed: boolean
  followUpIssued: boolean
  goldBalance: number
  coupons: CouponHold[]
  giftPacks: GiftPackHold[]
  userFeeRate: number
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function formatTime(date = new Date()) {
  return `${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function addDays(days: number, date = new Date()) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return `${next.getFullYear()}年${next.getMonth() + 1}月${next.getDate()}日`
}

function benefitLocked(quotas: Record<string, number>) {
  let sum = 0
  for (const product of PRODUCTS) {
    if (product.zone === 'benefit') sum += (quotas[product.id] ?? 0) * product.cost
  }
  return sum
}

function emptyQuotas() {
  const quotas: Record<string, number> = {}
  for (const product of PRODUCTS) {
    if (product.zone === 'benefit') quotas[product.id] = 0
  }
  return quotas
}

function seedBenefitQuotas() {
  const quotas: Record<string, number> = {}
  for (const product of PRODUCTS) {
    if (product.zone === 'benefit') quotas[product.id] = product.quota ?? 0
  }
  return quotas
}

function applyClaim(data: Persisted): Persisted {
  const pending = data.grants.filter((item) => !item.claimed)
  if (pending.length === 0) return { ...data, hasEverClaimed: true }
  const amount = pending.reduce((sum, item) => sum + item.amount, 0)
  const title = pending.length > 1 ? `会员积分领取（${pending.length} 笔合并）` : pending[0].title
  const nextGrants = data.grants.map((item) => (item.claimed ? item : { ...item, claimed: true }))
  const nextQuotas = { ...data.quotas }
  let userFeeRate = data.userFeeRate
  const hasLegacy = pending.some((grant) => !grant.kind)
  const hasMerchant = pending.some((grant) => grant.kind === 'general' || grant.kind === 'dedicated')
  if (hasLegacy && !data.hasEverClaimed) {
    const seed = seedBenefitQuotas()
    for (const id of Object.keys(seed)) nextQuotas[id] = (nextQuotas[id] ?? 0) + seed[id]
  }
  for (const grant of pending) {
    userFeeRate = Math.max(userFeeRate, grant.userFeeRate ?? 0)
    if (grant.kind === 'dedicated' && grant.productId) {
      const product = PRODUCTS.find((item) => item.id === grant.productId)
      const unit = product?.cost ?? 100
      nextQuotas[grant.productId] = (nextQuotas[grant.productId] ?? 0) + Math.max(0, Math.floor(grant.amount / unit))
    }
  }
  const addFollowUp = !data.followUpIssued && !hasMerchant
  return {
    ...data,
    grants: addFollowUp ? [...nextGrants, { ...FOLLOW_UP_GRANT }] : nextGrants,
    points: data.points + amount,
    quotas: nextQuotas,
    userFeeRate,
    ledger: [{ id: `L${Date.now()}`, type: 'claim', title, amount, time: formatTime() }, ...data.ledger],
    hasEverClaimed: true,
    followUpIssued: data.followUpIssued || addFollowUp || hasMerchant,
  }
}

function openMall(data: Persisted): Persisted {
  if (data.hasEverClaimed) return data
  return applyClaim(data)
}

function emptyState(): Persisted {
  return {
    grants: INITIAL_GRANTS.map((item) => ({ ...item })),
    points: 0,
    quotas: emptyQuotas(),
    orders: [],
    ledger: [],
    hasEverClaimed: false,
    followUpIssued: false,
    goldBalance: 0,
    coupons: [],
    giftPacks: [],
    userFeeRate: 0,
  }
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}

export function isGoldBenefit(id: string) {
  return id === GOLD_PRODUCT_ID
}

export function isCouponBenefit(id: string) {
  return (COUPON_PRODUCT_IDS as readonly string[]).includes(id)
}

export function isGiftPackBenefit(id: string) {
  return id === GIFT_PACK_ID
}

function benefitRedeemScreen(productId: string): Screen {
  if (productId === 'corp-pay') return { name: 'corp-pay' }
  if (productId === GOLD_PRODUCT_ID) return { name: 'gold-withdraw' }
  if (isGiftPackBenefit(productId)) return { name: 'my-benefits', tab: 'packs' }
  return { name: 'my-benefits', tab: 'cards' }
}

function sumCoupons(coupons: CouponHold[]) {
  return round2(coupons.reduce((sum, item) => sum + item.value, 0))
}

function pickCoupon(coupons: CouponHold[], couponProductId?: string, need?: number): CouponHold | undefined {
  if (couponProductId) return coupons.find((item) => item.productId === couponProductId && item.value > 0)
  const usable = coupons.filter((item) => item.value > 0)
  if (usable.length === 0) return undefined
  if (need != null) {
    const full = usable.filter((item) => item.value >= need).sort((a, b) => b.value - a.value)
    if (full[0]) return full[0]
  }
  return [...usable].sort((a, b) => b.value - a.value)[0]
}

export function makePayQuote(
  goldBalance: number,
  coupons: CouponHold[],
  generalPoints: number,
  product: Product,
  payWith: PayMethod,
  couponProductId?: string,
): PayQuote {
  const cost = product.cost
  if (product.zone !== 'points') {
    return {
      method: 'points',
      goldPaid: 0,
      couponPaid: 0,
      pointsPaid: cost,
      ok: true,
      label: '积分',
    }
  }
  if (payWith === 'points') {
    return {
      method: 'points',
      goldPaid: 0,
      couponPaid: 0,
      pointsPaid: cost,
      ok: generalPoints >= cost,
      label: '积分',
    }
  }
  if (payWith === 'gold') {
    return {
      method: 'gold',
      goldPaid: cost,
      couponPaid: 0,
      pointsPaid: 0,
      ok: goldBalance >= cost,
      label: '通用币',
    }
  }
  const coupon = pickCoupon(coupons, couponProductId, cost)
  if (!coupon) {
    return {
      method: 'coupon',
      goldPaid: 0,
      couponPaid: 0,
      pointsPaid: 0,
      ok: false,
      label: '抵扣券',
    }
  }
  return {
    method: 'coupon',
    goldPaid: 0,
    couponPaid: cost,
    pointsPaid: 0,
    ok: coupon.value >= cost,
    label: coupon.name,
    couponProductId: coupon.productId,
  }
}

function creditWallet(data: Persisted, product: Product, received: number): Pick<Persisted, 'goldBalance' | 'coupons'> {
  if (isGoldBenefit(product.id)) {
    return { goldBalance: round2(data.goldBalance + received), coupons: data.coupons }
  }
  if (!isCouponBenefit(product.id)) {
    return { goldBalance: data.goldBalance, coupons: data.coupons }
  }
  const coupons = data.coupons.map((item) => ({ ...item }))
  const found = coupons.find((item) => item.productId === product.id)
  if (found) found.value = round2(found.value + received)
  else coupons.push({ productId: product.id, name: product.name, value: received })
  return { goldBalance: data.goldBalance, coupons }
}

function debitCoupon(coupons: CouponHold[], productId: string, amount: number) {
  return coupons
    .map((item) =>
      item.productId === productId ? { ...item, value: round2(item.value - amount) } : item,
    )
    .filter((item) => item.value > 0)
}

function loadState(): Persisted {
  try {
    const raw = sessionStorage.getItem(CONSUMER_KEY) ?? sessionStorage.getItem('points-mall-demo-v2')
    if (!raw) return openAndSave(emptyState())
    const parsed = JSON.parse(raw) as Partial<Persisted> & { voucherValue?: number; voucherLabel?: string }
    const next: Persisted = {
      ...emptyState(),
      ...parsed,
      grants: Array.isArray(parsed.grants) ? parsed.grants : emptyState().grants,
      quotas: {
        ...emptyState().quotas,
        ...(parsed.quotas ?? {}),
      },
      goldBalance: parsed.goldBalance ?? 0,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      giftPacks: Array.isArray(parsed.giftPacks) ? parsed.giftPacks : [],
    }
    if (next.hasEverClaimed && parsed.quotas?.['corp-pay'] == null) {
      next.quotas['corp-pay'] = PRODUCTS.find((item) => item.id === 'corp-pay')?.quota ?? 500
    }
    if (next.hasEverClaimed && parsed.quotas?.[GIFT_PACK_ID] == null) {
      next.quotas[GIFT_PACK_ID] = PRODUCTS.find((item) => item.id === GIFT_PACK_ID)?.quota ?? 1
    }
    const legacy = parsed.voucherValue ?? 0
    if (legacy > 0 && next.goldBalance === 0 && next.coupons.length === 0) {
      const label = parsed.voucherLabel ?? ''
      if (label.includes('金') && !label.includes('券')) next.goldBalance = legacy
      else {
        const product = PRODUCTS.find((item) => item.name === label)
        next.coupons = [
          {
            productId: product && isCouponBenefit(product.id) ? product.id : 'alipay',
            name: label || '抵扣券',
            value: legacy,
          },
        ]
      }
    }
    return openAndSave(next)
  } catch {
    return openAndSave(emptyState())
  }
}

function openAndSave(data: Persisted): Persisted {
  if (data.hasEverClaimed) return data
  const opened = openMall(data)
  sessionStorage.setItem(CONSUMER_KEY, JSON.stringify(opened))
  return opened
}

type Unavailable = { label: string; hint: string } | null

type Store = Persisted & {
  screen: Screen
  homeLayout: HomeLayout
  pendingAmount: number
  pendingCount: number
  generalPoints: number
  go: (screen: Screen) => void
  setHomeLayout: (layout: HomeLayout) => void
  claimPending: () => void
  redeem: (productId: string, payWith?: PayMethod, couponProductId?: string) => Order | null
  reset: () => void
  productById: (id: string) => Product | undefined
  remainingQuota: (productId: string) => number
  unavailable: (product: Product) => Unavailable
  quotePay: (product: Product, payWith: PayMethod, couponProductId?: string) => PayQuote
  couponTotal: number
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Persisted>(loadState)
  const [screen, setScreen] = useState<Screen>({ name: 'mall' })
  const [homeLayout, setHomeLayoutState] = useState<HomeLayout>(loadHomeLayout)

  useEffect(() => {
    const sync = () => setData(loadState())
    window.addEventListener('points-mall-sync', sync)
    return () => window.removeEventListener('points-mall-sync', sync)
  }, [])

  useEffect(() => {
    if (!data.hasEverClaimed) persist(openMall(data))
    if (screen.name === 'claim') setScreen({ name: 'mall' })
  }, [])

  const persist = (next: Persisted) => {
    setData(next)
    sessionStorage.setItem(CONSUMER_KEY, JSON.stringify(next))
  }

  const pending = data.grants.filter((item) => !item.claimed)
  const pendingAmount = pending.reduce((sum, item) => sum + item.amount, 0)
  const pendingCount = pending.length
  const generalPoints = Math.max(0, data.points - benefitLocked(data.quotas))

  const go = (next: Screen) => {
    if (next.name === 'claim') {
      setScreen({ name: 'mall' })
      return
    }
    setScreen(next)
  }

  const setHomeLayout = (layout: HomeLayout) => {
    sessionStorage.setItem(HOME_LAYOUT_KEY, layout)
    setHomeLayoutState(layout)
    const shopScreen =
      screen.name === 'shop-shelf' ||
      screen.name === 'shop-detail' ||
      screen.name === 'shop-points' ||
      screen.name === 'points-records'
    if (layout === 'labor' || screen.name === 'points-zone' || (layout !== 'flat' && shopScreen)) {
      setScreen({ name: 'mall' })
    }
  }

  const claimPending = () => {
    if (pendingCount === 0) return
    persist(applyClaim(data))
  }

  const unavailable = (product: Product): Unavailable => {
    const ended = { label: '兑换结束', hint: '该商品兑换活动已结束' }
    if (product.ended || product.benefitStatus === 'ended' || product.benefitStatus === 'locked') return ended
    if (product.zone === 'benefit') {
      const qty = data.quotas[product.id] ?? 0
      if (qty <= 0) return { label: '兑换结束', hint: '该商品发放额度已兑完' }
      const need = qty * product.cost
      if (data.points < need) {
        return { label: '积分不足', hint: `一次兑换剩余 ${qty} 份需要 ${need} 积分` }
      }
      return null
    }
    if (product.zone === 'points') {
      const canPoints = makePayQuote(data.goldBalance, data.coupons, generalPoints, product, 'points').ok
      const canGold = makePayQuote(data.goldBalance, data.coupons, generalPoints, product, 'gold').ok
      const canCoupon = makePayQuote(data.goldBalance, data.coupons, generalPoints, product, 'coupon').ok
      if (!canPoints && !canGold && !canCoupon) return ended
      return null
    }
    return ended
  }

  const redeem = (productId: string, payWith: PayMethod = 'points', couponProductId?: string) => {
    const product = PRODUCTS.find((item) => item.id === productId)
    if (!product) return null
    if (product.ended || product.benefitStatus === 'ended' || product.benefitStatus === 'locked') return null

    if (product.zone === 'benefit') {
      if (unavailable(product)) return null
      const qty = data.quotas[product.id] ?? 0
      const pointsCost = qty * product.cost
      const now = new Date()
      const packRedeem = isGiftPackBenefit(product.id)
      const received = packRedeem ? 0 : round2(pointsCost * (1 - data.userFeeRate))
      const wallet = creditWallet(data, product, received)
      const order: Order = {
        id: `ORD${now.getTime().toString().slice(-10)}`,
        productId: product.id,
        productName: qty > 1 ? `${product.name}×${qty}` : product.name,
        cost: pointsCost,
        time: formatTime(now),
        expireDate: addDays(product.validityDays, now),
        status: 'completed',
        payWith: 'points',
        payLabel: '积分',
        pointsPaid: pointsCost,
        received,
      }
      const giftPacks = packRedeem
        ? [
            {
              id: `GP${now.getTime().toString().slice(-10)}`,
              productId: product.id,
              name: product.name,
              items: giftPackItemsForRedeem(),
              orderId: order.id,
            },
            ...data.giftPacks,
          ]
        : data.giftPacks
      persist({
        ...data,
        ...wallet,
        giftPacks,
        points: data.points - pointsCost,
        quotas: { ...data.quotas, [product.id]: 0 },
        orders: [order, ...data.orders],
        ledger: [
          {
            id: `L${now.getTime()}`,
            type: 'redeem',
            title: qty > 1 ? `兑换${product.name}×${qty}` : `兑换${product.name}`,
            amount: -pointsCost,
            time: order.time,
          },
          ...data.ledger,
        ],
      })
      setScreen(benefitRedeemScreen(product.id))
      return order
    }

    const quote = makePayQuote(data.goldBalance, data.coupons, generalPoints, product, payWith, couponProductId)
    if (!quote.ok) return null
    const now = new Date()
    const order: Order = {
      id: `ORD${now.getTime().toString().slice(-10)}`,
      productId: product.id,
      productName: product.name,
      cost: product.cost,
      time: formatTime(now),
      expireDate: addDays(product.validityDays, now),
      status: 'completed',
      payWith: quote.method,
      payLabel: quote.label,
      goldPaid: quote.goldPaid,
      couponPaid: quote.couponPaid,
      pointsPaid: quote.pointsPaid,
    }
    const ledgerTitle =
      quote.method === 'gold'
        ? `通用币兑换${product.name}`
        : quote.method === 'coupon'
          ? `${quote.label}兑换${product.name}`
          : `兑换${product.name}`
    persist({
      ...data,
      points: data.points - quote.pointsPaid,
      goldBalance: round2(data.goldBalance - quote.goldPaid),
      coupons: quote.couponProductId
        ? debitCoupon(data.coupons, quote.couponProductId, quote.couponPaid)
        : data.coupons,
      orders: [order, ...data.orders],
      ledger: [
        {
          id: `L${now.getTime()}`,
          type: 'redeem',
          title: ledgerTitle,
          amount: -(quote.pointsPaid || quote.goldPaid || quote.couponPaid),
          time: order.time,
        },
        ...data.ledger,
      ],
    })
    setScreen({
      name: 'success',
      orderId: order.id,
      from: screen.name === 'detail' ? screen.from : undefined,
    })
    return order
  }

  const reset = () => {
    persist(openMall(emptyState()))
    setScreen({ name: 'mall' })
  }

  const value = useMemo<Store>(
    () => ({
      ...data,
      screen,
      homeLayout,
      pendingAmount,
      pendingCount,
      generalPoints,
      go,
      setHomeLayout,
      claimPending,
      redeem,
      reset,
      productById: (id: string) => PRODUCTS.find((item) => item.id === id),
      remainingQuota: (productId: string) => data.quotas[productId] ?? 0,
      unavailable,
      quotePay: (product, payWith, couponProductId) =>
        makePayQuote(data.goldBalance, data.coupons, generalPoints, product, payWith, couponProductId),
      couponTotal: sumCoupons(data.coupons),
    }),
    [data, screen, homeLayout, pendingAmount, pendingCount, generalPoints],
  )

  return createElement(StoreContext.Provider, { value }, children)
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store missing')
  return store
}

export function peekConsumer() {
  return loadState()
}

export function writeConsumer(next: Persisted) {
  sessionStorage.setItem(CONSUMER_KEY, JSON.stringify(next))
  window.dispatchEvent(new Event('points-mall-sync'))
}

export function adjustConsumerPoints(delta: number, title: string) {
  const data = loadState()
  const nextPoints = Math.max(0, round2(data.points + delta))
  const actual = round2(nextPoints - data.points)
  if (actual === 0) return nextPoints
  writeConsumer({
    ...data,
    points: nextPoints,
    ledger: [
      { id: `L${Date.now()}`, type: actual > 0 ? 'claim' : 'redeem', title, amount: actual, time: formatTime() },
      ...data.ledger,
    ],
  })
  return nextPoints
}

export function creditIssuedRows(
  rows: {
    id: string
    points: number
    kind: 'general' | 'dedicated'
    title?: string
    productId?: string
    productName?: string
    userFeeRate?: number
    expireDate?: string
  }[],
) {
  if (rows.length === 0) return
  const data = loadState()
  const quotas = { ...data.quotas }
  let points = data.points
  let userFeeRate = data.userFeeRate
  const extraGrants: Grant[] = []
  const extraLedger: LedgerEntry[] = []
  const now = formatTime()
  for (const row of rows) {
    const title = row.title ?? (row.kind === 'general' ? '通用积分发放' : `${row.productName ?? '专用券'}发放`)
    extraGrants.push({
      id: `mg-${row.id}`,
      title,
      amount: row.points,
      claimed: true,
      kind: row.kind,
      productId: row.productId,
      userFeeRate: row.userFeeRate,
      expireDate: row.expireDate ?? pointsExpireDate(),
    })
    extraLedger.push({
      id: `L${row.id}`,
      type: 'claim',
      title,
      amount: row.points,
      time: now,
    })
    points += row.points
    userFeeRate = Math.max(userFeeRate, row.userFeeRate ?? 0)
    if (row.kind === 'dedicated' && row.productId) {
      const product = catalogProduct(row.productId)
      const unit = product?.cost ?? 1
      quotas[row.productId] = (quotas[row.productId] ?? 0) + Math.max(0, Math.floor(row.points / unit))
    }
  }
  writeConsumer({
    ...data,
    points,
    quotas,
    userFeeRate,
    grants: [...extraGrants, ...data.grants],
    ledger: [...extraLedger, ...data.ledger],
    hasEverClaimed: true,
  })
}

function restoreCoupon(coupons: CouponHold[], order: Order) {
  const paid = order.couponPaid ?? 0
  if (paid <= 0) return coupons
  const found = coupons.find((item) => item.name === order.payLabel)
  if (found) {
    return coupons.map((item) =>
      item.name === order.payLabel ? { ...item, value: round2(item.value + paid) } : item,
    )
  }
  return [...coupons, { productId: 'alipay', name: order.payLabel ?? '抵扣券', value: paid }]
}

export function refundConsumerOrder(orderId: string) {
  const data = loadState()
  const order = data.orders.find((item) => item.id === orderId)
  if (!order || order.status === 'refunded') return false
  const product = catalogProduct(order.productId)
  if (product?.zone === 'benefit') return false
  const pointsBack = order.pointsPaid ?? (order.payWith === 'gold' || order.payWith === 'coupon' ? 0 : order.cost)
  const goldBack = order.goldPaid ?? 0
  const couponBack = order.couponPaid ?? 0
  const credit = pointsBack || goldBack || couponBack
  writeConsumer({
    ...data,
    points: round2(data.points + pointsBack),
    goldBalance: round2(data.goldBalance + goldBack),
    coupons: restoreCoupon(data.coupons, order),
    orders: data.orders.map((item) => (item.id === orderId ? { ...item, status: 'refunded' } : item)),
    ledger: [
      {
        id: `L${Date.now()}`,
        type: 'claim',
        title: `退款${order.productName}`,
        amount: credit,
        time: formatTime(),
      },
      ...data.ledger,
    ],
  })
  adjustStock(order.productId, 1)
  return true
}
