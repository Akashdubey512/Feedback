import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#fafaf9',
          padding: '64px',
          borderTop: '16px solid #facc15',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              backgroundColor: '#facc15',
              color: '#111111',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              fontWeight: 800,
              borderRadius: '6px',
            }}
          >
            TF
          </div>
          <span
            style={{
              fontSize: '30px',
              fontWeight: 700,
              color: '#111111',
            }}
          >
            True Feedback
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <span
            style={{
              fontSize: '24px',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#6b7280',
              fontWeight: 600,
            }}
          >
            Anonymous note
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              fontSize: '72px',
              fontWeight: 800,
              color: '#111111',
              gap: '20px',
            }}
          >
            <span>Write to</span>
            <span
              style={{
                backgroundColor: '#facc15',
                padding: '4px 18px',
              }}
            >
              @{decoded}
            </span>
          </div>
          <span style={{ fontSize: '30px', color: '#52525b' }}>
            Send honest feedback without attaching your identity.
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: '24px',
            color: '#52525b',
            borderTop: '2px solid #e5e7eb',
            paddingTop: '24px',
          }}
        >
          truefeedback · /u/{decoded}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
