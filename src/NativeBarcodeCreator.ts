import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  /**
   * Encodes `value` and returns the symbol as a binary grid, row-major, one
   * character per cell: '1' dark, '0' light.
   *
   * The grid is the encoder's own output at its natural resolution, including
   * whatever quiet zone that platform happens to add. Normalising it is the
   * JS side's job — see `matrixToSVG`.
   */
  getMatrix(
    value: string,
    format: string
  ): Promise<{
    width: number;
    height: number;
    data: string;
  }>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('BarcodeCreatorModule');
