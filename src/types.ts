export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: 'Clothes' | 'Shoes' | 'Tech' | 'Services' | 'Phones' | 'Home' | 'Cars' | 'Agriculture' | 'Malls';
  sizes?: string[];
  tag?: 'Limited' | 'New' | 'Elite' | 'Trending' | 'Essential' | 'Tech' | 'Smart' | 'Workhorse';
  brand?: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface SavedAddress {
  id: string;
  name: string; // e.g. 'Home', 'Work'
  addressLine: string;
  city: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  city?: string;
  role: 'customer' | 'vendor' | 'admin';
  wishlist?: string[];
  savedAddresses?: SavedAddress[];
  createdAt: any;
  updatedAt: any;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  selectedSize?: string;
  image: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  address: string;
  city: string;
  phoneNumber: string;
  createdAt: any;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}
