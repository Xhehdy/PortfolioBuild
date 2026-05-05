import type { BusinessData } from '../store/usePortfolioStore';
import { escapeHtml, renderServiceCards, sanitizeThemeColor } from './html';

export const ModernTemplate = (data: BusinessData) => {
  const themeColor = sanitizeThemeColor(data.themeColor);
  const title = escapeHtml(data.businessName, 'My Portfolio');
  const businessName = escapeHtml(data.businessName, 'Brand');
  const headline = escapeHtml(data.businessName, 'Headline');
  const tagline = escapeHtml(data.tagline, 'Tagline description');
  const description = escapeHtml(data.description, 'Tell visitors what you do and why it matters.');
  const email = escapeHtml(data.email, 'email@example.com');
  const phone = escapeHtml(data.phone, '+234 000 000 0000');
  const location = escapeHtml(data.location, 'Location');
  const services = renderServiceCards(
    data.services,
    (service) => `
      <article class="service-card">
        <h3>${service}</h3>
        <p>Tailored solutions for your business needs.</p>
      </article>
    `,
    '<article class="service-card"><h3>Your Service</h3><p>Add a clear offer for your audience.</p></article>',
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
        body { margin: 0; font-family: "Plus Jakarta Sans", Inter, ui-sans-serif, system-ui, sans-serif; background: #f8fafc; color: #111827; }
        nav { max-width: 1120px; margin: 0 auto; padding: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
        .brand { font-size: 1.5rem; font-weight: 800; color: ${themeColor}; }
        .links { display: flex; gap: 20px; align-items: center; }
        a { color: inherit; text-decoration: none; }
        .contact-link { padding: 10px 16px; border-radius: 999px; color: white; background: ${themeColor}; }
        header { padding: 72px 24px; text-align: center; background: white; }
        h1 { font-size: clamp(2.75rem, 9vw, 5.75rem); line-height: .95; letter-spacing: -0.06em; margin: 0 0 18px; }
        .tagline { font-size: clamp(1.1rem, 3vw, 1.5rem); color: #64748b; max-width: 720px; margin: 0 auto; }
        .services { padding: 72px 24px; max-width: 1120px; margin: 0 auto; }
        h2 { font-size: 2rem; margin: 0 0 32px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; }
        .service-card { padding: 28px; background: white; border: 1px solid #e5e7eb; border-radius: 28px; box-shadow: 0 18px 45px rgba(15,23,42,.06); }
        .service-card h3 { margin: 0 0 10px; font-size: 1.25rem; }
        .service-card p { color: #64748b; margin: 0; }
        footer { background: #111827; color: white; padding: 72px 24px; }
        .footer-inner { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 40px; }
        .muted { color: #cbd5e1; }
        @media (max-width: 640px) { nav { align-items: flex-start; flex-direction: column; } .links { flex-wrap: wrap; } }
      </style>
    </head>
    <body>
      <nav>
        <span class="brand">${businessName}</span>
        <div class="links">
          <a href="#services">Services</a>
          <a href="#contact" class="contact-link">Contact</a>
        </div>
      </nav>
      <header>
        <h1>${headline}</h1>
        <p class="tagline">${tagline}</p>
      </header>
      <section id="services" class="services">
        <h2>Expertise</h2>
        <div class="grid">${services}</div>
      </section>
      <footer id="contact">
        <div class="footer-inner">
          <div>
            <h2>Let's connect</h2>
            <p class="muted">${description}</p>
          </div>
          <div>
            <p>${email}</p>
            <p>${phone}</p>
            <p>${location}</p>
          </div>
        </div>
      </footer>
    </body>
    </html>
  `;
};
