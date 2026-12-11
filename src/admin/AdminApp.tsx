import { useEffect, useMemo, useRef, useState } from 'react'
import { AdminProvider, useAdmin } from './store'
import { ApprovalBuyPage, ApprovalListPage, ApprovalPayPage } from './approval'
import { DatacenterPage } from './datacenter'
import { MallBannerPage, MallCategoryPage, MallGoodsPage, MallHomePage } from './mall-config'
import { Phase2Brief } from '../phase2-brief'
import { MerchantBrief } from './merchant-brief'
import { MembersPage } from './members'
import { PointFlowsPage } from './point-flows'
import { RedeemsPage } from './redemptions'
import { PurchaseOrdersPage } from './purchase-orders'
import { ShopOrdersPage } from './shop-orders'
import { MessagesPage } from './messages'
import { RechargePage, WorkbenchPage } from './workbench'
import { MerchantLogin } from './login'

import type { AdminScreen } from './model'
import './admin.css'

type NavScreen = Extract<
  AdminScreen,
  'members' | 'redeems' | 'flows' | 'approval' | 'datacenter' | 'mall-home' | 'mall-banner' | 'mall-goods' | 'mall-category' | 'shop-orders' |   'purchase-orders' | 'messages' | 'workbench' | 'recharge' | 'invoices'
>

type NavItem = {
  id: string
  label: string
  icon: string
  screen?: NavScreen
  muted?: boolean
  children?: { id: string; label: string; screen?: NavScreen; muted?: boolean }[]
}

const NAV: NavItem[] = [
  { id: 'workbench', label: '工作台', icon: 'home', screen: 'workbench' },
  { id: 'recharge', label: '充值', icon: 'recharge', screen: 'recharge' },
  {
    id: 'audit',
    label: '审核管理',
    icon: 'audit',
    children: [
      { id: 'approval', label: '审批记录管理', screen: 'approval' },
      { id: 'reporter', label: '提报人审批记录', muted: true },
    ],
  },
  { id: 'grant', label: '发放订单', icon: 'orders', screen: 'purchase-orders' },
  {
    id: 'data',
    label: '数据中心',
    icon: 'data',
    children: [{ id: 'detail', label: '明细数据', screen: 'datacenter' }],
  },
  { id: 'invoices', label: '发票管理', icon: 'invoice', screen: 'invoices' },
  { id: 'upload', label: '上传下载中心', icon: 'upload', muted: true },
  { id: 'system', label: '系统管理', icon: 'system', muted: true },
]

const MID_NAV: NavItem[] = [
  {
    id: 'mall',
    label: '积分商城',
    icon: 'mall',
    children: [
      { id: 'members', label: '用户积分', screen: 'members' },
      { id: 'redeems', label: '兑换订单', screen: 'redeems' },
      { id: 'flows', label: '兑换流水', screen: 'flows' },
    ],
  },
  {
    id: 'mini',
    label: '小程序管理',
    icon: 'mini',
    children: [
      { id: 'mall-home', label: '首页配置', screen: 'mall-home' },
      { id: 'mall-banner', label: 'banner配置', screen: 'mall-banner' },
    ],
  },
  {
    id: 'store',
    label: '商城管理',
    icon: 'goods',
    children: [
      { id: 'mall-goods', label: '商品管理', screen: 'mall-goods' },
      { id: 'mall-category', label: '类目管理', screen: 'mall-category' },
      { id: 'shop-orders', label: '商品订单', screen: 'shop-orders' },
    ],
  },
  {
    id: 'content',
    label: '内容中心',
    icon: 'content',
    children: [{ id: 'messages', label: '消息管理', screen: 'messages' }],
  },
]

function isApprovalScreen(screen: string) {
  return screen === 'approval' || screen === 'approval-buy' || screen === 'approval-pay'
}

function currentNavId(screen: string) {
  if (screen === 'members') return 'members'
  if (screen === 'redeems') return 'redeems'
  if (screen === 'flows') return 'flows'
  if (screen === 'shop-orders') return 'shop-orders'
  if (screen === 'purchase-orders') return 'grant'
  if (screen === 'workbench') return 'workbench'
  if (screen === 'recharge') return 'recharge'
  if (screen === 'invoices') return 'invoices'
  if (screen === 'mall-home') return 'mall-home'
  if (screen === 'mall-banner') return 'mall-banner'
  if (screen === 'mall-goods') return 'mall-goods'
  if (screen === 'mall-category') return 'mall-category'
  if (screen === 'datacenter') return 'detail'
  if (screen === 'messages') return 'messages'
  if (isApprovalScreen(screen)) return 'approval'
  return 'approval'
}

function NavIcon({ name }: { name: string }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (name === 'home') return <svg {...common}><path d="M2.4 7.2 8 2.6l5.6 4.6V13.4H9.6V9.2H6.4v4.2H2.4V7.2z" /></svg>
  if (name === 'recharge') return <svg {...common}><rect x="2.4" y="4" width="11.2" height="8" rx="1.4" /><path d="M2.4 7h11.2" /></svg>
  if (name === 'mall') return <svg {...common}><rect x="2.4" y="3.2" width="11.2" height="9.6" rx="1.4" /><path d="M5.2 3.2v9.6M10.8 3.2v9.6M2.4 7.2h11.2" /></svg>
  if (name === 'mini') return <svg {...common}><rect x="5" y="2.2" width="6" height="11.6" rx="1.4" /><path d="M7 11.8h2" /></svg>
  if (name === 'goods') return <svg {...common}><path d="M3 4.2h10l-.8 8.2H3.8L3 4.2z" /><path d="M6 6.4c0 1.2.9 2 2 2s2-.8 2-2" /></svg>
  if (name === 'audit') return <svg {...common}><path d="M4 2.8h6.2L13.2 6v7.2H4V2.8z" /><path d="M10.2 2.8V6h3" /><path d="M6.2 8.4h4M6.2 10.8h3.2" /></svg>
  if (name === 'orders') return <svg {...common}><path d="M3.2 3.2h9.6v10.2l-1.8-1.2-1.6 1.2-1.6-1.2-1.6 1.2-1.6-1.2-1.4 1.2V3.2z" /><path d="M5.6 6.4h4.8M5.6 8.8h3.4" /></svg>
  if (name === 'data') return <svg {...common}><path d="M3.2 12.4V8.2M6.8 12.4V4.4M10.4 12.4V7M13.2 12.4V5.4" /></svg>
  if (name === 'content') return <svg {...common}><path d="M3.2 3.2h9.6v10.2H3.2V3.2z" /><path d="M5.4 6.2h5.2M5.4 8.6h5.2M5.4 11h3.2" /></svg>
  if (name === 'upload') return <svg {...common}><path d="M3.2 10.6v2.4h9.6v-2.4" /><path d="M8 3.4v7.2M5.4 6 8 3.4 10.6 6" /></svg>
  if (name === 'invoice') return <svg {...common}><path d="M4 2.6h8v10.8H4V2.6z" /><path d="M6.2 6h3.6M6.2 8.4h3.6M6.2 10.6h2.2" /></svg>
  return <svg {...common}><circle cx="8" cy="8" r="5.2" /><path d="M8 7.4v3.4M8 5.2h.01" /></svg>
}

function Caret({ open }: { open: boolean }) {
  return (
    <svg className={open ? 'side-caret is-open' : 'side-caret'} width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function NoticeArt() {
  return (
    <svg className="price-notice-art" viewBox="0 0 210 108" aria-hidden>
      <rect x="86" y="30" width="52" height="62" rx="6" fill="#d5e8fc" transform="rotate(-8 112 61)" />
      <path d="M88 46h16M88 54h10" stroke="#b7d4f4" strokeWidth="2.2" strokeLinecap="round" transform="rotate(-8 112 61)" />
      <rect x="78" y="36" width="108" height="62" rx="7" fill="#8ec5f6" />
      <path d="M78 36 132 70 186 36" fill="#c5e2fb" />
      <path d="M78 98 120 66M186 98 144 66" fill="none" stroke="#6eafef" strokeWidth="1.4" />
      <rect x="118" y="6" width="42" height="26" rx="10" fill="#7ed6e6" />
      <circle cx="131" cy="19" r="2.2" fill="#fff" />
      <circle cx="139" cy="19" r="2.2" fill="#fff" />
      <circle cx="147" cy="19" r="2.2" fill="#fff" />
      <rect x="162" y="74" width="40" height="24" rx="9" fill="#9ec4f6" />
      <path d="M172 86h20" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function PriceNotice({ onClose }: { onClose: () => void }) {
  const [agreed, setAgreed] = useState(false)
  const [needCheck, setNeedCheck] = useState(false)
  const close = () => {
    if (!agreed) {
      setNeedCheck(true)
      return
    }
    onClose()
  }
  return (
    <div className="admin-mask" role="presentation">
      <div className="admin-modal price-notice" role="dialog" aria-modal="true" aria-labelledby="price-notice-title" onClick={(event) => event.stopPropagation()}>
        <div className="price-notice-head">
          <div>
            <h2 id="price-notice-title">商品平台调价通知</h2>
            <time dateTime="2026-08-04">2026-08-04</time>
          </div>
          <NoticeArt />
          <button className="price-notice-close" type="button" aria-label="关闭" onClick={close}>
            ×
          </button>
        </div>
        <div className="price-notice-body">
          <p>尊敬的客户：</p>
          <p>
            受市场环境影响，为保障产品品质及服务交付，灵犀及旗下关联公司已完成产品方案与定价体系优化，对部分数字权益商品价格进行调整。本次调整适用于4S店业务场景下的全部数字权益商品，报价标准如下：
          </p>
          <table className="price-notice-table">
            <thead>
              <tr>
                <th>数字权益商品</th>
                <th>原合作费率</th>
                <th>调整后费率</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>支付宝通用金（营销折让）</td>
                <td>服务费&lt;8%</td>
                <td>服务费 8%</td>
              </tr>
            </tbody>
          </table>
          <p>
            上述调整自<em>2026年8月15日0点</em>起施行。请同步至内部相关部门，做好业务衔接。如对方案或执行细节有疑问，请联系对接的商务经理。
          </p>
        </div>
        <div className="modal-actions">
          <label className={needCheck && !agreed ? 'price-notice-check is-hint' : 'price-notice-check'}>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => {
                setAgreed(event.target.checked)
                if (event.target.checked) setNeedCheck(false)
              }}
            />
            <span>我已阅读并确认上述调价</span>
          </label>
          <button className="admin-primary" type="button" disabled={!agreed} onClick={close}>
            我知道了
          </button>
        </div>
      </div>
    </div>
  )
}

function BrandMark() {
  return (
    <svg className="hive-mark" viewBox="0 0 32 32" aria-hidden>
      <path
        d="M16 3.2 26.2 9v10L16 24.8 5.8 19V9L16 3.2z"
        fill="none"
        stroke="#1aa7b0"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M16 8.2 21.2 11.1v5.8L16 19.8 10.8 16.9v-5.8L16 8.2z" fill="#7ad4dc" />
    </svg>
  )
}

function AccountChip() {
  return (
    <span className="hive-account-btn">
      <span className="hive-avatar" aria-hidden>
        <AccountIcon />
      </span>
      <b>常念云</b>
    </span>
  )
}

function MerchantAccount({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className={open ? 'hive-account is-open' : 'hive-account'} ref={box}>
      <button className="hive-account-btn" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="hive-avatar" aria-hidden>
          <AccountIcon />
        </span>
        <b>常念云</b>
        <i className="hive-account-caret" />
      </button>
      {open ? (
        <div className="hive-account-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => setOpen(false)}>
            <AccountIcon />
            个人中心
          </button>
          <button className="is-exit" type="button" role="menuitem" onClick={onLogout}>
            <LogoutIcon />
            退出登录
          </button>
        </div>
      ) : null}
    </div>
  )
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8.2" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M6.2 18.4c1.3-2.6 3.3-3.7 5.8-3.7s4.5 1.1 5.8 3.7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M10 7.2V6.2A1.2 1.2 0 0 1 11.2 5h6.6A1.2 1.2 0 0 1 19 6.2v11.6a1.2 1.2 0 0 1-1.2 1.2h-6.6A1.2 1.2 0 0 1 10 17.8v-1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M4.5 12h8.2M10.2 9.2 13 12l-2.8 2.8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Shell({ place, onLogout }: { place: 'merchant' | 'mid'; onLogout?: () => void }) {
  const { screen, go } = useAdmin()
  const [priceNotice, setPriceNotice] = useState(place === 'merchant')
  const active = currentNavId(screen)
  const nav = place === 'mid' ? MID_NAV : NAV
  const [opened, setOpened] = useState<string[]>(place === 'mid' ? ['mall', 'mini', 'store'] : ['audit', 'data'])
  const openSet = useMemo(() => new Set(opened), [opened])

  const toggle = (id: string) => {
    setOpened((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <div className={place === 'merchant' ? 'admin-root is-prd is-glass' : 'admin-root is-prd'}>
      <header className="hive-top">
        <div className="hive-brand">
          {place === 'merchant' ? <BrandMark /> : null}
          <strong>{place === 'mid' ? '数字中台' : '蜂巢云平台'}</strong>
          <span>{place === 'mid' ? '积分商城' : '商户管理平台'}</span>
        </div>
        <div className="hive-user">
          <a className="hive-consumer" href="#/">
            {place === 'merchant' ? '打开用户端 ↗' : '打开用户端'}
          </a>
          <span className="hive-bell" aria-hidden>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4.2 11.4h7.6M5 6.8a3 3 0 0 1 6 0c0 2.2 1 3.2 1 3.2H4s1-1 1-3.2z" />
              <path d="M7.1 12.6a1.1 1.1 0 0 0 1.8 0" />
            </svg>
            <i />
          </span>
          <em>产研中心线上验证专用</em>
          {onLogout ? <MerchantAccount onLogout={onLogout} /> : <AccountChip />}
        </div>
      </header>
      <div className="hive-body is-prd">
        <aside className="admin-side">
          {nav.map((item) => {
            const childOn = item.children?.some((child) => child.id === active)
            const open = Boolean(item.children && (openSet.has(item.id) || childOn))
            return (
              <div key={item.id} className={open ? 'side-block is-open' : 'side-block'}>
                <button
                  className={item.id === active ? 'side-item on' : item.muted && !childOn ? 'side-item muted' : 'side-item'}
                  type="button"
                  onClick={() => {
                    if (item.children) {
                      toggle(item.id)
                      return
                    }
                    if (item.screen) go(item.screen)
                  }}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.children ? <Caret open={open} /> : null}
                </button>
                {open
                  ? item.children?.map((child) => (
                      <button
                        key={child.id}
                        className={child.id === active ? 'side-sub on' : child.muted ? 'side-sub muted' : 'side-sub'}
                        type="button"
                        onClick={() => {
                          if (child.screen) go(child.screen)
                        }}
                      >
                        {child.label}
                      </button>
                    ))
                  : null}
              </div>
            )
          })}
        </aside>
        <main className={place === 'mid' || screen === 'datacenter' || screen === 'purchase-orders' || screen === 'workbench' || screen === 'recharge' || screen === 'invoices' ? `admin-main is-canvas${place === 'mid' ? ' is-mid' : ''}` : 'admin-main'}>
          {screen === 'mall-home' ? <MallHomePage /> : null}
          {screen === 'mall-banner' ? <MallBannerPage /> : null}
          {screen === 'mall-goods' ? <MallGoodsPage /> : null}
          {screen === 'mall-category' ? <MallCategoryPage /> : null}
          {screen === 'members' ? <MembersPage /> : null}
          {screen === 'redeems' ? <RedeemsPage /> : null}
          {screen === 'flows' ? <PointFlowsPage /> : null}
          {screen === 'shop-orders' ? <ShopOrdersPage /> : null}
          {screen === 'messages' ? <MessagesPage /> : null}
          {screen === 'workbench' ? <WorkbenchPage /> : null}
          {screen === 'recharge' ? <RechargePage /> : null}
          {screen === 'invoices' ? <InvoicePage /> : null}
          {screen === 'purchase-orders' ? <PurchaseOrdersPage /> : null}
          {screen === 'datacenter' ? <DatacenterPage /> : null}
          {screen === 'approval-buy' ? <ApprovalBuyPage /> : null}
          {screen === 'approval-pay' ? <ApprovalPayPage /> : null}
          {screen === 'approval' ||
          (!isApprovalScreen(screen) &&
            screen !== 'members' &&
            screen !== 'redeems' &&
            screen !== 'datacenter' &&
            screen !== 'mall-home' &&
            screen !== 'mall-banner' &&
            screen !== 'mall-goods' &&
            screen !== 'mall-category' &&
            screen !== 'flows' &&
            screen !== 'shop-orders' &&
            screen !== 'purchase-orders' &&
            screen !== 'messages' &&
            screen !== 'workbench' &&
            screen !== 'recharge' &&
            screen !== 'invoices') ? (
            <ApprovalListPage />
          ) : null}
        </main>
        {place === 'mid' ? <Phase2Brief dock /> : <MerchantBrief />}
        {priceNotice ? <PriceNotice onClose={() => setPriceNotice(false)} /> : null}
      </div>
    </div>
  )
}

function InvoicePage() {
  const [kind, setKind] = useState<'special' | 'plain' | ''>('')
  const [content, setContent] = useState('')
  const [email, setEmail] = useState('')

  return (
    <div className="inv-page">
      <div className="inv-crumb">
        <span>发票管理</span>
        <i>/</i>
        <b>开票申请</b>
      </div>
      <section className="inv-note is-warn">
        <span aria-hidden="true">!</span>
        <div>
          <p>每月25日（含）前提交的开票申请，我们将依序及时处理完成。</p>
          <p>每月26日起，系统将进入额度管控阶段，进行封账处理。</p>
          <p>为便于贵司统筹安排当月税务事宜，避免因开票时间延迟影响财务进度，建议贵司结合上述时间节点，提前安排申请费用和开票事宜，请尽早提交开票申请。</p>
        </div>
      </section>
      <section className="inv-note is-info">
        <span aria-hidden="true">i</span>
        <ol>
          <li>1、系统当前仅支持开具电子发票；</li>
          <li>2、可在费用成功支付2小时后选择开票，开票申请成功提交后，T+1工作日内完成开票，可在开票记录中查看；</li>
          <li>3、可开票金额仅支持充值账户支付的费用，奖励账户支付的费用不可开票。</li>
        </ol>
      </section>
      <div className="inv-form">
        <div>
          <span>开票类型</span>
          <span className="inv-radios">
            <label>
              <input type="radio" name="invoice-kind" checked={kind === 'special'} onChange={() => setKind('special')} />
              专票
            </label>
            <label>
              <input type="radio" name="invoice-kind" checked={kind === 'plain'} onChange={() => setKind('plain')} />
              普票
            </label>
          </span>
        </div>
        <div>
          <span>发票抬头</span>
          <button type="button">选择</button>
        </div>
        <div>
          <span>开票金额</span>
          <em>¥ 0.00元</em>
          <button type="button">选择</button>
        </div>
        <label>
          <span>发票内容</span>
          <select value={content} onChange={(event) => setContent(event.target.value)}>
            <option value="">选择发票内容</option>
          </select>
        </label>
        <label>
          <span>发票接收邮箱</span>
          <input value={email} placeholder="非必填，可用于接收电子发票" onChange={(event) => setEmail(event.target.value)} />
        </label>
      </div>
    </div>
  )
}

const MERCHANT_LOGIN_KEY = 'paper-shop-merchant-login'

function MerchantEntry() {
  const [passed, setPassed] = useState(() => sessionStorage.getItem(MERCHANT_LOGIN_KEY) === '1')
  if (!passed) {
    return (
      <MerchantLogin
        onEnter={() => {
          sessionStorage.setItem(MERCHANT_LOGIN_KEY, '1')
          setPassed(true)
        }}
      />
    )
  }
  return (
    <AdminProvider initialScreen="workbench">
      <Shell
        place="merchant"
        onLogout={() => {
          sessionStorage.removeItem(MERCHANT_LOGIN_KEY)
          setPassed(false)
        }}
      />
    </AdminProvider>
  )
}

export default function AdminApp({ place = 'merchant' }: { place?: 'merchant' | 'mid' }) {
  if (place === 'mid') {
    return (
      <AdminProvider initialScreen="mall-home">
        <Shell place="mid" />
      </AdminProvider>
    )
  }
  return <MerchantEntry />
}
