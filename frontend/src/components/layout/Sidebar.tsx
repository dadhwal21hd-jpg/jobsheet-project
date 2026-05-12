import { useAuthStore } from '../../store/authStore'
import { useBranchStore } from '../../store/branchStore'
import { BRANCHES } from '../../constants/branches'
import type { Branch } from '../../types/index'
import { NavLink } from 'react-router-dom'

const BRANCH_COLORS: Record<Branch, string> = {
  rs:   'bg-blue-800 text-white',
  kk:   'bg-red-800 text-white',
  raas: 'bg-purple-800 text-white',
}

const BRANCH_DOT: Record<Branch, string> = {
  rs:   'bg-blue-400',
  kk:   'bg-red-400',
  raas: 'bg-purple-400',
}

export default function Sidebar() {
  const { logout, role, userName, allBranches, branches } = useAuthStore()
  const { branch, setBranch } = useBranchStore()

  const isManager = role === 'manager'
  const canSwitch = allBranches || branches.length > 1

  const NAV = [
    ...(isManager ? [
      { section: 'Orders', items: [
        { label: 'New Order Form', path: '/order-form', icon: '⊞' },
        { label: 'All Orders',     path: '/orders',     icon: '≡' },
      ]},
    ] : [
      { section: 'Orders', items: [
        { label: 'All Orders', path: '/orders', icon: '≡' },
      ]},
    ]),
    { section: 'Job Sheets', items: [
      { label: 'New Job Sheet',  path: '/job-sheet',  icon: '✦' },
      { label: 'All Job Sheets', path: '/job-sheets', icon: '≡' },
    ]},
    ...(isManager ? [
      { section: 'Masters', items: [
        { label: 'Cut Style Master', path: '/cut-styles', icon: '◈' },
        { label: 'Style Database',   path: '/style-db',   icon: '◇' },
      ]},
    ] : []),
  ]

  const visibleBranches = BRANCHES.filter((b) =>
    allBranches || branches.includes(b.code as Branch)
  )

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-56 bg-gray-950 flex flex-col z-50">

      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="font-bold text-white text-lg tracking-tight">KK Systems</div>
        <div className="text-gray-500 text-xs tracking-widest uppercase mt-1 font-mono">
          Production Management
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-3 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {userName?.[0] ?? '?'}
          </div>
          <div>
            <div className="text-white text-xs font-semibold">{userName}</div>
            <div className="text-gray-500 text-xs font-mono capitalize">{role}</div>
          </div>
        </div>
      </div>

      {/* Branch */}
      <div className="p-3 border-b border-gray-800">
        <div className="text-gray-600 text-xs uppercase tracking-widest px-2 mb-2 font-mono">
          Branch
        </div>
        {visibleBranches.map((b) => (
          <div
            key={b.code}
            onClick={() => canSwitch ? setBranch(b.code as Branch) : undefined}
            className={`flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm font-medium mb-1 transition-all
              ${branch === b.code
                ? BRANCH_COLORS[b.code as Branch]
                : canSwitch
                  ? 'text-gray-500 hover:bg-gray-800 hover:text-white cursor-pointer'
                  : 'text-gray-600 cursor-default'
              }`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${BRANCH_DOT[b.code as Branch]}`} />
            {b.name}
            {branch === b.code && (
              <span className="ml-auto text-xs opacity-50 font-mono">active</span>
            )}
          </div>
        ))}
        {canSwitch && (
          <div className="text-xs text-gray-600 font-mono px-2 mt-1">
            Click to switch branch
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3">
        {NAV.map((section) => (
          <div key={section.section} className="mb-4">
            <div className="text-gray-600 text-xs uppercase tracking-widest px-2 mb-1 font-mono">
              {section.section}
            </div>
            {section.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm mb-0.5 transition-all
                  ${isActive
                    ? 'bg-gray-800 text-white font-medium'
                    : 'text-gray-500 hover:bg-gray-800 hover:text-gray-200'
                  }`
                }
              >
                <span className="w-4 text-center text-xs">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-gray-800 space-y-2">
        {isManager && (
          <NavLink
            to="/setup"
            className={({ isActive }) =>
              `block w-full text-center py-2 rounded-md text-xs border transition-all
              ${isActive
                ? 'border-gray-500 text-gray-300'
                : 'border-gray-700 text-gray-500 hover:border-gray-500 hover:text-gray-300'
              }`
            }
          >
            ⚙ Setup
          </NavLink>
        )}
        <button
          onClick={logout}
          className="block w-full text-center py-2 rounded-md text-xs border border-gray-700 text-gray-500 hover:border-red-700 hover:text-red-400 transition-all"
        >
          ⏻ Logout — {userName}
        </button>
      </div>

    </aside>
  )
}