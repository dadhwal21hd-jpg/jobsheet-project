import { useBranchStore } from '../../store/branchStore'
import type { Branch } from '../../types/index'

interface Props {
  title: string
  subtitle?: string
  right?: React.ReactNode
}

const BRANCH_TAG: Record<Branch, { label: string; className: string }> = {
  rs:   { label: 'R-Studio', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  kk:   { label: 'KK',       className: 'bg-red-100 text-red-800 border-red-200' },
  raas: { label: 'Raas',     className: 'bg-purple-100 text-purple-800 border-purple-200' },
}

export default function PageHeader({ title, subtitle, right }: Props) {
  const { branch } = useBranchStore()
  const tag = BRANCH_TAG[branch]

  return (
    <div className="flex items-start justify-between mb-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border mt-2 ${tag.className}`}>
          ● {tag.label}
        </span>
      </div>
      {right && <div>{right}</div>}
    </div>
  )
}