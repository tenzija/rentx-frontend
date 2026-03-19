"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

function isRemoteImageUrl(value: string) {
  return /^https?:\/\//i.test(String(value ?? "").trim());
}

function normalizeImages(images: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of images) {
    const value = String(raw ?? "").trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }

  return result;
}

export default function ServiceImageCarousel({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  const prepared = React.useMemo(() => normalizeImages(images), [images]);
  const count = prepared.length;
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    setActiveIndex((current) => {
      if (count <= 0) return 0;
      return Math.min(current, count - 1);
    });
  }, [count]);

  const goTo = React.useCallback(
    (index: number) => {
      if (count <= 0) return;
      const next = ((index % count) + count) % count;
      setActiveIndex(next);
    },
    [count]
  );

  if (count <= 1) {
    const image = prepared[0] ?? "/images/beograd.jpg";
    return (
      <div className="absolute inset-0">
        <Image
          src={image}
          alt={alt}
          fill
          priority
          unoptimized={isRemoteImageUrl(image)}
          sizes="(max-width: 768px) 100vw, 80vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0">
      {prepared.map((image, index) => (
        <Image
          key={`${image}-${index}`}
          src={image}
          alt={`${alt} image ${index + 1}`}
          fill
          priority={index === 0}
          unoptimized={isRemoteImageUrl(image)}
          sizes="(max-width: 768px) 100vw, 80vw"
          className={`object-cover transition-opacity duration-300 ${
            index === activeIndex ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <button
        type="button"
        onClick={() => goTo(activeIndex - 1)}
        className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/25 bg-black/35 p-2 text-white backdrop-blur-md transition hover:bg-black/50"
        aria-label="Show previous image"
      >
        <ChevronLeft size={18} />
      </button>

      <button
        type="button"
        onClick={() => goTo(activeIndex + 1)}
        className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/25 bg-black/35 p-2 text-white backdrop-blur-md transition hover:bg-black/50"
        aria-label="Show next image"
      >
        <ChevronRight size={18} />
      </button>

      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 backdrop-blur-md">
        {prepared.map((image, index) => (
          <button
            key={`${image}-dot-${index}`}
            type="button"
            onClick={() => goTo(index)}
            className={`h-2.5 w-2.5 rounded-full transition ${
              index === activeIndex ? "bg-[color:var(--gold)]" : "bg-white/55 hover:bg-white/80"
            }`}
            aria-label={`Show image ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
