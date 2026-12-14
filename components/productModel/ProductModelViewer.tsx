/**
 * iOS and Android stage. model-viewer runs in a WebView because
 * react-native-webview has no web implementation we can share, and this
 * file is the native one. WebGL, the script, and the GLB need a network.
 * USDZ Quick Look is not opened from this WebView; set usdzUrl only so the
 * document can carry ios-src when a file exists. This placeholder has no USDZ.
 * A blocked load or a WebView crash falls back to the photo.
 */

import { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { modelStageDocument, modelStageRequestAllowed, parseModelStageMessage } from '../../lib/heroModels';
import type { ProductModelViewerProps } from './types';

export function ProductModelViewer({
  stageId,
  glbUrl,
  usdzUrl,
  title,
  autoSpin,
  background,
  onError,
  onReady,
}: ProductModelViewerProps) {
  const html = useMemo(
    () => modelStageDocument({ stageId, glbUrl, usdzUrl, title, autoSpin, background }),
    [stageId, glbUrl, usdzUrl, title, autoSpin, background],
  );

  useEffect(() => {
    if (!html) onError();
  }, [html, onError]);

  if (!html) return null;

  return (
    <WebView
      source={{ html }}
      style={[styles.fill, { backgroundColor: background }]}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      sharedCookiesEnabled={false}
      thirdPartyCookiesEnabled={false}
      incognito
      setSupportMultipleWindows={false}
      javaScriptCanOpenWindowsAutomatically={false}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      scrollEnabled={false}
      bounces={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      androidLayerType="hardware"
      scalesPageToFit={false}
      setBuiltInZoomControls={false}
      accessibilityLabel={`Placeholder 3D view of ${title}`}
      onShouldStartLoadWithRequest={(request) => modelStageRequestAllowed(request.url)}
      onMessage={(event) => {
        const parsed = parseModelStageMessage(event.nativeEvent.data);
        if (!parsed || parsed.id !== stageId) return;
        if (parsed.status === 'load') onReady();
        if (parsed.status === 'error') onError();
      }}
      onError={onError}
      onHttpError={onError}
      onContentProcessDidTerminate={onError}
    />
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%', backgroundColor: 'transparent' },
});
