import { Formik, Form } from 'formik'
import InputField from '../components/InputField'
import Button from '../components/Button'
import { registerSchema } from '../utils/validationSchemas'
import { mockRegister } from '../utils/auth'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function Register({ onRegisterSuccess }){
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  return (
    <div className="form">
      <h2>Register</h2>
      <Formik
        initialValues={{ fullName:'', email:'', password:'', confirmPassword:'' }}
        validationSchema={registerSchema}
        onSubmit={async (values, { resetForm })=>{
          setLoading(true)
          try{
            const user = await mockRegister(values)
            onRegisterSuccess(user)
            resetForm()
            navigate('/dashboard')
          }catch(err){
            alert(err.message || 'Registration failed')
          }finally{setLoading(false)}
        }}
      >
        {({ isValid })=> (
          <Form>
            <InputField name="fullName" type="text" label="Full name" />
            <InputField name="email" type="email" label="Email" />
            <InputField name="password" type="password" label="Password" />
            <InputField name="confirmPassword" type="password" label="Confirm Password" />
            <div style={{display:'flex',gap:8}}>
              <Button type="submit" loading={loading} disabled={!isValid}>Register</Button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  )
}
