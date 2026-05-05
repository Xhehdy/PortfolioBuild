import type { BusinessData } from '../store/usePortfolioStore';
import { escapeHtml, renderServiceCards, sanitizeThemeColor } from './html';

export const ClassicTemplate = (data: BusinessData) => {
  const themeColor = sanitizeThemeColor(data.themeColor);
  const title = escapeHtml(data.businessName, 'My Portfolio');
  const businessName = escapeHtml(data.businessName, 'Business Name');
  const tagline = escapeHtml(data.tagline, 'Tagline goes here');
  const description = escapeHtml(data.description, 'Description of your business.');
  const email = escapeHtml(data.email, 'email@example.com');
  const phone = escapeHtml(data.phone, '+234 000 000 0000');
  const location = escapeHtml(data.location, 'Location');
  const services = renderServiceCards(
    data.services,
    (service) => `<div class="service-card">${service}</div>`,
    '<div class="service-card">Add your services here.</div>',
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
        body { font-family: Georgia, "Times New Roman", serif; margin: 0; color: #333; line-height: 1.6; background: #fff; }
        header { background: #f4f4f4; padding: 3rem 1.5rem; text-align: center; border-bottom: 2px solid ${themeColor}; }
        h1 { margin: 0; font-size: clamp(2rem, 8vw, 3.5rem); }
        .tagline { font-style: italic; color: #666; font-size: 1.15rem; }
        section { padding: 2rem 1.5rem; max-width: 800px; margin: 0 auto; }
        .services { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
        .service-card { border: 1px solid #ddd; padding: 1rem; background: #fff; }
        footer { background: #333; color: white; padding: 2rem 1.5rem; text-align: center; }
      </style>
    </head>
    <body>
      <header>
        <h1>${businessName}</h1>
        <p class="tagline">${tagline}</p>
      </header>
      <section>
        <h2>About Us</h2>
        <p>${description}</p>
      </section>
      <section>
        <h2>Services</h2>
        <div class="services">
          ${services}
        </div>
      </section>
      <footer>
        <p>${email} | ${phone}</p>
        <p>${location}</p>
      </footer>
    </body>
    </html>
  `;
};
