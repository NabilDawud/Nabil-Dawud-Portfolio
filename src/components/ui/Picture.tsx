import React from "react";
import Image, { type ImageProps } from "next/image";
import { versioned } from "@/lib/pictures/urls";

/**
 * Every picture of the site: next/image with the pictures' version in the
 * address, so a picture replaced in the dashboard shows up right after the deploy.
 */
export function Picture({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  return <Image src={versioned(src)} alt={alt} {...props} />;
}
