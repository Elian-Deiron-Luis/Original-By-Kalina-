import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Storefront } from '../shared/demo-data';
import { BrandMark } from '../shared/brand-mark';
import { AlertIcon, ArrowUpRightIcon, CheckIcon, CloseIcon } from '../shared/icons';
import { fileToResizedDataUrl } from '../shared/images';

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
  const [wallpaper, setWallpaper] = useState(storefront.wallpaper);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<UploadKind | ''>('');

  async function handleUpload(kind: UploadKind, file: File | undefined) {
    if (!file) return;
    setNotice('');
    setError('');
    setBusy(kind);

    try {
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
        setWallpaper(dataUrl);
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'We could not read that image. Try a JPG or PNG file.',
      );
    } finally {
      setBusy('');
    }
  }

  function removeImage(kind: UploadKind) {
    setNotice('');
    setError('');
    if (kind === 'logo') {
      setLogo('');
    } else {
      setWallpaper('');
    }
  }

  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement, Event>) {
    event.preventDefault();
    setNotice('');
    setError('');

    if (onSave({ logo, wallpaper })) {
      setNotice('Storefront saved. The customer app is now up to date.');
    } else {
      setError(
        'Could not save these images because browser storage is full. Try smaller images.',
      );
    }
  }

  return (
    <div class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Storefront · Owner only</p>
          <h1>Make the customer app feel like you.</h1>
          <p class="dashboard-header__sub">
            Upload your logo and the wallpaper behind the customer catalog. Customers only see
            what you save here — these controls stay in your app.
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
                    disabled={busy !== ''}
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
                    onClick={() => removeImage('logo')}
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
                  <p>The background behind the customer catalog. Text stays easy to read.</p>
                </div>
                <span class="panel__meta">{wallpaper ? 'Custom wallpaper' : 'Default cream'}</span>
              </div>

              <div class="media-card__preview media-card__preview--wallpaper">
                {wallpaper ? (
                  <img class="media-card__wallpaper" src={wallpaper} alt="Custom wallpaper preview" />
                ) : (
                  <span class="media-card__empty">Soft antique cream background</span>
                )}
              </div>

              <div class="media-card__actions">
                <label class="button button--outline button--small media-upload">
                  {busy === 'wallpaper'
                    ? 'Reading wallpaper…'
                    : wallpaper
                      ? 'Change wallpaper'
                      : 'Upload wallpaper'}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload wallpaper"
                    disabled={busy !== ''}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const file = input.files?.[0];
                      input.value = '';
                      void handleUpload('wallpaper', file);
                    }}
                  />
                </label>
                {wallpaper && (
                  <button
                    type="button"
                    class="button button--ghost button--small"
                    onClick={() => removeImage('wallpaper')}
                  >
                    Remove wallpaper
                  </button>
                )}
                <span class="photo-upload-hint">JPG or PNG. Large images are resized.</span>
              </div>
            </section>

            <div class="storefront-actions">
              <button type="submit" class="button button--primary" disabled={busy !== ''}>
                Save changes
              </button>
            </div>
          </div>

          <div class="storefront-preview-wrap">
            <div class="storefront-preview-wrap__head">
              <p class="eyebrow">Live preview</p>
              <h2>Customer app</h2>
            </div>

            <div class="storefront-preview" style={previewStyle(wallpaper)}>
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
