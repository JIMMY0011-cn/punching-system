import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ServerGate } from './components/ServerGate'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import ProfilePage from './pages/ProfilePage'
import ComingSoonPage from './pages/ComingSoonPage'
import ModuleRoutePage from './pages/ModuleRoutePage'

function RequireAuth() {
  const { user, loading, error } = useAuth()
  if (loading) return <ServerGate message="正在连接服务器…" />
  if (error && !user) {
    return (
      <ServerGate
        message={`${error}\n请确认后端已启动，并且手机和电脑在同一个局域网。`}
        onRetry={() => window.location.reload()}
      />
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/checkin"
          element={
            <ComingSoonPage
              title="打卡记录"
              description="打卡记录与历史统计正在接入，接入后可以看到每一次打卡的证据和 AI 评语。"
            />
          }
        />
        <Route
          path="/rank"
          element={
            <ComingSoonPage
              title="小组排行"
              description="小组排行榜正在接入，接入后可以看到队友的连续打卡天数和本周进度。"
            />
          }
        />
        <Route path="/me" element={<ProfilePage />} />
        <Route path="/module/:type" element={<ModuleRoutePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
