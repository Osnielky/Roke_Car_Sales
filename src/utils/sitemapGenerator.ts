// Sitemap generator for SEO
import { Car } from '../types';

export const generateSitemap = (cars: Car[]): string => {
  const baseUrl = 'https://rokecar.com'; // Update with your actual domain
  const currentDate = new Date().toISOString().split('T')[0];
  
  const staticPages = [
    { url: '/', priority: '1.0', changefreq: 'daily', lastmod: currentDate },
    { url: '/admin', priority: '0.3', changefreq: 'weekly', lastmod: currentDate },
  ];
  
  const carPages = cars.map(car => ({
    url: `/car/${car.id}`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: car.updatedAt ? new Date(car.updatedAt).toISOString().split('T')[0] : currentDate
  }));
  
  const allPages = [...staticPages, ...carPages];
  
  let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

  allPages.forEach(page => {
    sitemap += `
  <url>
    <loc>${baseUrl}${page.url}</loc>
    <lastmod>${page.lastmod || currentDate}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
  });
  
  sitemap += `
</urlset>`;
  
  return sitemap;
};

// Generate robots.txt content
export const generateRobotsTxt = (): string => {
  const baseUrl = 'https://rokecar.com'; // Update with your actual domain
  
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /private/

Sitemap: ${baseUrl}/sitemap.xml

# Allow Google to crawl car images
User-agent: Googlebot
Allow: /car-images/
Allow: *.jpg
Allow: *.png
Allow: *.webp`;
};

// Meta tags for different page types
export const getPageMeta = (pageType: string, data?: any) => {
  const baseTitle = 'Roke Car Sales - Quality Used Cars in Florida';
  const baseDescription = 'Find the best used cars in Florida at Roke Car Sales. Quality pre-owned vehicles, competitive prices, and excellent customer service.';
  
  switch (pageType) {
    case 'home':
      return {
        title: baseTitle,
        description: baseDescription,
        keywords: 'used cars Florida, pre-owned vehicles, car dealership Florida, quality used cars, affordable cars'
      };
      
    case 'car-detail':
      if (data && data.car) {
        const car = data.car;
        return {
          title: `${car.year} ${car.make} ${car.model} for Sale in Florida | Roke Car Sales`,
          description: `${car.year} ${car.make} ${car.model} available at Roke Car Sales. ${car.mileage} miles, ${car.condition} condition, ${car.fuelType}. Contact us for more details.`,
          keywords: `${car.year} ${car.make} ${car.model}, used ${car.make}, ${car.condition} cars Florida, ${car.fuelType} vehicles`
        };
      }
      break;
      
    case 'search':
      const query = data?.query || '';
      return {
        title: `${query} Used Cars in Florida | Roke Car Sales`,
        description: `Search results for "${query}" at Roke Car Sales. Find quality used cars matching your criteria in Florida.`,
        keywords: `${query}, used cars Florida, car search, ${query} for sale`
      };
      
    default:
      return {
        title: baseTitle,
        description: baseDescription,
        keywords: 'used cars Florida, pre-owned vehicles, car dealership'
      };
  }
};

// Local business structured data
export const getLocalBusinessStructuredData = () => {
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    "name": "Roke Car Sales",
    "description": "Quality used car dealership in Florida specializing in pre-owned vehicles",
    "url": "https://rokecar.com",
    "telephone": "+1-305-218-4930",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Florida",
      "addressRegion": "FL", 
      "addressCountry": "US"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "27.7663",
      "longitude": "-82.6404"
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "opens": "09:00",
        "closes": "18:00"
      },
      {
        "@type": "OpeningHoursSpecification", 
        "dayOfWeek": "Saturday",
        "opens": "09:00",
        "closes": "17:00"
      }
    ],
    "priceRange": "$$",
    "areaServed": {
      "@type": "State",
      "name": "Florida"
    },
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Used Cars",
      "itemListElement": [
        {
          "@type": "OfferCatalog",
          "name": "Sedans"
        },
        {
          "@type": "OfferCatalog", 
          "name": "SUVs"
        },
        {
          "@type": "OfferCatalog",
          "name": "Trucks"
        }
      ]
    }
  };
};