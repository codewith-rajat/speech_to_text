import { Routes, Route, Navigate } from 'react-router-dom'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import NotFound from '../pages/NotFound'
import ProtectedRoute from '../components/ProtectedRoute'

export default function AppRouter({ user, onLoginSuccess }){
  return (
    <Routes>
      <Route path="/" element={ user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace /> } />
      <Route path="/login" element={<Login onLoginSuccess={onLoginSuccess} />} />
      <Route path="/register" element={<Register onRegisterSuccess={onLoginSuccess} />} />
      <Route path="/dashboard" element={<ProtectedRoute user={user}><Dashboard user={user} /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
