import { PolicyScreen } from '../components/PolicyScreen';
import { PRIVACY_POLICY } from '../lib/policies';

export default function PrivacyPolicyScreen() {
  return <PolicyScreen policy={PRIVACY_POLICY} />;
}
