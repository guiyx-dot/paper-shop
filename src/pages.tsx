import { USER, PRODUCTS, PRODUCT_TONES, BENEFIT_CHANNELS, HOME_BENEFIT_PRODUCTS, CATEGORIES, benefitsInChannel, CORP_PAY_ID, GIFT_PACK_ID, DEMO_GIFT_PACK_ITEMS, LABOR_EXTRACT } from './data'
import { NavIcon, ProductIcon } from './icons'
import { NavBar, StatusBar } from './components'
import { FuduoHome } from './fuduo-home'
import { pointCost, useMallConfig } from './shop-catalog'
import { loadShopOrders } from './admin/shop-orders'
import { benefitSeedOrder } from './shop-pages'
import { GOLD_PRODUCT_ID, useStore } from './store'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { BenefitChannel, GiftPackItem, PayMethod, Product, RightsTab, Screen, ZoneFrom } from './types'

function money(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

function zonePayHint(generalPoints: number, goldBalance: number, couponTotal: number) {
  const parts = [`${generalPoints} 积分`]
  if (goldBalance > 0) parts.push(`通用币 ${money(goldBalance)}`)
  if (couponTotal > 0) parts.push(`券 ${money(couponTotal)}`)
  return `任选一种支付 · ${parts.join(' · ')}`
}

function PayMark({ id }: { id: 'points' | string }) {
  if (id === 'points') {
    return (
      <div className="icon-plate" style={{ background: 'linear-gradient(145deg, #FFB347, #FF8A00)' }}>
        <span className="icon-fallback">积</span>
      </div>
    )
  }
  return <ProductIcon id={id} />
}

function PayRadio({ on }: { on: boolean }) {
  return <span className={on ? 'pay-radio on' : 'pay-radio'} />
}

export function TabBar({ current, locked }: { current: 'mall' | 'mine'; locked?: boolean }) {
  const { go } = useStore()
  return (
    <div className="tab-bar">
      <button
        className={current === 'mall' ? 'tab active' : 'tab'}
        onClick={() => {
          if (!locked) go({ name: 'mall' })
        }}
      >
        <NavIcon name="mall" active={current === 'mall'} />
        首页
      </button>
      <button
        className={current === 'mine' ? 'tab active' : 'tab'}
        onClick={() => {
          if (!locked) go({ name: 'mine' })
        }}
      >
        <NavIcon name="mine" active={current === 'mine'} />
        我的
      </button>
    </div>
  )
}

function ReasonTag({ product }: { product: Product }) {
  const { unavailable } = useStore()
  const reason = unavailable(product)
  if (!reason) return <span className="link-redeem">立即兑换</span>
  return <span className="reason-text">{reason.label}</span>
}

const LOGO_PILE = [
  { id: 'starbucks', left: '34%', top: '14%', size: 58, z: 6, rotate: -9 },
  { id: 'alipay', left: '18%', top: '6%', size: 50, z: 5, rotate: 12 },
  { id: 'wechat', left: '52%', top: '2%', size: 48, z: 4, rotate: -7 },
  { id: 'takeout', left: '6%', top: '34%', size: 46, z: 5, rotate: 14 },
  { id: 'jd', left: '58%', top: '30%', size: 54, z: 7, rotate: 8 },
  { id: 'gold', left: '40%', top: '46%', size: 42, z: 8, rotate: -5 },
  { id: 'ride', left: '72%', top: '10%', size: 42, z: 3, rotate: -16 },
  { id: 'movie', left: '68%', top: '50%', size: 40, z: 5, rotate: 7 },
  { id: 'video', left: '16%', top: '58%', size: 38, z: 4, rotate: -11 },
  { id: 'market', left: '2%', top: '6%', size: 34, z: 2, rotate: 18 },
  { id: 'hotel', left: '82%', top: '38%', size: 36, z: 2, rotate: -10 },
  { id: 'hotpot', left: '30%', top: '64%', size: 36, z: 3, rotate: 15 },
  { id: 'digital', left: '84%', top: '4%', size: 32, z: 1, rotate: 22 },
] as const

export function ClaimPage() {
  const { pendingAmount, pendingCount, claimPending, hasEverClaimed, go } = useStore()

  return (
    <div className="page claim-page">
      <StatusBar />
      <div className="claim-hero">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="claim-kicker">会员积分待领取</div>
        <div className="claim-amount">
          {pendingAmount}
          <span>分</span>
        </div>
        <div className="claim-sub">
          {pendingCount > 1 ? `共 ${pendingCount} 笔发放，领取后合并入账` : '领取后可前往积分商城兑换精选好礼'}
        </div>
      </div>
      <div className="claim-sheet">
        <div className="sheet-title">领取后可兑好物</div>
        <div className="logo-pile" aria-hidden="true">
          {LOGO_PILE.map((item) => (
            <div
              key={item.id}
              className="logo-chip"
              style={{
                left: item.left,
                top: item.top,
                width: item.size,
                height: item.size,
                zIndex: item.z,
                transform: `rotate(${item.rotate}deg)`,
              }}
            >
              <ProductIcon id={item.id} />
            </div>
          ))}
        </div>
        <p className="pile-caption">精选品牌好物，领完即可兑换</p>
        <button className="btn-primary" onClick={claimPending} disabled={pendingAmount <= 0}>
          {pendingAmount > 0 ? '立即领取' : '暂无待领取积分'}
        </button>
        {hasEverClaimed ? (
          <button className="btn-text" onClick={() => go({ name: 'mall' })}>
            返回商城
          </button>
        ) : (
          <p className="claim-note">领取后即可进入积分商城</p>
        )}
      </div>
    </div>
  )
}

function zoneProducts(category: (typeof CATEGORIES)[number]['id']) {
  return PRODUCTS.filter((item) => {
    if (category === 'more') return item.zone === 'benefit'
    if (item.zone !== 'points') return false
    if (category !== 'all' && item.category !== category) return false
    return true
  })
}

function PointsZoneShelf({ variant }: { variant: 'page' | 'home' }) {
  const { go, generalPoints, goldBalance, couponTotal } = useStore()
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]['id']>('all')
  const list = zoneProducts(category)
  const cats = variant === 'page' ? CATEGORIES.filter((item) => item.id !== 'more') : CATEGORIES

  return (
    <>
      {variant === 'page' ? (
        <>
          <div className="fuduo-bar">本页嵌入福多多 H5，商品与履约由对方提供</div>
          <div className="mall-balance is-stack">
            <div className="mall-balance-row">
              <span>可用积分</span>
              <strong>{generalPoints}</strong>
            </div>
            <p className="mall-balance-expire">{zonePayHint(generalPoints, goldBalance, couponTotal)}</p>
          </div>
        </>
      ) : null}
      <div className="cat-row">
        {cats.map((item) => (
          <button key={item.id} className={category === item.id ? 'cat on' : 'cat'} onClick={() => setCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="product-grid is-zone">
        {list.map((item) => (
          <button
            key={item.id}
            className="product-card"
            onClick={() =>
              go({
                name: 'detail',
                productId: item.id,
                from: variant === 'page' ? 'points-zone' : undefined,
              })
            }
          >
            <ProductCardBody product={item} />
          </button>
        ))}
      </div>
    </>
  )
}

function MallMemberHero({ variant = 'points' }: { variant?: 'points' | 'withdraw' }) {
  const { points } = useStore()
  const withdraw = variant === 'withdraw'
  return (
    <div className="mall-home-hero">
      <StatusBar />
      <div className="mall-home-nav">{withdraw ? '连续劳务' : '积分兑换商城'}</div>
      <div className="mall-home-card">
        <div className="mall-home-member">
          <div>
            <h2>{withdraw ? '用户中心' : '支车宝会员中心'}</h2>
            <div className="member-user">
              <span className="member-avatar">{USER.name.slice(0, 1)}</span>
              <span>{USER.name}</span>
              <span className="member-info-pill">个人信息 ›</span>
            </div>
          </div>
          <div className="member-gem" aria-hidden="true" />
        </div>
        <div className="mall-home-points">
          <div className="mall-home-points-row">
            <span>{withdraw ? '可提现金额' : '当前会员积分'}</span>
            <strong>{withdraw ? LABOR_EXTRACT.available : points}</strong>
          </div>
          <p>{withdraw ? '自发放起 90 天有效' : '通用积分自发放起 90 天有效'}</p>
        </div>
      </div>
    </div>
  )
}

export function MallPage() {
  const { homeLayout } = useStore()
  return <FuduoHome allowH5={homeLayout === 'zones'} />
}

function yuan3(n: number) {
  return n.toFixed(3)
}

export function LaborExtractPage() {
  const [picked, setPicked] = useState<string | null>(null)
  const record = LABOR_EXTRACT.records.find((item) => item.id === picked)

  return (
    <div className="page labor-page">
      <MallMemberHero variant="withdraw" />
      <section className="extract-block">
        <h3>提取到收款账户</h3>
        <div className="extract-account">
          <div className="extract-account-left">
            <span className="extract-alipay">
              <ProductIcon id="alipay" />
            </span>
            <span>{LABOR_EXTRACT.accountMask}</span>
          </div>
          <span className="extract-switch">切换收款账号 ›</span>
        </div>
      </section>
      <h3 className="extract-list-head">请选择要提取的充值记录</h3>
      <p className="extract-tip">{LABOR_EXTRACT.tip}</p>
      {LABOR_EXTRACT.records.map((item) => (
        <div key={item.id} className="extract-card">
          <div className="extract-card-top">
            <div>
              <div className="extract-amount">¥{yuan3(item.amount)}</div>
              <div className="extract-name">{item.name}</div>
            </div>
            <button type="button" className="extract-now" onClick={() => setPicked(item.id)}>
              立即提取
            </button>
          </div>
          <div className="extract-meta">
            <div>预计到账金额 {yuan3(item.expected)}</div>
            <div>商家设定服务费率 {yuan3(item.feeRate)}%</div>
            <div>{LABOR_EXTRACT.feeNote}</div>
          </div>
        </div>
      ))}
      {record ? (
        <div className="modal-mask" onClick={() => setPicked(null)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <h3>确认提取</h3>
            <p className="modal-name">{record.name}</p>
            <div className="modal-amount">
              <span className="modal-pay-label">预计到账</span>
              <em>{yuan3(record.expected)}</em> 元
            </div>
            <p className="modal-sub">
              提取 {yuan3(record.amount)} 元，服务费率 {yuan3(record.feeRate)}%
            </p>
            <button className="btn-primary" type="button" onClick={() => setPicked(null)}>
              确认提取
            </button>
            <button className="btn-text" type="button" onClick={() => setPicked(null)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function PointsZonePage() {
  const { go } = useStore()

  return (
    <div className="page fuduo-page">
      <StatusBar />
      <NavBar title="积分专区" onBack={() => go({ name: 'mall' })} />
      <PointsZoneShelf variant="page" />
    </div>
  )
}

export function BenefitZonePage() {
  const { go } = useStore()

  return (
    <div className="page mall-page">
      <StatusBar />
      <NavBar title="积分权益专区" onBack={() => go({ name: 'mall' })} />
      <div className="product-grid">
        {HOME_BENEFIT_PRODUCTS.map((item) => (
          <button
            key={item.id}
            className="product-card"
            onClick={() => go({ name: 'detail', productId: item.id, from: 'benefit-zone' })}
          >
            <ProductCardBody product={item} />
          </button>
        ))}
      </div>
    </div>
  )
}

export function BenefitChannelPage({ channel }: { channel: BenefitChannel }) {
  const { go } = useStore()
  const meta = BENEFIT_CHANNELS.find((item) => item.id === channel)
  const list = benefitsInChannel(channel)

  return (
    <div className="page mall-page">
      <StatusBar />
      <NavBar title={meta?.name ?? '权益专区'} onBack={() => go({ name: 'mall' })} />
      <p className="channel-lead">{meta?.sub}</p>
      <div className="product-grid">
        {list.map((item) => (
          <button
            key={item.id}
            className="product-card"
            onClick={() => go({ name: 'detail', productId: item.id, channel })}
          >
            <ProductCardBody product={item} />
          </button>
        ))}
      </div>
    </div>
  )
}

function isGiftPack(id?: string) {
  return id === GIFT_PACK_ID
}

function openBenefitAsset(go: (screen: Screen) => void, productId: string, fromOrderId?: string, from?: ZoneFrom) {
  if (productId === CORP_PAY_ID) go({ name: 'corp-pay', fromOrderId })
  else if (productId === GOLD_PRODUCT_ID) go({ name: 'gold-withdraw', fromOrderId, from })
  else if (isGiftPack(productId)) go({ name: 'my-benefits', fromOrderId, tab: 'packs' })
  else go({ name: 'my-benefits', fromOrderId, tab: 'cards' })
}

function benefitCtaLabel(productId: string) {
  if (productId === CORP_PAY_ID) return '点击跳转'
  if (isGiftPack(productId)) return '查看权益'
  return '去使用'
}

function PackPerkList({ items }: { items: GiftPackItem[] }) {
  return (
    <div className="pack-perk-list">
      {items.map((item) => (
        <div key={item.id} className="pack-perk">
          <div className="pack-perk-brand">{item.brandName}</div>
          <div className="pack-perk-split" />
          <div className="pack-perk-copy">
            <b>{item.name}</b>
            <span>{item.sub}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function WxChrome({
  title,
  onBack,
  children,
  className,
}: {
  title: string
  onBack: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`page wx-page${className ? ` ${className}` : ''}`}>
      <StatusBar />
      <div className="wx-nav">
        <button type="button" className="wx-back" onClick={onBack} aria-label="返回">
          ‹
        </button>
        <h1>{title}</h1>
        <div className="wx-capsule" aria-hidden="true">
          <span>☆</span>
          <i />
          <span>⋯</span>
          <i />
          <span>○</span>
        </div>
      </div>
      {children}
    </div>
  )
}

function ProductCardBody({ product }: { product: Product }) {
  const { unavailable, remainingQuota } = useStore()
  const reason = unavailable(product)
  const tone = PRODUCT_TONES[product.id] ?? ['#FFB347', '#FF8A00']
  const left = product.zone === 'benefit' ? remainingQuota(product.id) : 0
  return (
    <div
      className={`card-inner card-poster${reason ? ' is-disabled' : ''}`}
      style={{ '--c1': tone[0], '--c2': tone[1] } as CSSProperties}
    >
      <ProductIcon id={product.id} />
      <div className="card-meta">
        <div className="card-name">{product.name}</div>
        <div className="card-price">
          <em>{product.zone === 'benefit' && left > 0 ? left * product.cost : product.cost}</em> 积分
          {left > 0 && !reason ? <span className="card-quota">兑完 {left} 份</span> : null}
        </div>
        <ReasonTag product={product} />
      </div>
    </div>
  )
}

export function DetailPage({
  productId,
  channel,
  from,
}: {
  productId: string
  channel?: BenefitChannel
  from?: ZoneFrom
}) {
  const {
    go,
    points,
    generalPoints,
    productById,
    unavailable,
    redeem,
    remainingQuota,
    goldBalance,
    coupons,
    couponTotal,
    userFeeRate,
    quotePay,
    orders,
    homeLayout,
  } = useStore()
  const [confirm, setConfirm] = useState(false)
  const [payWith, setPayWith] = useState<PayMethod>('points')
  const [couponId, setCouponId] = useState<string | undefined>(undefined)
  const product = productById(productId)
  if (!product) return null
  const reason = unavailable(product)
  const quotaLeft = remainingQuota(product.id)
  const batchCost = product.zone === 'benefit' ? quotaLeft * product.cost : product.cost
  const received =
    product.zone === 'benefit' ? Math.round(batchCost * (1 - userFeeRate) * 100) / 100 : product.cost
  const pointsQuote = quotePay(product, 'points')
  const goldQuote = quotePay(product, 'gold')
  const couponQuote = quotePay(product, 'coupon', couponId)
  const quote = payWith === 'gold' ? goldQuote : payWith === 'coupon' ? couponQuote : pointsQuote
  const canAny = product.zone === 'benefit' ? !reason : pointsQuote.ok || goldQuote.ok || couponQuote.ok
  const afterPoints = (product.zone === 'points' ? generalPoints : points) - (product.zone === 'benefit' ? batchCost : quote.pointsPaid)
  const selectedCouponId = couponId ?? couponQuote.couponProductId
  const payUnit = payWith === 'gold' ? '通用币' : payWith === 'coupon' ? couponQuote.label : '积分'
  const latestBenefitOrder = orders.find((item) => item.productId === product.id)
  const benefitFinished = product.zone === 'benefit' && quotaLeft <= 0 && Boolean(latestBenefitOrder)
  const giftPack = isGiftPack(product.id)
  const backScreen =
    from === 'benefit-zone' && homeLayout === 'zones'
      ? { name: 'benefit-zone' as const }
      : from === 'points-zone' && homeLayout === 'zones'
        ? { name: 'points-zone' as const }
        : channel
          ? { name: 'benefit-channel' as const, channel }
          : { name: 'mall' as const }

  return (
    <div className="page detail-page">
      <StatusBar />
      <NavBar title="商品详情" onBack={() => go(backScreen)} />
      <div className="detail-scroll">
      <div className="hero-block">
        <ProductIcon id={product.id} />
        <h2>{product.name}</h2>
        <p>{product.subtitle}</p>
      </div>
      <div className="info-card">
        <Row label="所需积分" value={`${batchCost} 积分`} accent />
        {product.zone === 'points' ? (
          <Row label="本专区可用积分" value={`${generalPoints} 积分`} />
        ) : (
          <Row label="当前会员积分" value={`${points} 积分`} />
        )}
        {product.zone === 'points' ? <Row label="通用币余额" value={`${money(goldBalance)}`} /> : null}
        {product.zone === 'points' ? (
          <Row
            label="抵扣券"
            value={couponTotal > 0 ? coupons.map((item) => `${item.name} ${money(item.value)}`).join(' / ') : '0'}
          />
        ) : null}
        {product.zone === 'benefit' && quotaLeft > 0 ? (
          <Row label="可兑数量" value={`剩余 ${quotaLeft} 份`} />
        ) : null}
        {product.zone === 'benefit' && userFeeRate > 0 ? (
          <Row label="用户承担后到账" value={`${received} 元${product.name}`} />
        ) : null}
        {product.zone === 'benefit' ? (
          <Row
            label="兑后用途"
            value={
              giftPack
                ? '权益放入「我的礼包」，可查看礼包内容'
                : product.id === 'gold'
                  ? '入通用币余额，可兑积分专区'
                  : product.id === CORP_PAY_ID
                    ? '跳转因公付（企业权益）使用'
                    : '入抵扣券，可兑积分专区'
            }
          />
        ) : null}
        {product.zone === 'points' ? (
          <Row
            label="本次支付"
            value={
              payWith === 'gold'
                ? `通用币 ${money(product.cost)}（余额 ${money(goldBalance)}）`
                : payWith === 'coupon'
                  ? `${couponQuote.label} ${money(product.cost)}（持有 ${money(coupons.find((item) => item.productId === (couponId ?? couponQuote.couponProductId))?.value ?? couponTotal)}）`
                  : `${product.cost} 积分`
            }
          />
        ) : canAny ? (
          <Row label="本次支付" value={`${batchCost} 积分`} />
        ) : null}
        {product.zone !== 'points' && canAny ? (
          <Row label="兑后剩余积分" value={`${afterPoints} 积分`} />
        ) : null}
        {product.zone === 'points' && payWith === 'points' && pointsQuote.ok ? (
          <Row label="兑后剩余积分" value={`${generalPoints - product.cost} 积分`} />
        ) : null}
        <Row label="有效期" value={`兑换后 ${product.validityDays} 天`} />
        <Row label="库存" value={product.stockLabel} />
      </div>
      {giftPack ? (
        <div className="desc-card pack-preview">
          <h3>本次礼包内容</h3>
          <PackPerkList items={DEMO_GIFT_PACK_ITEMS} />
        </div>
      ) : null}
      <div className="desc-card">
        <h3>权益说明</h3>
        <p>{product.description}</p>
        <p className="desc-note">
          {reason
            ? reason.hint
            : product.zone === 'benefit'
              ? giftPack
                ? `${product.usage} 兑成后点「查看权益」进入我的礼包。`
                : product.id === CORP_PAY_ID
                  ? `${product.usage} 兑成后点击跳转至因公付（企业权益）。`
                  : `${product.usage} 兑成${product.id === 'gold' ? '通用币余额' : '抵扣券'}后，可在积分专区选择对应方式支付。`
              : '支付时竖向选择积分、通用币或抵扣券，一次只用一种。余额不够请先兑权益专区，或改用其他方式。'}
        </p>
      </div>
      </div>
      <div className="bottom-cta">
        {benefitFinished ? (
          <button className="btn-primary" type="button" onClick={() => openBenefitAsset(go, product.id, undefined, from)}>
            {benefitCtaLabel(product.id)}
          </button>
        ) : !canAny ? (
          <button className="btn-primary is-disabled" disabled>
            {reason?.label ?? '兑换结束'}
          </button>
        ) : (
          <button
            className="btn-primary"
            onClick={() => {
              if (product.zone === 'points' && !pointsQuote.ok) {
                if (goldQuote.ok) setPayWith('gold')
                else if (couponQuote.ok) setPayWith('coupon')
              }
              setConfirm(true)
            }}
          >
            {product.zone === 'benefit' && quotaLeft > 1 ? `兑换全部 ${quotaLeft} 份` : '立即兑换'}
          </button>
        )}
      </div>
      {confirm ? (
        <div className="modal-mask" onClick={() => setConfirm(false)}>
          <div className={`modal${product.zone === 'points' ? ' modal-pay' : ''}`} onClick={(event) => event.stopPropagation()}>
            <h3>确认兑换</h3>
            <p className="modal-name">{product.name}</p>
            <div className="modal-amount">
              <span className="modal-pay-label">需支付</span>
              <em>{money(batchCost)}</em> {product.zone === 'points' ? payUnit : '积分'}
            </div>
            {product.zone === 'points' ? (
              <div className="pay-list">
                <button
                  type="button"
                  className={`pay-row${payWith === 'points' ? ' on' : ''}${pointsQuote.ok ? '' : ' is-short'}`}
                  onClick={() => setPayWith('points')}
                >
                  <PayMark id="points" />
                  <span className="pay-row-body">
                    <span className="pay-row-title">积分</span>
                    <span className="pay-row-sub">
                      {pointsQuote.ok ? `可用 ${generalPoints} 积分` : `可用 ${generalPoints} 积分，不足 ${product.cost}`}
                    </span>
                  </span>
                  <PayRadio on={payWith === 'points'} />
                </button>
                <button
                  type="button"
                  className={`pay-row${payWith === 'gold' ? ' on' : ''}${goldQuote.ok ? '' : ' is-short'}`}
                  onClick={() => setPayWith('gold')}
                >
                  <PayMark id="gold" />
                  <span className="pay-row-body">
                    <span className="pay-row-title">通用币</span>
                    <span className="pay-row-sub">
                      {goldQuote.ok ? `余额 ${money(goldBalance)}` : `余额 ${money(goldBalance)}，不足 ${money(product.cost)}`}
                    </span>
                  </span>
                  <PayRadio on={payWith === 'gold'} />
                </button>
                {coupons.length > 0 ? (
                  coupons.map((item) => {
                    const selected = payWith === 'coupon' && selectedCouponId === item.productId
                    const enough = item.value >= product.cost
                    return (
                      <button
                        key={item.productId}
                        type="button"
                        className={`pay-row${selected ? ' on' : ''}${enough ? '' : ' is-short'}`}
                        onClick={() => {
                          setPayWith('coupon')
                          setCouponId(item.productId)
                        }}
                      >
                        <PayMark id={item.productId} />
                        <span className="pay-row-body">
                          <span className="pay-row-title">{item.name}</span>
                          <span className="pay-row-sub">
                            {enough ? `余额 ${money(item.value)}` : `余额 ${money(item.value)}，不足 ${money(product.cost)}`}
                          </span>
                        </span>
                        <PayRadio on={selected} />
                      </button>
                    )
                  })
                ) : (
                  <button
                    type="button"
                    className={`pay-row${payWith === 'coupon' ? ' on' : ''} is-short`}
                    onClick={() => setPayWith('coupon')}
                  >
                    <PayMark id="alipay" />
                    <span className="pay-row-body">
                      <span className="pay-row-title">抵扣券</span>
                      <span className="pay-row-sub">暂无可用券，请先兑权益专区</span>
                    </span>
                    <PayRadio on={payWith === 'coupon'} />
                  </button>
                )}
              </div>
            ) : null}
            <button
              className="btn-primary"
              disabled={product.zone === 'points' ? !quote.ok : Boolean(reason)}
              onClick={() => {
                setConfirm(false)
                redeem(product.id, product.zone === 'points' ? payWith : 'points', couponId)
              }}
            >
              {product.zone === 'points' && !quote.ok ? '余额不足' : '确认兑换'}
            </button>
            <button className="btn-text" onClick={() => setConfirm(false)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Row({
  label,
  value,
  accent,
  success,
}: {
  label: string
  value: string
  accent?: boolean
  success?: boolean
}) {
  return (
    <div className="info-row">
      <span>{label}</span>
      <strong className={accent ? 'accent' : success ? 'plus' : ''}>{value}</strong>
    </div>
  )
}

function zoneReturnLabel(from?: ZoneFrom, screenName?: string) {
  if (from === 'benefit-zone' || screenName === 'benefit-zone') return '返回积分权益专区'
  if (from === 'points-zone' || screenName === 'points-zone') return '返回积分专区'
  return '返回商城'
}

export function SuccessPage({
  orderId,
  from,
  returnTo,
}: {
  orderId: string
  from?: ZoneFrom
  returnTo?: 'shop-points' | 'points-records'
}) {
  const { go, orders, productById, homeLayout } = useStore()
  const order = orders.find((item) => item.id === orderId) ?? benefitSeedOrder(orderId)
  if (!order) return null
  const product = productById(order.productId)
  const listScreen =
    returnTo === 'shop-points'
      ? { name: 'shop-points' as const }
      : returnTo === 'points-records'
        ? { name: 'points-records' as const }
        : homeLayout === 'zones' && (from === 'points-zone' || product?.zone === 'points')
        ? { name: 'points-zone' as const }
        : homeLayout === 'zones' && (from === 'benefit-zone' || product?.zone === 'benefit')
          ? { name: 'benefit-zone' as const }
          : { name: 'mall' as const }

  return (
    <div className="page success-page">
      <StatusBar />
      <NavBar
        title="兑换详情"
        onBack={() => go(listScreen)}
        right={
          <button className="nav-text" onClick={() => go({ name: 'records' })}>
            记录
          </button>
        }
      />
      <div className="success-head">
        <div className="check">✓</div>
        <h2>兑换成功</h2>
        <p>
          {order.payWith === 'gold'
            ? `已用通用币 ${money(order.goldPaid ?? 0)}${(order.pointsPaid ?? 0) > 0 ? `，积分补 ${money(order.pointsPaid ?? 0)}` : ''}`
            : order.payWith === 'coupon'
              ? `已用${order.payLabel ?? '抵扣券'}抵扣 ${money(order.couponPaid ?? 0)}${(order.pointsPaid ?? 0) > 0 ? `，积分补 ${money(order.pointsPaid ?? 0)}` : ''}`
              : `${order.cost} 积分已扣除`}
        </p>
        {isGiftPack(order.productId) ? (
          <p>权益已放入「我的礼包」，可查看本次礼包内容</p>
        ) : order.received ? (
          <p>
            {order.productId === CORP_PAY_ID
              ? `到账 ${order.received} 元因公付额度，点击跳转即可使用`
              : `到账 ${order.received} 元${order.productId === 'gold' ? '通用币' : '抵扣券'}，可在积分专区支付`}
          </p>
        ) : null}
      </div>
      <div className="ticket">
        {product ? <ProductIcon id={product.id} /> : null}
        <div>
          <div className="ticket-name">{order.productName}</div>
          <div className="ticket-sub">有效期至 {order.expireDate}</div>
        </div>
      </div>
      <div className="info-card">
        <Row label="订单编号" value={order.id} />
        <Row label="兑换时间" value={order.time} />
        <Row
          label="支付方式"
          value={
            order.payWith === 'gold' ? '通用币余额' : order.payWith === 'coupon' ? `${order.payLabel ?? '抵扣券'}` : '积分'
          }
        />
        {(order.pointsPaid ?? order.cost) > 0 && order.payWith !== 'gold' && order.payWith !== 'coupon' ? (
          <Row label="消耗积分" value={`-${order.cost} 积分`} accent />
        ) : null}
        {(order.goldPaid ?? 0) > 0 ? <Row label="消耗通用币" value={`-${money(order.goldPaid ?? 0)}`} accent /> : null}
        {(order.couponPaid ?? 0) > 0 ? (
          <Row label={`消耗${order.payLabel ?? '抵扣券'}`} value={`-${money(order.couponPaid ?? 0)}`} accent />
        ) : null}
        {(order.pointsPaid ?? 0) > 0 && (order.payWith === 'gold' || order.payWith === 'coupon') ? (
          <Row label="积分补差" value={`-${money(order.pointsPaid ?? 0)} 积分`} accent />
        ) : null}
        {order.received ? <Row label="到账" value={`${order.received} 元`} success /> : null}
        <Row label="状态" value="已完成" success />
      </div>
      <div className="bottom-cta">
        {product?.zone === 'benefit' ? (
          <>
            <button
              className="btn-primary"
              type="button"
              onClick={() => openBenefitAsset(go, order.productId, order.id, from)}
            >
              {benefitCtaLabel(order.productId)}
            </button>
            <button className="btn-text" onClick={() => go(listScreen)}>
              {returnTo === 'shop-points' ? '返回会员积分' : returnTo === 'points-records' ? '返回兑换明细' : zoneReturnLabel(from, listScreen.name)}
            </button>
          </>
        ) : (
          <button className="btn-primary" onClick={() => go(listScreen)}>
            {zoneReturnLabel(from, listScreen.name)}
          </button>
        )}
      </div>
    </div>
  )
}

function WechatMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#07c160" />
      <path
        d="M9.2 8.2c-2.3.2-4 1.6-4 3.4 0 1 .6 1.9 1.5 2.6l-.4 1.3 1.5-.8c.5.2 1 .3 1.5.3.2 0 .4 0 .6-.1-.1-.3-.2-.7-.2-1 0-2 1.9-3.6 4.2-3.6.2 0 .3 0 .5.1-.4-1.3-2-2.3-4.2-2.2zm-1.3 2.1a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1zm2.6 0a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1z"
        fill="#fff"
      />
      <path
        d="M16.6 11.2c-2 0-3.6 1.4-3.6 3.1s1.6 3.1 3.6 3.1c.4 0 .8-.1 1.2-.2l1.2.6-.3-1.1c.8-.6 1.3-1.4 1.3-2.4 0-1.7-1.6-3.1-3.4-3.1zm-1.2 2.3a.4.4 0 1 1 0-.8.4.4 0 0 1 0 .8zm2.4 0a.4.4 0 1 1 0-.8.4.4 0 0 1 0 .8z"
        fill="#fff"
      />
    </svg>
  )
}

export function GoldWithdrawPage({ fromOrderId, from, returnTo }: { fromOrderId?: string; from?: ZoneFrom; returnTo?: 'mall' | 'shop-points' }) {
  const { go } = useStore()
  const [step, setStep] = useState<'list' | 'done'>('list')
  const backToDetail = () =>
    fromOrderId
      ? go({ name: 'success', orderId: fromOrderId })
      : returnTo === 'mall'
        ? go({ name: 'mall' })
        : returnTo === 'shop-points'
          ? go({ name: 'shop-points' })
          : go({ name: 'detail', productId: GOLD_PRODUCT_ID, from })

  if (step === 'done') {
    return (
      <WxChrome className="gold-withdraw-page" title="转出成功" onBack={() => setStep('list')}>
        <div className="gw-result">
          <div className="gw-check" aria-hidden="true">
            ✓
          </div>
          <p>
            已成功提交转出申请，请留意审核结果短信。审核通过后，请在24小时内通过【支车宝】微信服务号领取，逾期未领取将失效，需重新提交转出申请
          </p>
          <p>转出1000.00元，扣除手续费0元，将实际到账1000元</p>
          <button type="button" onClick={() => go({ name: 'gold-wallet' })}>
            返回通用币
          </button>
        </div>
      </WxChrome>
    )
  }

  return (
    <WxChrome className="gold-withdraw-page" title="提取" onBack={backToDetail}>
      <section className="gw-card">
        <h2>提取到收款账户</h2>
        <div className="gw-account">
          <div>
            <span className="gw-wx">
              <WechatMark />
            </span>
            <span>支车宝会员</span>
          </div>
          <span>切换收款账号 ›</span>
        </div>
        <div className="gw-avail">
          可用额度 <strong>1.00</strong>
        </div>
      </section>
      <section className="gw-card">
        <h2>请选择要提取的充值记录</h2>
        <p className="gw-tip">·如需转出至微信红包，请前往【支车宝】微信服务号操作。</p>
        <div className="gw-record">
          <div className="gw-record-top">
            <div>
              <b>¥1.00</b>
              <span>新车权益</span>
            </div>
            <div className="gw-record-side">
              <button type="button" onClick={() => setStep('done')}>
                立即提取
              </button>
            </div>
          </div>
          <p>预计到账金额 1.00</p>
        </div>
      </section>
    </WxChrome>
  )
}

const GOLD_LEDGER = [
  {
    title: '转出至微信',
    note: '*请点击进去领取红包',
    time: '2026-07-01 10:44:58',
    amount: -1000,
    remain: 0,
  },
  {
    title: '平台充值',
    note: '*支持转出方式：微信',
    time: '2026-11-16 15:50:39',
    amount: 1,
    remain: 3,
  },
  {
    title: '平台充值',
    note: '*支持转出方式：微信',
    time: '2026-11-16 15:22:49',
    amount: 1,
    remain: 2,
  },
  {
    title: '平台充值',
    note: '*支持转出方式：支付宝',
    time: '2026-10-16 09:14:49',
    amount: 1,
    remain: 1,
  },
  {
    title: '额度过期',
    note: '',
    time: '2026-08-20 00:00:03',
    amount: -1,
    remain: 0,
  },
]

function ledgerMoney(n: number) {
  const text = Math.abs(n).toFixed(2)
  return n > 0 ? `+${text}` : `-${text}`
}

export function GoldWalletPage({ fromOrderId, returnTo }: { fromOrderId?: string; returnTo?: 'shop-points' }) {
  const { go } = useStore()

  return (
    <div className="page gold-wallet-page">
      <div className="gold-hero">
        <StatusBar />
        <NavBar
          title="通用币"
          onBack={() =>
            fromOrderId
              ? go({ name: 'success', orderId: fromOrderId })
              : returnTo === 'shop-points'
                ? go({ name: 'shop-points' })
                : go({ name: 'mall' })
          }
          right={
            <div className="wx-capsule" aria-hidden="true">
              <span>☆</span>
              <i />
              <span>⋯</span>
              <i />
              <span>○</span>
            </div>
          }
        />
        <p className="gold-kicker">
          <i aria-hidden="true" />
          通用币 | 您的专属积分
        </p>
        <div className="gold-card">
          <div className="gold-card-top">
            <span>可用额度</span>
            <span className="gold-info" aria-hidden="true">
              i
            </span>
            <span className="gold-hint">提取说明</span>
          </div>
          <div className="gold-amount">3.00</div>
          <div className="gold-coin-art" aria-hidden="true">
            <i />
          </div>
        </div>
      </div>
      <button className="gold-transfer" type="button">
        <span className="gold-transfer-mark">¥</span>
        转出
      </button>
      <div className="gold-ledger-head">
        <h3>额度变动明细</h3>
        <span>全部 ›</span>
      </div>
      <div className="gold-ledger">
        {GOLD_LEDGER.map((item) => {
          const claim = item.title === '转出至微信'
          return (
            <div key={`${item.title}-${item.time}`} className={`gold-ledger-row${claim ? ' is-bar' : ''}`}>
              <div className="gold-ledger-main">
                <div>
                  <div className="ledger-title">{item.title}</div>
                  {item.note ? <div className="ledger-note">{item.note}</div> : null}
                  <div className="ledger-time">{item.time}</div>
                </div>
                <div className="ledger-side">
                  <strong className={item.amount > 0 ? 'plus' : 'minus'}>{ledgerMoney(item.amount)}</strong>
                  <span>剩余 {item.remain.toFixed(2)}</span>
                </div>
              </div>
              {claim ? (
                <button className="gold-claim-btn" type="button" onClick={() => go({ name: 'red-packets' })}>
                  领取到微信零钱
                </button>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const RED_PACKETS = [1, 2, 3, 4, 5]

export function RedPacketPage() {
  const { go } = useStore()
  const [opening, setOpening] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)

  if (opening != null) {
    return (
      <WxChrome className="rp-open-page" title="通用币红包" onBack={() => { setOpening(null); setRevealed(false) }}>
        <div className="rp-cover">
          <div className="rp-mark">福利平台</div>
          <p>支车宝恭喜发财</p>
          {revealed ? (
            <div className="rp-result">
              <div className="rp-mark">福利平台</div>
              <p>支车宝恭喜发财</p>
              <strong>
                200.00<em>元</em>
              </strong>
            </div>
          ) : (
            <button className="rp-kai" type="button" onClick={() => setRevealed(true)}>
              開
            </button>
          )}
        </div>
      </WxChrome>
    )
  }

  return (
    <WxChrome className="rp-list-page" title="红包领取" onBack={() => go({ name: 'gold-wallet' })}>
      <div className="rp-list">
        {RED_PACKETS.map((index) => (
          <div key={index} className="rp-row">
            <i className="rp-icon" aria-hidden="true" />
            <div>
              <em>待领取</em>
              <b>通用币红包 {index}/5</b>
              <span>¥200.00</span>
            </div>
            <button type="button" onClick={() => setOpening(index)}>
              领取
            </button>
          </div>
        ))}
      </div>
    </WxChrome>
  )
}

export function RightsPage({ fromOrderId, tab: initialTab }: { fromOrderId?: string; tab?: RightsTab }) {
  const { go, coupons, giftPacks } = useStore()
  const [tab, setTab] = useState<RightsTab>(initialTab ?? 'cards')
  const [filter, setFilter] = useState<'all' | 'unused' | 'charging' | 'used'>('unused')
  const unused = coupons.filter((item) => item.value > 0)
  const shown = filter === 'charging' || filter === 'used' ? [] : unused

  return (
    <WxChrome
      title="我的权益"
      className="rights-page"
      onBack={() => (fromOrderId ? go({ name: 'success', orderId: fromOrderId }) : go({ name: 'mall' }))}
    >
      <div className="rights-tabs">
        <button type="button" className={tab === 'cards' ? 'on' : ''} onClick={() => setTab('cards')}>
          我的卡券
        </button>
        <button type="button" className={tab === 'packs' ? 'on' : ''} onClick={() => setTab('packs')}>
          我的礼包
        </button>
      </div>
      {tab === 'cards' ? (
        <>
          <div className="rights-filters">
            {(
              [
                ['all', '全部'],
                ['unused', '未使用'],
                ['charging', '充值中'],
                ['used', '已使用'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
          <div className="rights-list">
            {shown.length === 0 ? (
              <p className="empty">{filter === 'charging' ? '暂无充值中的卡券' : filter === 'used' ? '暂无已使用卡券' : '暂无卡券'}</p>
            ) : (
              shown.map((item) => {
                const count = item.productId === 'alipay' ? Math.floor(item.value / 100) : 0
                const rest = item.productId === 'alipay' ? Math.round((item.value - count * 100) * 100) / 100 : 0
                const pieces =
                  count > 0
                    ? [
                        ...Array.from({ length: count }, (_, index) => ({
                          ...item,
                          value: 100,
                          key: `${item.productId}-${index}`,
                        })),
                        ...(rest > 0 ? [{ ...item, value: rest, key: `${item.productId}-rest` }] : []),
                      ]
                    : [{ ...item, key: item.productId }]
                return (
                  <div key={item.productId} className="rights-group">
                    <div className="rights-brand">
                      <ProductIcon id={item.productId} />
                      <span>{item.productId === 'wechat' ? '微信' : '支付宝'}</span>
                    </div>
                    {pieces.map((piece) => (
                      <div key={piece.key} className="rights-coupon">
                        <div className="rights-value">
                          <em>¥{money(piece.value)}</em>
                        </div>
                        <div className="rights-copy">
                          <div>{piece.name}</div>
                          <p>可在积分专区支付时全额抵扣</p>
                          <p>兑换后 90 天内有效</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })
            )}
          </div>
        </>
      ) : giftPacks.length === 0 ? (
        <p className="empty">暂无礼包</p>
      ) : (
        <div className="rights-packs">
          {giftPacks.map((pack) => (
            <button
              key={pack.id}
              className="gift-card"
              type="button"
              onClick={() => go({ name: 'gift-pack', packId: pack.id, fromOrderId })}
            >
              <div className="gift-top">
                <span className="gift-badge">已领取</span>
                <span className="gift-go">查看礼包 ›</span>
              </div>
              <h3>{pack.name}</h3>
              <p className="gift-meta">含 {pack.items.length} 项权益</p>
            </button>
          ))}
        </div>
      )}
    </WxChrome>
  )
}

export function GiftPackPage({ packId, fromOrderId }: { packId?: string; fromOrderId?: string }) {
  const { go, giftPacks } = useStore()
  const pack = giftPacks.find((item) => item.id === packId) ?? giftPacks[0]
  if (!pack) return null

  return (
    <WxChrome
      title="礼包详情"
      className="gift-pack-page"
      onBack={() => go({ name: 'my-benefits', fromOrderId, tab: 'packs' })}
    >
      <div className="pack-hero">
        <span className="gift-badge">已领取</span>
        <h3>{pack.name}</h3>
        <p>全部权益已放入此礼包</p>
      </div>
      <PackPerkList items={pack.items} />
    </WxChrome>
  )
}

export function CorpPayPage({ fromOrderId }: { fromOrderId?: string }) {
  const { go } = useStore()

  return (
    <div className="page corp-pay-page">
      <StatusBar />
      <div className="corp-pay-nav">
        <button
          type="button"
          className="corp-pay-back"
          onClick={() => (fromOrderId ? go({ name: 'success', orderId: fromOrderId }) : go({ name: 'mall' }))}
          aria-label="返回"
        >
          ‹
        </button>
        <h1>因公付（企业权益）</h1>
        <div className="corp-pay-tools" aria-hidden="true">
          <span>☆</span>
          <span>⋯</span>
          <span>○</span>
        </div>
      </div>
      <div className="corp-pay-list">
        <div className="corp-pay-card is-maili">
          <div className="corp-pay-brand">
            <span className="corp-pay-logo">支</span>
            <strong>麦粒</strong>
          </div>
          <div className="corp-pay-row">
            <div>
              <span>可用额度（元）</span>
              <b>0.00</b>
            </div>
            <button type="button">进入</button>
          </div>
        </div>
        <div className="corp-pay-card is-corp">
          <div className="corp-pay-brand">
            <span className="corp-pay-logo">支</span>
            <strong>
              因公付 <em>| 麦粒</em>
            </strong>
          </div>
          <div className="corp-pay-row">
            <div>
              <span>可用额度（元）</span>
              <b>0.00</b>
            </div>
            <button type="button">进入</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MineGlyph({ kind }: { kind: 'pay' | 'ship' | 'receive' | 'review' | 'refund' }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true as const }
  if (kind === 'pay') {
    return (
      <svg {...common}>
        <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    )
  }
  if (kind === 'ship') {
    return (
      <svg {...common}>
        <path d="M4 8h11v8H4zM15 11h3l2 2.5V16h-5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="7.5" cy="17.5" r="1.4" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="17" cy="17.5" r="1.4" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    )
  }
  if (kind === 'receive') {
    return (
      <svg {...common}>
        <path d="M4 8.5 12 4l8 4.5v9L12 20l-8-2.5v-9Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 12.2 20 8.5M12 12.2V20M12 12.2 4 8.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    )
  }
  if (kind === 'review') {
    return (
      <svg {...common}>
        <path d="M7 17.5 4.5 20V6.5A1.5 1.5 0 0 1 6 5h12a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5H7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M7 8V6.5A5 5 0 0 1 17 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17 16v1.5a5 5 0 0 1-9.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M6 8H3.5v4H6M18 16h2.5v-4H18" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function goodsTitle(name: string) {
  return name.replace(/^【[^】]*】/, '').trim()
}

export function MinePage() {
  const { points, go, pendingAmount, pendingCount, claimPending, reset, goldBalance, coupons } = useStore()
  const config = useMallConfig()
  const [orderTick, setOrderTick] = useState(0)

  useEffect(() => {
    const sync = () => setOrderTick((value) => value + 1)
    window.addEventListener('points-mall-sync', sync)
    return () => window.removeEventListener('points-mall-sync', sync)
  }, [])

  const orderCounts = useMemo(() => {
    const list = loadShopOrders()
    return {
      pay: 0,
      ship: list.filter((item) => item.status === 'pending').length,
      receive: list.filter((item) => item.status === 'shipped').length,
      review: list.filter((item) => item.status === 'completed').length,
      refund: list.filter((item) => item.status === 'refunding' || item.status === 'refunded').length,
    }
  }, [orderTick])

  const recommends = useMemo(() => {
    const wanted = ['oil', 'apple', 'lotion', 'crisp', 'scrub', 'wood']
    const onShelf = config.goods.filter((item) => item.onShelf)
    const picked = wanted.map((id) => onShelf.find((item) => item.id === id)).filter((item) => item != null)
    return picked.length >= 4 ? picked.slice(0, 6) : onShelf.slice(0, 6)
  }, [config.goods])

  const openOrders = () => go({ name: 'shop-points' })

  const orderEntries = [
    { id: 'pay', label: '待付款', count: orderCounts.pay },
    { id: 'ship', label: '待发货', count: orderCounts.ship },
    { id: 'receive', label: '待收货', count: orderCounts.receive },
    { id: 'review', label: '待评价', count: orderCounts.review },
    { id: 'refund', label: '退款/售后', count: orderCounts.refund },
  ] as const

  const redPacket = goldBalance > 0 ? money(goldBalance) : '18'
  const couponShown = coupons.length > 0 ? String(coupons.length) : '3'

  return (
    <div className="page mine-page">
      <div className="mine-hero">
        <StatusBar />
        <NavBar title="我的" />
        <div className="mine-user">
          <div className="avatar">{USER.name.slice(0, 1)}</div>
          <div>
            <div className="user-name">{USER.name}</div>
            <div className="user-phone">{USER.phone}</div>
          </div>
        </div>

        <section className="mine-card is-vip">
          <div className="mine-wallet">
            <button type="button" onClick={() => go({ name: 'shop-points' })}>
              <strong>{points}</strong>
              <span>积分</span>
            </button>
            <button type="button">
              <strong>¥{redPacket}</strong>
              <span>红包</span>
            </button>
            <button type="button">
              <strong>{couponShown}张</strong>
              <span>优惠券</span>
            </button>
          </div>
          {pendingCount > 0 ? (
            <button className="mine-claim" type="button" onClick={claimPending}>
              还有 {pendingAmount} 积分待领取
              <span>去领取</span>
            </button>
          ) : null}
        </section>
      </div>

      <section className="mine-card">
        <div className="mine-card-head">
          <h3>我的订单</h3>
          <button type="button" onClick={openOrders}>
            全部 ›
          </button>
        </div>
        <div className="mine-orders">
          {orderEntries.map((item) => (
            <button key={item.id} type="button" onClick={openOrders}>
              <span className="mine-order-ico">
                <MineGlyph kind={item.id} />
                {item.count > 0 ? <i>{item.count}</i> : null}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <button className="mine-ad" type="button" onClick={() => go({ name: 'shop-shelf', shelf: 'video' })}>
        <em>广告</em>
        <div>
          <strong>视听会员 5折起</strong>
          <span>爱奇艺、腾讯视频年卡</span>
        </div>
      </button>

      <section className="mine-rec">
        <div className="mine-card-head">
          <h3>商品推荐</h3>
        </div>
        <div className="mine-grid">
          {recommends.map((item) => (
            <button key={item.id} type="button" onClick={() => go({ name: 'shop-detail', productId: item.id, from: 'mall' })}>
              <span className="mine-cover" style={{ background: item.tone }}>
                {item.image ? <img src={item.image} alt="" /> : goodsTitle(item.name).slice(0, 1)}
              </span>
              <span className="mine-gname">{goodsTitle(item.name)}</span>
              <b>{pointCost(item.price)} 积分</b>
            </button>
          ))}
        </div>
      </section>

      <button className="reset-demo" onClick={reset}>
        重置演示数据
      </button>
    </div>
  )
}

export function RecordsPage() {
  const { go, orders } = useStore()
  return (
    <div className="page records-page">
      <StatusBar />
      <NavBar title="兑换记录" onBack={() => go({ name: 'mine' })} />
      <div className="ledger">
        {orders.length === 0 ? <div className="empty">暂无兑换记录</div> : null}
        {orders.map((item) => (
          <button key={item.id} className="ledger-row as-btn" onClick={() => go({ name: 'success', orderId: item.id })}>
            <div>
              <div className="ledger-title">{item.productName}</div>
              <div className="ledger-time">
                {item.time} · {item.id}
                {item.payWith === 'gold'
                  ? ' · 通用币'
                  : item.payWith === 'coupon'
                    ? ` · ${item.payLabel ?? '券'}`
                    : ' · 积分'}
              </div>
            </div>
            <strong className="accent">-{item.cost}</strong>
          </button>
        ))}
      </div>
    </div>
  )
}

