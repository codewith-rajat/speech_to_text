import { useState } from 'react';
import axios from 'axios';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { showToast } from './utils/toast';

const API = 'http://localhost:5000/api/auth';

const fieldClass = 'w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-300';
const labelClass = 'text-sm font-medium mb-1';
const cardClass = 'bg-white shadow-sm rounded-lg p-6';

export function Login({ onSuccess, onForgot }) {
  return (
    <div className={cardClass}>
      <h2 className="text-2xl font-semibold mb-4">Welcome back</h2>
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={Yup.object({ email: Yup.string().email().required('Email required'), password: Yup.string().required('Password required') })}
    onSubmit={async (vals, { setSubmitting, setErrors }) => {
          try {
            const res = await axios.post(`${API}/login`, vals);
      // persist token locally for API calls
      const userObj = { email: res.data.email, token: res.data.token };
      localStorage.setItem('auth', JSON.stringify(userObj));
      onSuccess(userObj);
          } catch (err) {
            setErrors({ server: err.response?.data?.error || err.message });
          } finally { setSubmitting(false); }
        }}
      >
        {({ isSubmitting, isValid, errors }) => (
          <Form className="space-y-4" noValidate>
            <div>
              <label className={labelClass}>Email</label>
              <Field name="email" className={fieldClass} aria-required="true" />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="email" /></div>
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <Field name="password" type="password" className={fieldClass} aria-required="true" />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="password" /></div>
            </div>
            <div className="text-sm text-red-600"><ErrorMessage name="server" /> </div>
            <div className="flex items-center justify-between">
              <button type="submit" disabled={!isValid || isSubmitting} className="bg-teal-500 text-white px-4 py-2 rounded-md hover:bg-teal-600 disabled:opacity-60">{isSubmitting ? 'Signing in...' : 'Login'}</button>
              <a className="text-sm text-teal-600 hover:underline" href="#forgot" onClick={(e)=>{e.preventDefault(); if (typeof onForgot === 'function') onForgot();}}>Forgot?</a>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}

export function Signup({ onSuccess }) {
  return (
    <div className={cardClass}>
      <h2 className="text-2xl font-semibold mb-4">Create an account</h2>
      <Formik
        initialValues={{ email: '', password: '', confirm: '' }}
        validationSchema={Yup.object({ email: Yup.string().email().required('Email required'), password: Yup.string().min(6,'Min 6 chars').required('Password required'), confirm: Yup.string().oneOf([Yup.ref('password')], 'Passwords must match').required('Confirm password') })}
        onSubmit={async (vals, { setSubmitting, setErrors }) => {
          try {
            // create account
            await axios.post(`${API}/signup`, { email: vals.email, password: vals.password });
            // auto-login after signup to redirect to dashboard
            const loginRes = await axios.post(`${API}/login`, { email: vals.email, password: vals.password });
            const userObj = { email: loginRes.data.email, token: loginRes.data.token };
            localStorage.setItem('auth', JSON.stringify(userObj));
            onSuccess(userObj);
          } catch (err) { setErrors({ server: err.response?.data?.error || err.message }); } finally { setSubmitting(false); }
        }}
      >
        {({ isSubmitting, isValid }) => (
          <Form className="space-y-4" noValidate>
            <div>
              <label className={labelClass}>Email</label>
              <Field name="email" className={fieldClass} aria-required="true" />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="email" /></div>
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <Field name="password" type="password" className={fieldClass} aria-required="true" />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="password" /></div>
            </div>
            <div>
              <label className={labelClass}>Confirm</label>
              <Field name="confirm" type="password" className={fieldClass} aria-required="true" />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="confirm" /></div>
            </div>
            <div className="text-sm text-red-600"><ErrorMessage name="server" /> </div>
            <div className="flex justify-end">
              <button type="submit" disabled={!isValid || isSubmitting} className="bg-teal-500 text-white px-4 py-2 rounded-md hover:bg-teal-600 disabled:opacity-60">{isSubmitting ? 'Creating...' : 'Sign up'}</button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}

export function Forgot() {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState(null);
  return (
    <div className={cardClass}>
      <h2 className="text-2xl font-semibold mb-4">Forgot Password</h2>
  {!sent ? (
        <Formik
          initialValues={{ email: '' }}
          validationSchema={Yup.object({ email: Yup.string().email().required('Email required') })}
            onSubmit={async (vals, { setSubmitting }) => {
            try {
              await axios.post(`${API}/forgot`, vals);
              // Do not reveal account existence to the user
              setMessage('If an account exists for that email, a reset link has been sent.');
              showToast('If account exists, check email', 'info');
              setSent(true);
            } catch (err) { console.error(err); showToast('Failed to request reset', 'error'); }
            setSubmitting(false);
          }}
        >
          {({ isSubmitting, isValid }) => (
            <Form className="space-y-4" noValidate>
              <div>
                <label className={labelClass}>Email</label>
                <Field name="email" className={fieldClass} aria-required="true" />
                <div className="text-sm text-red-600 mt-1"><ErrorMessage name="email" /></div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={!isValid || isSubmitting} className="bg-teal-500 text-white px-4 py-2 rounded-md">Send reset</button>
              </div>
            </Form>
          )}
        </Formik>
      ) : (
        <div>
          {/* Do not display the reset token in the UI; show only the password reset form */}
          <div className="text-sm text-gray-700">{message || 'If an account exists, a reset link has been sent.'}</div>
          <div className="mt-4">
            <Reset />
          </div>
        </div>
      )}
    </div>
  );
}

export function Reset({ token: pre }) {
  return (
    <div className={cardClass}>
      <h3 className="text-xl font-semibold mb-3">Reset Password</h3>
      <Formik
        // keep token in form state but do not render an input; token should come from URL or an email link
        initialValues={{ token: pre || '', password: '' }}
        validationSchema={Yup.object({ password: Yup.string().min(6,'Min 6 chars').required('Password required') })}
        onSubmit={async (vals, { setSubmitting, setErrors }) => {
          try {
            // attempt to get token from props or URL
            let token = vals.token || pre || '';
            if (!token) {
              try {
                const qp = new URLSearchParams(window.location.search);
                token = qp.get('token') || '';
              } catch (e) { token = '' }
            }
            if (!token) {
              setErrors({ server: 'Missing reset token. Please use the link sent to your email.' });
              setSubmitting(false);
              return;
            }

            await axios.post(`${API}/reset`, { token, password: vals.password });
            if (typeof window.__onResetSuccess === 'function') window.__onResetSuccess();
            alert('Password reset. Please login.');
          } catch (err) { setErrors({ server: err.response?.data?.error || err.message }); }
          setSubmitting(false);
        }}
      >
        {({ isSubmitting, isValid }) => (
          <Form className="space-y-4" noValidate>
            <div>
              <label className={labelClass}>New password</label>
              <Field name="password" type="password" className={fieldClass} />
              <div className="text-sm text-red-600 mt-1"><ErrorMessage name="password" /></div>
            </div>
            <div className="text-sm text-red-600"><ErrorMessage name="server" /> </div>
            <div className="flex justify-end">
              <button type="submit" disabled={!isValid || isSubmitting} className="bg-teal-500 text-white px-4 py-2 rounded-md">Reset</button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  // expose a global callback so Reset can signal success and switch to login
  window.__onResetSuccess = () => setMode('login');
  const onSuccess = (data) => onAuth(data);
  return (
    <div className="max-w-lg mx-auto p-4">
      <div className="flex justify-center gap-2 mb-6">
        <button onClick={() => setMode('login')} className={`px-4 py-2 rounded-md ${mode==='login' ? 'bg-teal-600 text-white' : 'bg-white border'}`}>Login</button>
        <button onClick={() => setMode('signup')} className={`px-4 py-2 rounded-md ${mode==='signup' ? 'bg-teal-600 text-white' : 'bg-white border'}`}>Signup</button>
        <button onClick={() => setMode('forgot')} className={`px-4 py-2 rounded-md ${mode==='forgot' ? 'bg-teal-600 text-white' : 'bg-white border'}`}>Forgot</button>
      </div>
  {mode === 'login' && <Login onSuccess={onSuccess} onForgot={() => setMode('forgot')} />}
      {mode === 'signup' && <Signup onSuccess={onSuccess} />}
      {mode === 'forgot' && <Forgot />}
    </div>
  );
}
