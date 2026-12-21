import React from 'react';
import type { ComponentType } from 'react';
import type { ViewStyle } from 'react-native';
import type { NativeProps } from './BarcodeCreatorNativeComponent';
import { BarcodeFormat } from './formats';
import type { BarcodeFormatValue } from './formats';
import type { Spec as NativeBarcodeCreatorSpec } from './NativeBarcodeCreator';
import { matrixToSVG } from './svg';
import type { BarcodeMatrix, SvgOptions } from './svg';

export { BarcodeFormat };
export type { BarcodeFormatValue };
export { matrixToSVG } from './svg';
export type { BarcodeMatrix, SvgOptions } from './svg';

let nativeModule: NativeBarcodeCreatorSpec | null = null;

/**
 * Resolved lazily rather than at import time: the spec calls
 * `TurboModuleRegistry.getEnforcing`, which throws where the module is not
 * registered. Loading it eagerly would make merely importing
 * `BarcodeCreatorView` fail in those environments.
 */
const getNativeModule = (): NativeBarcodeCreatorSpec => {
  if (nativeModule != null) {
    return nativeModule;
  }
  const module = require('./NativeBarcodeCreator') as
    | NativeBarcodeCreatorSpec
    | { default?: NativeBarcodeCreatorSpec };
  const resolved = (
    typeof module === 'object' && module != null && 'default' in module
      ? module.default
      : module
  ) as NativeBarcodeCreatorSpec | undefined;

  if (resolved == null) {
    throw new Error(
      'react-native-barcode-creator failed to load its native module. Rebuild the app after installing or upgrading the package.'
    );
  }
  nativeModule = resolved;
  return resolved;
};

/**
 * Encodes `value` natively and returns the symbol as a binary grid.
 *
 * Does not require a mounted view — useful when generating codes for print
 * or export rather than display.
 */
export function getBarcodeMatrix(
  value: string,
  format: BarcodeFormatValue
): Promise<BarcodeMatrix> {
  return getNativeModule().getMatrix(value, format);
}

/**
 * Encodes `value` natively and returns it as a standalone SVG document,
 * which scales cleanly to any print or large-format size.
 */
export async function createBarcodeSVG(
  value: string,
  format: BarcodeFormatValue,
  options?: SvgOptions
): Promise<string> {
  return matrixToSVG(await getBarcodeMatrix(value, format), format, options);
}

/** Numeric-only formats and their expected digit lengths. */
const NUMERIC_FORMAT_RULES: Partial<
  Record<
    BarcodeFormatValue,
    { name: string; minDigits: number; maxDigits: number }
  >
> = {
  [BarcodeFormat.UPCA]: { name: 'UPC_A', minDigits: 11, maxDigits: 12 },
  [BarcodeFormat.EAN13]: { name: 'EAN_13', minDigits: 12, maxDigits: 13 },
};

function warnIfInvalidValue(
  format: BarcodeFormatValue | undefined,
  value: string | undefined
): void {
  if (!format || value == null) return;
  const rule = NUMERIC_FORMAT_RULES[format];
  if (!rule) return;

  if (!/^\d+$/.test(value)) {
    console.warn(
      `[BarcodeCreator] ${rule.name} requires numeric digits only. Received: "${value}"`
    );
  } else if (value.length < rule.minDigits || value.length > rule.maxDigits) {
    console.warn(
      `[BarcodeCreator] ${rule.name} expects ${rule.minDigits}-${rule.maxDigits} digits. Received ${value.length} digits.`
    );
  }
}

export type EncodedValue = {
  base64: string;
  messageEncoded: string;
};

export type BarcodeCreatorProps = {
  format?: BarcodeFormatValue;
  value?: string;
  encodedValue?: EncodedValue;
  background?: string;
  foregroundColor?: string;
  style?: ViewStyle;
};

let NativeBarcodeCreatorView: ComponentType<NativeProps> | null = null;

const getNativeBarcodeCreatorView = (): ComponentType<NativeProps> => {
  if (NativeBarcodeCreatorView != null) {
    return NativeBarcodeCreatorView;
  }
  const reactNativeModule = require('react-native') as
    | {
        Platform?: {
          OS?: string;
        };
      }
    | undefined;
  const platform = reactNativeModule?.Platform?.OS;

  if (platform !== 'ios' && platform !== 'android') {
    const UnsupportedBarcodeCreatorView = (() => {
      throw new Error(
        `react-native-barcode-creator is not supported on platform "${
          platform ?? 'unknown'
        }".`
      );
    }) as ComponentType<NativeProps>;
    NativeBarcodeCreatorView = UnsupportedBarcodeCreatorView;
    return UnsupportedBarcodeCreatorView;
  }

  const nativeComponentModule = require('./BarcodeCreatorNativeComponent') as
    | ComponentType<NativeProps>
    | { default?: ComponentType<NativeProps> };
  const BarcodeCreatorNativeComponent = (
    typeof nativeComponentModule === 'object' &&
    nativeComponentModule != null &&
    'default' in nativeComponentModule
      ? nativeComponentModule.default
      : nativeComponentModule
  ) as ComponentType<NativeProps> | undefined;

  if (BarcodeCreatorNativeComponent == null) {
    throw new Error(
      'react-native-barcode-creator failed to load its native component.'
    );
  }
  NativeBarcodeCreatorView = BarcodeCreatorNativeComponent;
  return BarcodeCreatorNativeComponent;
};
export const BarcodeCreatorView = ({
  encodedValue,
  value,
  format,
  ...props
}: BarcodeCreatorProps) => {
  if (__DEV__) {
    warnIfInvalidValue(format, value);
  }

  const NativeComponent = getNativeBarcodeCreatorView();
  return (
    <NativeComponent
      {...props}
      format={format}
      value={encodedValue == null ? value : undefined}
      encodedValueBase64={encodedValue?.base64}
      messageEncoded={encodedValue?.messageEncoded}
    />
  );
};
