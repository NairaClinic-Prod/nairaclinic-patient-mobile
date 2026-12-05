import { ActionButton } from '@/components/shared/action-button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useZoom } from '@zoom/react-native-videosdk';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, Mic, Wifi } from 'lucide-react-native';
import * as React from 'react';
import { PermissionsAndroid, Platform, View } from 'react-native';
import type { CallState } from '../hooks';
import { lineLabel } from '../precheck';

type MicStep = 'idle' | 'recording' | 'playing' | 'done' | 'failed';

const RECORD_MS = 3_000;
const PLAY_MS = 3_500;

const MIC_TEXT: Record<MicStep, string> = {
  idle: 'Say a few words and hear them played back.',
  recording: 'Recording… say something.',
  playing: 'Playing it back…',
  done: 'Did you hear yourself? If not, check your volume or headphones.',
  failed: "Couldn't test the microphone. Check that NairaClinic can use it in Settings.",
};

async function micAllowed() {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return result === 'granted';
}

function Row({
  icon,
  title,
  text,
  children,
}: {
  icon: typeof Camera;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <View className="flex-row items-start gap-3 rounded-2xl bg-white/6 p-3.5">
      <View className="size-9 items-center justify-center rounded-full bg-white/10">
        <Icon as={icon} className="size-4 text-white" />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-[14px] font-semibold text-white">{title}</Text>
        <Text className="text-[13px] leading-5 text-white/65">{text}</Text>
        {children}
      </View>
    </View>
  );
}

// While the patient waits: see yourself, hear your mic back, and how good the line is
export function PreCallCheck({ call }: { call: CallState }) {
  const zoom = useZoom();
  const [camera, askCamera] = useCameraPermissions();
  const [mic, setMic] = React.useState<MicStep>('idle');
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const { testLine } = call;

  React.useEffect(() => {
    void testLine();
  }, [testLine]);

  React.useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      zoom.testAudioDeviceHelper.stopMicTest().catch(() => undefined);
    },
    [zoom]
  );

  async function testMic() {
    if (!(await micAllowed())) return setMic('failed');
    try {
      await zoom.testAudioDeviceHelper.startMicTest();
      setMic('recording');
      timers.current.push(
        setTimeout(async () => {
          try {
            await zoom.testAudioDeviceHelper.stopMicTest();
            await zoom.testAudioDeviceHelper.playMicTest();
            setMic('playing');
            timers.current.push(setTimeout(() => setMic('done'), PLAY_MS));
          } catch {
            setMic('failed');
          }
        }, RECORD_MS)
      );
    } catch {
      setMic('failed');
    }
  }

  return (
    <View className="w-full gap-2.5">
      <View className="h-44 overflow-hidden rounded-2xl bg-white/6">
        {camera?.granted ? (
          <CameraView style={{ flex: 1 }} facing="front" mirror />
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Icon as={Camera} className="size-6 text-white/70" />
            <Text className="text-center text-[13px] leading-5 text-white/65">
              Check how you look before the doctor joins.
            </Text>
            {camera && !camera.canAskAgain ? (
              <Text className="text-center text-[12px] text-white/50">
                Camera access is off. Turn it on in Settings.
              </Text>
            ) : (
              <ActionButton
                size="sm"
                variant="outline"
                label="Show my camera"
                onPress={askCamera}
              />
            )}
          </View>
        )}
      </View>
      <Row icon={Mic} title="Microphone" text={MIC_TEXT[mic]}>
        {mic === 'recording' || mic === 'playing' ? null : (
          <View className="flex-row pt-1">
            <ActionButton
              size="sm"
              variant="outline"
              label={mic === 'idle' ? 'Test microphone' : 'Test again'}
              onPress={testMic}
            />
          </View>
        )}
      </Row>
      <Row icon={Wifi} title="Connection" text={lineLabel(call.line)} />
    </View>
  );
}
