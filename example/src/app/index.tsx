import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  BarcodeCreatorView,
  BarcodeFormat,
  createBarcodeSVG,
  type BarcodeFormatValue,
} from 'react-native-barcode-creator';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Sample = {
  label: string;
  file: string;
  format: BarcodeFormatValue;
  value: string;
  square: boolean;
};

const SAMPLES: Sample[] = [
  {
    label: 'QR Code',
    file: 'qr-code',
    format: BarcodeFormat.QR,
    value: 'https://reactnative.dev',
    square: true,
  },
  {
    label: 'Aztec',
    file: 'aztec',
    format: BarcodeFormat.AZTEC,
    value: 'The cake is a lie',
    square: true,
  },
  {
    label: 'Code 128',
    file: 'code-128',
    format: BarcodeFormat.CODE128,
    value: 'REACT-NATIVE',
    square: false,
  },
  {
    label: 'PDF 417',
    file: 'pdf-417',
    format: BarcodeFormat.PDF417,
    value: 'To infinity and beyond!',
    square: false,
  },
  {
    label: 'EAN-13',
    file: 'ean-13',
    format: BarcodeFormat.EAN13,
    value: '4006381333931',
    square: false,
  },
  {
    label: 'UPC-A',
    file: 'upc-a',
    format: BarcodeFormat.UPCA,
    value: '036000291452',
    square: false,
  },
];

// Generated straight from the value: the view on screen is not involved.
async function exportSVG(sample: Sample) {
  const svg = await createBarcodeSVG(sample.value, sample.format);
  const file = new File(Paths.cache, `${sample.file}.svg`);
  file.create({ overwrite: true });
  file.write(svg);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'image/svg+xml',
    UTI: 'public.svg-image',
    dialogTitle: `Export ${sample.label}`,
  });
}

export default function HomeScreen() {
  const theme = useTheme();
  const [selected, setSelected] = useState(SAMPLES[0]);
  const [exporting, setExporting] = useState(false);

  const onExport = async () => {
    setExporting(true);
    try {
      await exportSVG(selected);
    } catch (e) {
      Alert.alert('Export failed', (e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.grid}>
          {SAMPLES.map((sample) => {
            const isSelected = sample === selected;
            return (
              <Pressable
                key={sample.label}
                onPress={() => setSelected(sample)}
                style={[
                  styles.cell,
                  {
                    borderColor: isSelected
                      ? theme.text
                      : theme.backgroundElement,
                  },
                ]}
              >
                <BarcodeCreatorView
                  value={sample.value}
                  background={'#FFFFFF'}
                  foregroundColor={'#000000'}
                  format={sample.format}
                  style={
                    sample.square ? styles.squareBarcode : styles.wideBarcode
                  }
                />
                <ThemedText
                  type={isSelected ? 'smallBold' : 'small'}
                  style={styles.label}
                >
                  {sample.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={onExport}
            disabled={exporting}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.text },
              (pressed || exporting) && styles.buttonPressed,
            ]}
          >
            <ThemedText
              type="smallBold"
              style={[styles.label, { color: theme.background }]}
            >
              {exporting ? 'Exporting…' : `Export ${selected.label} as SVG`}
            </ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  cell: {
    width: '45%',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderWidth: 2,
    borderRadius: Spacing.three,
  },
  squareBarcode: {
    width: '100%',
    aspectRatio: 1,
  },
  wideBarcode: {
    width: '100%',
    aspectRatio: 2.5,
  },
  label: {
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  buttonPressed: {
    opacity: 0.6,
  },
});
