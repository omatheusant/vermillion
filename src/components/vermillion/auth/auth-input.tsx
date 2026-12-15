"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { fieldInputClassName } from "../form-field";

export function AuthInput({ type, ...props }: ComponentProps<"input">) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const Icon = password ? LockKeyhole : type === "email" ? Mail : UserRound;
  const Toggle = visible ? EyeOff : Eye;
  const field = props.id === "confirmPassword" ? "confirmação de senha" : "senha";

  return (
    <div className="auth-control">
      <Icon size={18} aria-hidden />
      <input {...props} type={password && visible ? "text" : type} className={fieldInputClassName} />
      {password && (
        <button
          type="button"
          aria-label={(visible ? "Ocultar " : "Mostrar ") + field}
          aria-controls={props.id}
          onClick={() => setVisible((value) => !value)}
        >
          <Toggle size={20} aria-hidden />
        </button>
      )}
    </div>
  );
}
