import { getPublicPricing, getServicePricing } from '@/lib/pricing/public';
import { CheckoutSummaryClient } from './CheckoutSummaryClient';

export default async function CheckoutSummaryPage() {
    const pricing = await getPublicPricing();
    const baseFee = pricing.available ? getServicePricing(pricing, 'alcoholemia')?.base : null;
    return <CheckoutSummaryClient defaultBasePrice={baseFee?.amount ?? 0} />;
}
