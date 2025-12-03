import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const revalidate = 86400; // 24 hours

export const alt = 'Dibgifts - Create & Share Wishlists with Family and Friends';
export const size = {
  width: 1200,
  height: 630,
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
          alignItems: 'center',
          padding: '0 80px',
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

        {/* Content */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 60,
            width: '100%',
          }}
        >
          {/* Left side */}
          <div
            style={{
              flex: 1.1,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Logo */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                marginBottom: 24,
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
                  padding: '12px 24px',
                  borderRadius: 16,
                  fontFamily: 'Poppins',
                  fontWeight: 700,
                  fontSize: 48,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                  border: '2px solid #e8e6f0',
                }}
              >
                {/* Bow SVG */}
                <svg
                  width="56"
                  height="56"
                  viewBox="0 0 300 300"
                  fill="none"
                  stroke="#7c4dff"
                  strokeWidth="24"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    position: 'absolute',
                    top: -20,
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
                  fontSize: 48,
                  color: '#1a1a2e',
                  paddingLeft: 4,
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
                fontSize: 52,
                lineHeight: 1.15,
                color: '#1a1a2e',
                marginBottom: 20,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span>One wishlist every group</span>
              <span style={{ display: 'flex', alignItems: 'baseline' }}>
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
                fontSize: 22,
                color: '#4a4a6a',
                lineHeight: 1.5,
                maxWidth: 500,
              }}
            >
              Share a link, let people call dibs, and keep track of who&apos;s getting what.
            </p>
          </div>

          {/* Right side - Wishlist card */}
          <div
            style={{
              flex: 0.9,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <div
              style={{
                background: 'white',
                borderRadius: 28,
                padding: 32,
                width: 380,
                boxShadow: '0 25px 60px rgba(8, 8, 20, 0.18)',
                border: '1px solid rgba(232, 230, 240, 0.6)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Card header */}
              <div style={{ marginBottom: 24, display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    letterSpacing: '0.3em',
                    color: '#6a6a8a',
                    marginBottom: 4,
                  }}
                >
                  Wishlist
                </span>
                <span
                  style={{
                    fontFamily: 'Poppins',
                    fontWeight: 700,
                    fontSize: 20,
                    color: '#1a1a2e',
                  }}
                >
                  Jake&apos;s 30th Birthday
                </span>
              </div>

              {/* Wishlist items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Dibbed item 1 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 14,
                    border: '1px solid #e8e6f0',
                    background: '#fafafa',
                  }}
                >
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e' }}>
                      Sony WH-1000XM5
                    </span>
                    <span style={{ fontSize: 12, color: '#6a6a8a' }}>Mom dibbed this</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      background: 'rgba(34, 197, 94, 0.15)',
                      border: '2px solid #22c55e',
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                      <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
                      <path d="M12 12V3" />
                      <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
                    </svg>
                    <span style={{ fontSize: 9, fontWeight: 600, color: '#22c55e', marginTop: 2 }}>
                      dibbed!
                    </span>
                  </div>
                </div>

                {/* Dibbed item 2 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 14,
                    border: '1px solid #e8e6f0',
                    background: '#fafafa',
                  }}
                >
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e' }}>
                      Carhartt Hoodie
                    </span>
                    <span style={{ fontSize: 12, color: '#6a6a8a' }}>Dad dibbed this</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      background: 'rgba(34, 197, 94, 0.15)',
                      border: '2px solid #22c55e',
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                      <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
                      <path d="M12 12V3" />
                      <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
                    </svg>
                    <span style={{ fontSize: 9, fontWeight: 600, color: '#22c55e', marginTop: 2 }}>
                      dibbed!
                    </span>
                  </div>
                </div>

                {/* Available item */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 14,
                    border: '1px solid rgba(124, 77, 255, 0.5)',
                    background: 'rgba(124, 77, 255, 0.08)',
                    boxShadow: '0 4px 16px rgba(124, 77, 255, 0.15)',
                  }}
                >
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e' }}>
                      Fellow Stagg Kettle
                    </span>
                    <span style={{ fontSize: 12, color: '#6a6a8a' }}>Available</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      background: '#7c4dff',
                      boxShadow: '0 4px 12px rgba(124, 77, 255, 0.4)',
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
                      <path d="M12 12V3" />
                      <path d="M20 7H4a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4z" />
                    </svg>
                    <span style={{ fontSize: 9, fontWeight: 600, color: 'white', marginTop: 2 }}>
                      dib gift
                    </span>
                  </div>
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
