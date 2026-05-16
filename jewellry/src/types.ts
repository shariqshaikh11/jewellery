export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    imageUrl: string;
    imageUrls?: string[];
    fileUrl?: string; // Digital download link
    fileUrls?: string[];
    createdAt?: any;
    isNewArrival?: boolean;
    isFeatured?: boolean;
    downloadsCount?: number;
    discountPrice?: number;
    voucherCode?: string;
}

export interface Inquiry {
    id: string;
    name: string;
    whatsapp: string;
    description: string;
    attachments?: string[];
    status: 'pending' | 'reviewed' | 'completed';
    createdAt: any;
}

export interface Order {
    id: string;
    customerEmail: string;
    customerName: string;
    items: any[];
    total: number;
    status: 'pending' | 'completed' | 'cancelled';
    paymentMethod: string;
    createdAt: any;
}

export interface Customer {
    uid: string;
    email: string;
    displayName?: string;
    photoURL?: string;
    createdAt: any;
    lastLogin: any;
}
