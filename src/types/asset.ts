export type AssetCategory = 'Vehicle' | 'Machinery' | 'IT Equipment' | (string & {});
export type AssetLocation = 'Central Warehouse' | 'Distribution Center' | 'Branch' | 'In Transit' | 'Assigned to Employee' | (string & {});
export type AssetStatus = 'Active' | 'Under Maintenance' | 'Inactive' | 'Disposed' | 'Available' | 'Assigned' | 'In Transit' | 'Retired' | (string & {});

export type MaintenanceType = 'Preventive' | 'Corrective';
export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type MaintenanceStatus = 'Scheduled' | 'Open' | 'In Progress' | 'Completed' | 'Closed' | 'Overdue';

export interface AssetMovement {
  id: string;
  date: string;
  fromLocation: string;
  toLocation: string;
  approvedBy: string;
  reason: string;
}

export interface SparePart {
  id: string;
  name: string;
  category: string;
  sku?: string;
  quantity: number;
  minQuantity: number;
  unitPrice: number;
  sellingPrice?: number;
  location: string;
  supplier: string;
  uom?: string;
  lastPurchaseDate?: string;
  notes?: string;
}

export interface PartPurchase {
  id: string;
  partId: string;
  partName: string;
  quantityAdded: number;
  supplier: string;
  purchaseDate: string;
  cost: number;
}

export interface UsedPart {
  partId: string;
  name: string;
  quantity: number;
  cost: number;
  dateUsed?: string;
  technician?: string;
}

export interface MaintenanceRecord {
  id: string;
  assetId: string;
  type: MaintenanceType;
  description: string;
  technician: string;
  priority: MaintenancePriority;
  startDate: string;
  dueDate: string;
  status: MaintenanceStatus;
  estimatedCost: number;
  actualCost?: number;
  notes: string;
  partsReplaced?: string;
  usedParts?: UsedPart[];
  downtime?: string;
  completedDate?: string;
  timeSpent?: number; // in hours
}

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  location: AssetLocation;
  status: AssetStatus;
  purchaseDate: string;
  purchaseCost: number;
  vendor: string;
  warrantyExpiry: string;
  assignedDepartment: string;
  assignedEmployee: string;
  condition: string;
  image?: string;
  notes: string;
  movements: AssetMovement[];
  maintenanceRecords: MaintenanceRecord[];
  imei?: string;
  serialNumber?: string;
  contactNumber?: string;
}
