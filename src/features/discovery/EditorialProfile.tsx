import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import photographs from '../../../data/photographs.json';
import profiles from '../../../data/profiles.json';
import { atlasAssets } from '../../data/places';
import styles from './Discovery.module.css';

interface Photo {
  title: string;
  caption: string;
  alt: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
  layout: string;
  variants: { '960': { height: number } };
}

interface Profile {
  heading: string;
  fact: string;
  source: { label: string; url: string };
  photo?: string;
}

const facts: Record<string, Profile> = profiles;
const photos: Record<string, Photo> = photographs;

function DestinationPhoto({ photo, id }: { photo: Photo; id: string }) {
  const [failed, setFailed] = useState(false);
  const base = `${atlasAssets}photos/${id}`;
  if (failed) return null;
  return <figure className={styles.photo} data-photo-layout={photo.layout}>
    <img src={`${base}-480.webp`} srcSet={`${base}-480.webp 480w, ${base}-960.webp 960w`}
      sizes="(max-width: 759px) calc(100vw - 2rem), 360px" width={960} height={photo.variants[960].height}
      loading="lazy" decoding="async" alt={photo.alt} onError={() => setFailed(true)} />
    <figcaption>
      <span>{photo.caption}</span>
      <small>
        <a href={photo.source} title={photo.title}>{photo.author}</a> · <a href={photo.licenseUrl}>{photo.license}</a>
        {' · Resized and cropped'}
      </small>
    </figcaption>
  </figure>;
}

export default function EditorialProfile({ placeId }: { placeId: string }) {
  const profile = facts[placeId];
  if (!profile) return null;
  const photo = profile.photo && photos[profile.photo];
  return <article className={styles.profile} aria-labelledby="profile-fact-heading">
    {photo && profile.photo && <DestinationPhoto key={profile.photo} photo={photo} id={profile.photo} />}
    <h3 id="profile-fact-heading">{profile.heading}</h3>
    <p>{profile.fact}</p>
    <a className={styles.source} href={profile.source.url} target="_blank" rel="noreferrer">
      {profile.source.label} <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  </article>;
}
