import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { DISH_IMAGES } from '../constants/validation';

interface DishThumbnailProps {
  imageKey: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

export function DishThumbnail({ imageKey, alt, size = 'md' }: DishThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const asset = imageKey ? DISH_IMAGES[imageKey] : undefined;

  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg'
      : size === 'lg'
        ? 'w-full aspect-[4/3] rounded-lg'
        : 'w-14 h-12 rounded-lg';

  if (!asset || failed) {
    return (
      <div
        className={`${sizeClass} bg-[#F3ECDA] border border-[#E7DEC8] flex items-center justify-center text-[#786F62] shrink-0`}
        aria-label={alt}
      >
        <Utensils className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </div>
    );
  }

  return (
    <img
      src={asset.src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} object-cover border border-[#E7DEC8] shrink-0 bg-[#F3ECDA]`}
    />
  );
}
