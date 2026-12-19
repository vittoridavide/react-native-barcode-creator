package com.reactnativebarcodecreator;

import androidx.annotation.NonNull;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.module.annotations.ReactModule;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.common.BitMatrix;
import java.util.HashMap;

/**
 * Exposes the encoder's module grid to JS so it can be turned into vector
 * output. Deliberately a module rather than a view command: producing an SVG
 * for print should not require mounting a view.
 */
@ReactModule(name = BarcodeCreatorModule.NAME)
public class BarcodeCreatorModule extends NativeBarcodeCreatorSpec {
  public static final String NAME = "BarcodeCreatorModule";

  public BarcodeCreatorModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @Override
  @NonNull
  public String getName() {
    return NAME;
  }

  @Override
  public void getMatrix(String value, String format, Promise promise) {
    if (value == null || value.isEmpty()) {
      promise.reject("invalid_value", "value must not be empty.");
      return;
    }

    BarcodeFormat zxingFormat;
    try {
      zxingFormat = BarcodeFormat.valueOf(format);
    } catch (IllegalArgumentException e) {
      promise.reject("invalid_format", "Unknown barcode format: " + format, e);
      return;
    }

    try {
      HashMap<EncodeHintType, Object> hints = new HashMap<>();
      // No margin: the JS layer trims and applies its own quiet zone so the
      // result does not depend on per-platform defaults.
      hints.put(EncodeHintType.MARGIN, 0);

      // Width and height of 0 ask ZXing for the symbol's natural size, one
      // cell per module, rather than scaling it to fit a view.
      BitMatrix matrix = new MultiFormatWriter().encode(value, zxingFormat, 0, 0, hints);

      int width = matrix.getWidth();
      int height = matrix.getHeight();
      StringBuilder data = new StringBuilder(width * height);
      for (int y = 0; y < height; y++) {
        for (int x = 0; x < width; x++) {
          data.append(matrix.get(x, y) ? '1' : '0');
        }
      }

      WritableMap result = Arguments.createMap();
      result.putInt("width", width);
      result.putInt("height", height);
      result.putString("data", data.toString());
      promise.resolve(result);
    } catch (Exception e) {
      promise.reject(
        "encode_failed",
        "Could not encode \"" + value + "\" as " + format + ".",
        e
      );
    }
  }
}
