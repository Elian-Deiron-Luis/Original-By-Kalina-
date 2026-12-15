import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Storefront } from '../shared/demo-data';
import { BrandMark } from '../shared/brand-mark';
import { AlertIcon, ArrowUpRightIcon, CheckIcon, CloseIcon } from '../shared/icons';
import { fileToResizedDataUrl } from '../shared/images';
import {
  deleteWallpaperVideo,
  isVideoFile,
  loadWallpaperVideo,
  probeVideoFile,
  saveWallpaperVideo,
  validateVideoFile,
} from '../shared/video-store';

type StorefrontPageProps = {
  storefront: Storefront;
  onSave: (storefront: Storefront) => boolean;
};

type UploadKind = 'logo' | 'wallpaper';

function previewStyle(wallpaper: string): JSX.CSSProperties | undefined {
  if (!wallpaper) return undefined;
  return {
    backgroundImage: `linear-gradient(rgba(247, 242, 234, 0.74), rgba(247, 242, 234, 0.74)), url("${wallpaper}")`,
  };
}

export function StorefrontPage({ storefront, onSave }: StorefrontPageProps) {
  const [logo, setLogo] = useState(storefront.logo);
  const [wallpaper, setWallpaper] = useState(
    storefront.wallpaperType === 'image' ? storefront.wallpaper : '',
  );
  const [wallpaperType, setWallpaperType] = useState<'image' | 'video'>(
    storefront.wallpaperType,
  );
  const [wallpaperVersion, setWallpaperVersion] = useState(storefront.wallpaperVersion);
  const [videoUrl, setVideoUrl] = useState('');
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<UploadKind | ''>('');
  const [saving, setSaving] = useState(false);
  const videoUrlRef = useRef('');

  useEffect(() => {
    let cancelled = false;
    const initial = storefront;

    if (initial.wallpaperType === 'video') {
      loadWallpaperVideo()
        .then((blob) => {
          if (cancelled) return;
          if (!blob) {
            setWallpaperType('image');
            setWallpaper('');
            return;
          }
          const url = URL.createObjectURL(blob);
          if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
          videoUrlRef.current = url;
          setVideoUrl(url);
        })
        .catch(() => {
          if (cancelled) return;
          setWallpaperType('image');
          setWallpaper('');
        });
    }

    return () => {
      cancelled = true;
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = '';
      }
    };
    // Only load the saved video when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearVideoPreview() {
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = '';
    }
    setVideoUrl('');
    setPendingVideoFile(null);
  }

  async function handleUpload(kind: UploadKind, file: File | undefined) {
    if (!file) return;
    setNotice('');
    setError('');
    setBusy(kind);

    try {
      if (kind === 'wallpaper' && isVideoFile(file)) {
        validateVideoFile(file);
        await probeVideoFile(file);
        const objectUrl = URL.createObjectURL(file);
        if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = objectUrl;
        setVideoUrl(objectUrl);
        setPendingVideoFile(file);
        setWallpaperType('video');
        setWallpaper('');
        setWallpaperVersion(String(Date.now()));
        return;
      }

      const dataUrl =
        kind === 'logo'
          ? await fileToResizedDataUrl(file, {
              maxWidth: 420,
              maxHeight: 420,
              mimeType: 'image/png',
            })
          : await fileToResizedDataUrl(file, {
              maxWidth: 1600,
              maxHeight: 1600,
              mimeType: 'image/jpeg',
              quality: 0.78,
            });

      if (kind === 'logo') {
        setLogo(dataUrl);
      } else {
        clearVideoPreview();
        setWallpaperType('image');
        setWallpaperVersion('');
        setWallpaper(dataUrl);
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'We could not read that file. Try a JPG, PNG, MP4 or WebM file.',
      );
    } finally {
      setBusy('');
    }
  }

  function removeAsset(kind: 'logo' | 'wallpaper') {
    setNotice('');
    setError('');
    if (kind === 'logo') {
      setLogo('');
      return;
    }
    clearVideoPreview();
    setWallpaperType('image');
    setWallpaperVersion('');
    setWallpaper('');
  }

  async function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement, Event>) {
    event.preventDefault();
    if (saving || busy) return;
    setNotice('');
    setError('');

    if (wallpaperType === 'video' && !videoUrl) {
      setError('The video wallpaper is still loading. Please try again in a moment.');
      return;
    }

    setSaving(true);
    try {
      if (wallpaperType === 'video') {
        if (pendingVideoFile) {
          try {
            await saveWallpaperVideo(pendingVideoFile);
          } catch {
            setError(
              'Could not save the video because browser storage is unavailable or full. Try a shorter or smaller video.',
            );
            return;
          }
        }

        const saved = onSave({
          logo,
          wallpaper: '',
          wallpaperType: 'video',
          wallpaperVersion: wallpaperVersion || String(Date.now()),
        });
        if (!saved) {
          setError(
            'Could not save the storefront because browser storage is full. Try removing the custom logo or image.',
          );
          return;
        }
        setPendingVideoFile(null);
      } else {
        const saved = onSave({
          logo,
          wallpaper,
          wallpaperType: 'image',
          wallpaperVersion: '',
        });
        if (!saved) {
          setError(
            'Could not save these images because browser storage is full. Try smaller images.',
          );
          return;
        }
        clearVideoPreview();
        setWallpaperVersion('');
        try {
          await deleteWallpaperVideo();
        } catch {
          // Removing the old video is best effort; the customer app ignores it now.
        }
      }

      setNotice('Storefront saved. The customer app is now up to date.');
    } finally {
      setSaving(false);
    }
  }

  const hasVideo = wallpaperType === 'video' && videoUrl !== '';
  const hasWallpaper = hasVideo || (wallpaperType === 'image' && wallpaper !== '');

  return (
    <div class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Storefront · Owner only</p>
          <h1>Make the customer app feel like you.</h1>
          <p class="dashboard-header__sub">
            Upload your logo and a wallpaper image or video behind the customer catalog.
            Customers only see what you save here — these controls stay in your app.
          </p>
        </div>
        <a class="button button--primary" href="/" target="_blank" rel="noreferrer">
          Open customer app
          <ArrowUpRightIcon />
        </a>
      </header>

      {notice && (
        <div class="notice" role="status">
          <CheckIcon />
          <span>{notice}</span>
          <button
            type="button"
            class="notice__close"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {error && (
        <div class="notice notice--error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      <form class="panel storefront-editor" onSubmit={handleSubmit} noValidate>
        <div class="storefront-editor__grid">
          <div class="storefront-controls">
            <section class="media-card" aria-labelledby="storefront-logo-title">
              <div class="media-card__head">
                <div>
                  <h3 id="storefront-logo-title">Customer logo</h3>
                  <p>Shown in the header and footer of the customer app.</p>
                </div>
                <span class="panel__meta">{logo ? 'Custom logo' : 'Default mark'}</span>
              </div>

              <div class="media-card__preview media-card__preview--logo">
                {logo ? (
                  <img class="media-card__logo" src={logo} alt="Custom logo preview" />
                ) : (
                  <BrandMark />
                )}
              </div>

              <div class="media-card__actions">
                <label class="button button--outline button--small media-upload">
                  {busy === 'logo' ? 'Reading logo…' : logo ? 'Change logo' : 'Upload logo'}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload logo"
                    disabled={busy !== '' || saving}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const file = input.files?.[0];
                      input.value = '';
                      void handleUpload('logo', file);
                    }}
                  />
                </label>
                {logo && (
                  <button
                    type="button"
                    class="button button--ghost button--small"
                    onClick={() => removeAsset('logo')}
                  >
                    Remove logo
                  </button>
                )}
                <span class="photo-upload-hint">PNG with a clear background works best.</span>
              </div>
            </section>

            <section class="media-card" aria-labelledby="storefront-wallpaper-title">
              <div class="media-card__head">
                <div>
                  <h3 id="storefront-wallpaper-title">Customer wallpaper</h3>
                  <p>
                    The background behind the customer catalog. Use a photo or a short video —
                    text stays easy to read.
                  </p>
                </div>
                <span class="panel__meta">
                  {wallpaperType === 'video'
                    ? 'Custom video'
                    : wallpaper
                      ? 'Custom wallpaper'
                      : 'Default cream'}
                </span>
              </div>

              <div class="media-card__preview media-card__preview--wallpaper">
                {hasVideo ? (
                  <video
                    class="media-card__wallpaper"
                    src={videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-label="Custom video wallpaper preview"
                    ref={(element) => {
                      if (element) element.muted = true;
                    }}
                  />
                ) : wallpaperType === 'video' ? (
                  <span class="media-card__empty">Loading video…</span>
                ) : wallpaper ? (
                  <img
                    class="media-card__wallpaper"
                    src={wallpaper}
                    alt="Custom wallpaper preview"
                  />
                ) : (
                  <span class="media-card__empty">Soft antique cream background</span>
                )}
              </div>

              <div class="media-card__actions">
                <label class="button button--outline button--small media-upload">
                  {busy === 'wallpaper'
                    ? 'Reading wallpaper…'
                    : hasWallpaper
                      ? 'Change wallpaper'
                      : 'Upload wallpaper'}
                  <input
                    type="file"
                    accept="image/*,video/*"
                    aria-label="Upload wallpaper"
                    disabled={busy !== '' || saving}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const file = input.files?.[0];
                      input.value = '';
                      void handleUpload('wallpaper', file);
                    }}
                  />
                </label>
                {(wallpaperType === 'video' || wallpaper) && (
                  <button
                    type="button"
                    class="button button--ghost button--small"
                    onClick={() => removeAsset('wallpaper')}
                  >
                    {wallpaperType === 'video' ? 'Remove video' : 'Remove wallpaper'}
                  </button>
                )}
                <span class="photo-upload-hint">
                  JPG, PNG, MP4 or WebM up to 40 MB. Videos loop silently.
                </span>
              </div>
            </section>

            <div class="storefront-actions">
              <button
                type="submit"
                class="button button--primary"
                disabled={busy !== '' || saving}
              >
                Save changes
              </button>
            </div>
          </div>

          <div class="storefront-preview-wrap">
            <div class="storefront-preview-wrap__head">
              <p class="eyebrow">Live preview</p>
              <h2>Customer app</h2>
            </div>

            <div
              class={`storefront-preview ${hasVideo ? 'storefront-preview--video' : ''}`}
              style={!hasVideo && wallpaperType === 'image' ? previewStyle(wallpaper) : undefined}
            >
              {hasVideo && (
                <video
                  class="storefront-preview__video"
                  src={videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-hidden="true"
                  ref={(element) => {
                    if (element) element.muted = true;
                  }}
                />
              )}
              <div class="storefront-preview__bar">
                <BrandMark logo={logo} />
                <span class="storefront-preview__nav" aria-hidden="true">
                  Shirts · T-shirts · Shoes
                </span>
              </div>
              <div class="storefront-preview__body">
                <p class="eyebrow">Original By Kalina · The catalog</p>
                <strong>Pieces you’ll reach for, again and again.</strong>
                <p>
                  Shirts, t-shirts and shoes chosen for slow mornings, long days and everything in
                  between.
                </p>
              </div>
            </div>

            <p class="storefront-preview__note">
              Preview only. Open the customer app to see the full page.
            </p>
          </div>
        </div>
      </form>

      <footer class="dashboard-footer">
        <span>Original By Kalina · Owner studio</span>
        <span>Logo and wallpaper appear in the customer app in this browser</span>
      </footer>
    </div>
  );
}
