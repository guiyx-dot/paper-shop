import { useMemo, useState } from 'react'
import { APPROVAL_RECORDS, money, type AdminScreen } from './model'
import { buildPurchaseRows } from './purchase-orders'
import { useAdmin } from './store'

const DEMO_BALANCE = 50000

type Task = {
  id: string
  title: string
  meta: string
  action: string
  screen: AdminScreen
  warn?: boolean
}

function useDesk() {
  const { go, orders, users, approvalDraft } = useAdmin()
  const rows = useMemo(
    () => buildPurchaseRows(orders, users, approvalDraft?.orderId),
    [orders, users, approvalDraft?.orderId],
  )
  const readyRows = APPROVAL_RECORDS.filter((item) => item.approvalStatus === '审批通过' && item.orderStatus !== '下单成功')
  const voucherPending = APPROVAL_RECORDS.filter((item) => item.voucherStatus.includes('待')).length
  const issued = rows.filter((item) => item.status === '发放成功')
  const unpaidRows = rows.filter((item) => item.status === '待支付')
  const granting = rows.filter((item) => item.status === '充值中')
  const failed = rows.filter((item) => item.status === '发放失败')
  const issuedAmount = issued.reduce((sum, item) => sum + item.goodsAmount, 0)
  const expiring = issued.filter((item) => item.expireLabel?.includes('30天'))
  const tasks: Task[] = [
    ...unpaidRows.map((item) => ({
      id: item.id,
      title: `${item.productName} 待支付`,
      meta: `¥${money(item.goodsAmount)} · 未付款的单优先处理`,
      action: '去支付',
      screen: 'purchase-orders' as const,
      warn: true,
    })),
    ...failed.map((item) => ({
      id: item.id,
      title: `${item.productName} 发放失败`,
      meta: '可在发放订单下载报错信息',
      action: '去查看',
      screen: 'purchase-orders' as const,
      warn: true,
    })),
    {
      id: 'voucher',
      title: `${voucherPending} 条凭证待处理`,
      meta: '凭证未过不能继续下单',
      action: '去审批',
      screen: 'approval',
    },
    {
      id: 'ready',
      title: `${readyRows.length} 条审批已通过，尚未下单`,
      meta: '有服务费变更时，需先接受才能提交',
      action: '去下单',
      screen: 'approval',
    },
  ]
  return {
    go,
    readyRows,
    voucherPending,
    issued,
    unpaidRows,
    granting,
    failed,
    issuedAmount,
    expiring,
    tasks,
  }
}

type Desk = ReturnType<typeof useDesk>

function percent(claimed: number, total: number) {
  if (total <= 0) return 0
  return Math.round((claimed / total) * 100)
}

function expireText(label?: string) {
  return label?.replace(/[【】]/g, '') ?? '发放成功'
}

export function WorkbenchPage() {
  const desk = useDesk()
  const today = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())

  return (
    <div className="wb-page">
      <header className="wb-head">
        <h1>经营概览</h1>
        <p>{today} · 数字来自当前演示数据</p>
      </header>
      <Kpis desk={desk} />
      <Pipeline desk={desk} />
      <Work desk={desk} />
    </div>
  )
}

function KpiArt() {
  return (
    <svg className="wb-kpi-art" viewBox="0 0 220 170" aria-hidden>
      <defs>
        <linearGradient id="wb-kpi-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9f7fb" />
          <stop offset="1" stopColor="#7ed8e6" />
        </linearGradient>
      </defs>
      <g transform="translate(24 18) rotate(-8 86 72)">
        <rect x="22" y="34" width="148" height="112" rx="24" fill="#e8f5fb" />
        <rect x="10" y="18" width="148" height="112" rx="24" fill="#d5eef8" />
        <rect width="148" height="112" rx="24" fill="url(#wb-kpi-glass)" />
        <rect x="36" y="58" width="16" height="28" rx="7" fill="#fff" />
        <rect x="62" y="42" width="16" height="44" rx="7" fill="#fff" />
        <rect x="88" y="24" width="18" height="62" rx="7" fill="#fff" />
      </g>
    </svg>
  )
}

function Kpis({ desk }: { desk: Desk }) {
  const attention = desk.unpaidRows.length + desk.failed.length
  return (
    <section className="wb-kpis">
      <KpiArt />
      <article>
        <span>可用余额</span>
        <strong>¥{money(DEMO_BALANCE)}</strong>
        <em>用于权益下单支付</em>
      </article>
      <article>
        <span>待处理</span>
        <strong className={attention > 0 ? 'is-warn' : ''}>{attention}</strong>
        <em>待支付、发放失败</em>
      </article>
      <article>
        <span>今日发放批次</span>
        <strong>{desk.issued.length}</strong>
        <em>3条发放成功，1条发放失败</em>
      </article>
      <article>
        <span>今日发放费用</span>
        <strong>¥{money(desk.issuedAmount)}</strong>
        <em>商品费用</em>
      </article>
    </section>
  )
}

function StepIcon({ name }: { name: 'wallet' | 'doc' | 'cart' | 'send' | 'invoice' }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (name === 'wallet') {
    return (
      <svg {...common}>
        <rect x="3" y="6" width="18" height="13" rx="2.2" />
        <path d="M3 10h18" />
        <path d="M16.5 14.2h.1" />
      </svg>
    )
  }
  if (name === 'doc') {
    return (
      <svg {...common}>
        <path d="M7 3.5h7.2L19 8.2V20.5H7V3.5z" />
        <path d="M14 3.5V8.2h5" />
        <path d="M10 12.2h6M10 15.6h4" />
      </svg>
    )
  }
  if (name === 'cart') {
    return (
      <svg {...common}>
        <path d="M4 5.5h2.2l1.6 9.2h9.4l1.6-6.2H8" />
        <circle cx="10" cy="18.4" r="1.2" />
        <circle cx="16.4" cy="18.4" r="1.2" />
      </svg>
    )
  }
  if (name === 'send') {
    return (
      <svg {...common}>
        <path d="M4 12.2 20 4.5 14.2 20l-2.4-6.2L4 12.2z" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M6 3.5h12v17H6V3.5z" />
      <path d="M9 8h6M9 11.5h6M9 15h4" />
    </svg>
  )
}

function Pipeline({ desk }: { desk: Desk }) {
  const steps: { title: string; value: string; hint: string; screen: AdminScreen; icon: 'wallet' | 'doc' | 'cart' | 'send' | 'invoice' }[] = [
    { title: '充值', value: `¥${money(DEMO_BALANCE)}`, hint: '可用余额', screen: 'recharge', icon: 'wallet' },
    { title: '审批', value: String(desk.voucherPending), hint: '待处理凭证', screen: 'approval', icon: 'doc' },
    { title: '下单', value: String(desk.readyRows.length), hint: '可下单', screen: 'approval', icon: 'cart' },
    { title: '发放', value: String(desk.unpaidRows.length + desk.granting.length), hint: '待支付 / 发放中', screen: 'purchase-orders', icon: 'send' },
    { title: '开票', value: '1', hint: '1条待开票', screen: 'invoices', icon: 'invoice' },
  ]
  return (
    <section className="wb-pipe">
      {steps.map((step) => (
        <button key={step.title} type="button" onClick={() => desk.go(step.screen)}>
          <i>
            <StepIcon name={step.icon} />
          </i>
          <span>{step.title}</span>
          <strong>{step.value}</strong>
          <em>{step.hint}</em>
        </button>
      ))}
    </section>
  )
}

function Work({ desk }: { desk: Desk }) {
  return (
    <section className="wb-split">
      <article className="wb-panel">
        <header>
          <h2>待处理</h2>
          <span>{desk.tasks.length} 项</span>
        </header>
        <ul className="wb-tasks">
          {desk.tasks.map((task) => (
            <li key={task.id}>
              <i className={task.warn ? 'is-warn' : ''} />
              <div>
                <strong>{task.title}</strong>
                <em>{task.meta}</em>
              </div>
              <button type="button" onClick={() => desk.go(task.screen)}>
                {task.action}
              </button>
            </li>
          ))}
        </ul>
      </article>
      <article className="wb-panel">
        <header>
          <h2>发放进度</h2>
          <button type="button" onClick={() => desk.go('purchase-orders')}>
            全部订单
          </button>
        </header>
        <ul className="wb-progress">
          {desk.issued.map((item) => {
            const value = percent(item.claimed, item.claimTotal)
            const expired = item.expireLabel === '【已过期】'
            return (
              <li key={item.id}>
                <div>
                  <strong>{item.productName}</strong>
                  <em>
                    ¥{money(item.goodsAmount)} · {expireText(item.expireLabel)}
                  </em>
                </div>
                <b className={expired ? 'is-warn' : ''}>{value}%</b>
                <span className={expired ? 'is-warn' : ''}>
                  <i style={{ width: `${value}%` }} />
                </span>
              </li>
            )
          })}
        </ul>
      </article>
    </section>
  )
}

const REMIT_ACCOUNTS = [
  { no: '202405131938091332', bank: '交通银行杭州城西支行/交通银行杭州华浙广场支行' },
  { no: '755915712110300902462', bank: '招商银行杭州武林支行' },
]

const REMIT_NAME = '心有灵犀出行技术(杭州)有限公司'
const ORG_NAME = '产研中心线上验证专用'

export function RechargePage() {
  const [tab, setTab] = useState<'trade' | 'reward'>('trade')
  const [orgOpen, setOrgOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [merchant, setMerchant] = useState('')
  const [account, setAccount] = useState('')
  const [bank, setBank] = useState('')
  const [accountNo, setAccountNo] = useState('')
  const [from, setFrom] = useState('2026-12-01')
  const [to, setTo] = useState('2026-12-04')

  function resetFilters() {
    setMerchant('')
    setAccount('')
    setBank('')
    setAccountNo('')
    setFrom('2026-12-01')
    setTo('2026-12-04')
    setToast('')
  }

  return (
    <div className="acct-page">
      <div className="acct-crumb">
        <span>用户中心</span> / 账户管理
      </div>
      <section className="acct-hero">
        <div className="acct-org">
          <strong>{ORG_NAME}</strong>
          <div className="acct-switch">
            <button type="button" onClick={() => setOrgOpen((open) => !open)}>
              <SwapIcon />
              切换组织
            </button>
            {orgOpen ? (
              <div className="acct-org-menu">
                <span>{ORG_NAME}</span>
                <em>当前</em>
              </div>
            ) : null}
          </div>
        </div>
        <div className="acct-balances">
          <article>
            <header>
              充值账户(元)
              <InfoIcon />
            </header>
            <strong>13539290.37</strong>
            <button type="button" onClick={() => setToast('已刷新，余额不变。')}>
              <RefreshIcon />
              刷新
            </button>
          </article>
          <article>
            <header>
              奖励账户(元)
              <InfoIcon />
            </header>
            <strong>1771.92</strong>
            <button type="button" onClick={() => setToast('已刷新，余额不变。')}>
              <RefreshIcon />
              刷新
            </button>
          </article>
        </div>
      </section>

      <section className="acct-block">
        <h2>
          对公汇款充值账号信息
          <span>仅支持对公转账，请勿使用个人账户汇款</span>
        </h2>
        <table className="acct-table">
          <thead>
            <tr>
              <th>收款户名</th>
              <th>收款账户</th>
              <th>开户行</th>
            </tr>
          </thead>
          <tbody>
            {REMIT_ACCOUNTS.map((item, index) => (
              <tr key={item.no}>
                <td>
                  {index === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const write = navigator.clipboard?.writeText(REMIT_NAME)
                        if (!write) {
                          setToast('请手动复制收款户名。')
                          return
                        }
                        void write.then(
                          () => setToast('已复制收款户名。'),
                          () => setToast('请手动复制收款户名。'),
                        )
                      }}
                    >
                      {REMIT_NAME}
                    </button>
                  ) : null}
                </td>
                <td>{item.no}</td>
                <td>{item.bank}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="acct-notes">
          <p>系统支持自动充值，请您按照以下步骤操作：</p>
          <p>1、请使用您的对公银行账户汇款至以上账户。汇款请备注：服务费。若无需特别说明，可无备注。若备注核实有误，系统会将汇款退回处理</p>
          <p>2、收款户名请输入正确，也可直接复制收款户名</p>
          <p>3、汇款时请注意，系统会对【每一笔订单】的明细金额独立计算手续费，并按照“四舍五入至小数点后两位”规则进行处理。所有订单处理完后的手续费相加，即为最终的服务费总费用。故汇款时注意费用总额，避免有费用误差</p>
          <p>4、汇款预计15分钟后自动充值到您的账户余额，请手动刷新。若有特殊情况延迟到账，请耐心等待</p>
          <p>
            5、如未充值到账，请您点击
            <button type="button" onClick={() => setToast('演示环境暂不提交排查。')}>
              进入人工排查
            </button>
            。如有疑问，请您咨询400-012-0600
          </p>
        </div>
      </section>

      <div className="acct-tabs" role="tablist">
        <button className={tab === 'trade' ? 'on' : ''} type="button" onClick={() => setTab('trade')}>
          交易明细
        </button>
        <button className={tab === 'reward' ? 'on' : ''} type="button" onClick={() => setTab('reward')}>
          奖励记录
        </button>
      </div>

      {tab === 'trade' ? (
        <div className="acct-filters">
          <input placeholder="请输入商户名称" value={merchant} onChange={(event) => setMerchant(event.target.value)} />
          <select className={account ? '' : 'is-empty'} value={account} onChange={(event) => setAccount(event.target.value)}>
            <option value="">请选择交易账户</option>
            <option value="topup">充值账户</option>
            <option value="reward">奖励账户</option>
          </select>
          <select className="is-empty" defaultValue="">
            <option value="">请选择交易类型</option>
          </select>
          <select className="is-empty" defaultValue="">
            <option value="">请选择业务类型</option>
          </select>
          <label className="acct-range">
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            <span>-</span>
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
          <select className={bank ? '' : 'is-empty'} value={bank} onChange={(event) => setBank(event.target.value)}>
            <option value="">请选择收款银行</option>
            <option value="bcm">交通银行</option>
            <option value="cmb">招商银行</option>
          </select>
          <input placeholder="请输入收款账号" value={accountNo} onChange={(event) => setAccountNo(event.target.value)} />
          <div className="acct-actions">
            <button className="acct-primary" type="button" onClick={() => setToast('暂无符合条件的交易明细。')}>
              查询
            </button>
            <button className="acct-ghost" type="button" onClick={resetFilters}>
              重置
            </button>
          </div>
        </div>
      ) : null}

      <div className="acct-toolbar">
        <button className="acct-primary" type="button" onClick={() => setToast('演示环境暂不导出。')}>
          导出
        </button>
      </div>
      <p className="acct-empty">{tab === 'trade' ? '暂无交易明细' : '暂无奖励记录'}</p>
      {toast ? <p className="acct-toast">{toast}</p> : null}
    </div>
  )
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" />
      <path d="M8 7.2V11" />
      <circle cx="8" cy="5.1" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M13 8a5 5 0 1 1-1.4-3.4" />
      <path d="M12.8 2.6V5.2H10.2" />
    </svg>
  )
}

function SwapIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 5.5h8.2M9.2 3.2 11.8 5.5 9.2 7.8" />
      <path d="M13 10.5H4.8M6.8 8.2 4.2 10.5 6.8 12.8" />
    </svg>
  )
}
