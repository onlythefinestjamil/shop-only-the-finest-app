import { PolicyScreen } from '../components/PolicyScreen';
import { SHIPPING_POLICY } from '../lib/policies';

export default function ShippingPolicyScreen() {
  return <PolicyScreen policy={SHIPPING_POLICY} />;
}
