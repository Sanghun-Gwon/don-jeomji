import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library/legacy';
import { shareAsync } from 'expo-sharing';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Image, PixelRatio, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { SHARE_H, SHARE_W, shareFileName, shareOps, type ShareContent, type ShareOp } from './shareCard';

export interface ShareImage {
  preview: ReactNode;
  /** 그림이 다 준비되어 보내거나 저장할 수 있는지 */
  ready: boolean;
  failed: boolean;
  /** 이 기기에서 할 수 없으면 null */
  share: (() => Promise<void>) | null;
  /** 저장했으면 true, 사진첩 권한이 없으면 false */
  save: (() => Promise<boolean>) | null;
  saveText: string;
  hint: string | null;
}

/** 휴대폰: 미리보기로 그린 카드를 그대로 찍어 그림 파일로 만든다. (웹은 useShareImage.web.tsx) */
export function useShareImage(content: ShareContent, width: number): ShareImage {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const ops = shareOps(content);
  const images = ops.filter((o) => o.kind === 'image').length;
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const k = width / SHARE_W;

  async function capture(): Promise<string> {
    const uri = await captureRef(ref, {
      format: 'jpg', quality: 0.93, fileName: shareFileName(content).replace('.jpg', ''),
      width: SHARE_W / PixelRatio.get(), height: SHARE_H / PixelRatio.get(),
    });
    return uri.startsWith('file://') ? uri : `file://${uri}`;
  }

  return {
    preview: (
      <View ref={ref} collapsable={false} style={{ width, height: SHARE_H * k, overflow: 'hidden' }}>
        {ops.map((op, i) => (
          <Op key={i} op={op} k={k} onLoad={() => setLoaded((n) => n + 1)} onError={() => setFailed(true)} />
        ))}
      </View>
    ),
    ready: loaded >= images,
    failed,
    share: async () => shareAsync(await capture(), { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: '결과 보내기' }),
    save: async () => {
      // 넣기만 하므로 사진을 읽는 권한은 묻지 않는다.
      if (!(await requestPermissionsAsync(true)).granted) return false;
      await saveToLibraryAsync(await capture());
      return true;
    },
    saveText: '사진첩에 저장',
    hint: null,
  };
}

function Op({ op, k, onLoad, onError }: { op: ShareOp; k: number; onLoad: () => void; onError: () => void }) {
  const box = { position: 'absolute', left: op.x * k, top: op.y * k, width: op.w * k, height: op.h * k } as const;
  if (op.kind === 'image') {
    return <Image source={op.src} resizeMode="cover" fadeDuration={0} onLoad={onLoad} onError={onError} style={[box, { borderRadius: (op.r ?? 0) * k }]} accessible={false} />;
  }
  if (op.kind === 'rect') {
    return <View style={[box, { borderRadius: (op.r ?? 0) * k, backgroundColor: op.fill, borderColor: op.line, borderWidth: op.line ? (op.lineWidth ?? 1) * k : 0 }]} />;
  }
  return (
    <View style={[box, styles.text]}>
      <Text allowFontScaling={false} style={{ fontFamily: op.font, fontSize: op.size * k, lineHeight: op.lineHeight * k, color: op.color, textAlign: op.align }}>
        {op.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ text: { justifyContent: 'center' } });
