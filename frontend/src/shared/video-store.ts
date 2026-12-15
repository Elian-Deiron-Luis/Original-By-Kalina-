const DB_NAME = 'original-by-kalina-media';
const STORE_NAME = 'media';
const VIDEO_KEY = 'customer-wallpaper-video';
const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
const VIDEO_EXTENSION = /\.(mp4|webm|ogv|mov)$/i;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser cannot save video wallpapers.'));
      return;
    }

    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch {
      reject(new Error('This browser cannot save video wallpapers.'));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open video storage.'));
    request.onblocked = () => reject(new Error('Could not open video storage.'));
  });
}

export function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || VIDEO_EXTENSION.test(file.name);
}

export function validateVideoFile(file: File): void {
  if (!isVideoFile(file)) {
    throw new Error('Please choose a video file (MP4 or WebM).');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error('That video is larger than 40 MB. Please choose a shorter or smaller video.');
  }
}

/** Checks that the browser can actually show the chosen video. */
export function probeVideoFile(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;
    let timer = 0;

    function finish(error?: Error) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve();
    }

    timer = window.setTimeout(
      () => finish(new Error('We could not read that video. Try a shorter MP4 or WebM file.')),
      10000,
    );
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        finish();
      } else {
        finish(new Error('That file does not contain a video. Try an MP4 or WebM file.'));
      }
    };
    video.onerror = () =>
      finish(new Error('This video format is not supported. Try an MP4 or WebM file.'));
    video.src = url;
  });
}

export async function saveWallpaperVideo(file: Blob): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, VIDEO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not save the video.'));
      tx.onabort = () => reject(tx.error ?? new Error('Could not save the video.'));
    });
  } finally {
    db.close();
  }
}

export async function loadWallpaperVideo(): Promise<Blob | null> {
  const db = await openMediaDb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(VIDEO_KEY);
      request.onsuccess = () => {
        const result: unknown = request.result;
        resolve(result instanceof Blob ? result : null);
      };
      request.onerror = () => reject(request.error ?? new Error('Could not read the video.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteWallpaperVideo(): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(VIDEO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not remove the video.'));
    });
  } finally {
    db.close();
  }
}
