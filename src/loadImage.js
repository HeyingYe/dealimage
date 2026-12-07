/**
 * 加载图片：字符串按 URL 处理（开启 CORS，否则无法 getImageData/toDataURL），
 * File/Blob 通过 object URL 加载并在加载结束后释放。
 */
export function loadImage(source) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isUrl = typeof source === 'string';
    const src = isUrl ? source : URL.createObjectURL(source);
    const release = () => {
      if (!isUrl) URL.revokeObjectURL(src);
    };

    img.onload = () => {
      release();
      resolve(img);
    };
    img.onerror = () => {
      release();
      reject(new Error(`图片加载失败: ${isUrl ? source : source.name || 'Blob'}`));
    };

    if (isUrl) img.crossOrigin = 'anonymous';
    img.src = src;
  });
}
