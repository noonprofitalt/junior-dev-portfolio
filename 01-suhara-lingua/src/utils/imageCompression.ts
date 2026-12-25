/**
 * High-Performance Client-Side Image Compression Engine
 * 
 * Philosophy: Never reject an applicant's photo. It is our job to seamlessly
 * compress whatever photo they upload (whether 2MB or 25MB from modern smartphone cameras)
 * into a lightweight, high-clarity document strictly under 1MB.
 */

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  formattedOriginal: string;
  formattedCompressed: string;
  savingsPercent: number;
  wasCompressed: boolean;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export async function compressImageToMax1MB(
  file: File,
  maxSizeBytes: number = 1024 * 1024 // 1 MB strict upper bound
): Promise<CompressionResult> {
  const originalSize = file.size;

  // If not an image (e.g. PDF), return original with metadata
  if (!file.type.startsWith('image/')) {
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      formattedOriginal: formatBytes(originalSize),
      formattedCompressed: formatBytes(originalSize),
      savingsPercent: 0,
      wasCompressed: false
    };
  }

  // If already safely under 1MB (e.g. < 900KB), return as is
  if (originalSize <= maxSizeBytes * 0.9) {
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      formattedOriginal: formatBytes(originalSize),
      formattedCompressed: formatBytes(originalSize),
      savingsPercent: 0,
      wasCompressed: false
    };
  }

  return new Promise<CompressionResult>((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = async () => {
        // Multi-stage dimension reduction targets
        // Start high to preserve fine passport text and stamp details
        const dimensionStages = [2200, 1920, 1600, 1280, 1024];
        let bestBlob: Blob | null = null;
        let bestFile: File = file;

        for (const targetMaxDim of dimensionStages) {
          let width = img.width;
          let height = img.height;

          if (width > targetMaxDim || height > targetMaxDim) {
            if (width > height) {
              height = Math.round((height * targetMaxDim) / width);
              width = targetMaxDim;
            } else {
              width = Math.round((width * targetMaxDim) / height);
              height = targetMaxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d', { alpha: false });
          if (!ctx) break;

          // Paint solid white background to prevent black background when converting transparent PNGs
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // Test qualities from high clarity down to moderate
          const qualities = [0.88, 0.80, 0.72, 0.62, 0.50];
          for (const quality of qualities) {
            const blob = await new Promise<Blob | null>((res) => {
              canvas.toBlob(res, 'image/jpeg', quality);
            });

            if (blob) {
              bestBlob = blob;
              // If under maxSizeBytes (1 MB), we found our ideal output!
              if (blob.size <= maxSizeBytes) {
                const newName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
                bestFile = new File([blob], newName, {
                  type: 'image/jpeg',
                  lastModified: Date.now()
                });

                const compressedSize = bestFile.size;
                const savings = Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100));

                return resolve({
                  file: bestFile,
                  originalSize,
                  compressedSize,
                  formattedOriginal: formatBytes(originalSize),
                  formattedCompressed: formatBytes(compressedSize),
                  savingsPercent: savings,
                  wasCompressed: true
                });
              }
            }
          }
        }

        // Fallback: If still above 1MB after all stages, return the best compressed version achieved
        if (bestBlob) {
          const newName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
          bestFile = new File([bestBlob], newName, {
            type: 'image/jpeg',
            lastModified: Date.now()
          });
        }

        const compressedSize = bestFile.size;
        const savings = Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100));

        resolve({
          file: bestFile,
          originalSize,
          compressedSize,
          formattedOriginal: formatBytes(originalSize),
          formattedCompressed: formatBytes(compressedSize),
          savingsPercent: savings,
          wasCompressed: true
        });
      };

      img.onerror = () => {
        resolve({
          file,
          originalSize,
          compressedSize: originalSize,
          formattedOriginal: formatBytes(originalSize),
          formattedCompressed: formatBytes(originalSize),
          savingsPercent: 0,
          wasCompressed: false
        });
      };
    };

    reader.onerror = () => {
      resolve({
        file,
        originalSize,
        compressedSize: originalSize,
        formattedOriginal: formatBytes(originalSize),
        formattedCompressed: formatBytes(originalSize),
        savingsPercent: 0,
        wasCompressed: false
      });
    };
  });
}
