'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowsOutIcon, ArrowUpRightIcon } from '@phosphor-icons/react';
import type { Locale } from '@/lib/i18n';
import type { Certificate } from '@/content/site';

const MediaLightbox = dynamic(() => import('./media-lightbox'), { ssr: false });
export function CertificateGallery({ items, locale }: { items: Certificate[]; locale: Locale }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const certificate = selected === null ? null : items[selected];
  const verification = certificate?.[4];
  const id = locale === 'id';
  return (
    <>
      <div className="certificate-grid">
        {items.map(([title, issuer, year, file, info], index) => (
          <div key={file} data-scene="certificate">
            <button
              className="certificate"
              type="button"
              aria-haspopup="dialog"
              aria-label={`${locale === 'id' ? 'Buka sertifikat' : 'Open certificate'}: ${title}`}
              onClick={(event) => {
                trigger.current = event.currentTarget;
                setSelected(index);
                setOpen(true);
              }}
            >
              <span className="certificate-image">
                <Image
                  src={`/assets/certificates/thumb-${file}.webp`}
                  width={640}
                  height={450}
                  sizes="(max-width: 700px) 90vw, (max-width: 1000px) 43vw, 28vw"
                  alt={info?.alt[locale] ?? ''}
                />
              </span>
              <span className="certificate-copy">
                <span className="eyebrow">
                  {issuer} · {year}
                </span>
                <span className="certificate-title">{title}</span>
                <span className="certificate-action">
                  {locale === 'id' ? 'Buka pratinjau' : 'Open preview'}
                  <ArrowsOutIcon data-motion-icon="status" size={18} aria-hidden="true" />
                </span>
              </span>
            </button>
          </div>
        ))}
      </div>
      {certificate && (
        <MediaLightbox
          open={open}
          close={() => setOpen(false)}
          index={0}
          locale={locale}
          slides={[
            {
              src: `/assets/certificates/${certificate[3]}.webp`,
              alt: verification?.alt[locale] ?? certificate[0],
              title: certificate[0],
              description: verification ? (
                <a
                  className="text-link"
                  href={verification.verificationUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {id ? 'Verifikasi di Dicoding' : 'Verify on Dicoding'}
                  <ArrowUpRightIcon data-motion-icon="diagonal" size={16} aria-hidden="true" />
                </a>
              ) : (
                `${certificate[1]} · ${certificate[2]} · ${locale === 'id' ? 'Cubit / ketuk dua kali untuk zoom' : 'Pinch / double-tap to zoom'}`
              ),
            },
          ]}
          onExited={() => {
            setSelected(null);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}
