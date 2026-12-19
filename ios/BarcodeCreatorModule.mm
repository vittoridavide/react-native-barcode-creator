#import <React/RCTBridgeModule.h>

#ifdef RCT_NEW_ARCH_ENABLED
#import <RNBarcodeCreatorSpec/RNBarcodeCreatorSpec.h>
#endif

#if __has_include(<react_native_barcode_creator/react_native_barcode_creator-Swift.h>)
#import <react_native_barcode_creator/react_native_barcode_creator-Swift.h>
#elif __has_include("react_native_barcode_creator-Swift.h")
#import "react_native_barcode_creator-Swift.h"
#elif __has_include(<react_native_barcode_creator/BarcodeCreator-Swift.h>)
#import <react_native_barcode_creator/BarcodeCreator-Swift.h>
#elif __has_include("BarcodeCreator-Swift.h")
#import "BarcodeCreator-Swift.h"
#endif

@interface BarcodeCreatorModule : NSObject <RCTBridgeModule
#ifdef RCT_NEW_ARCH_ENABLED
                                            , NativeBarcodeCreatorSpec
#endif
                                            >
@end

@implementation BarcodeCreatorModule

RCT_EXPORT_MODULE()

/// Encoding is pure CPU work with no UIKit involvement, so keep it off the
/// main queue — a dense PDF417 is not instant.
- (dispatch_queue_t)methodQueue
{
  return dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0);
}

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (void)getMatrixImpl:(NSString *)value
               format:(NSString *)format
              resolve:(RCTPromiseResolveBlock)resolve
               reject:(RCTPromiseRejectBlock)reject
{
  if (value == nil || value.length == 0) {
    reject(@"invalid_value", @"value must not be empty.", nil);
    return;
  }

  NSDictionary *matrix = [BarcodeMatrixEncoder matrixWithValue:value format:format];
  if (matrix == nil) {
    reject(@"encode_failed",
           [NSString stringWithFormat:@"Could not encode \"%@\" as %@.", value, format],
           nil);
    return;
  }
  resolve(matrix);
}

#ifdef RCT_NEW_ARCH_ENABLED

- (void)getMatrix:(NSString *)value
           format:(NSString *)format
          resolve:(RCTPromiseResolveBlock)resolve
           reject:(RCTPromiseRejectBlock)reject
{
  [self getMatrixImpl:value format:format resolve:resolve reject:reject];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeBarcodeCreatorSpecJSI>(params);
}

#else

RCT_EXPORT_METHOD(getMatrix:(NSString *)value
                     format:(NSString *)format
                    resolve:(RCTPromiseResolveBlock)resolve
                     reject:(RCTPromiseRejectBlock)reject)
{
  [self getMatrixImpl:value format:format resolve:resolve reject:reject];
}

#endif

@end
