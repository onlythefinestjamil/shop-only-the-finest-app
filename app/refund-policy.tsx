import { PolicyScreen } from '../components/PolicyScreen';
import { REFUND_POLICY } from '../lib/policies';

export default function RefundPolicyScreen() {
  return <PolicyScreen policy={REFUND_POLICY} />;
}
