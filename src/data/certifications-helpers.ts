import { certifications } from "./certifications";
import { Certification, Localized } from "./types";

/** One document in the certificate viewer. */
export interface CertificateSlide {
  key: string;
  title: Localized;
  issuer: Localized;
  trainingCenter?: Localized;
  hours?: number;
  grade?: Localized;
  dateRange?: Localized;
  image?: string;
  verifyUrl?: string;
  verified: boolean;
  /** Set when the certificate belongs to a group. */
  group?: { title: Localized; number: number; count: number };
}

export function getAllCertifications(): Certification[] {
  return certifications;
}

export function getCertificationById(id: string): Certification | undefined {
  return certifications.find((c) => c.id === id);
}

/** The picture that stands for a certificate, or for a group of them. */
export function getCertificateCover(cert: Certification): string | undefined {
  return cert.image ?? cert.parts?.[0].image;
}

export const slideKey = (certId: string, part?: number) =>
  part === undefined ? certId : `${certId}/${part}`;

/** Every document in page order; a group gives one slide per certificate. */
export function getCertificateSlides(items: Certification[] = certifications): CertificateSlide[] {
  return items.flatMap((cert): CertificateSlide[] => {
    const { id, title, issuer, verified, parts } = cert;
    if (!parts) return [{ ...cert, key: slideKey(id) }];
    return parts.map((part, i) => ({
      ...part,
      key: slideKey(id, i),
      issuer,
      verified,
      group: { title, number: i + 1, count: parts.length },
    }));
  });
}
