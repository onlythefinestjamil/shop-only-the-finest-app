/**
 * Tab layout — Shop / Lookbook / Cart / Ambassador / Profile.
 */

import { Tabs } from 'expo-router';
import { TabBar } from '../../components/TabBar';
import { useReducedMotion } from '../../lib/useReducedMotion';

export default function TabLayout() {
  const reduced = useReducedMotion();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: reduced ? 'none' : 'fade',
      }}
      tabBar={() => <TabBar />}
    >
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
      <Tabs.Screen name="lookbook" options={{ title: 'Lookbook' }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart' }} />
      <Tabs.Screen name="ambassador" options={{ title: 'Ambassador' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
