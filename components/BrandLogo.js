import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { buildLogoUrl, resolveBrandSync } from '../services/brandService';

const AVATAR_TONES = {
  subscription: { bg: '#2C1D18', text: '#E5794E' },
  bill: { bg: '#172822', text: '#52C48A' },
  insurance: { bg: '#211F33', text: '#8C7FF5' },
  emi: { bg: '#2A2315', text: '#F59E0B' },
  warranty: { bg: '#2C1D18', text: '#E5794E' },
  document: { bg: '#222429', text: '#9CA3AF' },
};

export default function BrandLogo({
  title = 'D',
  type = 'subscription',
  logoUrl = null,
  domain = null,
  size = 40,
  borderRadius = 11,
  loading = false,
}) {
  const [imgError, setImgError] = useState(false);
  const [imgLoading, setImgLoading] = useState(false);

  const effectiveUri = useMemo(() => {
    if (logoUrl && typeof logoUrl === 'string' && logoUrl.trim()) {
      return logoUrl.trim();
    }
    if (domain && typeof domain === 'string' && domain.trim()) {
      return buildLogoUrl(domain.trim());
    }
    // Fast synchronous directory fallback for pre-existing items without saved brand columns
    const syncResolved = resolveBrandSync(title);
    return syncResolved?.brandLogoUrl || null;
  }, [logoUrl, domain, title]);

  useEffect(() => {
    setImgError(false);
    setImgLoading(false);
  }, [effectiveUri]);

  const key = (type || 'subscription').toLowerCase();
  const tone = AVATAR_TONES[key] || AVATAR_TONES.subscription;
  const letter = (title || 'D').trim().charAt(0).toUpperCase() || 'D';

  const showImage = Boolean(effectiveUri) && !imgError;

  if (!showImage) {
    return (
      <View
        style={[
          styles.fallbackBox,
          {
            width: size,
            height: size,
            borderRadius,
            backgroundColor: tone.bg,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={tone.text} />
        ) : (
          <Text style={[styles.letter, { color: tone.text, fontSize: Math.round(size * 0.42) }]}>
            {letter}
          </Text>
        )}
      </View>
    );
  }

  const innerSize = Math.round(size * 0.66);

  return (
    <View
      style={[
        styles.logoBox,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      <Image
        source={{ uri: effectiveUri }}
        style={{ width: innerSize, height: innerSize, borderRadius: Math.round(borderRadius * 0.45) }}
        resizeMode="contain"
        onLoadStart={() => setImgLoading(true)}
        onLoadEnd={() => setImgLoading(false)}
        onError={() => {
          setImgLoading(false);
          setImgError(true);
        }}
      />
      {(loading || imgLoading) && (
        <View style={[styles.loadingOverlay, { borderRadius }]}>
          <ActivityIndicator size="small" color="#FF6B2C" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fallbackBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '700',
  },
  logoBox: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(23, 24, 27, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
