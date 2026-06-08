import React from 'react';

interface WhatsAppButtonProps {
  vendorPhone: string; // Must be saved in format: 260XXXXXXXXX
  itemName: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({ vendorPhone, itemName }) => {
  // Sanitize the phone number string to keep only digits
  const cleanPhone = vendorPhone.replace(/\D/g, '');
  
  // Create safe URL encoded text for the deep link
  const message = encodeURIComponent(`Hello! I am interested in ordering your item: ${itemName} on Dreamlight Zambia.`);
  const whatsAppUrl = `https://wa.me/${cleanPhone}?text=${message}`;

  return (
    <a 
      href={whatsAppUrl} 
      target="_blank" 
      rel="noopener noreferrer" 
      className="w-full bg-green-600 hover:bg-green-700 text-white font-sans text-[10px] uppercase tracking-[0.3em] py-4 rounded-[20px] font-black transition-all shadow-xl flex items-center justify-center gap-3 active:scale-95 transform text-center"
      id="whatsapp-chat-button"
    >
      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.502 5.278 3.5 8.484-.013 6.66-5.35 11.99-11.96 11.99-2.005-.003-3.975-.5-5.757-1.446L0 24zm6.59-4.846c1.6.95 3.1 1.45 4.636 1.453 5.46-.001 9.9-4.444 9.9-9.9.002-2.63-1.019-5.103-2.87-6.957C16.408 1.9 13.935 1.902 11.3 1.902C5.84 1.902 1.4 6.347 1.4 11.79c.001 1.602.43 3.168 1.246 4.567l-1.02 3.723 3.81-1 .21-.122zM17.522 14.34c-.324-.162-1.92-.949-2.216-1.056-.297-.109-.514-.162-.73.162-.217.324-.838 1.056-1.027 1.272-.19.217-.378.243-.702.08-.324-.162-1.37-.506-2.61-1.613-.961-.858-1.61-1.917-1.8-2.24-.19-.324-.02-.501.142-.661.145-.143.324-.378.486-.567.162-.189.216-.324.324-.54.109-.217.054-.405-.027-.567-.08-.162-.73-1.757-.998-2.405-.263-.63-.53-.54-.73-.55-.189-.01-.405-.01-.62-.01-.217 0-.568.08-.865.405-.297.324-1.135 1.108-1.135 2.703 0 1.594 1.162 3.134 1.324 3.35.162.216 2.288 3.494 5.54 4.899.774.335 1.378.535 1.848.685.779.248 1.488.213 2.048.129.625-.093 1.92-.784 2.19-1.539.271-.756.271-1.404.19-1.539-.08-.135-.297-.216-.62-.378z"/>
      </svg>
      Direct Chat Order
    </a>
  );
};
