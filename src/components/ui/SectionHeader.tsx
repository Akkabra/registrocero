import { ReactNode } from 'react';

interface SectionHeaderProps {
  index?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function SectionHeader({
  index,
  title,
  subtitle,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#F2F0E9]/10">
      <div className="min-w-0">
        <div className="flex items-baseline gap-2.5">
          {index && (
            <span className="font-mono text-xs text-[#F5C400] tabular-nums">
              {index}
            </span>
          )}
          <h2 className="font-sans text-sm font-semibold tracking-[0.06em] text-[#F2F0E9]">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-[#777777] leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
