
export enum Currency {
  PKR = 'PKR',
  INR = 'INR',
  USD = 'USD',
  AED = 'AED'
}

export const CurrencySymbols: Record<Currency, string> = {
  [Currency.PKR]: 'Rs.',
  [Currency.INR]: '₹',
  [Currency.USD]: '$',
  [Currency.AED]: 'د.إ'
};

export const PaymentMethods: Record<Currency, string[]> = {
  [Currency.PKR]: ['Cash', 'EasyPaisa', 'JazzCash', 'NayaPay', 'SadaPay', 'Bank Transfer', 'Cheque'],
  [Currency.INR]: ['Cash', 'UPI', 'GooglePay', 'PhonePe', 'Paytm', 'Card', 'Bank Transfer', 'Cheque'],
  [Currency.USD]: ['Cash', 'Card', 'Bank Transfer', 'PayPal', 'Zelle', 'Venmo', 'Cheque'],
  [Currency.AED]: ['Cash', 'Card', 'Bank Transfer', 'Apple Pay', 'Samsung Pay', 'Cheque']
};

export interface UserProfile {
  name: string;
  email: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
}

export interface Batch {
  id: string;
  itemId: string;
  batchNumber: string;
  warehouseId: string;
  quantity: number;
  expiryDate?: string;
  manufacturingDate?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category?: string;
  barcode?: string;
  hsn?: string; 
  buyPrice: number;
  sellPrice: number;
  taxPercent: number;
  stock: number;
  unit: string;
  supplierId?: string;
  batches?: Batch[]; 
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  email?: string; 
  gstin?: string; 
  type: 'Customer' | 'Supplier';
  balance: number;
  creditLimit?: number; 
  loyaltyPoints?: number; 
  address?: string;
}

export interface CartItem extends InventoryItem {
  quantity: number;
  discountPercent: number;
}

export interface HeldCart {
  id: string;
  customerName: string;
  partyId?: string; 
  date: string;
  items: CartItem[];
  note?: string;
  isReturnMode?: boolean;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface Order {
  id: string;
  type: 'SALE' | 'PURCHASE';
  date: string;
  partyId: string;
  partyName: string;
  items: CartItem[];
  totalAmount: number;
  status: OrderStatus;
  note?: string;
  expectedDelivery?: string;
}

export interface Invoice {
  id: string;
  type: 'SALE' | 'RETURN'; 
  date: string;
  partyId: string;
  partyName: string;
  partyGstin?: string; 
  items: CartItem[];
  subTotal: number;
  totalTax: number;
  totalDiscount: number;
  loyaltyDiscount?: number; 
  pointsRedeemed?: number; 
  grandTotal: number;
  paymentMethod: string;
  isPaid: boolean;
  paidByPaymentRecord?: boolean;
  pointsEarned?: number;
  note?: string;
  
  // Return Specifics
  originalInvoiceId?: string;
  returnReason?: string;
  returnDeduction?: number;

  // E-Way Bill & E-Invoice Fields
  transportDetails?: {
    transporterName?: string;
    vehicleNumber?: string;
    distance?: number;
    mode?: string;
  };
  ewayBillNo?: string;
  einvoiceIrn?: string;
  ackNo?: string;
  ackDate?: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string; 
  amount: number;
  description?: string;
  paymentMethod: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  partyId: string;
  partyName: string;
  type: 'RECEIVED' | 'PAID'; 
  amount: number;
  paymentMode: string; 
  note?: string;
}

export interface AppSettings {
  currency: Currency;
  taxName: string; 
  businessName: string;
  businessAddress: string;
  invoiceTerms: string; 
  theme: 'light' | 'dark';
  enableWarehousing: boolean; 
  enableBatching: boolean; 
  loyaltyProgram: {
    enabled: boolean;
    rate: number; 
    redemptionRate: number; 
  };
  taxation: {
    gstin: string; 
    enableEwayBill: boolean;
    enableEinvoice: boolean;
  };
}

export interface AppState {
  user?: UserProfile;
  isAuthenticated: boolean;
  inventory: InventoryItem[];
  warehouses: Warehouse[]; 
  parties: Party[];
  invoices: Invoice[];
  orders: Order[];
  heldCarts: HeldCart[]; 
  expenses: Expense[];
  payments: PaymentRecord[]; 
  settings: AppSettings;
  // Conversion state for UX flow
  conversionSource?: {
      type: 'ORDER';
      data: Order;
  };
}

export type Action =
  | { type: 'LOGIN'; payload: UserProfile }
  | { type: 'LOGOUT' }
  | { type: 'ADD_ITEM'; payload: InventoryItem }
  | { type: 'UPDATE_ITEM'; payload: InventoryItem }
  | { type: 'ADJUST_STOCK'; payload: { itemId: string; adjustment: number; reason?: string } } 
  | { type: 'DELETE_ITEM'; payload: string }
  | { type: 'ADD_WAREHOUSE'; payload: Warehouse } 
  | { type: 'DELETE_WAREHOUSE'; payload: string } 
  | { type: 'ADD_PARTY'; payload: Party }
  | { type: 'UPDATE_PARTY'; payload: Party }
  | { type: 'DELETE_PARTY'; payload: string }
  | { type: 'ADD_PAYMENT'; payload: PaymentRecord }
  | { type: 'CREATE_INVOICE'; payload: Invoice }
  | { type: 'CREATE_ORDER'; payload: Order }
  | { type: 'UPDATE_ORDER_STATUS'; payload: { orderId: string, status: OrderStatus } }
  | { type: 'DELETE_ORDER'; payload: string }
  | { type: 'HOLD_CART'; payload: HeldCart } 
  | { type: 'RESUME_CART'; payload: string } 
  | { type: 'DELETE_HELD_CART'; payload: string } 
  | { type: 'SETTLE_INVOICE'; payload: string }
  | { type: 'DELETE_INVOICE'; payload: string } 
  | { type: 'ADD_EXPENSE'; payload: Expense }
  | { type: 'DELETE_EXPENSE'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'RESTORE_DATA'; payload: AppState }
  | { type: 'SET_CONVERSION_SOURCE'; payload?: { type: 'ORDER', data: Order } }
  | { type: 'RESET_DATA' };
