import React, { useState } from 'react';
import { ArrowLeft, Upload, FileText, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Asset, AssetCategory, AssetLocation, AssetStatus } from '../types/asset';

interface ImportAssetsProps {
  onBack: () => void;
  onImport: (newAssets: Asset[], updatedAssets: Asset[]) => void;
  existingAssets: Asset[];
}

export default function ImportAssets({ onBack, onImport, existingAssets }: ImportAssetsProps) {
  const [pastedData, setPastedData] = useState('');
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [step, setStep] = useState<'input' | 'mapping' | 'preview' | 'summary'>('input');
  
  // Mapping state: key is our DB field, value is the CSV header
  const [mapping, setMapping] = useState<Record<string, string>>({
    location: '',
    assignedEmployee: '',
    contactNumber: '',
    name: '',
    imei: '',
    printerCode: '',
    serialNumber: ''
  });

  const [duplicateAction, setDuplicateAction] = useState<'skip' | 'update'>('skip');

  const [importSummary, setImportSummary] = useState({
    total: 0,
    success: 0,
    skipped: 0,
    updated: 0,
    errors: 0
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.name.endsWith('.csv')) {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            if (results.meta.fields) {
              setHeaders(results.meta.fields);
              setParsedData(results.data);
              autoMapHeaders(results.meta.fields);
              setStep('mapping');
            }
          }
        });
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
          
          if (data.length > 0) {
            const fileHeaders = data[0] as string[];
            const fileData = data.slice(1).map((row: any) => {
              const rowData: any = {};
              fileHeaders.forEach((header, index) => {
                rowData[header] = row[index];
              });
              return rowData;
            });
            
            setHeaders(fileHeaders);
            setParsedData(fileData);
            autoMapHeaders(fileHeaders);
            setStep('mapping');
          }
        };
        reader.readAsBinaryString(file);
      }
    }
  };

  const handlePasteSubmit = () => {
    if (!pastedData.trim()) return;
    
    Papa.parse(pastedData, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.meta.fields) {
          setHeaders(results.meta.fields);
          setParsedData(results.data);
          autoMapHeaders(results.meta.fields);
          setStep('mapping');
        }
      }
    });
  };

  const autoMapHeaders = (csvHeaders: string[]) => {
    const newMapping = { ...mapping };
    const lowerHeaders = csvHeaders.map(h => h.toLowerCase().trim());
    
    const findMatch = (keywords: string[]) => {
      for (const keyword of keywords) {
        const index = lowerHeaders.findIndex(h => h.includes(keyword));
        if (index !== -1) return csvHeaders[index];
      }
      return '';
    };

    newMapping.location = findMatch(['branch', 'location']);
    newMapping.assignedEmployee = findMatch(['user name', 'employee', 'assigned']);
    newMapping.contactNumber = findMatch(['number', 'phone', 'mobile']);
    newMapping.name = findMatch(['mobile model', 'model', 'asset name']);
    newMapping.imei = findMatch(['imei']);
    newMapping.printerCode = findMatch(['billing printer', 'printer code']);
    newMapping.serialNumber = findMatch(['serial number', 'sl no']);

    setMapping(newMapping);
  };

  const cleanString = (str: any) => {
    if (!str || str === '0' || str === 0) return '';
    return String(str).trim();
  };

  const cleanImei = (imei: string) => {
    if (!imei) return '';
    // Remove duplicate slashes or clean up
    return imei.replace(/\/+/g, '/').trim();
  };

  const processImport = () => {
    const newAssets: Asset[] = [];
    const updatedAssets: Asset[] = [];
    let skipped = 0;
    let updated = 0;
    let errors = 0;

    parsedData.forEach(row => {
      try {
        const rawLocation = cleanString(row[mapping.location]);
        const location = rawLocation ? rawLocation.toUpperCase() : 'UNKNOWN';
        const assignedEmployee = cleanString(row[mapping.assignedEmployee]);
        const contactNumber = cleanString(row[mapping.contactNumber]);
        const rawName = cleanString(row[mapping.name]);
        const name = rawName || 'Unknown Device';
        const imei = cleanImei(cleanString(row[mapping.imei]));
        const printerCode = cleanString(row[mapping.printerCode]);
        const serialNumber = cleanString(row[mapping.serialNumber]);

        // Extract vendor from model (first word usually)
        const vendor = name.split(' ')[0] || 'Unknown';
        const status: AssetStatus = assignedEmployee ? 'Assigned' : 'Available';

        // Check duplicates for Mobile
        let skipMobile = false;
        let existingAssetToUpdate: Asset | undefined;
        
        if (imei) {
          existingAssetToUpdate = existingAssets.find(a => a.imei === imei);
          const existsInNew = newAssets.some(a => a.imei === imei);
          
          if (existingAssetToUpdate || existsInNew) {
            if (duplicateAction === 'skip' || existsInNew) {
              skipMobile = true;
              skipped++;
            } else if (duplicateAction === 'update' && existingAssetToUpdate) {
              skipMobile = true;
              updated++;
              updatedAssets.push({
                ...existingAssetToUpdate,
                name,
                location,
                assignedEmployee,
                status,
                vendor,
                contactNumber,
                notes: `IMEI: ${imei}`
              });
            }
          }
        }

        if (!skipMobile) {
          const mobileAsset: Asset = {
            id: `AST-${Math.floor(10000 + Math.random() * 90000)}`,
            name,
            category: 'IT Equipment',
            location,
            status,
            purchaseDate: new Date().toISOString().split('T')[0],
            purchaseCost: 0,
            vendor,
            warrantyExpiry: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
            assignedDepartment: 'General',
            assignedEmployee,
            condition: 'Good',
            notes: `IMEI: ${imei}`,
            movements: [],
            maintenanceRecords: [],
            imei,
            contactNumber
          };
          newAssets.push(mobileAsset);
        }

        // Check if printer exists
        if (printerCode || serialNumber) {
          const printerAsset: Asset = {
            id: `AST-${Math.floor(10000 + Math.random() * 90000)}`,
            name: 'Billing Printer',
            category: 'IT Equipment',
            location,
            status,
            purchaseDate: new Date().toISOString().split('T')[0],
            purchaseCost: 0,
            vendor: 'Unknown',
            warrantyExpiry: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
            assignedDepartment: 'General',
            assignedEmployee,
            condition: 'Good',
            notes: `Printer Code: ${printerCode} | Serial: ${serialNumber}`,
            movements: [],
            maintenanceRecords: [],
            serialNumber
          };
          newAssets.push(printerAsset);
        }
      } catch (err) {
        errors++;
      }
    });

    setImportSummary({
      total: parsedData.length,
      success: newAssets.length,
      skipped,
      updated,
      errors
    });
    
    onImport(newAssets, updatedAssets);
    setStep('summary');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
          <ArrowLeft className="w-5 h-5 text-secondary" />
        </button>
        <h2 className="text-2xl font-bold">Import Assets</h2>
      </div>

      {step === 'input' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface border border-border rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center">
              <Upload className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Upload CSV / Excel</h3>
              <p className="text-sm text-secondary mb-4">Upload a structured file containing asset data.</p>
              <label className="cursor-pointer px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium inline-block">
                Choose File
                <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-8 flex flex-col space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <FileText className="w-5 h-5 text-blue-400" />
              <h3 className="text-lg font-semibold">Paste Tabular Data</h3>
            </div>
            <textarea 
              value={pastedData}
              onChange={(e) => setPastedData(e.target.value)}
              placeholder="Paste data from Excel or CSV here..."
              className="w-full h-48 bg-background border border-border rounded-lg p-4 text-sm focus:outline-none focus:border-blue-500 font-mono whitespace-pre"
            />
            <button 
              onClick={handlePasteSubmit}
              disabled={!pastedData.trim()}
              className="w-full px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Parse Data
            </button>
          </div>
        </div>
      )}

      {step === 'mapping' && (
        <div className="bg-surface border border-border rounded-2xl p-8 space-y-6">
          <h3 className="text-lg font-semibold border-b border-border pb-4">Map Columns to Database Fields</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {Object.keys(mapping).map((field) => (
              <div key={field} className="flex flex-col space-y-2">
                <label className="text-sm font-medium text-secondary capitalize">
                  {field.replace(/([A-Z])/g, ' $1').trim()}
                </label>
                <select 
                  value={mapping[field]}
                  onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                  className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Skip / Do not map --</option>
                  {headers.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-border">
            <h4 className="text-sm font-medium mb-3">Duplicate Handling (by IMEI)</h4>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="duplicateAction" 
                  value="skip" 
                  checked={duplicateAction === 'skip'} 
                  onChange={() => setDuplicateAction('skip')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm">Skip existing records</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="duplicateAction" 
                  value="update" 
                  checked={duplicateAction === 'update'} 
                  onChange={() => setDuplicateAction('update')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm">Update existing records</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-6 border-t border-border">
            <button onClick={() => setStep('input')} className="px-6 py-2.5 rounded-lg border border-border hover:bg-surface-hover transition-colors font-medium">Back</button>
            <button onClick={() => setStep('preview')} className="px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium">Preview Data</button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="bg-surface border border-border rounded-2xl p-8 space-y-6">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <h3 className="text-lg font-semibold">Data Preview</h3>
            <span className="text-sm text-secondary">{parsedData.length} records found</span>
          </div>
          
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto border border-border rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-background sticky top-0">
                <tr className="border-b border-border text-secondary">
                  <th className="p-3 font-medium">Branch</th>
                  <th className="p-3 font-medium">Employee</th>
                  <th className="p-3 font-medium">Mobile Model</th>
                  <th className="p-3 font-medium">IMEI</th>
                  <th className="p-3 font-medium">Printer Code</th>
                  <th className="p-3 font-medium">Serial Number</th>
                </tr>
              </thead>
              <tbody>
                {parsedData.slice(0, 50).map((row, i) => (
                  <tr key={i} className="border-b border-border hover:bg-surface-hover">
                    <td className="p-3">{row[mapping.location] || '-'}</td>
                    <td className="p-3">{row[mapping.assignedEmployee] || '-'}</td>
                    <td className="p-3">{row[mapping.name] || '-'}</td>
                    <td className="p-3">{row[mapping.imei] || '-'}</td>
                    <td className="p-3">{row[mapping.printerCode] || '-'}</td>
                    <td className="p-3">{row[mapping.serialNumber] || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsedData.length > 50 && (
              <div className="p-3 text-center text-sm text-secondary bg-background border-t border-border">
                Showing first 50 records...
              </div>
            )}
          </div>

          <div className="flex justify-end gap-4 pt-6">
            <button onClick={() => setStep('mapping')} className="px-6 py-2.5 rounded-lg border border-border hover:bg-surface-hover transition-colors font-medium">Back</button>
            <button onClick={processImport} className="px-6 py-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors font-medium">Confirm & Import</button>
          </div>
        </div>
      )}

      {step === 'summary' && (
        <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <h3 className="text-2xl font-bold">Import Complete</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 max-w-3xl mx-auto">
            <div className="p-4 rounded-xl bg-background border border-border">
              <div className="text-3xl font-bold text-blue-400">{importSummary.total}</div>
              <div className="text-sm text-secondary mt-1">Processed</div>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <div className="text-3xl font-bold text-emerald-400">{importSummary.success}</div>
              <div className="text-sm text-secondary mt-1">Imported</div>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <div className="text-3xl font-bold text-purple-400">{importSummary.updated}</div>
              <div className="text-sm text-secondary mt-1">Updated</div>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <div className="text-3xl font-bold text-yellow-400">{importSummary.skipped}</div>
              <div className="text-sm text-secondary mt-1">Skipped</div>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <div className="text-3xl font-bold text-red-400">{importSummary.errors}</div>
              <div className="text-sm text-secondary mt-1">Errors</div>
            </div>
          </div>

          <div className="pt-8">
            <button onClick={onBack} className="px-8 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium">
              Return to Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
