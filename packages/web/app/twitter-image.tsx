import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const revalidate = 86400; // 24 hours

export const alt = 'Dibgifts - Create & Share Wishlists with Family and Friends';
export const size = {
  width: 1200,
  height: 1200,
};
export const contentType = 'image/png';

export default async function Image() {
  // Load fonts
  const [poppinsBold, nunitoRegular] = await Promise.all([
    fetch(new URL('./fonts/Poppins-Bold.ttf', import.meta.url)).then((res) => res.arrayBuffer()),
    fetch(new URL('./fonts/Nunito-Regular.ttf', import.meta.url)).then((res) => res.arrayBuffer()),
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
          padding: 80,
          background: 'linear-gradient(160deg, #f8f7ff 0%, #f0f4ff 40%, #e8f4f8 100%)',
          position: 'relative',
        }}
      >
        {/* Background blobs */}
        <div
          style={{
            position: 'absolute',
            top: -100,
            right: -80,
            width: 500,
            height: 500,
            background: 'rgba(124, 77, 255, 0.12)',
            borderRadius: '50%',
            filter: 'blur(100px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -120,
            left: -100,
            width: 600,
            height: 600,
            background: 'rgba(56, 189, 248, 0.10)',
            borderRadius: '50%',
            filter: 'blur(120px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '40%',
            right: '20%',
            width: 350,
            height: 350,
            background: 'rgba(110, 231, 183, 0.08)',
            borderRadius: '50%',
            filter: 'blur(80px)',
          }}
        />

        {/* Content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 40,
          }}
        >
          {/* Logo */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 16,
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
                padding: '16px 32px',
                borderRadius: 20,
                fontFamily: 'Poppins',
                fontWeight: 700,
                fontSize: 64,
                boxShadow: '0 12px 40px rgba(0,0,0,0.12)',
                border: '2px solid #e8e6f0',
              }}
            >
              {/* Bow SVG */}
              <svg
                width="72"
                height="72"
                viewBox="0 0 300 300"
                fill="none"
                stroke="#7c4dff"
                strokeWidth="24"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  position: 'absolute',
                  top: -28,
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
                fontSize: 64,
                color: '#1a1a2e',
                paddingLeft: 6,
              }}
            >
              gifts
            </span>
          </div>

          {/* Headline */}
          <h1
            style={{
              fontFamily: 'Poppins',
              fontWeight: 700,
              fontSize: 64,
              lineHeight: 1.15,
              color: '#1a1a2e',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              maxWidth: 900,
            }}
          >
            <span>One wishlist every group</span>
            <span style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center' }}>
              <span
                style={{
                  color: '#7c4dff',
                  transform: 'rotate(-1.5deg)',
                  textDecoration: 'underline',
                  textDecorationStyle: 'wavy',
                  textDecorationColor: '#7c4dff',
                }}
              >
                actually uses
              </span>
              <span>.</span>
            </span>
          </h1>

          {/* Tagline */}
          <p
            style={{
              fontFamily: 'Nunito',
              fontSize: 28,
              color: '#4a4a6a',
              lineHeight: 1.5,
              maxWidth: 700,
            }}
          >
            Share a link, let people call dibs, and keep track of who&apos;s getting what.
          </p>

          {/* Wishlist card mockup */}
          <div
            style={{
              background: 'white',
              borderRadius: 32,
              padding: 36,
              width: 520,
              boxShadow: '0 30px 70px rgba(8, 8, 20, 0.18)',
              border: '1px solid rgba(232, 230, 240, 0.6)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Card header */}
            <div style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
              <span
                style={{
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.3em',
                  color: '#6a6a8a',
                  marginBottom: 6,
                }}
              >
                Wishlist
              </span>
              <span
                style={{
                  fontFamily: 'Poppins',
                  fontWeight: 700,
                  fontSize: 24,
                  color: '#1a1a2e',
                }}
              >
                Jake&apos;s 30th Birthday
              </span>
            </div>

            {/* Wishlist items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Dibbed item */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '16px 18px',
                  borderRadius: 16,
                  border: '1px solid #e8e6f0',
                  background: '#fafafa',
                }}
              >
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontWeight: 600, fontSize: 16, color: '#1a1a2e' }}>
                    Sony WH-1000XM5
                  </span>
                  <span style={{ fontSize: 13, color: '#6a6a8a' }}>Mom dibbed this</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 64,
                    height: 64,
                    borderRadius: 12,
                    background: 'rgba(34, 197, 94, 0.15)',
                    border: '2px solid #22c55e',
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                    <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
                    <path d="M12 12V3" />
                    <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
                  </svg>
                  <span style={{ fontSize: 10, fontWeight: 600, color: '#22c55e', marginTop: 3 }}>
                    dibbed!
                  </span>
                </div>
              </div>

              {/* Available item */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '16px 18px',
                  borderRadius: 16,
                  border: '1px solid rgba(124, 77, 255, 0.5)',
                  background: 'rgba(124, 77, 255, 0.08)',
                  boxShadow: '0 6px 20px rgba(124, 77, 255, 0.15)',
                }}
              >
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontWeight: 600, fontSize: 16, color: '#1a1a2e' }}>
                    Fellow Stagg Kettle
                  </span>
                  <span style={{ fontSize: 13, color: '#6a6a8a' }}>Available</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 64,
                    height: 64,
                    borderRadius: 12,
                    background: '#7c4dff',
                    boxShadow: '0 6px 16px rgba(124, 77, 255, 0.4)',
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
                    <path d="M12 12V3" />
                    <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
                  </svg>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'white', marginTop: 3 }}>
                    dib gift
                  </span>
                </div>
              </div>
            </div>
          </div>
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
