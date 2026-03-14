import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #818cf8, #6366f1)',
          borderRadius: 40,
        }}
      >
        <span style={{ fontSize: 100 }}>💧</span>
      </div>
    ),
    {
      width: 180,
      height: 180,
    }
  );
}
