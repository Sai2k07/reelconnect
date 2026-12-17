import { useEffect, useState } from 'react';
import { CoverArtwork } from '../lib/covers';
import { safeExternalUrl } from '../lib/validation';
import type { CoverPreset } from '../types';

export function MediaImage({
  src,
  alt,
  preset = 'tidal',
  className = 'h-full w-full object-cover',
}: {
  src?: string | null;
  alt: string;
  preset?: CoverPreset;
  className?: string;
}) {
  const validSrc = safeExternalUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [validSrc]);

  if (!validSrc || failed) {
    return <CoverArtwork preset={preset} className={className} />;
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
