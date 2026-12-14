/**
 * Web stage. The same HTML document as native, in a sandboxed iframe, so
 * model-viewer is not on the product page until this mounts. Drag and pinch
 * stay inside the frame.
 */

import { createElement, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { modelStageDocument, parseModelStageMessage } from '../../lib/heroModels';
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

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      const parsed = parseModelStageMessage(typeof event.data === 'string' ? event.data : '');
      if (!parsed || parsed.id !== stageId) return;
      if (parsed.status === 'load') onReady();
      if (parsed.status === 'error') onError();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [stageId, onError, onReady]);

  if (!html) return null;
  return (
    <View style={{ width: '100%', height: '100%' }}>
      {createElement('iframe', {
        srcDoc: html,
        title: `Placeholder 3D view of ${title}`,
        sandbox: 'allow-scripts',
        referrerPolicy: 'no-referrer',
        style: {
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: background,
        },
      })}
    </View>
  );
}
