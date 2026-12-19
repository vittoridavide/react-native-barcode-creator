<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://randomstuffshared.s3.eu-west-2.amazonaws.com/rnbc-white.png" />
    <img src="https://randomstuffshared.s3.eu-west-2.amazonaws.com/logo_rnbc.png" alt="RNBC" width="140" />
  </picture>
  <p><strong>Barcode Creator</strong></p>
  <br />
  <p>
    <img src="https://img.shields.io/badge/New_Architecture-Fabric_&_Turbo_Modules-000000?style=flat-square&colorA=000000&colorB=888888" alt="new architecture" />
    <a href="https://www.npmjs.com/package/react-native-barcode-creator"><img src="https://img.shields.io/npm/v/react-native-barcode-creator?style=flat-square&colorA=000000&colorB=888888" alt="npm" /></a>
    <a href="https://www.npmjs.com/package/react-native-barcode-creator"><img src="https://img.shields.io/npm/dm/react-native-barcode-creator?style=flat-square&colorA=000000&colorB=888888&label=downloads" alt="downloads" /></a>
    <a href="https://github.com/vittoridavide/react-native-barcode-creator/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/react-native-barcode-creator?style=flat-square&colorA=000000&colorB=888888" alt="license" /></a>
  </p>
  <p>Native barcode generation for React Native</p>
  <p><sub>QR · Code128 · PDF417 · AZTEC · EAN-13 · UPC-A</sub></p>
  <br />
</div>

<div align="center">
  <img src="https://randomstuffshared.s3.eu-west-2.amazonaws.com/screenshot_rnbc.png" alt="Supported formats" width="380" />
</div>

<br />

## Getting Started

<details>
<summary><strong>React Native CLI</strong></summary>
<br />

```sh
yarn add react-native-barcode-creator
cd ios && pod install
```

</details>

<details>
<summary><strong>Expo</strong></summary>
<br />

```sh
npx expo install react-native-barcode-creator
npx expo prebuild
```

> Requires a **Development Build** — Expo Go is not supported.

</details>

## Usage

```jsx
import { BarcodeCreatorView, BarcodeFormat } from "react-native-barcode-creator";

<BarcodeCreatorView
  value={"Hello World"}
  background={"#FFFFFF"}
  foregroundColor={"#000000"}
  format={BarcodeFormat.AZTEC}
  style={styles.box}
/>
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|:--------:|---------|-------------|
| `value` | `string` | **\*** | — | Content to encode. EAN-13 expects 13 digits, UPC-A expects 12. |
| `encodedValue` | `{ base64, messageEncoded }` | | — | Alternative to `value`. Encoding: `ISO-8859-1`, `UTF-8`, `UTF-16`. |
| `format` | `BarcodeFormat` | **\*** | `QR` | `QR` · `AZTEC` · `PDF417` · `CODE128` · `EAN13` · `UPCA` |
| `style` | `ViewStyle` | | — | Standard [View style](https://reactnative.dev/docs/view-style-props). |
| `background` | `string` | | `#FFFFFF` | Background color (rgb/rgba). |
| `foregroundColor` | `string` | | `#000000` | Foreground color (rgb/rgba). |

## Vector output

For print and large formats, export the code as SVG instead of rendering it.
No view needs to be mounted.

```jsx
import { createBarcodeSVG, BarcodeFormat } from "react-native-barcode-creator";

const svg = await createBarcodeSVG("4006381333931", BarcodeFormat.EAN13, {
  foregroundColor: "#000000",
  background: "none",
});
```

The result is a standalone `<svg>` document — write it to a file, drop it into a
PDF, or hand it to a renderer such as `react-native-svg`.

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `quietZone` | `number` | per format | Margin in modules. Defaults to what the symbology requires — 4 for QR, 10 for Code128 — which is **wider than the native encoders produce**. Undersized quiet zones are a common cause of printed codes that will not scan. |
| `foregroundColor` | `string` | `#000000` | Any CSS color. |
| `background` | `string` | `#FFFFFF` | Any CSS color, or `none` for transparent. |
| `barHeight` | `number` | `40` | 1D formats only. These encode nothing vertically, so the encoder's own height is replaced by this. |
| `width` / `height` | `number \| string` | — | Attributes on the root `<svg>`. Omitted by default, leaving it fluid. |

Two lower-level entry points are exported for custom pipelines:

```jsx
import { getBarcodeMatrix, matrixToSVG } from "react-native-barcode-creator";

// The symbol as a binary grid: '1' dark, '0' light, row-major.
const matrix = await getBarcodeMatrix("hello", BarcodeFormat.QR);

// Pure and synchronous — useful for PDF paths, canvas, or your own renderer.
const svg = matrixToSVG(matrix, BarcodeFormat.QR, { quietZone: 4 });
```

## Contributing

See the [contributing guide](CONTRIBUTING.md).

## License

MIT
