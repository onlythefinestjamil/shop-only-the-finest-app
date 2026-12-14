/**
 * Product hero. With the 3D flag off, this is the existing photo.
 * The viewer module loads only after the flag is on and the shopper is
 * still on 3D, so a normal product page does not fetch the model.
 */

import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CachedImage } from './CachedImage';
import { copy } from '../lib/copy';
import { heroModelFor } from '../lib/heroModels';
import { hero3dViewerEnabled } from '../lib/launchFlags';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useTheme } from '../lib/theme';
import type { ProductModelViewerProps } from './productModel/types';

type HeroProduct = {
  handle: string;
  title: string;
  image: string | null;
  vendor?: string;
  productType?: string;
  tags?: string[];
};

type Props = {
  product: HeroProduct;
};

function createStageId(): string {
  const left = Math.random().toString(36).slice(2, 10);
  const right = Math.random().toString(36).slice(2, 10);
  return `s${left}${right}`.slice(0, 24);
}

export function ProductHeroMedia({ product }: Props) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const model = hero3dViewerEnabled() ? heroModelFor(product) : null;
  const [mode, setMode] = useState<'3d' | 'photos'>('3d');
  const [failed, setFailed] = useState(false);
  const [readyId, setReadyId] = useState<string | null>(null);
  const [stageId, setStageId] = useState(createStageId);
  const [Viewer, setViewer] = useState<ComponentType<ProductModelViewerProps> | null>(null);
  const showModel = Boolean(model) && mode === '3d' && !failed;
  const ready = showModel && readyId === stageId;
  const s = styles(theme);
  const handleReady = useCallback(() => setReadyId(stageId), [stageId]);
  const handleError = useCallback(() => {
    setFailed(true);
    setReadyId(null);
  }, []);

  useEffect(() => {
    if (!showModel || Viewer) return;
    let cancelled = false;
    import('./productModel/ProductModelViewer')
      .then((mod) => {
        if (!cancelled) setViewer(() => mod.ProductModelViewer);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [showModel, Viewer]);

  const photo = product.image ? (
    <CachedImage uri={product.image} style={s.fill} accessibilityLabel={product.title} />
  ) : (
    <LinearGradient colors={['#1a1a1a', '#0f0f0f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.fill} />
  );

  return (
    <View>
      <View style={s.media}>
      {showModel && ready ? null : photo}
      {showModel && Viewer && model ? (
        <View style={[s.stage, ready ? s.stageOn : s.stageOff]} pointerEvents={ready ? 'auto' : 'none'}>
          <Viewer
            key={`${stageId}-${reduced ? 'still' : 'spin'}`}
            stageId={stageId}
            glbUrl={model.glbUrl}
            usdzUrl={model.usdzUrl}
            title={product.title}
            autoSpin={!reduced}
            background={theme.abyss}
            onReady={handleReady}
            onError={handleError}
          />
        </View>
      ) : null}
      </View>
      {model ? (
        <View style={s.controls}>
          {failed ? <Text style={s.note}>{copy.product.modelFailed}</Text> : null}
          {showModel && !ready && !failed ? <Text style={s.note}>{copy.product.modelLoading}</Text> : null}
          {showModel && ready ? <Text style={s.note}>{copy.product.placeholderNote}</Text> : null}
          <View style={s.toggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.product.view3d}
              accessibilityState={{ selected: showModel }}
              style={[s.chip, showModel && s.chipOn]}
              onPress={() => {
                setFailed(false);
                setMode('3d');
                setStageId(createStageId());
              }}
            >
              <Text style={[s.chipText, showModel && s.chipTextOn]}>{copy.product.placeholderBadge} {copy.product.view3d}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.product.viewPhotos}
              accessibilityState={{ selected: !showModel }}
              style={[s.chip, !showModel && s.chipOn]}
              onPress={() => setMode('photos')}
            >
              <Text style={[s.chipText, !showModel && s.chipTextOn]}>{copy.product.viewPhotos}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    fill: { width: '100%', height: '100%' },
    media: { width: '100%', height: 420, position: 'relative' },
    stage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    stageOn: { opacity: 1 },
    stageOff: { opacity: 0 },
    controls: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, gap: 8 },
    note: {
      color: t.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontFamily: t.fontBody,
    },
    toggle: { flexDirection: 'row', gap: 8 },
    chip: {
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.62)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
    },
    chipOn: { backgroundColor: '#f5f5f5', borderColor: '#f5f5f5' },
    chipText: { color: '#f5f5f5', fontSize: 12, fontWeight: '800', letterSpacing: 0.6, fontFamily: t.fontBodySemiBold },
    chipTextOn: { color: '#0a0a0a' },
  });
