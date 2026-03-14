// OG Image generator using Next.js ImageResponse
import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #1e1b4b 0%, #581c87 50%, #0f172a 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 120, marginBottom: 20 }}>💧</div>
        <div style={{ fontSize: 64, fontWeight: 'bold', color: 'white', marginBottom: 10 }}>
          Teardrop
        </div>
        <div style={{ fontSize: 28, color: '#a5b4fc', marginBottom: 40 }}>
          Every tear tells a story
        </div>
        <div style={{ fontSize: 20, color: '#818cf8', opacity: 0.8 }}>
          Log your cries • Track emotions • Find support
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
