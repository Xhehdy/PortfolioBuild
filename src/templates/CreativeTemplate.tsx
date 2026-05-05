import type { BusinessData } from '../store/usePortfolioStore';
import { escapeHtml, renderServiceCards, sanitizeThemeColor } from './html';

export const CreativeTemplate = (data: BusinessData) => {
  const themeColor = sanitizeThemeColor(data.themeColor);
  const title = escapeHtml(data.businessName, 'Creative Portfolio');
  const businessName = escapeHtml(data.businessName, 'Bold digital experiences');
  const tagline = escapeHtml(data.tagline, 'A premium creative presence built for standout brands.');
  const description = escapeHtml(data.description, 'Share your story, services, and strongest proof here.');
  const email = escapeHtml(data.email, 'email@example.com');
  const phone = escapeHtml(data.phone, '+234 000 000 0000');
  const location = escapeHtml(data.location, 'Location');
  const services = renderServiceCards(
    data.services,
    (service) => `
      <article class="card">
        <strong>${service}</strong>
        <span>Distinctive delivery shaped around your goals.</span>
      </article>
    `,
    '<article class="card"><strong>Signature Service</strong><span>Distinctive delivery shaped around your goals.</span></article>',
  );

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0f172a; color: #f8fafc; }
        main { min-height: 100vh; background: radial-gradient(circle at top left, ${themeColor}55, transparent 35%), linear-gradient(135deg, #0f172a, #111827 55%, #020617); }
        .wrap { max-width: 1100px; margin: 0 auto; padding: 64px 24px; }
        .badge { display: inline-flex; padding: 8px 14px; border: 1px solid rgba(255,255,255,.18); border-radius: 999px; color: #cbd5e1; background: rgba(255,255,255,.06); }
        h1 { font-size: clamp(48px, 8vw, 96px); line-height: .9; letter-spacing: -0.08em; margin: 28px 0; max-width: 900px; }
        .tagline { color: #cbd5e1; font-size: clamp(20px, 3vw, 32px); max-width: 720px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin: 64px 0; }
        .card { min-height: 180px; border: 1px solid rgba(255,255,255,.14); border-radius: 28px; padding: 24px; background: rgba(255,255,255,.07); backdrop-filter: blur(16px); }
        .card strong { display: block; font-size: 22px; margin-bottom: 12px; }
        .about { max-width: 760px; color: #dbeafe; font-size: 18px; line-height: 1.8; }
        footer { margin-top: 64px; padding-top: 28px; border-top: 1px solid rgba(255,255,255,.14); color: #cbd5e1; display: flex; flex-wrap: wrap; gap: 16px; }
      </style>
    </head>
    <body>
      <main>
        <div class="wrap">
          <span class="badge">Creative Studio Portfolio</span>
          <h1>${businessName}</h1>
          <p class="tagline">${tagline}</p>
          <section class="grid">${services}</section>
          <section class="about">${description}</section>
          <footer>
            <span>${email}</span>
            <span>${phone}</span>
            <span>${location}</span>
          </footer>
        </div>
      </main>
    </body>
    </html>
  `;
};
