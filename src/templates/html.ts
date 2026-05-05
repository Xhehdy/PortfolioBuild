const DEFAULT_THEME_COLOR = '#6366f1';
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const escapeHtml = (value: string | undefined, fallback = '') => {
  const text = value && value.trim() ? value : fallback;

  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
};

export const sanitizeThemeColor = (value: string | undefined) => {
  return value && HEX_COLOR_PATTERN.test(value) ? value : DEFAULT_THEME_COLOR;
};

export const renderServiceCards = (
  services: string[],
  renderService: (service: string, index: number) => string,
  emptyMarkup: string,
) => {
  const safeServices = services
    .map((service) => service.trim())
    .filter(Boolean)
    .map((service) => escapeHtml(service));

  return safeServices.length
    ? safeServices.map(renderService).join('')
    : emptyMarkup;
};
