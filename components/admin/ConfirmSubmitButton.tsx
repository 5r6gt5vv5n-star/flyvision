"use client";

export default function ConfirmSubmitButton({
  children,
  className,
  message,
}: {
  children: React.ReactNode;
  className: string;
  message: string;
}) {
  return (
    <button className={className} type="submit" onClick={(event) => {
      if (!window.confirm(message)) event.preventDefault();
    }}>
      {children}
    </button>
  );
}
