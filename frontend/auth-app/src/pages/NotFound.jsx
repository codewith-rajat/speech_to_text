import { Link } from 'react-router-dom'
export default function NotFound(){
  return (
    <div className="form">
      <h2>404 — Not Found</h2>
      <p>The page you are looking for doesn't exist.</p>
      <Link to="/">Go Home</Link>
    </div>
  )
}
