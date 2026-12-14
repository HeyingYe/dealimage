# dealimage

Using canvas to process pictures：在浏览器中给图片指定区域打马赛克、画线框，并导出 base64 图片。

详情请看文章 [何如使用canvas做图片处理](https://heyingye.github.io/2019/01/12/%E4%BD%95%E5%A6%82%E4%BD%BF%E7%94%A8canvas%E5%81%9A%E5%9B%BE%E7%89%87%E5%A4%84%E7%90%86/)

## 安装

```
npm i dealimage --save
```

```js
import DealImage from 'dealimage';      // ESM
const DealImage = require('dealimage'); // CommonJS
```

也可以直接用 `<script>` 引入 `dist/dealimage.umd.min.js`，全局变量为 `DealImage`。

## 使用

```html
<canvas id="canvas"></canvas>
<p><img src="" alt=""></p>
<input type="file" accept="image/*">
```

```js
const inputEle = document.querySelector('input');

inputEle.addEventListener('change', async function () {
  const image = new DealImage({
    target: '#canvas',      // canvas 选择器或元素
    image: this.files[0],   // 图片 URL 或 File/Blob 对象
    mosaicSize: 10,         // 马赛克色块大小，默认 20
  });

  const { dataURL, fileName } = await image.draw({
    type: 'image/png',
    mosaic: {
      position: [
        { start: [50, 50], end: [150, 150] },
        { start: [200, 200], end: [300, 300] },
      ],
    },
    blur: {
      position: [
        { start: [350, 50], end: [450, 150] },
      ],
      radius: 8,  // 模糊半径，默认 8，越大越模糊
    },
    frame: {
      position: [
        { start: [50, 50], end: [150, 150] },
        { start: [200, 200], end: [300, 300] },
      ],
      color: 'red',
      lineWidth: 2,
    },
  });

  document.querySelector('img').src = dataURL;

  // 下载图片
  // const link = document.createElement('a');
  // link.download = fileName;
  // link.href = dataURL;
  // link.click();
});
```

`draw()` 返回 `Promise<{ dataURL, fileName }>`，同时仍支持旧的 `callback(dataURL, fileName)` 参数。

使用远程图片 URL 时，图片服务器需要返回 CORS 头，否则无法读取像素和导出图片。

## API

### `new DealImage({ target, image, mosaicSize })`

| 参数 | 类型 | 说明 |
|---|---|---|
| `target` | `string \| HTMLCanvasElement` | 输出结果的 canvas |
| `image` | `string \| Blob` | 图片 URL 或 File/Blob |
| `mosaicSize` | `number` | 马赛克色块大小（像素），默认 `20` |

### `draw(options)`

| 参数 | 类型 | 说明 |
|---|---|---|
| `type` | `string` | 导出 MIME 类型，默认 `image/png` |
| `quality` | `number` | `image/jpeg`/`image/webp` 的压缩质量（0-1） |
| `mosaic.position` | `Region[]` | 打码区域，`{ start: [x, y], end: [x, y] }`，包含 end 点，超出图片的部分会被裁剪 |
| `blur.position` | `Region[]` | 高斯模糊区域，格式同上 |
| `blur.radius` | `number` | 模糊半径（像素，正整数），默认 `8`，越大越模糊 |
| `frame.position` | `Region[]` | 线框区域 |
| `frame.color` | `string` | 线框颜色，默认 `#000` |
| `frame.lineWidth` | `number` | 线框宽度，默认 `1` |
| `callback` | `(dataURL, fileName) => void` | 可选，兼容旧版本 |

## 开发

```
npm install
npm test        # 单元测试 (Vitest)
npm run build   # 输出 dist/：ESM、CJS、UMD
```

示例：构建后在浏览器打开 `example/canvasFun.html`。

## 目录结构

```
src/
  index.js          入口
  DealImage.js      主类：参数校验、绘制流程、导出
  loadImage.js      图片加载（URL / File），返回 Promise
  filters/mosaic.js 马赛克
  filters/blur.js   高斯模糊（可分离高斯卷积）
  filters/frame.js  线框
  utils.js          区域校验、坐标裁剪、文件名解析
types/index.d.ts    TypeScript 类型声明
test/               单元测试
example/            浏览器示例
```
