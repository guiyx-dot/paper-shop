import { useEffect, useState } from 'react'
import { NavBar, StatusBar } from './components'
import { catalogProduct } from './catalog'
import { HOME_BENEFIT_PRODUCTS, PRODUCT_TONES } from './data'
import { ProductIcon } from './icons'
import { appendShopOrder, listShopRedeems, orderTimeValue } from './admin/shop-orders'
import { loadRedeems } from './admin/redemptions'
import { pointCost, useMallConfig, type ShopGood } from './shop-catalog'
import { GOLD_PRODUCT_ID, isGiftPackBenefit, peekConsumer, useStore } from './store'
import type { CSSProperties } from 'react'
import type { Order, Product, Screen } from './types'

function coverText(name: string) {
  return name.replace(/【[^】]*】/g, '').trim().slice(0, 2)
}

function GoodsGrid({ goods, from }: { goods: ShopGood[]; from: string }) {
  const { go } = useStore()
  if (goods.length === 0) return <p className="shop-empty">这个货架暂时没有在售商品</p>
  return (
    <div className="fd-grid">
      {goods.map((item) => (
        <button
          key={item.id}
          className="fd-card"
          type="button"
          onClick={() => go({ name: 'shop-detail', productId: item.id, from })}
        >
          <div className="fd-cover" style={{ background: item.tone }}>
            {item.image ? <img src={item.image} alt="" /> : coverText(item.name)}
          </div>
          <h4>{item.name}</h4>
          <div className="fd-pills">
            {item.tags.map((tag) => (
              <i key={tag}>{tag}</i>
            ))}
          </div>
          <div className="fd-price">
            {item.price}点{item.origin ? <s>{item.origin}点</s> : null}
          </div>
        </button>
      ))}
    </div>
  )
}

export function ShopShelfPage({ shelfId }: { shelfId: string }) {
  const { go } = useStore()
  const config = useMallConfig()
  const shelf = config.shelves.find((item) => item.id === shelfId)

  return (
    <div className="page shop-page">
      <StatusBar />
      <NavBar title={shelf?.title ?? '商城'} onBack={() => go({ name: 'mall' })} />
      {!shelf ? <p className="shop-empty">没有这个货架</p> : null}
      {shelf ? <p className="shop-lead">{shelf.blurb}</p> : null}
      {shelf
        ? config.slots
            .filter((item) => item.positionId === shelf.id && item.enabled && item.image)
            .slice(0, 1)
            .map((item) => <img key={item.id} className="shop-banner" src={item.image} alt="" />)
        : null}
      {shelf?.kind === 'channels' ? (
        <div className="shop-list">
          {config.shelves
            .filter((item) => item.group === '频道' && item.id !== 'more')
            .map((item) => (
              <button key={item.id} className="shop-row" type="button" onClick={() => go({ name: 'shop-shelf', shelf: item.id })}>
                <div>
                  <h4>{item.title}</h4>
                  <p>{item.blurb}</p>
                </div>
                <span>进入</span>
              </button>
            ))}
        </div>
      ) : null}
      {shelf?.kind === 'goods' ? (
        <GoodsGrid
          from={shelf.id}
          goods={shelf.goodIds
            .map((id) => config.goods.find((item) => item.id === id))
            .filter((item): item is ShopGood => Boolean(item && item.onShelf))}
        />
      ) : null}
    </div>
  )
}

export function ShopDetailPage({ productId, from }: { productId: string; from?: string }) {
  const { go } = useStore()
  const config = useMallConfig()
  const product = config.goods.find((item) => item.id === productId)
  const [ask, setAsk] = useState(false)
  const [done, setDone] = useState(false)
  const [citiesOpen, setCitiesOpen] = useState(false)
  const back = () => {
    if (from && from !== 'mall') go({ name: 'shop-shelf', shelf: from })
    else go({ name: 'mall' })
  }

  if (!product) {
    return (
      <div className="page shop-page">
        <StatusBar />
        <NavBar title="商品详情" onBack={back} />
        <p className="shop-empty">没有这个商品</p>
      </div>
    )
  }

  const cost = pointCost(product.price)
  const categoryName = config.categories.find((item) => item.id === product.categoryId)?.name ?? ''

  const confirm = () => {
    appendShopOrder(product, categoryName)
    setAsk(false)
    setDone(true)
  }

  return (
    <div className="page shop-page">
      <StatusBar />
      <NavBar title="商品详情" onBack={back} />
      <div className="shop-detail">
        <div className="shop-hero" style={{ background: product.tone }}>
          {product.image ? <img src={product.image} alt="" /> : coverText(product.name)}
        </div>
        <h2>{product.name}</h2>
        {product.spec ? <p className="shop-spec">{product.spec}</p> : null}
        <div className="fd-price">
          {product.price}点{product.origin ? <s>{product.origin}点</s> : null}
        </div>
        {product.drop ? <p className="fd-drop">{product.drop}</p> : null}
        {product.detail ? <p className="shop-lead">{product.detail}</p> : null}
        <div className="fd-pills">
          {product.tags.map((tag) => (
            <i key={tag}>{tag}</i>
          ))}
        </div>
        {product.stock != null || product.shipCities?.length ? (
          <dl className="shop-facts">
            {product.stock != null ? (
              <div>
                <dt>库存</dt>
                <dd>{product.stock}</dd>
              </div>
            ) : null}
            {product.shipCities?.length ? (
              <div>
                <dt>包邮城市</dt>
                <dd>
                  <p className={citiesOpen ? 'shop-cities' : 'shop-cities is-fold'}>{product.shipCities.join('、')}</p>
                  <button className="shop-more" type="button" onClick={() => setCitiesOpen((open) => !open)}>
                    {citiesOpen ? '收起' : `共${product.shipCities.length}个城市，展开`}
                  </button>
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        <p className="shop-lead">使用会员积分兑换。提交后可在数字中台的商品订单里查看。</p>
        {product.detailImages?.length ? (
          <section className="shop-story">
            <h3>商品详情</h3>
            {product.detailImages.map((src) => (
              <img key={src} src={src} alt="" />
            ))}
          </section>
        ) : null}
      </div>
      <div className="shop-buybar">
        <button className="shop-buy" type="button" onClick={() => setAsk(true)} disabled={!product.onShelf || done}>
          {done ? '已兑换' : product.onShelf ? '立即兑换' : '已下架'}
        </button>
      </div>
      {ask ? (
        <div className="shop-mask" onClick={() => setAsk(false)}>
          <div className="shop-sheet" onClick={(event) => event.stopPropagation()}>
            <h3>确认兑换</h3>
            <p>
              使用 {cost} 积分兑换「{product.name}」。
            </p>
            <div className="shop-sheet-actions">
              <button type="button" onClick={() => setAsk(false)}>
                取消
              </button>
              <button className="shop-buy" type="button" onClick={confirm}>
                确认兑换
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

type PointsTab = 'zone' | 'mall'

type PointsRow = {
  id: string
  productName: string
  time: string
  cost: number
  status: string
}

function pointsTime(time: string) {
  const matched = time.match(/^(\d{1,2})月(\d{1,2})日\s+(\d{2}):(\d{2})$/)
  if (!matched) return time
  const year = new Date().getFullYear()
  const month = matched[1].padStart(2, '0')
  const day = matched[2].padStart(2, '0')
  return `${year}-${month}-${day} ${matched[3]}:${matched[4]}:00`
}

function shopStatus(status: string) {
  if (status === 'refunded') return '已退款'
  if (status === 'pending') return '待发货'
  if (status === 'shipped') return '已发货'
  if (status === 'refunding') return '退款中'
  return '已完成'
}

const BENEFIT_SEED_ORDERS: Order[] = [
  { id: 'BZ20261102001', productId: 'gold', productName: '通用币', cost: 500, time: '2026-11-02 14:20:18', expireDate: '2027年1月31日', status: 'completed', payWith: 'points', payLabel: '积分', pointsPaid: 500, received: 500 },
  { id: 'BZ20261028002', productId: 'alipay', productName: '支付宝通用券', cost: 500, time: '2026-10-28 10:06:33', expireDate: '2027年1月26日', status: 'completed', payWith: 'points', payLabel: '积分', pointsPaid: 500, received: 500 },
  { id: 'BZ20261021003', productId: 'alipay-plus', productName: '支付宝通用券plus', cost: 500, time: '2026-10-21 16:42:09', expireDate: '2027年1月19日', status: 'completed', payWith: 'points', payLabel: '积分', pointsPaid: 500, received: 500 },
  { id: 'BZ20261015004', productId: 'wechat', productName: '微信立减金', cost: 200, time: '2026-10-15 09:18:47', expireDate: '2027年1月13日', status: 'completed', payWith: 'points', payLabel: '积分', pointsPaid: 200, received: 200 },
  { id: 'BZ20261005005', productId: 'gift-pack', productName: '万佳乐权益大礼包', cost: 100, time: '2026-10-05 19:03:26', expireDate: '2027年1月3日', status: 'completed', payWith: 'points', payLabel: '积分', pointsPaid: 100, received: 0 },
]

const BENEFIT_SEED: PointsRow[] = BENEFIT_SEED_ORDERS.map((item) => ({
  id: item.id,
  productName: item.productName,
  time: item.time,
  cost: item.cost,
  status: '已完成',
}))

export function benefitSeedOrder(id: string) {
  return BENEFIT_SEED_ORDERS.find((item) => item.id === id)
}

function listZoneRedeems(): PointsRow[] {
  const live = peekConsumer()
    .orders.filter((item) => catalogProduct(item.productId)?.zone === 'benefit')
    .map((item) => ({
      id: item.id,
      productName: item.productName,
      time: item.time,
      cost: item.cost,
      status: item.status === 'refunded' ? '已退款' : '已完成',
    }))
  const liveIds = new Set(live.map((item) => item.id))
  return [...live, ...BENEFIT_SEED.filter((item) => !liveIds.has(item.id))].sort(
    (a, b) => orderTimeValue(b.time) - orderTimeValue(a.time),
  )
}

function listMallRedeems(): PointsRow[] {
  const shop = listShopRedeems().map((item) => ({
    id: item.id,
    productName: item.productName,
    time: item.time,
    cost: item.cost,
    status: shopStatus(item.status),
  }))
  const points = loadRedeems()
    .filter((item) => item.source !== 'shop' && catalogProduct(item.productId)?.zone !== 'benefit')
    .map((item) => ({
      id: item.id,
      productName: item.productName,
      time: item.time,
      cost: item.cost,
      status: item.status === 'refunded' ? '已退款' : '已完成',
    }))
  const seen = new Set<string>()
  return [...shop, ...points]
    .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)))
    .sort((a, b) => orderTimeValue(b.time) - orderTimeValue(a.time))
}

const POSTER_LOOKS = [
  { id: 'white', label: '通栏白' },
  { id: 'orange', label: '通栏橙' },
  { id: 'strip', label: '底栏' },
  { id: 'outline', label: '描边' },
] as const

type PosterLook = (typeof POSTER_LOOKS)[number]['id']

function openRedeemedBenefit(go: (screen: Screen) => void, productId: string) {
  if (productId === GOLD_PRODUCT_ID) go({ name: 'gold-wallet', returnTo: 'shop-points' })
  else if (isGiftPackBenefit(productId)) go({ name: 'my-benefits', tab: 'packs' })
  else go({ name: 'my-benefits', tab: 'cards' })
}

function BenefitPoster({
  product,
  look,
  onRedeem,
  onUse,
}: {
  product: Product
  look: PosterLook
  onRedeem: (product: Product, cost: number) => void
  onUse: (product: Product) => void
}) {
  const { unavailable, remainingQuota } = useStore()
  const reason = unavailable(product)
  const tone = PRODUCT_TONES[product.id] ?? ['#FFB347', '#FF8A00']
  const left = remainingQuota(product.id)
  const activityEnded = Boolean(product.ended || product.benefitStatus === 'ended' || product.benefitStatus === 'locked')
  const redeemed = !activityEnded && left <= 0
  const qty = left > 0 ? left : product.quota ?? 0
  const cost = qty * product.cost
  return (
    <div
      className={`card-inner card-poster points-poster is-${look}${reason ? ' is-disabled' : ''}`}
      style={{ '--c1': tone[0], '--c2': tone[1] } as CSSProperties}
    >
      <ProductIcon id={product.id} />
      <div className="card-meta">
        <div className="card-name">{product.name}</div>
        <div className="card-price">
          <em>{cost}</em> 积分
          {qty > 0 && (!reason || redeemed) ? <span className="card-quota">兑完 {qty} 份</span> : null}
        </div>
        {redeemed ? (
          <button className="poster-cta" type="button" onClick={() => onUse(product)}>
            去使用
          </button>
        ) : reason ? (
          <span className="reason-text">{reason.label}</span>
        ) : (
          <button className="poster-cta" type="button" onClick={() => onRedeem(product, cost)}>
            立即兑换
          </button>
        )}
      </div>
    </div>
  )
}

export function ShopPointsPage() {
  const { go, redeem } = useStore()
  const [look, setLook] = useState<PosterLook>('white')
  const [pending, setPending] = useState<{ product: Product; cost: number } | null>(null)

  return (
    <div className="page shop-page">
      <StatusBar />
      <NavBar title="会员积分" onBack={() => go({ name: 'mall' })} />
      <div className="shop-points">
        <div>
          <span>当前会员积分</span>
          <b>7500</b>
          <p>积分自发放起 90 天有效。</p>
        </div>
        <button type="button" className="shop-points-records" onClick={() => go({ name: 'points-records' })}>
          兑换明细
        </button>
      </div>
      <div className="poster-looks" role="tablist" aria-label="立即兑换按钮样式">
        {POSTER_LOOKS.map((item) => (
          <button key={item.id} type="button" className={look === item.id ? 'is-on' : ''} onClick={() => setLook(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="product-grid">
        {HOME_BENEFIT_PRODUCTS.map((item) => (
          <div key={item.id} className="product-card">
            <BenefitPoster
              product={item}
              look={look}
              onRedeem={(product, cost) => setPending({ product, cost })}
              onUse={(product) => openRedeemedBenefit(go, product.id)}
            />
          </div>
        ))}
      </div>
      {pending ? (
        <div className="modal-mask" onClick={() => setPending(null)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <h3>确认兑换</h3>
            <p className="modal-name">{pending.product.name}</p>
            <div className="modal-amount">
              <span className="modal-pay-label">需支付</span>
              <em>{Number.isInteger(pending.cost) ? String(pending.cost) : pending.cost.toFixed(2)}</em> 积分
            </div>
            <button
              className="btn-primary"
              type="button"
              onClick={() => {
                const id = pending.product.id
                setPending(null)
                const order = redeem(id)
                if (order && id === GOLD_PRODUCT_ID) go({ name: 'gold-withdraw', returnTo: 'shop-points' })
              }}
            >
              确认兑换
            </button>
            <button className="btn-text" type="button" onClick={() => setPending(null)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function PointsRecordsPage() {
  const { go } = useStore()
  const [tab, setTab] = useState<PointsTab>('zone')
  const [zoneOrders, setZoneOrders] = useState(listZoneRedeems)
  const [mallOrders, setMallOrders] = useState(listMallRedeems)

  useEffect(() => {
    const sync = () => {
      setZoneOrders(listZoneRedeems())
      setMallOrders(listMallRedeems())
    }
    window.addEventListener('points-mall-sync', sync)
    return () => window.removeEventListener('points-mall-sync', sync)
  }, [])

  const orders = tab === 'zone' ? zoneOrders : mallOrders

  return (
    <div className="page shop-page">
      <StatusBar />
      <NavBar title="兑换明细" onBack={() => go({ name: 'shop-points' })} />
      <div className="shop-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'zone'} className={tab === 'zone' ? 'is-on' : ''} onClick={() => setTab('zone')}>
          专区权益
        </button>
        <button type="button" role="tab" aria-selected={tab === 'mall'} className={tab === 'mall' ? 'is-on' : ''} onClick={() => setTab('mall')}>
          商城权益
        </button>
      </div>
      {orders.length === 0 ? <p className="shop-empty">{tab === 'zone' ? '还没有专区权益兑换' : '还没有商城权益兑换'}</p> : null}
      <div className="shop-list">
        {orders.map((item) => (
          <button
            key={item.id}
            type="button"
            className="shop-row"
            onClick={tab === 'zone' ? () => go({ name: 'success', orderId: item.id, returnTo: 'points-records' }) : undefined}
          >
            <div>
              <h4>{item.productName}</h4>
              <p>
                {pointsTime(item.time)} · {item.status}
              </p>
            </div>
            <span className="shop-cost">-{item.cost}</span>
            <span className="shop-go" aria-hidden>
              ›
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
