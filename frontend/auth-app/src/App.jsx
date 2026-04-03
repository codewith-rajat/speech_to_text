import { useState, useEffect } from 'react'
import AppRouter from './routes/AppRouter'
import Navbar from './components/Navbar'
import { getUser, logout } from './utils/auth'

export default function App(){
  const [user, setUser] = useState(getUser())

  useEffect(()=>{
    setUser(getUser())
  },[])

  const handleLogout = ()=>{
    logout()
    setUser(null)
  }

  const onLoginSuccess = (userObj)=>{
    setUser(userObj)
  }

  return (
    <div className="container">
      <Navbar user={user} onLogout={handleLogout} />
      <main style={{marginTop:16}}>
        <AppRouter user={user} onLoginSuccess={onLoginSuccess} />
      </main>
      <div className="footer">Demo app • client-side only • React + Formik + Yup</div>
    </div>
  )
}
