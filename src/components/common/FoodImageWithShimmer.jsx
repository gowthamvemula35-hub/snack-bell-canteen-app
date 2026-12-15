import { useState, useEffect } from 'react';
import { FALLBACK_FOOD_IMAGE } from '../../config/constants';


export function FoodImageWithShimmer({ src, alt, available = true }) {
  const [loaded, setLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_FOOD_IMAGE);

  useEffect(() => {
    setLoaded(false);
    setImgSrc(src || FALLBACK_FOOD_IMAGE);
  }, [src]);

  return (
    <div className="relative h-48 w-full overflow-hidden rounded-2xl bg-slate-100">
      {!loaded && <div className="absolute inset-0 animate-shimmer rounded-2xl" />}
      <img
        src={imgSrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== FALLBACK_FOOD_IMAGE) {
            setImgSrc(FALLBACK_FOOD_IMAGE);
          }
          setLoaded(true);
        }}
        className={`h-48 w-full object-cover rounded-2xl transition-all duration-300 group-hover:scale-105 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${!available ? 'grayscale contrast-75' : ''}`}
      />
    </div>
  );
}
