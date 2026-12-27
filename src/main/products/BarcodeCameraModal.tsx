import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from 'react-native';
import {Camera, CameraType, type CodeFormat} from 'react-native-camera-kit';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {styles} from '../styles/theme';

type BarcodeCameraModalProps = {
  visible: boolean;
  onClose: () => void;
  onBarcodeScanned: (barcode: string) => void;
};

const SUPPORTED_BARCODE_TYPES: CodeFormat[] = [
  'ean-13',
  'ean-8',
  'upc-a',
  'upc-e',
  'code-128',
  'code-39',
  'qr',
];

export default function BarcodeCameraModal({
  visible,
  onClose,
  onBarcodeScanned,
}: BarcodeCameraModalProps) {
  const [hasPermission, setHasPermission] = useState<boolean>(
    Platform.OS === 'ios',
  );
  const [permissionChecked, setPermissionChecked] = useState<boolean>(
    Platform.OS === 'ios',
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraType, setCameraType] = useState<CameraType>(CameraType.Back);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const scanLockedRef = useRef(false);

  const requestCameraPermission = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setHasPermission(true);
      setPermissionChecked(true);
      return;
    }

    setPermissionChecked(false);
    try {
      const alreadyGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.CAMERA,
      );
      if (alreadyGranted) {
        setHasPermission(true);
        setPermissionChecked(true);
        return;
      }

      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Kamera İzni',
          message:
            'Ürün barkodlarını doğrudan okutmak için kamera erişimine izin verin.',
          buttonPositive: 'İzin Ver',
          buttonNegative: 'Vazgeç',
        },
      );
      setHasPermission(result === PermissionsAndroid.RESULTS.GRANTED);
    } catch {
      setHasPermission(false);
    } finally {
      setPermissionChecked(true);
    }
  }, []);

  useEffect(() => {
    if (!visible) {
      setCameraReady(false);
      return;
    }

    scanLockedRef.current = false;
    setCameraError(null);
    setTorchOn(false);
    setCameraType(CameraType.Back);
    setSessionKey(prev => prev + 1);
    requestCameraPermission();

    const timer = setTimeout(() => {
      setCameraReady(true);
    }, 180);
    return () => clearTimeout(timer);
  }, [visible, requestCameraPermission]);

  const handleReadCode = useCallback(
    (event: {nativeEvent: {codeStringValue?: string}}) => {
      if (scanLockedRef.current) {
        return;
      }
      const value = event.nativeEvent.codeStringValue?.trim();
      if (!value) {
        return;
      }
      scanLockedRef.current = true;
      onBarcodeScanned(value);
      onClose();
    },
    [onBarcodeScanned, onClose],
  );

  const handleRetryCamera = () => {
    setCameraError(null);
    setSessionKey(prev => prev + 1);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent={false}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.cameraModal} edges={['top', 'bottom']}>
          <StatusBar barStyle="light-content" />

          <View style={styles.cameraHeader}>
            <Text style={styles.cameraTitle}>Barkod Tara</Text>
            <View style={styles.inputRow}>
              {hasPermission && (
                <>
                  <Pressable
                    onPress={() =>
                      setCameraType(prev =>
                        prev === CameraType.Back
                          ? CameraType.Front
                          : CameraType.Back,
                      )
                    }
                    style={styles.cameraSwitchBtn}>
                    <Text style={styles.btnTextSmall}>Çevir</Text>
                  </Pressable>
                  {cameraType === CameraType.Back && (
                    <Pressable
                      onPress={() => setTorchOn(prev => !prev)}
                      style={styles.cameraInlineBtn}>
                      <Text style={styles.btnTextSmall}>
                        {torchOn ? 'Fener Kapat' : 'Fener'}
                      </Text>
                    </Pressable>
                  )}
                </>
              )}
              <Pressable onPress={onClose} style={styles.cameraCloseBtn}>
                <Text style={styles.btnTextSmall}>Kapat</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.cameraView}>
            {!permissionChecked || !cameraReady ? (
              <View style={styles.cameraFallback}>
                <Text style={styles.cameraFallbackText}>
                  Kamera hazırlanıyor...
                </Text>
              </View>
            ) : !hasPermission ? (
              <View style={styles.cameraFallback}>
                <Text style={styles.cameraFallbackText}>
                  Kamera izni verilmedi. Barkodu manuel girebilir veya yeniden
                  izin isteyebilirsiniz.
                </Text>
                <Pressable
                  onPress={requestCameraPermission}
                  style={styles.primaryBtn}>
                  <Text style={styles.btnText}>Kamera İznini Tekrar İste</Text>
                </Pressable>
              </View>
            ) : cameraError ? (
              <View style={styles.cameraFallback}>
                <Text style={styles.cameraFallbackText}>{cameraError}</Text>
                <Pressable
                  onPress={handleRetryCamera}
                  style={styles.primaryBtn}>
                  <Text style={styles.btnText}>Kamerayı Yeniden Dene</Text>
                </Pressable>
                <Pressable onPress={onClose} style={styles.outlineBtn}>
                  <Text style={styles.outlineBtnText}>Geri Dön</Text>
                </Pressable>
              </View>
            ) : (
              <Camera
                key={`cam-${sessionKey}-${cameraType}`}
                style={styles.cameraView}
                cameraType={cameraType}
                torchMode={
                  cameraType === CameraType.Back && torchOn ? 'on' : 'off'
                }
                focusMode="on"
                scanBarcode
                showFrame
                laserColor="#14b8a6"
                frameColor="#ffffff"
                scanThrottleDelay={1200}
                barcodeFrameSize={{width: 280, height: 160}}
                allowedBarcodeTypes={SUPPORTED_BARCODE_TYPES}
                onReadCode={handleReadCode}
                onError={event =>
                  setCameraError(
                    `Kamera başlatılamadı: ${event.nativeEvent.errorMessage}`,
                  )
                }
              />
            )}
          </View>

          <View style={styles.cameraFooter}>
            <Text style={styles.cameraHint}>
              Barkodu çerçeve içine hizalayın. Algılandığında ürün otomatik
              olarak analiz edilir.
            </Text>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
