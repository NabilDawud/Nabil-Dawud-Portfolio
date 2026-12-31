import React from "react";
import { Picture } from "@/components/ui/Picture";
import { cn } from "@/lib/utils";

interface PhoneFrameProps {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}

/** A phone screenshot inside a thin phone body. Give the width; without a height it is as tall as the picture. */
export function PhoneFrame({ src, alt, sizes, className }: PhoneFrameProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[38px] border-8 border-black bg-black shadow-[0_0_0_1px_var(--color-edge),0_30px_60px_rgb(0_0_0/0.55)]",
        className
      )}
    >
      <Picture
        src={src}
        alt={alt}
        width={780}
        height={1688}
        sizes={sizes}
        draggable={false}
        className="block h-full w-full rounded-[30px] object-cover object-top"
      />
    </div>
  );
}
