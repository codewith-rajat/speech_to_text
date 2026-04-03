export default function Dashboard({ user, onLogout }){
  const dummy = [
    { id:1, title:'Weekly Sales', value:'$12,400' },
    { id:2, title:'Active Users', value:'1,240' },
    { id:3, title:'New Signups', value:'84' },
  ]
  return (
    <div>
      <h2>Welcome, {user?.fullName || user?.name || user?.email}!</h2>
      <p style={{color:'#6b7280'}}>This is your dashboard. Below is some dummy data.</p>
      <div className="card-grid">
        {dummy.map(d=> (
          <div className="card" key={d.id}>
            <h3>{d.title}</h3>
            <p style={{fontSize:18,fontWeight:600}}>{d.value}</p>
          </div>
        ))}
      </div>
      <div style={{marginTop:12}}>
        <button className="btn" onClick={onLogout}>Logout</button>
      </div>
    </div>
  )
}
