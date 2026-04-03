import { useField } from 'formik'

export default function InputField({ label, ...props }){
  const [field, meta] = useField(props)
  return (
    <div className="field">
      {label && <label style={{fontSize:14,marginBottom:6}}>{label}</label>}
      <input {...field} {...props} />
      {meta.touched && meta.error ? <div className="error">{meta.error}</div> : null}
    </div>
  )
}
