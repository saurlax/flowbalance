"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  analyzeStrategy,
  FlowRole,
  getStrategyInsight,
  strategies,
  StrategyId,
} from "@/lib/flow-analysis";

type RoleState = Record<FlowRole, boolean>;

const roleOptions: Array<{
  id: FlowRole;
  label: string;
  detail: string;
  color: string;
  soft: string;
}> = [
  {
    id: "workers",
    label: "施工人员",
    detail: "312 人 / 早高峰",
    color: "#16b8a6",
    soft: "#e8faf7",
  },
  {
    id: "vehicles",
    label: "物料车辆",
    detail: "48 车次 / 日",
    color: "#f59e42",
    soft: "#fff4e7",
  },
  {
    id: "managers",
    label: "管理人员",
    detail: "36 人 / 日常",
    color: "#6f7bf7",
    soft: "#eef0ff",
  },
  {
    id: "emergency",
    label: "应急救援",
    detail: "消防与急救",
    color: "#ef5a6f",
    soft: "#ffedf0",
  },
];

const initialRoles: RoleState = {
  workers: true,
  vehicles: true,
  managers: true,
  emergency: true,
};

function BrandMark() {
  return (
    <div className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-[#0b2630] shadow-[0_8px_24px_rgba(11,38,48,0.2)]">
      <span className="absolute h-5 w-5 -translate-x-1 rotate-45 rounded-[5px] border-[3px] border-[#32d0bb]" />
      <span className="absolute h-5 w-5 translate-x-1 rotate-45 rounded-[5px] border-[3px] border-[#f4aa58]" />
    </div>
  );
}

function Icon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    upload: <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15.5v3A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5v-3" />,
    spark: <path d="M12 2l1.5 5.1L18 9l-4.5 1.9L12 16l-1.5-5.1L6 9l4.5-1.9L12 2zm6 13l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z" />,
    chevron: <path d="M9 18l6-6-6-6" />,
    route: <path d="M6 4a2 2 0 110 4 2 2 0 010-4zm12 12a2 2 0 110 4 2 2 0 010-4zM8 6h4a3 3 0 013 3v4a3 3 0 003 3" />,
    alert: <path d="M12 8v4m0 4h.01M10.3 3.6L2.6 17a2 2 0 001.7 3h15.4a2 2 0 001.7-3L13.7 3.6a2 2 0 00-3.4 0z" />,
    clock: <path d="M12 7v5l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" />,
    trend: <path d="M4 17l5-5 4 4 7-8m0 0h-5m5 0v5" />,
    shield: <path d="M12 3l7 3v5c0 4.6-2.8 8.3-7 10-4.2-1.7-7-5.4-7-10V6l7-3zm-3 9l2 2 4-4" />,
    send: <path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z" />,
    layers: <path d="M12 3l9 5-9 5-9-5 9-5zm-8 9l8 4.5 8-4.5M4 16l8 4.5 8-4.5" />,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function StrategySelector({
  value,
  onChange,
}: {
  value: StrategyId;
  onChange: (strategy: StrategyId) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2" aria-label="优化策略">
      {strategies.map((strategy) => {
        const selected = strategy.id === value;
        return (
          <button
            key={strategy.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(strategy.id)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
              selected
                ? "border-[#19ad9e] bg-[#e9faf7] shadow-[0_6px_18px_rgba(25,173,158,0.12)]"
                : "border-[#e6ecee] bg-white hover:border-[#b8d8d4]"
            }`}
          >
            <span className={`block text-[10px] font-bold uppercase tracking-[0.12em] ${selected ? "text-[#148b80]" : "text-[#95a3a7]"}`}>
              {strategy.eyebrow}
            </span>
            <span className="mt-0.5 block text-xs font-semibold text-[#17343c]">{strategy.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function SitePlan({ strategy, roles }: { strategy: StrategyId; roles: RoleState }) {
  const pathOpacity = (role: FlowRole) => (roles[role] ? 1 : 0.08);
  const separationOffset = strategy === "separated" ? 18 : 0;

  return (
    <svg
      viewBox="0 0 820 500"
      className="h-full min-h-[390px] w-full"
      role="img"
      aria-label="施工现场多角色流线分析图"
    >
      <defs>
        <pattern id="minorGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#e8eeee" strokeWidth="1" />
        </pattern>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#153640" floodOpacity=".1" />
        </filter>
        <marker id="arrowWorker" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
          <path d="M0 0L0 6L6 3z" fill="#16b8a6" />
        </marker>
        <marker id="arrowVehicle" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
          <path d="M0 0L0 6L6 3z" fill="#f59e42" />
        </marker>
        <marker id="arrowManager" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
          <path d="M0 0L0 6L6 3z" fill="#6f7bf7" />
        </marker>
        <marker id="arrowEmergency" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
          <path d="M0 0L0 6L6 3z" fill="#ef5a6f" />
        </marker>
      </defs>

      <rect width="820" height="500" rx="18" fill="#f8faf9" />
      <rect width="820" height="500" rx="18" fill="url(#minorGrid)" opacity=".75" />
      <path d="M80 75H740V430H80z" fill="#eef2f0" stroke="#cdd8d7" strokeWidth="2" />
      <path d="M96 258H724M410 92V414" stroke="#fff" strokeWidth="38" />
      <path d="M96 258H724M410 92V414" stroke="#d6dfdd" strokeWidth="2" strokeDasharray="7 8" />

      <g filter="url(#softShadow)">
        <rect x="112" y="102" width="176" height="115" rx="12" fill="#dce9e5" stroke="#b9cbc7" />
        <rect x="520" y="106" width="170" height="108" rx="12" fill="#f1e8d8" stroke="#ddcdb4" />
        <rect x="106" y="302" width="188" height="91" rx="12" fill="#e8e7f1" stroke="#cac8db" />
        <rect x="514" y="300" width="182" height="96" rx="12" fill="#e5ece7" stroke="#c4d1c7" />
        <rect x="335" y="187" width="151" height="147" rx="14" fill="#d5e0de" stroke="#aebfbc" />
      </g>

      <g fill="#355159" fontFamily="Arial, sans-serif" textAnchor="middle">
        <text x="200" y="151" fontSize="16" fontWeight="700">生活区</text>
        <text x="200" y="176" fontSize="11" fill="#718488">宿舍 · 食堂 · 更衣</text>
        <text x="605" y="151" fontSize="16" fontWeight="700">材料堆场</text>
        <text x="605" y="176" fontSize="11" fill="#718488">卸料 · 周转</text>
        <text x="200" y="340" fontSize="16" fontWeight="700">项目办公区</text>
        <text x="200" y="364" fontSize="11" fill="#718488">访客 · 管理人员</text>
        <text x="605" y="340" fontSize="16" fontWeight="700">加工区</text>
        <text x="605" y="364" fontSize="11" fill="#718488">钢筋 · 模板</text>
        <text x="410" y="248" fontSize="17" fontWeight="800">核心作业区</text>
        <text x="410" y="274" fontSize="11" fill="#718488">主体施工</text>
      </g>

      <g fill="#17343c" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="700">
        <rect x="60" y="239" width="64" height="38" rx="9" fill="#fff" stroke="#b8c7c5" />
        <text x="92" y="262" textAnchor="middle">人员入口</text>
        <rect x="696" y="239" width="69" height="38" rx="9" fill="#fff" stroke="#b8c7c5" />
        <text x="730" y="262" textAnchor="middle">车辆入口</text>
        <rect x="376" y="52" width="69" height="34" rx="9" fill="#fff" stroke="#ef8796" />
        <text x="410" y="73" textAnchor="middle" fill="#c93d53">应急出口</text>
      </g>

      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="7">
        <path
          d={`M92 258 C150 ${258 - separationOffset}, 167 ${220 - separationOffset}, 218 ${195 - separationOffset} S330 210, 375 245 S500 278, 588 350`}
          stroke="#16b8a6"
          markerEnd="url(#arrowWorker)"
          opacity={pathOpacity("workers")}
        />
        <path
          d={`M730 258 C670 ${258 + separationOffset}, 650 ${218 + separationOffset}, 610 ${188 + separationOffset} S558 238, 520 270 S500 330, 580 352`}
          stroke="#f59e42"
          markerEnd="url(#arrowVehicle)"
          opacity={pathOpacity("vehicles")}
        />
        <path
          d="M92 258 C142 286, 152 330, 206 347 S318 330, 373 285"
          stroke="#6f7bf7"
          markerEnd="url(#arrowManager)"
          opacity={pathOpacity("managers")}
        />
        <path
          d={strategy === "emergency" ? "M590 350 C520 310, 480 236, 410 70" : "M590 350 C520 330, 470 280, 450 220 S425 120, 410 70"}
          stroke="#ef5a6f"
          strokeDasharray="13 10"
          markerEnd="url(#arrowEmergency)"
          opacity={pathOpacity("emergency")}
        />
      </g>

      {strategy !== "separated" && roles.workers && roles.vehicles ? (
        <g>
          <circle cx="528" cy="268" r="15" fill="#fff" stroke="#ef5a6f" strokeWidth="3" />
          <path d="M528 260v9m0 5h.01" stroke="#ef5a6f" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : null}

      <g transform="translate(106 438)">
        {roleOptions.map((role, index) => (
          <g key={role.id} transform={`translate(${index * 156} 0)`} opacity={roles[role.id] ? 1 : 0.28}>
            <line x1="0" x2="22" y1="8" y2="8" stroke={role.color} strokeWidth="5" strokeLinecap="round" />
            <text x="30" y="12" fontFamily="Arial, sans-serif" fontSize="11" fill="#50666c">{role.label}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function MetricCard({
  icon,
  label,
  value,
  suffix,
  note,
  testId,
}: {
  icon: string;
  label: string;
  value: string | number;
  suffix?: string;
  note: string;
  testId?: string;
}) {
  return (
    <article className="rounded-2xl border border-[#e6ecec] bg-white p-4 shadow-[0_8px_26px_rgba(18,43,51,0.045)]">
      <div className="flex items-center gap-2 text-[#73858a]">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#eef7f5] text-[#158f83]">
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-semibold">{label}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <strong data-testid={testId} className="text-2xl font-semibold tracking-[-0.04em] text-[#102e36]">{value}</strong>
        {suffix ? <span className="text-xs font-semibold text-[#73858a]">{suffix}</span> : null}
      </div>
      <p className="mt-1 text-[10px] leading-4 text-[#8b9a9e]">{note}</p>
    </article>
  );
}

export default function FlowWorkspace() {
  const [strategy, setStrategy] = useState<StrategyId>("balanced");
  const [roles, setRoles] = useState<RoleState>(initialRoles);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Array<{ sender: "agent" | "user"; text: string }>>([
    {
      sender: "agent",
      text: "我已识别 5 个功能区、3 个出入口和 4 类流线。当前最大风险位于核心作业区东侧交叉口。",
    },
  ]);
  const metrics = useMemo(() => analyzeStrategy(strategy), [strategy]);
  const activeStrategy = strategies.find((item) => item.id === strategy)!;

  const toggleRole = (role: FlowRole) => {
    setRoles((current) => ({ ...current, [role]: !current[role] }));
  };

  const submitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    setMessages((current) => [
      ...current,
      { sender: "user", text: trimmed },
      {
        sender: "agent",
        text: `${getStrategyInsight(strategy)} 我已将你的问题加入本轮决策记录。`,
      },
    ]);
    setQuestion("");
  };

  return (
    <main className="min-h-screen bg-[#f4f7f6] text-[#17343c]">
      <header className="border-b border-[#dfe7e6] bg-white/95 px-4 backdrop-blur md:px-7">
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold tracking-[-0.03em] text-[#0b2630]">FlowBalance</span>
                <span className="rounded-full bg-[#e8f8f5] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-[#148b80]">Beta</span>
              </div>
              <p className="text-[10px] font-medium tracking-[0.08em] text-[#8b9a9e]">建筑流线智能参谋</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl bg-[#f2f6f5] p-1 md:flex" aria-label="主导航">
            <button className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#15343c] shadow-sm">方案工作台</button>
            <button className="rounded-lg px-4 py-2 text-xs font-medium text-[#74868a]">规范预审</button>
            <button className="rounded-lg px-4 py-2 text-xs font-medium text-[#74868a]">项目报告</button>
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" className="hidden items-center gap-2 rounded-xl border border-[#dce6e4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#496168] sm:flex">
              <Icon name="upload" /> 导入场布图
            </button>
            <button type="button" className="flex items-center gap-2 rounded-xl bg-[#0c2a33] px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(12,42,51,0.18)]">
              生成报告 <Icon name="chevron" />
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1600px] px-4 py-5 md:px-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#809095]">
              <span>项目 2026-08</span><span className="h-1 w-1 rounded-full bg-[#b5c2c4]" /><span>深圳湾科创中心</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-[-0.045em] text-[#0b2932]">施工总平面流线推演</h1>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#dfe8e7] bg-white px-3 py-2 text-[10px] font-medium text-[#667b80]">
            <span className="h-2 w-2 rounded-full bg-[#29b59f] shadow-[0_0_0_4px_#e1f7f3]" />
            图纸已校准 · 1:500
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[248px_minmax(560px,1fr)_320px]">
          <aside className="rounded-[22px] border border-[#e0e8e7] bg-white p-4 shadow-[0_12px_40px_rgba(17,45,53,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#91a0a4]">场景配置</p>
                <h2 className="mt-1 text-sm font-semibold text-[#17343c]">参与角色</h2>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f1f7f5] text-[#418079]"><Icon name="layers" /></span>
            </div>

            <div className="space-y-2.5">
              {roleOptions.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={roles[role.id]}
                  onClick={() => toggleRole(role.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${roles[role.id] ? "border-[#dfe8e7] bg-white" : "border-transparent bg-[#f4f6f5] opacity-55"}`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ color: role.color, backgroundColor: role.soft }}>
                    <Icon name={role.id === "vehicles" ? "route" : role.id === "emergency" ? "alert" : "layers"} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-[#213d44]">{role.label}</span>
                    <span className="mt-0.5 block text-[10px] text-[#8a9a9e]">{role.detail}</span>
                  </span>
                  <span className={`relative h-5 w-9 rounded-full transition ${roles[role.id] ? "bg-[#1bb19f]" : "bg-[#cbd5d3]"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition ${roles[role.id] ? "left-[18px]" : "left-0.5"}`} />
                  </span>
                </button>
              ))}
            </div>

            <div className="my-5 h-px bg-[#edf1f0]" />

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#17343c]">分析时段</h2>
                <span className="text-[10px] font-semibold text-[#148b80]">07:30–09:00</span>
              </div>
              <div className="rounded-xl bg-[#f4f7f6] p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2b464d]"><Icon name="clock" /> 早高峰施工进场</div>
                <p className="mt-1.5 pl-6 text-[10px] leading-4 text-[#819196]">人员集中进入，物料车保持常规频次</p>
              </div>
            </div>

            <button type="button" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#aaccc7] bg-[#eff9f7] py-3 text-xs font-semibold text-[#157f75]">
              <span className="text-base leading-none">＋</span> 添加自定义角色
            </button>
          </aside>

          <div className="space-y-4">
            <section className="rounded-[22px] border border-[#e0e8e7] bg-white p-4 shadow-[0_12px_40px_rgba(17,45,53,0.05)]">
              <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#17343c]">流线方案</span>
                    <span className="rounded-full bg-[#eef7f5] px-2 py-1 text-[9px] font-bold text-[#238c81]">{activeStrategy.name}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#89999d]">{activeStrategy.description}</p>
                </div>
                <div className="w-full lg:w-[430px]">
                  <StrategySelector value={strategy} onChange={setStrategy} />
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[#e0e7e6] bg-[#f8faf9]">
                <div className="absolute left-4 top-4 z-10 rounded-lg border border-white/70 bg-white/90 px-3 py-2 shadow-sm backdrop-blur">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#94a2a5]">实时图层</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#28464d]">多角色路径 + 冲突热区</p>
                </div>
                <SitePlan strategy={strategy} roles={roles} />
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard icon="route" label="平均通行距离" value={metrics.averageDistance} suffix="米" note="按角色频次加权" />
              <MetricCard icon="alert" label="冲突热点" value={metrics.conflictPoints} suffix="处" note="人车时空重叠" testId="conflicts-value" />
              <MetricCard icon="clock" label="应急到达时间" value={metrics.emergencyMinutes} suffix="分钟" note="最不利点估算" />
              <MetricCard icon="trend" label="年度节省工时" value={metrics.annualHoursSaved.toLocaleString("zh-CN")} suffix="h" note="基于 250 个工作日" />
            </section>
          </div>

          <aside className="flex min-h-[680px] flex-col overflow-hidden rounded-[22px] border border-[#dce6e4] bg-white shadow-[0_12px_40px_rgba(17,45,53,0.055)]">
            <div className="border-b border-[#e8eeed] bg-[#0c2a33] p-4 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#193c44] text-[#42d5c0]"><Icon name="spark" /></span>
                  <div>
                    <h2 className="text-sm font-semibold">FlowBalance 参谋</h2>
                    <p className="mt-0.5 text-[9px] text-[#a8c0c4]">正在分析当前场景</p>
                  </div>
                </div>
                <span className="h-2 w-2 rounded-full bg-[#3bd0bb] shadow-[0_0_0_4px_rgba(59,208,187,.15)]" />
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-auto p-4" aria-live="polite">
              <div className="rounded-2xl border border-[#dcebe8] bg-[#f0f8f6] p-3.5">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#148b80]"><Icon name="shield" /> 决策摘要</div>
                <p className="mt-2 text-xs leading-5 text-[#365159]">{getStrategyInsight(strategy)}</p>
                <div className="mt-3 flex items-center gap-2 border-t border-[#d9e9e6] pt-3">
                  <span className="text-[10px] text-[#769095]">安全评分</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#d7e5e2]">
                    <div className="h-full rounded-full bg-[#19ad9e] transition-all" style={{ width: `${metrics.safetyScore}%` }} />
                  </div>
                  <strong className="text-xs text-[#148b80]">{metrics.safetyScore}</strong>
                </div>
              </div>

              {messages.map((message, index) => (
                <div key={`${message.sender}-${index}`} className={message.sender === "user" ? "ml-7 rounded-2xl rounded-br-md bg-[#0d3039] p-3 text-white" : "mr-4 rounded-2xl rounded-bl-md bg-[#f3f6f5] p-3 text-[#3d555b]"}>
                  <p className="text-[11px] leading-[1.65]">{message.text}</p>
                </div>
              ))}

              <div className="rounded-xl border border-[#f1d7b8] bg-[#fff8ef] p-3">
                <div className="flex gap-2">
                  <span className="mt-0.5 text-[#e28a2e]"><Icon name="alert" /></span>
                  <div>
                    <p className="text-[10px] font-semibold text-[#a76525]">需要人工确认</p>
                    <p className="mt-1 text-[10px] leading-4 text-[#9b7854]">图纸未提供东侧道路净宽，消防通行能力暂标记为“证据不足”。</p>
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={submitQuestion} className="border-t border-[#e8eeed] p-3">
              <div className="flex items-center gap-2 rounded-xl border border-[#dce5e4] bg-[#f8faf9] p-1.5 focus-within:border-[#7fc5bb] focus-within:ring-2 focus-within:ring-[#dff4f0]">
                <input
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="询问方案依据或调整目标…"
                  aria-label="询问智能参谋"
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-[11px] text-[#28444b] outline-none placeholder:text-[#9aa8ab]"
                />
                <button type="submit" aria-label="发送问题" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0c2a33] text-white transition hover:bg-[#15404a]">
                  <Icon name="send" />
                </button>
              </div>
              <p className="mt-2 text-center text-[9px] text-[#a0adaf]">所有结论均保留输入参数与计算依据</p>
            </form>
          </aside>
        </div>
      </section>
    </main>
  );
}
