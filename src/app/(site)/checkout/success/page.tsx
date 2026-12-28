import { getPublicPricing, getServicePricing } from '@/lib/pricing/public';
import { CheckoutSuccessClient } from './CheckoutSuccessClient';

export default async function CheckoutSuccessPage() {
    const pricing = await getPublicPricing();
    const baseFee = pricing.available ? getServicePricing(pricing, 'alcoholemia')?.base : null;
    return <CheckoutSuccessClient defaultBasePrice={baseFee?.amount ?? 0} />;
}
