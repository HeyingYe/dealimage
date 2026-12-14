export type Point = [number, number];

export interface Region {
  start: Point;
  end: Point;
}

export interface DealImageOptions {
  /** canvas 元素或其选择器 */
  target: string | HTMLCanvasElement;
  /** 图片 URL 或 File/Blob 对象 */
  image: string | Blob;
  /** 马赛克色块大小（像素），默认 20 */
  mosaicSize?: number;
}

export interface DrawOptions {
  /** 导出图片的 MIME 类型，默认 image/png */
  type?: string;
  /** image/jpeg、image/webp 的压缩质量（0-1） */
  quality?: number;
  mosaic?: { position: Region[] };
  /** 高斯模糊：position 为区域，radius 为模糊半径（像素，正整数），默认 8 */
  blur?: { position: Region[]; radius?: number };
  frame?: { position: Region[]; color?: string; lineWidth?: number };
  callback?: (dataURL: string, fileName: string) => void;
}

export interface DrawResult {
  dataURL: string;
  fileName: string;
}

export default class DealImage {
  constructor(options: DealImageOptions);
  canvas: HTMLCanvasElement;
  imageData?: Uint8ClampedArray;
  draw(options?: DrawOptions): Promise<DrawResult>;
}
