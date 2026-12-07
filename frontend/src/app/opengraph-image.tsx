import { ImageResponse } from 'next/og';

export const alt = 'Work2Gather coworking spaces in Bengaluru';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, background: '#17111f', color: '#fff' }}>
        <div style={{ display: 'flex', marginBottom: 40 }}>
          <div style={{ width: 90, height: 90, borderRadius: 45, background: '#7a3fb0' }} />
          <div style={{ width: 90, height: 90, borderRadius: 45, background: '#e0454d', marginLeft: -30 }} />
        </div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 700 }}>Work2Gather</div>
        <div style={{ display: 'flex', fontSize: 38, marginTop: 18, color: '#d9d2e2' }}>Coworking, private cabins and managed offices in Bengaluru</div>
      </div>
    ),
    size,
  );
}
