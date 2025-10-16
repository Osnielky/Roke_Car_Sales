import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  canonical?: string;
  structuredData?: object;
}

const SEOComponent: React.FC<SEOProps> = ({
  title = "Roke Car Sales - Quality Used Cars in Florida",
  description = "Find the best used cars in Florida at Roke Car Sales. Quality pre-owned vehicles, competitive prices, and excellent customer service.",
  keywords = "used cars Florida, pre-owned vehicles, car dealership Florida, quality used cars",
  image,
  canonical,
  structuredData
}) => {
  const location = useLocation();
  const baseUrl = window.location.origin;
  const currentUrl = canonical || `${baseUrl}${location.pathname}`;
  const defaultImage = `${baseUrl}/og-image.jpg`;

  useEffect(() => {
    // Update title
    document.title = title;

    // Update meta description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', description);

    // Update meta keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', keywords);

    // Update canonical URL
    let canonical_link = document.querySelector('link[rel="canonical"]');
    if (!canonical_link) {
      canonical_link = document.createElement('link');
      canonical_link.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical_link);
    }
    canonical_link.setAttribute('href', currentUrl);

    // Update Open Graph tags
    updateMetaProperty('og:title', title);
    updateMetaProperty('og:description', description);
    updateMetaProperty('og:url', currentUrl);
    updateMetaProperty('og:image', image || defaultImage);

    // Update Twitter tags
    updateMetaProperty('twitter:title', title);
    updateMetaProperty('twitter:description', description);
    updateMetaProperty('twitter:image', image || defaultImage);

    // Add structured data if provided
    if (structuredData) {
      addStructuredData(structuredData);
    }

    // Clean up function
    return () => {
      // Remove custom structured data on unmount
      const customStructuredData = document.querySelector('script[data-seo-component="true"]');
      if (customStructuredData) {
        customStructuredData.remove();
      }
    };
  }, [title, description, keywords, image, currentUrl, structuredData]);

  const updateMetaProperty = (property: string, content: string) => {
    let meta = document.querySelector(`meta[property="${property}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('property', property);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  };

  const addStructuredData = (data: object) => {
    // Remove existing custom structured data
    const existing = document.querySelector('script[data-seo-component="true"]');
    if (existing) {
      existing.remove();
    }

    // Add new structured data
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo-component', 'true');
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  };

  return null; // This component doesn't render anything
};

export default SEOComponent;