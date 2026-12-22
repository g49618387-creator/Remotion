import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

interface SubtitleCue {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
}

function parseTimeToSec(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const [h, m, s] = parts;
  return h * 3600 + m * 60 + s;
}

function parseSrt(srt: string): SubtitleCue[] {
  const blocks = srt
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n\s*\n/);

  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const id = Number(lines[0]) || cues.length + 1;
    const timeLineIndex = lines[1].includes('-->') ? 1 : 0;
    const match = lines[timeLineIndex]?.match(
      /(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})/
    );
    if (!match) continue;

    const startSec = parseTimeToSec(match[1]);
    const endSec = parseTimeToSec(match[2]);
    const text = lines.slice(timeLineIndex + 1).join(' ');
    if (text) {
      cues.push({id, startSec, endSec, text});
    }
  }
  return cues;
}

export const VictoriaHeist: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const currentSec = frame / fps;

  const [cues, setCues] = useState<SubtitleCue[]>([]);

  useEffect(() => {
    let active = true;
    fetch(staticFile('subtitles.srt'))
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (active && text) {
          setCues(parseSrt(text));
        }
      })
      .catch(() => {
        // Если субтитры ещё не загружены, рендер всё равно пройдёт
      });
    return () => {
      active = false;
    };
  }, []);

  // Переключение между сценами: рассказчик и Виктория Вэнс
  const halfFrame = Math.floor(durationInFrames / 2);
  const isVictoriaScene = frame >= halfFrame;
  const sceneFrame = isVictoriaScene ? frame - halfFrame : frame;

  // Пружинный вход сцены
  const enterSpring = spring({
    frame: sceneFrame,
    fps,
    config: {damping: 26, stiffness: 110, mass: 1.1},
  });

  // Плавный Ken Burns (зум + сдвиг)
  const scale = interpolate(sceneFrame, [0, halfFrame], [1.04, 1.16], {
    extrapolateRight: 'clamp',
  });
  const translateX = interpolate(
    sceneFrame,
    [0, halfFrame],
    isVictoriaScene ? [28, -28] : [-24, 24],
    {extrapolateRight: 'clamp'}
  );
  const translateY = interpolate(sceneFrame, [0, halfFrame], [16, -24], {
    extrapolateRight: 'clamp',
  });

  const activeCue = cues.find(
    (c) => currentSec >= c.startSec && currentSec <= c.endSec
  );

  const imageSrc = isVictoriaScene
    ? staticFile('victoria.png')
    : staticFile('narrator.jpg');

  const accentColor = isVictoriaScene ? '#d92638' : '#e0b354';
  const chapterLabel = isVictoriaScene ? 'VICTORIA VANCE' : 'THE BRIEFING';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#09070a',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      }}
    >
      {/* Основной кадр с Ken Burns и пружинным появлением */}
      <AbsoluteFill
        style={{
          opacity: interpolate(enterSpring, [0, 1], [0.25, 1]),
          transform: `scale(${scale}) translate3d(${translateX}px, ${translateY}px, 0)`,
        }}
      >
        <Img
          src={imageSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </AbsoluteFill>

      {/* Кинематографичное виньетирование и тёмно-золотой/багровый градиент */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 35%, rgba(9,7,10,0.08) 0%, rgba(9,7,10,0.68) 68%, rgba(9,7,10,0.95) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(9,7,10,0.72) 0%, rgba(9,7,10,0.05) 32%, rgba(9,7,10,0.18) 62%, rgba(9,7,10,0.94) 100%)`,
        }}
      />

      {/* Верхний бейдж */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 64,
          right: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: interpolate(enterSpring, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(enterSpring, [0, 1], [-18, 0])}px)`,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 999,
            backgroundColor: accentColor,
            boxShadow: `0 0 18px ${accentColor}`,
          }}
        />
        <span
          style={{
            color: '#f5ead6',
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 5,
            textTransform: 'uppercase',
          }}
        >
          {chapterLabel}
        </span>
      </div>

      {/* Субтитры из SRT */}
      {activeCue && (
        <div
          style={{
            position: 'absolute',
            left: 56,
            right: 56,
            bottom: 190,
            padding: '24px 32px',
            borderRadius: 20,
            backgroundColor: 'rgba(12, 9, 13, 0.78)',
            border: `1px solid ${accentColor}66`,
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              color: '#fff7e8',
              fontSize: 44,
              lineHeight: 1.28,
              fontWeight: 700,
              textShadow: '0 4px 18px rgba(0,0,0,0.9)',
            }}
          >
            {activeCue.text}
          </p>
        </div>
      )}

      {/* Тонкая полоса прогресса внизу */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 8,
          backgroundColor: 'rgba(255,255,255,0.12)',
        }}
      >
        <div
          style={{
            width: `${(frame / Math.max(1, durationInFrames - 1)) * 100}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #d92638 0%, #e0b354 100%)',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
