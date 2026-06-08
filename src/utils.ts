// Currency formatter config for Zambian Kwacha (ZMW)
export const formatZMW = (amount: number): string => {
  return new Intl.NumberFormat('en-ZM', {
    style: 'currency',
    currency: 'ZMW',
  }).format(amount);
};

// Cloudinary image optimization utility to minimize mobile data usage
export const getOptimizedImageUrl = (publicId: string): string => {
  if (!publicId) return '';
  
  // If it's already a full absolute URL (e.g., Unsplash placeholder, external images), return as-is
  if (publicId.startsWith('http://') || publicId.startsWith('https://')) {
    return publicId;
  }
  
  // Support both process.env (Next.js/Node) and import.meta.env (Vite)
  const cloudName = 
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) || 
    ((import.meta as any).env && (import.meta as any).env.VITE_CLOUDINARY_CLOUD_NAME) || 
    'dreamlight';
  
  // f_auto chooses best format (WebP/AVIF), q_auto compresses file size dynamically
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto/${publicId}`;
};
