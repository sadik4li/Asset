import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Asset, SparePart, PartPurchase } from '../types/asset';
import { initialAssets } from '../data/mockAssets';

const mockSpareParts: SparePart[] = [
  { id: 'SP-001', name: 'Hydraulic Filter', category: 'Filters', sku: 'HF-100', quantity: 15, minQuantity: 5, unitPrice: 45.00, sellingPrice: 60.00, location: 'Warehouse A', supplier: 'Industrial Supply Co.', uom: 'Nos', lastPurchaseDate: '2023-10-15', notes: 'Standard filter' },
  { id: 'SP-002', name: 'Conveyor Belt (5m)', category: 'Belts', sku: 'CB-5M', quantity: 2, minQuantity: 3, unitPrice: 120.00, location: 'Warehouse B', supplier: 'BeltTech Inc.', uom: 'Meters' },
  { id: 'SP-003', name: 'LED Work Light', category: 'Electrical', sku: 'WL-LED', quantity: 8, minQuantity: 10, unitPrice: 35.50, location: 'Warehouse A', supplier: 'ElectroParts', uom: 'Nos' },
  { id: 'SP-004', name: 'Forklift Tire', category: 'Tires', sku: 'FT-20', quantity: 12, minQuantity: 4, unitPrice: 85.00, location: 'Warehouse C', supplier: 'TireMaster', uom: 'Nos' },
  { id: 'SP-005', name: 'Lubricant Oil (5L)', category: 'Fluids', sku: 'LO-5L', quantity: 25, minQuantity: 10, unitPrice: 22.00, location: 'Warehouse A', supplier: 'LubePro', uom: 'Liters' },
];

const mockPartPurchases: PartPurchase[] = [
  { id: 'PUR-001', partId: 'SP-001', partName: 'Hydraulic Filter', quantityAdded: 10, supplier: 'Industrial Supply Co.', purchaseDate: '2023-10-15', cost: 450.00 }
];

interface AssetContextType {
  assets: Asset[];
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  spareParts: SparePart[];
  setSpareParts: React.Dispatch<React.SetStateAction<SparePart[]>>;
  partPurchases: PartPurchase[];
  setPartPurchases: React.Dispatch<React.SetStateAction<PartPurchase[]>>;
}

const AssetContext = createContext<AssetContextType | undefined>(undefined);

export function AssetProvider({ children }: { children: ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [spareParts, setSpareParts] = useState<SparePart[]>(mockSpareParts);
  const [partPurchases, setPartPurchases] = useState<PartPurchase[]>(mockPartPurchases);

  return (
    <AssetContext.Provider value={{ assets, setAssets, spareParts, setSpareParts, partPurchases, setPartPurchases }}>
      {children}
    </AssetContext.Provider>
  );
}

export function useAssets() {
  const context = useContext(AssetContext);
  if (context === undefined) {
    throw new Error('useAssets must be used within an AssetProvider');
  }
  return context;
}
