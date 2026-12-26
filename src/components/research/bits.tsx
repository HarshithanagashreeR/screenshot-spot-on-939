import { Check, CircleDashed, FlaskConical, type LucideIcon } from "lucide-react";

export function PageHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">QUANTUMMIND / EEG RESEARCH</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {children && <div className="heading-actions">{children}</div>}
    </div>
  );
}

export function Banner({
  icon: Icon,
  title,
  children,
  tag,
  tone = "info",
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  tag?: string;
  tone?: "info" | "warning";
}) {
  return (
    <div className={`research-banner ${tone}`}>
      <Icon size={18} />
      <div>
        <div className="banner-title">{title}</div>
        <p className="banner-copy">{children}</p>
      </div>
      {tag && <span className="banner-tag">{tag}</span>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  suffix,
  note,
  icon: Icon,
  verified = true,
}: {
  label: string;
  value: string;
  suffix?: string;
  note: string;
  icon?: LucideIcon;
  verified?: boolean;
}) {
  return (
    <div className="stat-card">
      <div className="stat-label">
        {label}
        {Icon && <Icon strokeWidth={1.5} />}
      </div>
      <div className="stat-value">
        {value}
        {suffix && <span>{suffix}</span>}
      </div>
      <div className="stat-note">
        {verified ? <Check /> : <CircleDashed />}
        {note}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-results">
      <FlaskConical size={27} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function SectionHead({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function KeyValues({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="protocol-list">
      {rows.map((row) => (
        <div className="protocol-row" key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
