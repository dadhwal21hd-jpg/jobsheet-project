import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import LoginPage from './components/layout/LoginPage'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'

import OrderFormPage      from './pages/OrderFormPage'
import OrdersListPage     from './pages/OrdersListPage'
import JobSheetPage       from './pages/JobSheetPage'
import JobSheetsListPage  from './pages/JobSheetsListPage'
import CutStyleMasterPage from './pages/CutStyleMasterPage'
import StyleDatabasePage  from './pages/StyleDatabasePage'
import WIPDashboardPage   from './pages/WIPDashboardPage'
import SetupPage          from './pages/SetupPage'

export default function App() {
  const { isLoggedIn } = useAuthStore()

  if (!isLoggedIn) return <LoginPage />

  return (
    <BrowserRouter>
      <div className="flex h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex flex-col ml-56 overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-y-auto p-8">
            <Routes>
              <Route path="/" element={<Navigate to="/order-form" replace />} />
              <Route path="/order-form"  element={<OrderFormPage />} />
              <Route path="/orders"      element={<OrdersListPage />} />
              <Route path="/job-sheet"   element={<JobSheetPage />} />
              <Route path="/job-sheets"  element={<JobSheetsListPage />} />
              <Route path="/cut-styles"  element={<CutStyleMasterPage />} />
              <Route path="/style-db"    element={<StyleDatabasePage />} />
              <Route path="/wip"         element={<WIPDashboardPage />} />
              <Route path="/setup"       element={<SetupPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}