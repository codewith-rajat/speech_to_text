// Simple client-side mock auth using localStorage
const KEY = 'authUser'

export function getUser(){
  try{
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  }catch(e){return null}
}

export function mockRegister({ fullName, email, password }){
  return new Promise((resolve)=>{
    const user = { fullName, email }
    localStorage.setItem(KEY, JSON.stringify(user))
    // simulate network
    setTimeout(()=> resolve(user), 600)
  })
}

export function mockLogin({ email, password }){
  return new Promise((resolve, reject)=>{
    const stored = getUser()
    // naive: if stored email matches, accept. Otherwise create a minimal user.
    setTimeout(()=>{
      if (stored && stored.email === email) return resolve(stored)
      // for demo, accept any credentials and store a user
      const user = { fullName: 'Demo User', email }
      localStorage.setItem(KEY, JSON.stringify(user))
      return resolve(user)
    }, 600)
  })
}

export function logout(){
  localStorage.removeItem(KEY)
}

export function clearAuth(){ localStorage.removeItem(KEY) }
