import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { reportCrash } from '../lib/crashReporting';

type State = { error: Error | null };

export class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error): void {
    reportCrash(error, 'react');
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>The shop hit an unexpected error. Your cart is still on this device.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          style={styles.button}
          onPress={() => this.setState({ error: null })}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0a0a0a', alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: { color: '#f5f5f5', fontSize: 28, marginBottom: 10 },
  body: { color: '#b5b5b5', fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 20 },
  button: { backgroundColor: '#f5f5f5', borderRadius: 10, paddingHorizontal: 18, paddingVertical: 12 },
  buttonText: { color: '#0a0a0a', fontSize: 15, fontWeight: '700' },
});
