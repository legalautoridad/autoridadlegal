import { getPriceDisclaimerText } from '@/lib/pricing/public-helpers';

interface PriceDisclaimerProps {
    validFromDisplay?: string | null;
    className?: string;
}

export function PriceDisclaimer({ validFromDisplay, className }: PriceDisclaimerProps) {
    return (
        <p className={className ?? 'text-xs leading-relaxed text-slate-600'}>
            {getPriceDisclaimerText(validFromDisplay)}
        </p>
    );
}
