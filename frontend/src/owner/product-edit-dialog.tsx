import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  CATEGORY_ORDER,
  PRODUCT_IMAGES,
  type Category,
  type Product,
} from '../shared/demo-data';
import { AlertIcon, CloseIcon } from '../shared/icons';
import { fileToResizedDataUrl } from '../shared/images';

type ProductEditDialogProps = {
  product: Product;
  isNew?: boolean;
  onSave: (product: Product) => void;
  onClose: () => void;
};

export function ProductEditDialog({
  product,
  isNew = false,
  onSave,
  onClose,
}: ProductEditDialogProps) {
  const [name, setName] = useState(product.name);
  const [category, setCategory] = useState<Category>(product.category);
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock));
  const [details, setDetails] = useState(product.details);
  const [image, setImage] = useState(product.image);
  const [published, setPublished] = useState(product.published);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const isPresetImage = PRODUCT_IMAGES.some((option) => option.src === image);

  const nameRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const stockRef = useRef<HTMLInputElement>(null);
  const detailsRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function clearError() {
    if (error) setError('');
  }

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    clearError();
    setUploading(true);
    try {
      const dataUrl = await fileToResizedDataUrl(file, {
        maxWidth: 900,
        maxHeight: 900,
        mimeType: 'image/jpeg',
        quality: 0.8,
      });
      setImage(dataUrl);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'We could not read that image. Try a JPG or PNG file.',
      );
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement, Event>) {
    event.preventDefault();

    const cleanName = name.trim();
    const cleanDetails = details.trim();
    const numericPrice = price.trim() === '' ? Number.NaN : Number(price);
    const numericStock = stock.trim() === '' ? Number.NaN : Number(stock);

    if (!cleanName) {
      setError('Give this piece a name.');
      nameRef.current?.focus();
      return;
    }

    if (!Number.isInteger(numericPrice) || numericPrice < 0) {
      setError('Enter a whole-number price of 0 or more.');
      priceRef.current?.focus();
      return;
    }

    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setError('Enter stock as a whole number of 0 or more.');
      stockRef.current?.focus();
      return;
    }

    if (!cleanDetails) {
      setError('Add a short description for customers.');
      detailsRef.current?.focus();
      return;
    }

    onSave({
      ...product,
      name: cleanName,
      category,
      price: numericPrice,
      stock: numericStock,
      details: cleanDetails,
      image,
      published,
    });
  }

  return (
    <div
      class="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="edit-dialog-title">
        <div class="dialog__header">
          <div>
            <p class="eyebrow">{isNew ? 'New piece' : 'Edit piece'}</p>
            <h2 id="edit-dialog-title">{isNew ? 'New piece' : product.name}</h2>
          </div>
          <button
            type="button"
            class="icon-button"
            onClick={onClose}
            aria-label="Close edit form"
          >
            <CloseIcon />
          </button>
        </div>

        <form class="dialog__form" onSubmit={handleSubmit} noValidate>
          <div class="form-grid">
            <div class="form-field form-field--wide">
              <label for="edit-name">Name</label>
              <input
                ref={nameRef}
                id="edit-name"
                type="text"
                value={name}
                maxLength={60}
                onInput={(event) => {
                  setName(event.currentTarget.value);
                  clearError();
                }}
                aria-invalid={error ? 'true' : undefined}
              />
            </div>

            <div class="form-field">
              <label for="edit-category">Category</label>
              <select
                id="edit-category"
                value={category}
                onChange={(event) => setCategory(event.currentTarget.value as Category)}
              >
                {CATEGORY_ORDER.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div class="form-field">
              <label for="edit-price">Price (DOP)</label>
              <input
                ref={priceRef}
                id="edit-price"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={price}
                onInput={(event) => {
                  setPrice(event.currentTarget.value);
                  clearError();
                }}
                aria-invalid={error ? 'true' : undefined}
              />
            </div>

            <div class="form-field">
              <label for="edit-stock">Stock</label>
              <input
                ref={stockRef}
                id="edit-stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={stock}
                onInput={(event) => {
                  setStock(event.currentTarget.value);
                  clearError();
                }}
                aria-invalid={error ? 'true' : undefined}
              />
            </div>

            <div class="form-field form-field--wide">
              <label for="edit-photo">Photo</label>
              <div class="photo-select">
                <img src={image} alt="" />
                <select
                  id="edit-photo"
                  value={isPresetImage ? image : '__uploaded__'}
                  onChange={(event) => {
                    setImage(event.currentTarget.value);
                    clearError();
                  }}
                >
                  {PRODUCT_IMAGES.map((option) => (
                    <option key={option.src} value={option.src}>
                      {option.label}
                    </option>
                  ))}
                  {!isPresetImage && <option value="__uploaded__">Uploaded photo</option>}
                </select>
              </div>
              <div class="photo-upload-row">
                <label class="button button--outline button--small media-upload">
                  {uploading ? 'Reading photo…' : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload photo"
                    disabled={uploading}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const file = input.files?.[0];
                      input.value = '';
                      void handlePhotoUpload(file);
                    }}
                  />
                </label>
                <span class="photo-upload-hint">
                  Choose a JPG, PNG or WebP from your computer. It is resized for the catalog.
                </span>
              </div>
            </div>

            <div class="form-field form-field--wide">
              <label for="edit-details">Short description</label>
              <input
                ref={detailsRef}
                id="edit-details"
                type="text"
                value={details}
                maxLength={80}
                onInput={(event) => {
                  setDetails(event.currentTarget.value);
                  clearError();
                }}
                aria-invalid={error ? 'true' : undefined}
              />
            </div>
          </div>

          <label class="switch">
            <input
              type="checkbox"
              checked={published}
              aria-label="Show in customer catalog"
              onChange={(event) => {
                setPublished(event.currentTarget.checked);
                clearError();
              }}
            />
            <span class="switch__track" aria-hidden="true">
              <span class="switch__thumb" />
            </span>
            <span class="switch__copy">
              <strong>Show in customer catalog</strong>
              <small>Turn this off to hide the piece while you work on it.</small>
            </span>
          </label>

          {error && (
            <div id="edit-error" class="form-error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <div class="dialog__actions">
            <button type="button" class="button button--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" class="button button--primary">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
