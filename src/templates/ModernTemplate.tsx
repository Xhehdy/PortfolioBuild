import type { BusinessData } from "../store/usePortfolioStore";

export const ModernTemplate = (data: BusinessData) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${data.businessName || 'My Portfolio'}</title>
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
      </style>
    </head>
    <body class="bg-gray-50 text-gray-900">
      <nav class="p-6 flex justify-between items-center max-w-6xl mx-auto">
        <span class="text-2xl font-bold" style="color: ${data.themeColor}">${data.businessName || 'Brand'}</span>
        <div class="space-x-6">
          <a href="#services">Services</a>
          <a href="#contact" class="px-4 py-2 rounded-full text-white" style="background: ${data.themeColor}">Contact</a>
        </div>
      </nav>
      
      <header class="py-20 px-6 text-center bg-white">
        <h1 class="text-6xl font-bold tracking-tight mb-4">${data.businessName || 'Headline'}</h1>
        <p class="text-xl text-gray-600 max-w-2xl mx-auto">${data.tagline || 'Tagline description'}</p>
      </header>

      <section id="services" class="py-20 max-w-6xl mx-auto px-6">
        <h2 class="text-3xl font-bold mb-12">Expertise</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          ${data.services.map(s => `
            <div class="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <h3 class="text-xl font-bold mb-2">${s}</h3>
              <p class="text-gray-500">Tailored solutions for your business needs.</p>
            </div>
          `).join('')}
        </div>
      </section>

      <footer id="contact" class="bg-gray-900 text-white py-20 px-6">
        <div class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h2 class="text-3xl font-bold mb-6">Let's connect</h2>
            <p class="text-gray-400 mb-8">${data.description}</p>
            <div class="space-y-2">
              <p>${data.email}</p>
              <p>${data.phone}</p>
              <p>${data.location}</p>
            </div>
          </div>
        </div>
      </footer>
    </body>
    </html>
  `;
};
