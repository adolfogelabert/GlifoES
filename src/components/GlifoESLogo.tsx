import React from 'react';

interface GlifoESLogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official GlifoES vector isotipo & wordmark:
 * - Blue bounding box (#2563EB) with 4 square corner nodes
 * - Two horizontal green guide lines (#10B981)
 * - Lowercase 'n' in crisp light gray/white (#E2E8F0)
 * - Floating blue virgulilla '~' (#3B82F6)
 * - Optional wordmark: "Glifo" bold white + "ES" inside rounded #2563EB badge
 */
export const GlifoESLogo: React.FC<GlifoESLogoProps> = ({
  showWordmark = true,
  size = 'md',
  className = '',
}) => {
  const iconDims =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-base';
  const badgeSize =
    size === 'sm'
      ? 'text-[11px] px-1.5 py-0.5 rounded'
      : size === 'lg'
        ? 'text-lg px-2 py-0.5 rounded-lg'
        : 'text-xs px-1.5 py-0.5 rounded-md';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        {/* Outer Blue Bounding Box */}
        <rect
          x="6"
          y="6"
          width="52"
          height="52"
          stroke="#2563EB"
          strokeWidth="2.5"
        />

        {/* Horizontal Green Typographic Guides (x-height & baseline) */}
        <line x1="7.5" y1="26" x2="56.5" y2="26" stroke="#10B981" strokeWidth="1.4" />
        <line x1="7.5" y1="51" x2="56.5" y2="51" stroke="#10B981" strokeWidth="1.4" />

        {/* 4 Square Corner Nodes */}
        <rect x="2.5" y="2.5" width="7" height="7" rx="1.4" fill="#2563EB" />
        <rect x="54.5" y="2.5" width="7" height="7" rx="1.4" fill="#2563EB" />
        <rect x="2.5" y="54.5" width="7" height="7" rx="1.4" fill="#2563EB" />
        <rect x="54.5" y="54.5" width="7" height="7" rx="1.4" fill="#2563EB" />

        {/* Lowercase 'n' in crisp light slate/white */}
        <path
          d="M17.5 51V26.2H25.2V30.1C26.9 27.3 30.1 25.4 34.4 25.4C41.8 25.4 46.2 30.1 46.2 37.9V51H38.2V39.2C38.2 34.8 35.9 32.3 32.1 32.3C28.2 32.3 25.5 34.9 25.5 39.4V51H17.5Z"
          fill="#E2E8F0"
        />

        {/* Floating Blue Virgulilla (~) */}
        <path
          d="M21 20.8C22.4 15.8 26.2 13.6 30.5 15.5C34.2 17.2 37.5 17.1 39.4 13.2L44.2 14.8C42.1 20.6 37.7 22.7 32.7 20.5C29.4 19 26.9 19.2 25.7 22.3L21 20.8Z"
          fill="#3B82F6"
        />
      </svg>

      {showWordmark && (
        <span className="inline-flex items-center gap-1 whitespace-nowrap leading-none">
          <span className={`${textSize} font-bold tracking-tight text-[#F8FAFC]`}>
            Glifo
          </span>
          <span
            className={`${badgeSize} bg-[#2563EB] font-bold tracking-tight text-white leading-none`}
          >
            ES
          </span>
        </span>
      )}
    </span>
  );
};
