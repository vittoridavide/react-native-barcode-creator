import CoreImage
import Foundation

/// Encodes a value into the symbol's module grid, without rendering a view.
///
/// Shared with `BarcodeCreatorView` so the two cannot disagree about which
/// CoreImage filter a format maps to.
@objc(BarcodeMatrixEncoder)
@objcMembers
public class BarcodeMatrixEncoder: NSObject {

  /// Maps a cross-platform format name onto the CoreImage filter that draws it.
  public static func filterName(for format: String) -> String {
    switch format.uppercased() {
    case "AZTEC":
      return "CIAztecCodeGenerator"
    case "CODE_128":
      return "CICode128BarcodeGenerator"
    case "PDF_417":
      return "CIPDF417BarcodeGenerator"
    case "EAN_13", "UPC_A":
      return "CIEANBarcodeGenerator"
    case "QR_CODE":
      fallthrough
    default:
      return "CIQRCodeGenerator"
    }
  }

  /// Returns `["width": Int, "height": Int, "data": String]`, where `data` is
  /// the grid row-major, '1' dark and '0' light — or nil if the value cannot
  /// be encoded in this format.
  ///
  /// The grid is the filter's own output at its natural resolution, quiet zone
  /// and all. Normalising that is the JS side's job, so this stays faithful to
  /// what CoreImage produced.
  public static func matrix(value: String, format: String) -> [String: Any]? {
    CIEANBarcodeGenerator.register()

    guard !value.isEmpty,
          let filter = CIFilter(name: filterName(for: format)),
          let data = value.data(using: .isoLatin1, allowLossyConversion: false)
    else {
      return nil
    }

    filter.setValue(data, forKey: "inputMessage")
    if filter.inputKeys.contains("inputQuietSpace") {
      filter.setValue(0, forKey: "inputQuietSpace")
    }

    guard let image = filter.outputImage else {
      return nil
    }

    let extent = image.extent
    let width = Int(extent.width)
    let height = Int(extent.height)
    guard width > 0, height > 0, width < 10000, height < 10000 else {
      return nil
    }

    // Software renderer so this works with no GPU context available, which is
    // the case when generating codes headlessly for export.
    let context = CIContext(options: [.useSoftwareRenderer: true])
    guard let cgImage = context.createCGImage(image, from: extent) else {
      return nil
    }

    var pixels = [UInt8](repeating: 0, count: width * height)
    guard let bitmap = CGContext(
      data: &pixels,
      width: width,
      height: height,
      bitsPerComponent: 8,
      bytesPerRow: width,
      space: CGColorSpaceCreateDeviceGray(),
      bitmapInfo: CGImageAlphaInfo.none.rawValue
    ) else {
      return nil
    }
    bitmap.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))

    var grid = ""
    grid.reserveCapacity(width * height)
    for pixel in pixels {
      grid.append(pixel < 128 ? "1" : "0")
    }

    return ["width": width, "height": height, "data": grid]
  }
}
