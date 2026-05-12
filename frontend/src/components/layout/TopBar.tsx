import { useBranchStore } from '../../store/branchStore'

export default function TopBar() {
  const { branch, orderType } = useBranchStore()

  return (
    <div className="h-10 bg-white border-b border-gray-200 flex items-center px-6 gap-4 text-xs text-gray-400 font-mono">
      <span>KK Production System</span>
      <span className="text-gray-300">·</span>
      <span className="uppercase tracking-widest">{branch}</span>
      <span className="text-gray-300">·</span>
      <span>{orderType}</span>
    </div>
  )
}