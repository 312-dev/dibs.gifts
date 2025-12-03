import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const revalidate = 86400; // 24 hours

export const alt = 'View this wishlist on Dibgifts';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  // Load fonts
  const [poppinsBold, nunitoRegular] = await Promise.all([
    fetch(new URL('../../fonts/Poppins-Bold.ttf', import.meta.url)).then((res) => res.arrayBuffer()),
    fetch(new URL('../../fonts/Nunito-Regular.ttf', import.meta.url)).then((res) => res.arrayBuffer()),
  ]);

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
          padding: 60,
          background: 'linear-gradient(160deg, #f8f7ff 0%, #f0f4ff 40%, #e8f4f8 100%)',
          position: 'relative',
        }}
      >
        {/* Background blobs */}
        <div
          style={{
            position: 'absolute',
            top: -80,
            right: -60,
            width: 400,
            height: 400,
            background: 'rgba(124, 77, 255, 0.12)',
            borderRadius: '50%',
            filter: 'blur(80px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -100,
            left: -80,
            width: 500,
            height: 500,
            background: 'rgba(56, 189, 248, 0.10)',
            borderRadius: '50%',
            filter: 'blur(100px)',
          }}
        />

        {/* Gift list icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 120,
            height: 120,
            borderRadius: 28,
            background: 'linear-gradient(135deg, #7c4dff 0%, #9d7aff 100%)',
            marginBottom: 40,
            boxShadow: '0 20px 40px rgba(124, 77, 255, 0.3)',
          }}
        >
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
            <path d="M12 12V3" />
            <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
            <path d="M12 3a3 3 0 0 0-3 3" />
            <path d="M12 3a3 3 0 0 1 3 3" />
          </svg>
        </div>

        {/* Main text */}
        <h1
          style={{
            fontFamily: 'Poppins',
            fontWeight: 700,
            fontSize: 56,
            color: '#1a1a2e',
            marginBottom: 16,
            textAlign: 'center',
          }}
        >
          Check Out This Wishlist
        </h1>

        <p
          style={{
            fontFamily: 'Nunito',
            fontSize: 28,
            color: '#4a4a6a',
            textAlign: 'center',
            maxWidth: 700,
            lineHeight: 1.4,
            marginBottom: 40,
          }}
        >
          View items and call dibs on the perfect gift
        </p>

        {/* Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'white',
              color: '#7c4dff',
              padding: '8px 16px',
              borderRadius: 12,
              fontFamily: 'Poppins',
              fontWeight: 700,
              fontSize: 32,
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
              border: '2px solid #e8e6f0',
            }}
          >
            {/* Bow SVG */}
            <svg
              width="36"
              height="36"
              viewBox="0 0 300 300"
              fill="none"
              stroke="#7c4dff"
              strokeWidth="24"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                top: -14,
                left: '80%',
                transform: 'translateX(-50%)',
              }}
            >
              <path d="M 45 85 Q 15 50 40 20 Q 85 35 105 75 Q 80 100 45 85 Z" />
              <path d="M 255 85 Q 285 50 260 20 Q 215 35 195 75 Q 220 100 255 85 Z" />
              <circle cx="150" cy="90" r="20" />
            </svg>
            dib
          </div>
          <span
            style={{
              fontFamily: 'Poppins',
              fontWeight: 700,
              fontSize: 32,
              color: '#1a1a2e',
              paddingLeft: 4,
            }}
          >
            gifts
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'Poppins',
          data: poppinsBold,
          style: 'normal',
          weight: 700,
        },
        {
          name: 'Nunito',
          data: nunitoRegular,
          style: 'normal',
          weight: 400,
        },
      ],
    }
  );
}
