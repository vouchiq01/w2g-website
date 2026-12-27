import { ImageResponse } from 'next/og';

export const alt = 'Work2Gather coworking spaces in Bengaluru';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, background: 'linear-gradient(135deg, #152c70, #2f5fe0)', color: '#fff' }}>
        <div style={{ display: 'flex', width: 96, height: 96, borderRadius: 26, background: 'rgba(255,255,255,0.14)', border: '2px solid rgba(255,255,255,0.3)', fontSize: 44, fontWeight: 700, alignItems: 'center', justifyContent: 'center' }}>W2</div>
        <div style={{ display: 'flex', fontSize: 92, fontWeight: 700, marginTop: 36, letterSpacing: -3 }}>Work2Gather</div>
        <div style={{ display: 'flex', fontSize: 36, marginTop: 14, color: '#dbe4ff' }}>Coworking, private cabins and managed offices in Bengaluru</div>
      </div>
    ),
    size,
  );
}
