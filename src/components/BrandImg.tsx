'use client';
import type { CSSProperties } from 'react';
import { useBrandSrc } from '@/lib/brand';

/** The Nivas logo or mark; on the test site it shows the TEST version. */
export default function BrandImg({ file, alt, className, style }: { file: 'logo.png' | 'mark.png'; alt: string; className?: string; style?: CSSProperties }) {
  const src = useBrandSrc(file);
  return <img src={src} alt={alt} className={className} style={style} />;
}
