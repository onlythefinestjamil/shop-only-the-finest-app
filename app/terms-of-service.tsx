import { PolicyScreen } from '../components/PolicyScreen';
import { TERMS_POLICY } from '../lib/policies';

export default function TermsOfServiceScreen() {
  return <PolicyScreen policy={TERMS_POLICY} />;
}
