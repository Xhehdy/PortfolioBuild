import type { BusinessData } from '../store/usePortfolioStore';
import { escapeHtml, renderServiceCards, sanitizeThemeColor } from './html';

export const MinimalTemplate = (data: BusinessData) => {
  const themeColor = sanitizeThemeColor(data.themeColor);
  const title = escapeHtml(data.businessName, 'My Portfolio');
  const businessName = escapeHtml(data.businessName, 'Name');
  const tagline = escapeHtml(data.tagline, 'Tagline');
  const description = escapeHtml(data.description, 'Share a concise story about your work.');
  const email = escapeHtml(data.email, 'email@example.com');
  const phone = escapeHtml(data.phone, '+234 000 000 0000');
  const location = escapeHtml(data.location, 'Location');
  const services = renderServiceCards(
    data.services,
    (service) => `<li>${service}</li>`,
    '<li>Your service</li>',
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
        body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 0; padding: 4rem 1.5rem; background: #fff; color: #000; }
        .container { max-width: 640px; margin: 0 auto; }
        h1 { font-size: 1.2rem; font-weight: 700; margin: 0 0 2rem; border-bottom: 1px solid #000; padding-bottom: 0.5rem; display: inline-block; }
        .tagline { font-size: clamp(2rem, 8vw, 3rem); line-height: 1.05; margin-bottom: 3rem; letter-spacing: -0.04em; }
        .section { margin-bottom: 4rem; }
        .section-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1rem; color: #666; }
        ul { list-style: none; padding: 0; margin: 0; }
        li { margin-bottom: 0.5rem; }
        .contact { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.95rem; }
        .accent { border-bottom: 2px solid ${themeColor}; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>${businessName}</h1>
        <div class="tagline">${tagline}</div>
        <div class="section">
          <div class="section-label">Selected Works</div>
          <ul>${services}</ul>
        </div>
        <div class="section">
          <div class="section-label">About</div>
          <p>${description}</p>
        </div>
        <div class="section">
          <div class="section-label">Connect</div>
          <div class="contact accent">
            <div>Email: ${email}</div>
            <div>Phone: ${phone}</div>
            <div>Location: ${location}</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};
