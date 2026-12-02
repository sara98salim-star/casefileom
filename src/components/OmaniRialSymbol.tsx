import React from 'react';

interface OmaniRialSymbolProps {
  className?: string;
  useEmblem?: boolean;
  fallbackText?: string;
}

/**
 * الرمز الرسمي الجديد للريال العُماني (البنك المركزي العُماني)
 * متطابق مع الشكل الهندسي المعتمد في الصورة المرفقة
 */
export const OmaniRialSymbol: React.FC<OmaniRialSymbolProps> = ({
  className = 'w-4 h-4',
  useEmblem = true,
  fallbackText = 'ر.ع'
}) => {
  if (!useEmblem) {
    return <span className="font-bold">{fallbackText}</span>;
  }

  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 align-middle ${className}`}
      aria-label="ريال عُماني"
      role="img"
    >
      <title>ريال عُماني (ر.ع)</title>
      {/* Curved upper crest (العين العلوية) flowing into diagonal spine */}
      <path
        d="M52 14 C64 4, 82 10, 82 28 C82 37, 75 43, 66 44 L98 44 L89 58 L40 58 C34 58, 30 53, 32 47 C36 33, 42 22, 52 14 Z M64 23 C59 23, 55 28, 53 36 L67 36 C71 36, 73 33, 73 29 C73 25, 69 23, 64 23 Z"
        fill="currentColor"
      />
      {/* Upper slanted parallel bar */}
      <path
        d="M16 44 L106 44 L98 57 L8 57 Z"
        fill="currentColor"
      />
      {/* Lower slanted parallel bar */}
      <path
        d="M8 66 L98 66 L90 79 L0 79 Z"
        fill="currentColor"
      />
    </svg>
  );
};

interface PriceDisplayProps {
  amount: number;
  decimals?: number;
  currencySymbol?: string;
  useNewSymbol?: boolean;
  amountClassName?: string;
  symbolClassName?: string;
  compact?: boolean;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  amount,
  decimals,
  currencySymbol = 'ر.ع',
  useNewSymbol = true,
  amountClassName = '',
  symbolClassName = 'w-4 h-4',
  compact = false
}) => {
  const num = Number(amount) || 0;
  const fixedDecimals = typeof decimals === 'number'
    ? decimals
    : compact
    ? (num % 1 === 0 ? 0 : 3)
    : 3;

  const isOmaniRial = !currencySymbol || currencySymbol === 'ر.ع' || currencySymbol === 'OMR';

  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <span className={amountClassName}>{num.toFixed(fixedDecimals)}</span>
      {isOmaniRial && useNewSymbol ? (
        <OmaniRialSymbol className={symbolClassName} useEmblem={true} />
      ) : (
        <span>{currencySymbol || 'ر.ع'}</span>
      )}
    </span>
  );
};
