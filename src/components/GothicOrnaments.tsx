export function CrescentMoonMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M17.2 14.8A7.2 7.2 0 0 1 9.2 6.8a7.2 7.2 0 1 0 9.6 9.6 6.8 6.8 0 0 1-1.6-1.6Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 5.2v2.2M15.4 6.3h2.2"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LaceDivider({ label }: { label?: string }) {
  return (
    <div className="my-10 flex items-center gap-4" aria-hidden="true">
      <div className="h-px flex-1 lace-divider" />
      <div className="flex items-center gap-2 text-[#C58BA8]/70">
        <svg viewBox="0 0 32 14" className="h-3.5 w-8" fill="none">
          <path
            d="M1 7h9M22 7h9M16 2l3 5-3 5-3-5 3-5Z"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="16" cy="7" r="1.2" fill="currentColor" />
        </svg>
        {label && (
          <span className="font-serif text-sm italic tracking-wide text-[#A99AAE]">{label}</span>
        )}
      </div>
      <div className="h-px flex-1 lace-divider" />
    </div>
  );
}

export function RoseFiligree({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 4.5c2.2 0 4 1.6 4 3.6 0 2.1-1.8 3.9-4 5.4-2.2-1.5-4-3.3-4-5.4 0-2 1.8-3.6 4-3.6Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M12 7c.9 0 1.6.7 1.6 1.5S12.9 10 12 10s-1.6-.7-1.6-1.5S11.1 7 12 7ZM12 13.5V20M9 17c1.2-.2 2.2.3 3 1.2M15 16c-1.2-.2-2.2.3-3 1.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
