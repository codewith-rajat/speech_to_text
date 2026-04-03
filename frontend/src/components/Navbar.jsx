import { Link } from 'react-router-dom'
import { FiLogOut } from 'react-icons/fi'

export default function Navbar({ user, onLogout }){
  return (
    <nav className="nav">
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <strong>Auth Demo</strong>
        <div className="links">
          {!user && <Link to="/login">Login</Link>}
          {!user && <Link to="/register">Register</Link>}
          {user && <Link to="/dashboard">Dashboard</Link>}
        </div>
      </div>
      <div>
        {user ? (
          <button onClick={onLogout} className="btn ghost" title="Logout"><FiLogOut style={{verticalAlign:'middle',marginRight:6}}/>Logout</button>
        ) : null}
      </div>
    </nav>
  )
}
