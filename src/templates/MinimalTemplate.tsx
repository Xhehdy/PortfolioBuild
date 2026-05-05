import type { BusinessData } from "../store/usePortfolioStore";

export const MinimalTemplate = (data: BusinessData) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${data.businessName || 'My Portfolio'}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 4rem 2rem; background: #fff; color: #000; }
        .container { max-width: 600px; margin: 0 auto; }
        h1 { font-size: 1.2rem; font-weight: 600; margin-bottom: 2rem; border-bottom: 1px solid #000; padding-bottom: 0.5rem; display: inline-block; }
        .tagline { font-size: 2.5rem; line-height: 1.1; margin-bottom: 3rem; letter-spacing: -0.02em; }
        .section { margin-bottom: 4rem; }
        .section-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1rem; color: #666; }
        ul { list-style: none; padding: 0; }
        li { margin-bottom: 0.5rem; }
        .contact { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.9rem; }
        a { color: inherit; text-decoration: none; border-bottom: 1px solid ${data.themeColor}; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>${data.businessName || 'Name'}</h1>
        <div class="tagline">${data.tagline || 'Tagline'}</div>
        
        <div class="section">
          <div class="section-label">Selected Works</div>
          <ul>
            ${data.services.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>

        <div class="section">
          <div class="section-label">About</div>
          <p>${data.description}</p>
        </div>

        <div class="section">
          <div class="section-label">Connect</div>
          <div class="contact">
            <div>Email: ${data.email}</div>
            <div>Phone: ${data.phone}</div>
            <div>Location: ${data.location}</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};
