import type { ReactNode } from "react";

interface CardProps {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Card({ title, children, footer }: CardProps) {
  return (
    <section className="card h-100 shadow-sm">
      <div className="card-body">
        <h2 className="card-title h5">{title}</h2>
        {children}
      </div>
      {footer && <div className="card-footer bg-white">{footer}</div>}
    </section>
  );
}
