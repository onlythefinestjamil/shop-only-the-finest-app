import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { reportCrash } from '../lib/crashReporting';
import { copy } from '../lib/copy';
import { palette, radii } from '../lib/designTokens';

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
        <Text style={styles.title} maxFontSizeMultiplier={1.6}>{copy.crash.title}</Text>
        <Text style={styles.body} maxFontSizeMultiplier={1.8}>{copy.crash.body}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.crash.retry}
          style={styles.button}
          onPress={() => this.setState({ error: null })}
        >
          <Text style={styles.buttonText}>{copy.crash.retry}</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: { color: palette.white, fontSize: 28, marginBottom: 10 },
  body: { color: palette.mutedOnDark, fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 20 },
  button: { backgroundColor: palette.white, borderRadius: radii.md, paddingHorizontal: 18, paddingVertical: 12 },
  buttonText: { color: palette.ink, fontSize: 15, fontWeight: '700' },
});
