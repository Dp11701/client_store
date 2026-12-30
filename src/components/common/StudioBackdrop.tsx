import Image from 'next/image';
import studioWall from '@/assets/home/studio-wall-baked.webp';
import { cn } from '@/lib/utils';

/**
 * The studio wall from the home rail, as a backdrop for other stages.
 * Position and fade it with `className` (see `.tn-backdrop` in globals.css);
 * the parent must be positioned, and anything that should sit above it must
 * be positioned too.
 *
 * The file is already greyed, multiplied onto the page colour and compressed
 * (scripts/bake-textures.mjs), so it is served as it is: one small request
 * that every page shares, with nothing for the image optimizer to do.
 */
export default function StudioBackdrop({
  className,
  preload = false,
}: Readonly<{ className?: string; preload?: boolean }>) {
  return (
    <div className={cn('tn-backdrop', className)} aria-hidden>
      <Image
        src={studioWall}
        alt=""
        fill
        unoptimized
        {...(preload ? { preload: true, fetchPriority: 'high' as const } : { loading: 'eager' as const })}
        draggable={false}
        className="object-cover select-none"
      />
    </div>
  );
}
