import type { BusinessData } from "../store/usePortfolioStore";

export const ClassicTemplate = (data: BusinessData) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${data.businessName || 'My Portfolio'}</title>
      <style>
        body { font-family: serif; margin: 0; color: #333; line-height: 1.6; }
        header { background: #f4f4f4; padding: 3rem; text-align: center; border-bottom: 2px solid ${data.themeColor}; }
        h1 { margin: 0; font-size: 2.5rem; }
        .tagline { font-style: italic; color: #666; }
        section { padding: 2rem; max-width: 800px; margin: 0 auto; }
        .services { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .service-card { border: 1px solid #ddd; padding: 1rem; }
        footer { background: #333; color: white; padding: 2rem; text-align: center; }
      </style>
    </head>
    <body>
      <header>
        <h1>${data.businessName || 'Business Name'}</h1>
        <p class="tagline">${data.tagline || 'Tagline goes here'}</p>
      </header>
      <section>
        <h2>About Us</h2>
        <p>${data.description || 'Description of your business.'}</p>
      </section>
      <section>
        <h2>Services</h2>
        <div class="services">
          ${data.services.map(s => `<div class="service-card">${s}</div>`).join('')}
        </div>
      </section>
      <footer>
        <p>${data.email} | ${data.phone}</p>
        <p>${data.location}</p>
      </footer>
    </body>
    </html>
  `;
};
