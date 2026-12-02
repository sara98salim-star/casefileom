export const readAndCompressImage = (
  file: File,
  maxDim = 680,
  quality = 0.72,
  preferPng = false,
  maxChars = 240000
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          let output =
            preferPng && file.type === 'image/png'
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL('image/jpeg', quality);

          if (output.length > maxChars) {
            const ctxFill = canvas.getContext('2d');
            if (preferPng && ctxFill) {
              ctxFill.fillStyle = '#ffffff';
              ctxFill.fillRect(0, 0, canvas.width, canvas.height);
              ctxFill.drawImage(img, 0, 0, canvas.width, canvas.height);
            }
            for (const q of [0.76, 0.65, 0.55, 0.45]) {
              output = canvas.toDataURL('image/jpeg', q);
              if (output.length <= maxChars) break;
            }
          }

          if (output.length > maxChars) {
            const scale = Math.sqrt(maxChars / output.length) * 0.9;
            canvas.width = Math.max(120, Math.round(canvas.width * scale));
            canvas.height = Math.max(120, Math.round(canvas.height * scale));
            const smallCtx = canvas.getContext('2d');
            if (smallCtx) {
              smallCtx.fillStyle = '#ffffff';
              smallCtx.fillRect(0, 0, canvas.width, canvas.height);
              smallCtx.drawImage(img, 0, 0, canvas.width, canvas.height);
              output = canvas.toDataURL('image/jpeg', 0.62);
            }
          }

          resolve(output);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
};

export const readMultipleImages = async (
  files: FileList | File[],
  maxDim = 680,
  quality = 0.72
): Promise<string[]> => {
  const fileArray = Array.from(files)
    .filter((f) => f.type.startsWith('image/'))
    .slice(0, 8);
  const results = await Promise.allSettled(
    fileArray.map((file) => readAndCompressImage(file, maxDim, quality, false))
  );
  return results
    .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
    .map((r) => r.value);
};

export const safeLocalStorageSet = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
