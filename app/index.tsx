import { Redirect } from 'expo-router';
import { launchRoute } from '../lib/guestMode';

/** Guests open the shop. There is no login or welcome gate. */
export default function Index() {
  return <Redirect href={launchRoute()} />;
}
