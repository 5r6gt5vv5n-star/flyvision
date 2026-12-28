import Workspace, { Profile } from "./Workspace";
import ImageField from "./ImageField";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";

export function AdminShell({
  active,
  email,
  children,
}: {
  active: string;
  email: string;
  children: React.ReactNode;
}) {
  return (
    <Workspace
      active={active}
      logout={logoutAction}
      account={
        <Profile name={email} role="Администратор">
          <Link href="/admin/settings">Настройки</Link>
          <form action={logoutAction}>
            <button>Выйти</button>
          </form>
        </Profile>
      }
    >
      {children}
    </Workspace>
  );
}

export function AdminPageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="admin-page-heading">
      {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

export function AdminNotice({
  type = "success",
  children,
}: {
  type?: "success" | "error";
  children: React.ReactNode;
}) {
  return (
    <p className={`admin-notice admin-notice--${type}`} role="status">
      {children}
    </p>
  );
}

export function AdminField({
  label,
  name,
  defaultValue = "",
  type = "text",
  placeholder,
  required = false,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  if (
    [
      "photoUrl",
      "coverUrl",
      "posterUrl",
      "homeImage",
      "homeLogo",
      "home2026Image",
      "concertImage",
      "heroUrl",
      "logoUrl",
    ].includes(name)
  )
    return <ImageField name={name} label={label} defaultValue={String(defaultValue)} />;
  return (
    <label className="admin-field">
      <span>
        {label}
        {required && " *"}
      </span>
      <input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} required={required} />
    </label>
  );
}
