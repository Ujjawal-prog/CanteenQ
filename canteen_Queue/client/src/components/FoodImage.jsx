import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getMenuFallbackImage, getMenuImage } from '../data/menuDetails';

export default function FoodImage({ item, alt, className = '' }) {
  const image = getMenuImage(item);
  const fallback = getMenuFallbackImage(item);
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [image, fallback]);

  const source = failed ? (fallback && fallback !== image ? fallback : '') : image;
  if (!source) {
    return (
      <span className={`food-placeholder ${className}`} role="img" aria-label={`${alt} image unavailable`}>
        <ImageOff size={28} aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={source}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
