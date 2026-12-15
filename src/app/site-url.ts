/** The public origin for absolute URLs in robots.txt and the sitemap (no trailing slash). */
export const siteUrl = () => (process.env.APP_URL || 'https://istartupscore.com').replace(/\/$/, '');
