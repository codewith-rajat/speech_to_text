import { Formik, Form } from 'formik'
import InputField from '../components/InputField'
import Button from '../components/Button'
import { loginSchema } from '../utils/validationSchemas'
import { mockLogin } from '../utils/auth'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function Login({ onLoginSuccess }){
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  return (
    <div className="form">
      <h2>Login</h2>
      <Formik
        initialValues={{ email:'', password:'' }}
        validationSchema={loginSchema}
        onSubmit={async (values, { resetForm })=>{
          setLoading(true)
          try{
            const user = await mockLogin(values)
            onLoginSuccess(user)
            resetForm()
            navigate('/dashboard')
          }catch(err){
            alert(err.message || 'Login failed')
          }finally{setLoading(false)}
        }}
      >
        {({ isValid })=> (
          <Form>
            <InputField name="email" type="email" label="Email" />
            <InputField name="password" type="password" label="Password" />
            <div style={{display:'flex',gap:8}}>
              <Button type="submit" loading={loading} disabled={!isValid}>Login</Button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  )
}
