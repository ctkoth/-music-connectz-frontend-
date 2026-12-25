import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export default function PasswordField({ value, onChange, placeholder, autoComplete, id }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
      <input
        id={id}
        className="neon-input pl-10 pr-11"
        type={show ? "text" : "password"}
        placeholder={placeholder}
        // A visible <label htmlFor> names the field when there is one; the placeholder
        // is only the fallback for callers that have not been given a label yet.
        aria-label={id ? undefined : placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required
        minLength={8}
      />
      <button type="button" aria-label={show ? "Hide password" : "View password"}
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/55 hover:text-white">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
