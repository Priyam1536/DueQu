import React from 'react';
import BrandLogo from './BrandLogo';

export default function ItemAvatar({
  title = 'D',
  type = 'subscription',
  logoUrl = null,
  domain = null,
  size = 40,
  borderRadius = 11,
}) {
  return (
    <BrandLogo
      title={title}
      type={type}
      logoUrl={logoUrl}
      domain={domain}
      size={size}
      borderRadius={borderRadius}
    />
  );
}
