import { Asset } from 'expo-asset';
import { createElement, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SHARE_H, SHARE_W, shareFileName, shareOps, type ShareContent, type ShareOp } from './shareCard';
import { C } from './theme';
import type { ShareImage } from './useShareImage';
import { wrapText } from './wrapText';

/** 아이폰과 아이패드의 사파리는 내려받은 그림을 사진첩이 아니라 파일 앱에 둔다 */
const isApple = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

/**
 * 웹: 캔버스에 그려 그림 파일로 만든다.
 * 사파리는 누른 직후에만 공유 창을 열어 주므로, 누르기 전에 미리 만들어 둔다.
 */
export function useShareImage(content: ShareContent, width: number): ShareImage {
  const key = JSON.stringify(content);
  const [made, setMade] = useState<{ key: string; file: File; url: string } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    const c = JSON.parse(key) as ShareContent;
    draw(shareOps(c))
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setMade({ key, url, file: new File([blob], shareFileName(c), { type: 'image/jpeg' }) });
      })
      .catch(() => alive && setFailedKey(key));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);

  const now = made?.key === key ? made : null;
  const canShare = !!now && !!navigator.canShare?.({ files: [now.file] });
  const apple = !!now && isApple();
  const height = (width * SHARE_H) / SHARE_W;

  return {
    // 길게 눌러 저장할 수 있게 진짜 img로 보여 준다.
    preview: now
      ? createElement('img', { src: now.url, alt: '공유할 결과 카드', style: { width, height, display: 'block' } })
      : <View style={{ width, height, justifyContent: 'center' }}><ActivityIndicator color={C.gold} /></View>,
    ready: !!now,
    failed: failedKey === key,
    share: canShare
      ? async () => {
          try {
            await navigator.share({ files: [now.file] });
          } catch (e) {
            // 공유 창을 그냥 닫은 것은 실패가 아니다.
            if ((e as Error).name !== 'AbortError') throw e;
          }
        }
      : null,
    save: now && !apple
      ? async () => {
          const a = document.createElement('a');
          a.href = now.url;
          a.download = now.file.name;
          a.click();
          return true;
        }
      : null,
    saveText: '이미지 저장',
    hint: !apple ? null
      : canShare ? '보내기를 누른 뒤 ‘이미지 저장’을 고르면 사진첩에 담겨요.'
      : '그림을 길게 누르면 사진첩에 저장할 수 있어요.',
  };
}

async function loadImage(src: ShareOp & { kind: 'image' }): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = Asset.fromModule(src.src as number).uri;
  await img.decode();
  return img;
}

async function draw(ops: ShareOp[]): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('그림을 그릴 수 없습니다.');
  const [images] = await Promise.all([
    Promise.all(ops.map((op) => (op.kind === 'image' ? loadImage(op) : null))),
    ...ops.map((op) => (op.kind === 'text' ? document.fonts.load(`${op.size}px ${op.font}`, op.text) : null)),
  ]);

  ops.forEach((op, i) => {
    g.save();
    if (op.kind === 'image') {
      const img = images[i]!;
      const scale = Math.max(op.w / img.naturalWidth, op.h / img.naturalHeight);
      const sw = op.w / scale;
      const sh = op.h / scale;
      g.beginPath();
      g.roundRect(op.x, op.y, op.w, op.h, op.r ?? 0);
      g.clip();
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, op.x, op.y, op.w, op.h);
    } else if (op.kind === 'rect') {
      // 테두리는 화면과 같이 칸 안쪽에 긋는다.
      const lw = op.line ? (op.lineWidth ?? 1) : 0;
      g.beginPath();
      g.roundRect(op.x + lw / 2, op.y + lw / 2, op.w - lw, op.h - lw, op.r ?? 0);
      if (op.fill) {
        g.fillStyle = op.fill;
        g.fill();
      }
      if (op.line) {
        g.strokeStyle = op.line;
        g.lineWidth = lw;
        g.stroke();
      }
    } else {
      g.font = `${op.size}px ${op.font}`;
      g.fillStyle = op.color;
      g.textAlign = op.align;
      const lines = wrapText(op.text, op.w, (s) => g.measureText(s).width);
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = g.measureText(op.text);
      const x = op.align === 'left' ? op.x : op.align === 'right' ? op.x + op.w : op.x + op.w / 2;
      const top = op.y + (op.h - lines.length * op.lineHeight) / 2;
      lines.forEach((line, n) => g.fillText(line, x, top + n * op.lineHeight + (op.lineHeight - up - down) / 2 + up));
    }
    g.restore();
  });

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('그림을 만들지 못했습니다.'))), 'image/jpeg', 0.93),
  );
}
