
import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { AppState, Action, Currency, InventoryItem, Party, Invoice, Warehouse, Batch, HeldCart, Order } from '../types';

const getInitialState = (): AppState => ({
    isAuthenticated: false,
    user: undefined,
    inventory: [
        { id: '1', name: 'Wireless Mouse', category: 'Electronics', barcode: '12345678', hsn: '8471', buyPrice: 500, sellPrice: 800, taxPercent: 5, stock: 50, unit: 'pcs', batches: [] },
        { id: '2', name: 'Mechanical Keyboard', category: 'Electronics', barcode: '87654321', hsn: '8471', buyPrice: 3000, sellPrice: 4500, taxPercent: 10, stock: 20, unit: 'pcs', batches: [] },
        { id: '3', name: 'Office Chair', category: 'Furniture', barcode: '99887766', hsn: '9403', buyPrice: 4000, sellPrice: 6500, taxPercent: 18, stock: 10, unit: 'pcs', batches: [] },
    ],
    warehouses: [
        { id: 'wh-1', name: 'Main Store', location: 'Headquarters' }
    ],
    parties: [
        { id: '1', name: 'Tech Solutions Ltd', phone: '+92 300 1234567', email: 'contact@techsolutions.com', gstin: '32ABCDE1234F1Z5', type: 'Customer', balance: 0, creditLimit: 50000, loyaltyPoints: 120, address: 'Lahore, Pakistan' },
        { id: '2', name: 'Global Importers', phone: '+92 321 7654321', email: 'sales@globalimporters.com', type: 'Supplier', balance: 50000, loyaltyPoints: 0, address: 'Karachi, Pakistan' },
    ],
    invoices: [],
    orders: [],
    heldCarts: [],
    expenses: [],
    payments: [],
    settings: {
        currency: Currency.PKR,
        taxName: 'GST',
        businessName: 'Vault Ledger Pro',
        businessAddress: '123 Enterprise Plaza, Tech District',
        invoiceTerms: 'Interest @18% p.a. will be charged after due date.',
        theme: 'dark',
        enableWarehousing: false,
        enableBatching: false,
        loyaltyProgram: {
            enabled: true,
            rate: 100,
            redemptionRate: 1
        },
        taxation: {
            gstin: '',
            enableEwayBill: false,
            enableEinvoice: false
        }
    },
});

export const STORAGE_KEY = 'organise_karo_enterprise_v8';

// Helper to ensure numeric consistency
const sanitizeInventory = (items: any[]): InventoryItem[] => {
    return (items || []).map(i => ({
        ...i,
        buyPrice: Number(i.buyPrice) || 0,
        sellPrice: Number(i.sellPrice) || 0,
        taxPercent: Number(i.taxPercent) || 0,
        stock: Number(i.stock) || 0,
    }));
};

const sanitizeParties = (parties: any[]): Party[] => {
    return (parties || []).map(p => ({
        ...p,
        balance: Number(p.balance) || 0,
        creditLimit: Number(p.creditLimit) || 0,
        loyaltyPoints: Number(p.loyaltyPoints) || 0,
    }));
};

const appReducer = (state: AppState, action: Action): AppState => {
    switch (action.type) {
        case 'LOGIN':
            return { ...state, isAuthenticated: true, user: action.payload };
        case 'LOGOUT':
            return { ...state, isAuthenticated: false, user: undefined };

        case 'UPDATE_ITEM':
            return {
                ...state,
                inventory: state.inventory.map((item) => {
                    if (item.id === action.payload.id) {
                        const batches = action.payload.batches || [];
                        const totalStock = batches.length > 0 ? batches.reduce((sum, b) => sum + b.quantity, 0) : action.payload.stock;
                        return { ...action.payload, stock: totalStock, batches };
                    }
                    return item;
                }),
            };

        case 'CREATE_INVOICE': {
            const isRet = action.payload.type === 'RETURN';
            let ptsEarned = 0;
            if (!isRet && state.settings.loyaltyProgram?.enabled) {
                ptsEarned = Math.floor(action.payload.grandTotal / (state.settings.loyaltyProgram.rate || 100));
            }
            return {
                ...state,
                inventory: state.inventory.map(i => {
                    const cartItem = action.payload.items.find(c => c.id === i.id);
                    if (!cartItem) return i;
                    return { ...i, stock: isRet ? i.stock + cartItem.quantity : Math.max(0, i.stock - cartItem.quantity) };
                }),
                parties: state.parties.map(p => {
                    if (p.id !== action.payload.partyId) return p;
                    const uP = { ...p };

                    if (!action.payload.isPaid) {
                        uP.balance = isRet ? p.balance - action.payload.grandTotal : p.balance + action.payload.grandTotal;
                    }

                    if (p.type === 'Customer') {
                        const currentPts = p.loyaltyPoints || 0;
                        const redeemed = action.payload.pointsRedeemed || 0;
                        uP.loyaltyPoints = Math.max(0, currentPts + (isRet ? 0 : ptsEarned - redeemed));
                    }
                    return uP;
                }),
                invoices: [{ ...action.payload, pointsEarned: ptsEarned }, ...state.invoices],
            };
        }

        case 'DELETE_INVOICE': {
            const invId = action.payload;
            const invToDelete = state.invoices.find(i => i.id === invId);
            if (!invToDelete) return state;

            const isReturn = invToDelete.type === 'RETURN';

            return {
                ...state,
                invoices: state.invoices.filter(i => i.id !== invId),
                inventory: state.inventory.map(item => {
                    const lineItem = invToDelete.items.find(li => li.id === item.id);
                    if (!lineItem) return item;
                    const adjustment = isReturn ? -lineItem.quantity : lineItem.quantity;
                    return { ...item, stock: Math.max(0, item.stock + adjustment) };
                }),
                parties: state.parties.map(p => {
                    if (p.id !== invToDelete.partyId) return p;
                    let newBalance = p.balance;
                    let newPoints = p.loyaltyPoints || 0;

                    if (!invToDelete.isPaid) {
                        newBalance = isReturn ? p.balance + invToDelete.grandTotal : p.balance - invToDelete.grandTotal;
                    }

                    if (p.type === 'Customer') {
                        const earned = invToDelete.pointsEarned || 0;
                        const redeemed = invToDelete.pointsRedeemed || 0;
                        if (!isReturn) {
                            newPoints = newPoints - earned + redeemed;
                        }
                    }

                    return { ...p, balance: newBalance, loyaltyPoints: Math.max(0, newPoints) };
                })
            };
        }

        case 'UPDATE_SETTINGS':
            return {
                ...state,
                settings: {
                    ...state.settings,
                    ...action.payload,
                    loyaltyProgram: action.payload.loyaltyProgram
                        ? { ...state.settings.loyaltyProgram, ...action.payload.loyaltyProgram }
                        : state.settings.loyaltyProgram,
                    taxation: action.payload.taxation
                        ? { ...state.settings.taxation, ...action.payload.taxation }
                        : state.settings.taxation
                }
            };

        case 'RESTORE_DATA':
            return {
                ...getInitialState(),
                ...action.payload,
                isAuthenticated: true,
                inventory: sanitizeInventory(action.payload.inventory),
                parties: sanitizeParties(action.payload.parties),
                payments: action.payload.payments || [],
                expenses: action.payload.expenses || [],
                invoices: action.payload.invoices || [],
                orders: action.payload.orders || [],
                heldCarts: action.payload.heldCarts || []
            };

        case 'RESET_DATA':
            return getInitialState();

        case 'ADD_ITEM': return { ...state, inventory: [...state.inventory, action.payload] };
        case 'DELETE_ITEM': return { ...state, inventory: state.inventory.filter(i => i.id !== action.payload) };
        case 'ADD_PARTY': return { ...state, parties: [...state.parties, action.payload] };
        case 'UPDATE_PARTY': return { ...state, parties: state.parties.map(p => p.id === action.payload.id ? action.payload : p) };
        case 'DELETE_PARTY': return { ...state, parties: state.parties.filter(p => p.id !== action.payload) };

        case 'ADD_PAYMENT': {
            const pymt = action.payload;
            let updatedInvoices = state.invoices;

            // Auto-settle invoices if payment is received from customer
            if (pymt.type === 'RECEIVED') {
                let remaining = pymt.amount;
                // Filter unpaid sales invoices for this party and sort by date (FIFO)
                const candidateInvoices = state.invoices
                    .filter(i => i.partyId === pymt.partyId && !i.isPaid && i.type === 'SALE')
                    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

                const settledIds = new Set<string>();
                for (const inv of candidateInvoices) {
                    if (remaining >= inv.grandTotal) {
                        remaining -= inv.grandTotal;
                        settledIds.add(inv.id);
                    }
                }

                if (settledIds.size > 0) {
                    updatedInvoices = state.invoices.map(i =>
                        settledIds.has(i.id) ? { ...i, isPaid: true, paidByPaymentRecord: true } : i
                    );
                }
            }

            return {
                ...state,
                payments: [pymt, ...state.payments],
                invoices: updatedInvoices,
                parties: state.parties.map(p => {
                    if (p.id !== pymt.partyId) return p;
                    const adj = -pymt.amount; // Reduces balance (debt) for both Customers and Suppliers
                    return { ...p, balance: p.balance + adj };
                })
            };
        }

        case 'ADD_EXPENSE': return { ...state, expenses: [action.payload, ...state.expenses] };
        case 'DELETE_EXPENSE': return { ...state, expenses: state.expenses.filter(e => e.id !== action.payload) };
        case 'CREATE_ORDER': return { ...state, orders: [action.payload, ...state.orders] };

        case 'DELETE_ORDER': {
            const orderId = action.payload;
            const orderToDelete = state.orders.find(o => o.id === orderId);
            if (!orderToDelete) return state;

            let inventoryUpdate = state.inventory;
            if (orderToDelete.status === 'Completed') {
                inventoryUpdate = state.inventory.map(item => {
                    const orderItem = orderToDelete.items.find(oi => oi.id === item.id);
                    if (!orderItem) return item;
                    const adjustment = orderToDelete.type === 'SALE' ? orderItem.quantity : -orderItem.quantity;
                    return { ...item, stock: Math.max(0, item.stock + adjustment) };
                });
            }

            return {
                ...state,
                inventory: inventoryUpdate,
                orders: state.orders.filter(o => o.id !== orderId)
            };
        }

        case 'UPDATE_ORDER_STATUS': {
            const orderId = action.payload.orderId;
            const newStatus = action.payload.status;
            const targetOrder = state.orders.find(o => o.id === orderId);

            if (!targetOrder || targetOrder.status === newStatus) return state;

            let inventoryUpdate = [...state.inventory];

            if (newStatus === 'Completed' && targetOrder.status !== 'Completed') {
                inventoryUpdate = state.inventory.map(item => {
                    const orderItem = targetOrder.items.find(oi => oi.id === item.id);
                    if (!orderItem) return item;
                    const adjustment = targetOrder.type === 'SALE' ? -orderItem.quantity : orderItem.quantity;
                    return { ...item, stock: Math.max(0, item.stock + adjustment) };
                });
            }
            else if (targetOrder.status === 'Completed' && newStatus !== 'Completed') {
                inventoryUpdate = state.inventory.map(item => {
                    const orderItem = targetOrder.items.find(oi => oi.id === item.id);
                    if (!orderItem) return item;
                    const adjustment = targetOrder.type === 'SALE' ? orderItem.quantity : -orderItem.quantity;
                    return { ...item, stock: Math.max(0, item.stock + adjustment) };
                });
            }

            return {
                ...state,
                inventory: inventoryUpdate,
                orders: state.orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
            };
        }

        case 'SETTLE_INVOICE': {
            const invId = action.payload;
            const targetInv = state.invoices.find(i => i.id === invId);
            if (!targetInv || targetInv.isPaid) return state;

            const isReturn = targetInv.type === 'RETURN';

            return {
                ...state,
                invoices: state.invoices.map(i => i.id === invId ? { ...i, isPaid: true } : i),
                parties: state.parties.map(p => {
                    if (p.id !== targetInv.partyId) return p;
                    const adjustment = isReturn ? targetInv.grandTotal : -targetInv.grandTotal;
                    return { ...p, balance: p.balance + adjustment };
                })
            };
        }

        default:
            return state;
    }
};

export const AppContext = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, dispatch] = useReducer(appReducer, getInitialState(), (initial) => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored ? { ...initial, ...JSON.parse(stored), isAuthenticated: initial.isAuthenticated } : initial;
        } catch (e) {
            return initial;
        }
    });

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }, [state]);

    return (
        <AppContext.Provider value={{ state, dispatch }}>
            {children}
        </AppContext.Provider>
    );
};

export const useAppStore = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAppStore must be used within an AppProvider');
    }
    return context;
};
