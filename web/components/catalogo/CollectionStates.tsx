import { ViewTransition, type ReactNode } from "react";

export function CollectionHeading({ children }: { children: ReactNode }) {
  return <ViewTransition enter="polish-heading-in" exit="polish-heading-out" default="none">{children}</ViewTransition>;
}

export function CollectionEmpty({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return <section className="catalog-empty polish-empty glass">
    <div><h2>{title}</h2><p>{children}</p>{action}</div>
  </section>;
}

export function CollectionLoading({ label }: { label: string }) {
  return <ViewTransition exit="polish-heading-out" default="none"><div className="polish-loading glass" role="status">
    <span>{label}</span>
    <div className="polish-loading-track" aria-hidden="true" />
  </div></ViewTransition>;
}
