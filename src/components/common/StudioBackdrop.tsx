import Image from 'next/image';
import studioWall from '@/assets/home/studio-wall.jpg';
import { cn } from '@/lib/utils';

/**
 * The studio wall from the home rail, as a backdrop for other stages.
 * Position and fade it with `className` (see `.tn-backdrop` in globals.css);
 * the parent must be positioned, and anything that should sit above it must
 * be positioned too.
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
        preload={preload}
        placeholder="blur"
        sizes="100vw"
        draggable={false}
        className="object-cover select-none"
      />
    </div>
  );
}
