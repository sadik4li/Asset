import React, { useState, useMemo, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  Plus, Search, Filter, ArrowLeft, Eye, Edit, Trash2, ArrowRightLeft, 
  Download, FileText, Building2, Truck, Monitor, Settings, AlertTriangle, CheckCircle2,
  Wrench, ClipboardList, Upload, Loader2, X, User, MapPin, Receipt, Cpu, MoreHorizontal,
  PieChart, BarChart
} from 'lucide-react';

// Initialize Supabase client
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://msfmieuejonswhvjieyu.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  ChartTooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
);

import { motion, AnimatePresence } from 'motion/react';
import { Asset, AssetCategory, AssetLocation, AssetStatus } from '../types/asset';
import { useAssets } from '../context/AssetContext';

import ImportAssets from './ImportAssets';

type ViewState = 'dashboard' | 'add' | 'detail' | 'transfer' | 'import';
type Role = 'Admin' | 'Manager' | 'Employee';

const COLORS = ['#0ea5e9', '#14b8a6', '#a855f7', '#f59e0b', '#ef4444'];

const centerTextPlugin = {
  id: 'centerText',
  beforeDraw: function(chart: any) {
    if (chart.config.type !== 'doughnut') return;
    const width = chart.width;
    const height = chart.height;
    const ctx = chart.ctx;

    ctx.restore();
    const fontSize = (height / 114).toFixed(2);
    ctx.font = `bold ${fontSize}em sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const text = chart.config.data.datasets[0].data.reduce((a: number, b: number) => a + b, 0).toString();
    const textX = Math.round((width - ctx.measureText(text).width) / 2);
    const textY = height / 2 - 10;

    ctx.fillText(text, textX, textY);
    
    ctx.font = `normal ${(height / 250).toFixed(2)}em sans-serif`;
    ctx.fillStyle = '#94a3b8';
    const label = 'Total Assets';
    const labelX = Math.round((width - ctx.measureText(label).width) / 2);
    ctx.fillText(label, labelX, textY + 24);
    
    ctx.save();
  }
};
ChartJS.register(centerTextPlugin);

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="space-y-1">
    <div className="text-sm text-secondary">{label}</div>
    <div className="font-medium">{value || <span className="text-secondary/50 italic">Not Available</span>}</div>
  </div>
);

export default function AssetRegister() {
  const { assets, setAssets } = useAssets();
  const [view, setView] = useState<ViewState>('dashboard');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [role, setRole] = useState<Role>('Admin');
  const [assetToDelete, setAssetToDelete] = useState<any | null>(null);
  
  // Supabase State
  const [supabaseAssets, setSupabaseAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View Details Modal State
  const [viewAssetId, setViewAssetId] = useState<number | null>(null);
  const [viewAssetData, setViewAssetData] = useState<any | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewAssetLoading, setViewAssetLoading] = useState(false);
  const [viewAssetError, setViewAssetError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Add Asset Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newAssetCategory, setNewAssetCategory] = useState<string>('IT Equipment');
  const [newAssetData, setNewAssetData] = useState<any>({});
  const [newAssetImages, setNewAssetImages] = useState<File[]>([]);
  const [isSavingAsset, setIsSavingAsset] = useState(false);
  const [addAssetError, setAddAssetError] = useState<string | null>(null);

  // --- Modular Image Management System ---
  const getTableForAsset = (asset: any) => {
    if (asset.table_source) return asset.table_source;
    if (asset.category === 'Vehicle' || asset.is_vehicle_record) return 'vehicles';
    if (asset.category === 'Land' || asset.is_land_record) return 'land_records';
    if (asset.category === 'Trademark' || asset.is_trademark_record) return 'trademark_records';
    return 'assets';
  };

  const getNumericAssetId = (id: any) => {
    if (!id) return 0;
    const match = String(id).match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  };

  const getDbIdAndColumn = (asset: any) => {
    if (asset.id !== undefined && asset.id !== null) return { id: asset.id, column: 'id' };
    if (asset.ID !== undefined && asset.ID !== null) return { id: asset.ID, column: 'ID' };
    if (asset['S.No'] !== undefined && asset['S.No'] !== null) return { id: asset['S.No'], column: 'S.No' };
    if (asset['S.No.'] !== undefined && asset['S.No.'] !== null) return { id: asset['S.No.'], column: 'S.No.' };
    
    // For assets table, asset_id is often the primary key if id is not present
    if (asset.table_source === 'assets' && asset.asset_id) return { id: asset.asset_id, column: 'asset_id' };
    
    // Fallback: look for any key exactly matching 'id' or 's.no' (case insensitive)
    const keys = Object.keys(asset);
    const exactIdKey = keys.find(k => k.toLowerCase() === 'id' || k.toLowerCase() === 's.no' || k.toLowerCase() === 's.no.');
    if (exactIdKey) return { id: asset[exactIdKey], column: exactIdKey };
    
    // Last resort: if it's not a generated asset_id, use it
    if (asset.asset_id && !asset.asset_id.toString().startsWith('AST-L') && !asset.asset_id.toString().startsWith('AST-TM') && !asset.asset_id.toString().startsWith('AST-00')) {
        return { id: asset.asset_id, column: 'asset_id' };
    }

    return { id: null, column: 'id' };
  };

  const uploadImages = async (files: FileList | File[], assetId: string | number, table: string, idColumn: string = 'id') => {
    console.log(`[Step 1] Fetching existing image_urls from ${table} for asset ${assetId}...`);
    // Fetch existing array first
    const { data: existingData, error: fetchError } = await supabase
      .from(table)
      .select('image_urls')
      .eq(idColumn, assetId)
      .single();
      
    let fetchedUrls: string[] = [];
    if (!fetchError && existingData) {
      let rawUrls = existingData.image_urls || [];
      if (typeof rawUrls === 'string') {
        try { rawUrls = JSON.parse(rawUrls); } catch (e) { rawUrls = [rawUrls]; }
      }
      fetchedUrls = Array.isArray(rawUrls) ? rawUrls : [];
    }
    console.log('Fetched existing image_urls:', fetchedUrls);

    const newUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = `public/${Date.now()}_${file.name.replace(/\s/g, '_')}`;

      console.log(`[Step 2] Uploading file: ${file.name} to Storage...`);
      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('Asset')
        .upload(fileName, file);

      if (uploadError) {
        console.error('Full upload error object:', uploadError);
        throw uploadError;
      }
      
      // Error Catching: Check if the file actually uploaded
      if (!uploadData) throw new Error('Upload failed: No data returned from Supabase Storage.');

      console.log(`Generating URL for: ${fileName}`);
      // Get Public URL
      const { data } = supabase.storage
        .from('Asset')
        .getPublicUrl(fileName);
        
      // Robust Debugging
      console.log("Full public URL response:", data);

      let publicUrl = data.publicUrl;
      
      // HTTPS Enforcement: Replace http:// with https://
      publicUrl = publicUrl.replace(/^http:\/\//i, 'https://');
      
      console.log("Generated Public URL:", publicUrl);
      newUrls.push(publicUrl);
    }

    const combinedArray = [...fetchedUrls, ...newUrls];

    console.log(`[Step 3] Updating database with new array...`);
    // Update Database
    const { error: updateError } = await supabase
      .from(table)
      .update({ image_urls: combinedArray })
      .eq(idColumn, assetId);

    if (updateError) {
      console.error('Full database update error object:', updateError);
      throw updateError;
    }

    console.log('Database Updated Successfully:', combinedArray);
    return combinedArray;
  };

  const deleteImage = async (imageUrl: string, assetId: string | number, table: string, idColumn: string = 'id') => {
    // Extract filename from URL
    const urlParts = imageUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    const path = `public/${fileName}`;

    // Remove from storage
    const { error: storageError } = await supabase.storage
      .from('Asset')
      .remove([path]);

    if (storageError) {
      console.error('Full storage delete error object:', storageError);
      throw storageError;
    }

    // Fetch existing array first
    const { data: existingData, error: fetchError } = await supabase
      .from(table)
      .select('image_urls')
      .eq(idColumn, assetId)
      .single();
      
    let fetchedUrls: string[] = [];
    if (!fetchError && existingData) {
      let rawUrls = existingData.image_urls || [];
      if (typeof rawUrls === 'string') {
        try { rawUrls = JSON.parse(rawUrls); } catch (e) { rawUrls = [rawUrls]; }
      }
      fetchedUrls = Array.isArray(rawUrls) ? rawUrls : [];
    }

    const updatedUrls = fetchedUrls.filter(url => url !== imageUrl);

    // Update database
    const { error: updateError } = await supabase
      .from(table)
      .update({ image_urls: updatedUrls })
      .eq(idColumn, assetId);

    if (updateError) {
      console.error('Full database update error object:', updateError);
      throw updateError;
    }
    
    return updatedUrls;
  };

  const refreshModal = (assetId: string | number, table: string, newImageUrls: string[] | null, idColumn: string = 'id') => {
    // Update local state for the modal
    if (viewAssetData && viewAssetData[idColumn] === assetId) {
      setViewAssetData({ ...viewAssetData, image_urls: newImageUrls });
    }
    
    // Update the main list in memory
    setSupabaseAssets(prev => prev.map(a => 
      (a[idColumn] === assetId && (a.table_source === table || (!a.table_source && table === 'assets'))) 
      ? { ...a, image_urls: newImageUrls } 
      : a
    ));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !viewAssetData) return;

    setIsUploadingImage(true);
    try {
      const table = getTableForAsset(viewAssetData);
      const { id: dbId, column: idColumn } = getDbIdAndColumn(viewAssetData);
      
      if (!dbId) {
        console.error("Asset Data:", viewAssetData);
        throw new Error(`Database ID not found for this asset. Available keys: ${Object.keys(viewAssetData).join(', ')}`);
      }

      const updatedUrls = await uploadImages(files, dbId, table, idColumn);
      refreshModal(dbId, table, updatedUrls, idColumn);

    } catch (err: any) {
      console.error('Upload error:', err);
      alert('Failed to upload images: ' + err.message);
    } finally {
      setIsUploadingImage(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleDeleteImage = async (imageUrl: string) => {
    if (!viewAssetData || !viewAssetData.image_urls) return;
    
    setIsUploadingImage(true);
    try {
      const table = getTableForAsset(viewAssetData);
      const { id: dbId, column: idColumn } = getDbIdAndColumn(viewAssetData);

      if (!dbId) {
        console.error("Asset Data:", viewAssetData);
        throw new Error(`Database ID not found for this asset. Available keys: ${Object.keys(viewAssetData).join(', ')}`);
      }

      const updatedUrls = await deleteImage(imageUrl, dbId, table, idColumn);
      refreshModal(dbId, table, updatedUrls, idColumn);

    } catch (err: any) {
      console.error('Delete error:', err);
      alert('Failed to delete image: ' + err.message);
    } finally {
      setIsUploadingImage(false);
    }
  };
  const saveNewAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAsset(true);
    setAddAssetError(null);

    try {
      let tableName = '';
      let formDataToInsert: any = {};

      switch (newAssetCategory) {
        case 'IT Equipment':
          tableName = 'assets';
          formDataToInsert = {
            "asset_name": newAssetData.name,
            "NUMBER": newAssetData.number,
            "SERIAL NUMBER": newAssetData.serial_number,
            "imei": newAssetData.imei,
            "BILLING PRINTER": newAssetData.billing_printer,
            "location": newAssetData.location,
            "status": newAssetData.status || 'Active',
            "assigned_employee": newAssetData.assigned_employee,
            "category": 'IT Equipment'
          };
          break;
        case 'Vehicle':
          tableName = 'vehicles';
          formDataToInsert = {
            asset_name: newAssetData.name,
            vehicle_number: newAssetData.vehicle_number,
            location: newAssetData.location,
            status: newAssetData.status || 'Active',
            assigned_employee: newAssetData.assigned_employee,
            notes: newAssetData.notes
          };
          break;
        case 'Land':
          tableName = 'land_records';
          formDataToInsert = {
            owner_name: newAssetData.owner_name,
            aadharam_number: newAssetData.aadharam_number,
            building_land_tax_info: newAssetData.tax_info,
            location_details: newAssetData.location
          };
          break;
        case 'Trademark':
          tableName = 'trademark_records';
          formDataToInsert = {
            mark_name: newAssetData.mark_name,
            reg_no: newAssetData.reg_no,
            product_type: newAssetData.product_type,
            renewal_date: newAssetData.dates ? String(newAssetData.dates) : null
          };
          break;
        default:
          throw new Error('Invalid category selected.');
      }

      // 1. Upload Images if any
      let uploadedUrls: string[] = [];
      if (newAssetImages.length > 0) {
        for (let i = 0; i < newAssetImages.length; i++) {
          const file = newAssetImages[i];
          const fileName = `public/${Date.now()}_${file.name.replace(/\s/g, '_')}`;
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('Asset')
            .upload(fileName, file);

          if (uploadError) throw uploadError;
          if (!uploadData) throw new Error('Upload failed');

          const { data } = supabase.storage.from('Asset').getPublicUrl(fileName);
          let publicUrl = data.publicUrl.replace(/^http:\/\//i, 'https://');
          uploadedUrls.push(publicUrl);
        }
      }

      if (uploadedUrls.length > 0) {
        formDataToInsert.image_urls = uploadedUrls;
      }

      // 2. Generate Sequential Asset ID
      const { data: existingIds, error: idError } = await supabase
        .from(tableName)
        .select('asset_id');

      if (idError) throw idError;

      let maxId = 0;
      if (existingIds) {
        existingIds.forEach((row: any) => {
          if (row.asset_id) {
            const match = String(row.asset_id).match(/\d+/);
            if (match) {
              const num = parseInt(match[0], 10);
              if (num > maxId) maxId = num;
            }
          }
        });
      }

      if (tableName === 'vehicles' && maxId < 41) {
        maxId = 41;
      }

      const nextIdNum = maxId + 1;
      let newAssetId = '';
      if (tableName === 'land_records') {
        newAssetId = `AST-L${String(nextIdNum).padStart(3, '0')}`;
      } else if (tableName === 'trademark_records') {
        newAssetId = `AST-TM${String(nextIdNum).padStart(3, '0')}`;
      } else {
        newAssetId = `AST-${String(nextIdNum).padStart(4, '0')}`;
      }

      formDataToInsert.asset_id = newAssetId;

      // 3. Insert into Supabase
      const { error } = await supabase
        .from(tableName)
        .insert([formDataToInsert]);

      if (error) throw error;

      // 4. Close modal and refresh
      setIsAddModalOpen(false);
      setNewAssetData({});
      setNewAssetImages([]);
      fetchAssets();

    } catch (err: any) {
      console.error('Error saving new asset:', err);
      setAddAssetError(err.message || 'Failed to save asset.');
    } finally {
      setIsSavingAsset(false);
    }
  };

  // ---------------------------------------

  const fetchAssets = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

      const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      };

      const [assetsResponse, landResponse, trademarkResponse, vehicleResponse] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/assets`, { headers, signal: controller.signal }),
        fetch(`${SUPABASE_URL}/rest/v1/land_records`, { headers, signal: controller.signal }).catch(() => null),
        fetch(`${SUPABASE_URL}/rest/v1/trademark_records`, { headers, signal: controller.signal }).catch(() => null),
        fetch(`${SUPABASE_URL}/rest/v1/vehicles`, { headers, signal: controller.signal }).catch(() => null)
      ]);
      
      clearTimeout(timeoutId);

        if (!assetsResponse.ok) {
          throw new Error(`Failed to fetch assets: ${assetsResponse.status} ${assetsResponse.statusText}`);
        }
        
        const assetsData = await assetsResponse.json();
        let landData = [];
        let trademarkData = [];
        let vehicleData = [];
        
        if (landResponse && landResponse.ok) {
          landData = await landResponse.json();
        }
        if (trademarkResponse && trademarkResponse.ok) {
          trademarkData = await trademarkResponse.json();
        }
        if (vehicleResponse && vehicleResponse.ok) {
          vehicleData = await vehicleResponse.json();
        }

        if (Array.isArray(assetsData)) {
          const mappedAssets = assetsData.map(a => ({ ...a, table_source: 'assets' }));
          
          const mappedLandRecords = Array.isArray(landData) ? landData.map((land, index) => ({
            ...land,
            table_source: 'land_records',
            asset_id: land.asset_id || `AST-L${String(index + 1).padStart(3, '0')}`, // Starting from AST-L001
            asset_name: land.owner_name || land.ownership || land['Owner Name'] || land['Ownership'] || 'Unknown Owner',
            category: 'Land',
            location: [land.village || land['Village'], land.district || land['District']].filter(Boolean).join(', '),
            status: 'Available',
            assigned_employee: 'N/A',
            is_land_record: true,
            original_land_data: land
          })) : [];

          const mappedTrademarkRecords = Array.isArray(trademarkData) ? trademarkData.map((tm, index) => ({
            ...tm,
            table_source: 'trademark_records',
            asset_id: tm.asset_id || `AST-TM${String(index + 1).padStart(3, '0')}`, // Starting from AST-TM001
            asset_name: tm.mark_name || tm['Mark Name'] || 'Unknown Mark',
            category: 'Trademark',
            location: 'N/A',
            status: tm.status || tm['Status'] || 'Pending',
            assigned_employee: 'N/A',
            is_trademark_record: true,
            original_trademark_data: tm
          })) : [];

          const mappedVehicleRecords = Array.isArray(vehicleData) ? vehicleData.map((v, index) => ({
            ...v,
            table_source: 'vehicles',
            asset_id: v.asset_id || `AST-${String(index + 43).padStart(4, '0')}`, // Starting from AST-0043
            asset_name: v.asset_name || v['Asset Name'] || 'Unknown Vehicle',
            category: 'Vehicle',
            location: v.location || v['Location'] || '-',
            status: v.status || v['Status'] || 'Available',
            assigned_employee: v.assigned_employee || v['Assigned Employee'] || 'Unassigned',
            is_vehicle_record: true,
            original_vehicle_data: v
          })) : [];

          setSupabaseAssets([...mappedAssets, ...mappedLandRecords, ...mappedTrademarkRecords, ...mappedVehicleRecords]);
          setError(null);
        } else if (assetsData && assetsData.message) {
          throw new Error(assetsData.message);
        } else {
          throw new Error('Received invalid data format from database.');
        }
      } catch (err: any) {
        const errorMessage = err?.message || 'An error occurred while fetching data.';
        if (err?.name === 'AbortError') {
          setError('Request timed out. Please check your network connection.');
        } else {
          setError(errorMessage);
        }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
    
    // Poll every 10 seconds for real-time updates
    const interval = setInterval(fetchAssets, 10000);
    return () => clearInterval(interval);
  }, []);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Computed Stats from Supabase
  const totalAssets = supabaseAssets.length;
  const assignedAssets = supabaseAssets.filter(a => a.status === 'Assigned').length;
  const availableAssets = supabaseAssets.filter(a => a.status === 'Available').length;
  
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    supabaseAssets.forEach(a => { 
      if (!a) return;
      const cat = a.category || 'Unknown';
      counts[cat] = (counts[cat] || 0) + 1; 
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [supabaseAssets]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    supabaseAssets.forEach(a => { 
      if (!a) return;
      const loc = a.location || 'Unknown';
      counts[loc] = (counts[loc] || 0) + 1; 
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [supabaseAssets]);

  const categoryChartData = useMemo(() => {
    return {
      labels: categoryData.map(d => d.name),
      datasets: [
        {
          data: categoryData.map(d => d.value),
          backgroundColor: COLORS,
          borderWidth: 0,
          hoverOffset: 4,
          cutout: '75%',
          borderRadius: 20,
        },
      ],
    };
  }, [categoryData]);

  const locationChartData = useMemo(() => {
    const maxVal = Math.max(...locationData.map(d => d.value), 1);
    const trackData = locationData.map(() => maxVal * 1.1); // 10% taller for track

    return {
      labels: locationData.map(d => d.name),
      datasets: [
        {
          label: 'Assets',
          data: locationData.map(d => d.value),
          backgroundColor: (context: any) => {
            const chart = context.chart;
            const { ctx, chartArea } = chart;
            if (!chartArea) return '#0ea5e9';
            const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
            gradient.addColorStop(0, '#3b82f6');
            gradient.addColorStop(1, '#a855f7');
            return gradient;
          },
          borderRadius: 100,
          borderSkipped: false,
          barThickness: 24,
          order: 1,
        },
        {
          label: 'Track',
          data: trackData,
          backgroundColor: '#1e293b',
          borderRadius: 100,
          borderSkipped: false,
          barThickness: 24,
          grouped: false,
          order: 2,
        }
      ],
    };
  }, [locationData]);

  const locationChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        filter: (tooltipItem: any) => tooltipItem.datasetIndex === 0, // Only show tooltip for main dataset
        backgroundColor: '#1e293b',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 8,
        displayColors: false,
      },
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        ticks: { color: '#94a3b8', font: { size: 12 } },
        border: { display: false }
      },
      y: {
        display: false, // Hide Y axis completely for cleaner look
        beginAtZero: true,
      },
    },
  };

  const categoryChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 8,
        displayColors: true,
      },
    },
  };

  const filteredAssets = supabaseAssets.filter(a => {
    if (!a) return false;
    const name = a.asset_name || '';
    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || a.category === categoryFilter;
    const matchesLocation = locationFilter === 'All' || a.location === locationFilter;
    const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
    return matchesSearch && matchesCategory && matchesLocation && matchesStatus;
  }).sort((a, b) => {
    const idA = String(a.asset_id || '');
    const idB = String(b.asset_id || '');
    return idA.localeCompare(idB, undefined, { numeric: true });
  });

  const groupedAssets = useMemo(() => {
    const groups: Record<string, any[]> = {
      'IT Equipment': [],
      'Land': [],
      'Vehicle': [],
      'Trademark': []
    };
    filteredAssets.forEach(asset => {
      const cat = asset.category || 'Uncategorized';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(asset);
    });
    return groups;
  }, [filteredAssets]);

  const handleDelete = (asset: any) => {
    setAssetToDelete(asset);
  };

  const confirmDelete = async () => {
    if (!assetToDelete) return;

    try {
      const table = getTableForAsset(assetToDelete);
      const { id: dbId, column: idColumn } = getDbIdAndColumn(assetToDelete);

      if (!dbId) {
        throw new Error('Could not determine database ID for deletion.');
      }

      const { error } = await supabase
        .from(table)
        .delete()
        .eq(idColumn, dbId);

      if (error) throw error;

      // Remove from UI
      setSupabaseAssets(prev => prev.filter(a => !(a[idColumn] === dbId && (a.table_source === table || (!a.table_source && table === 'assets')))));
      
      // Refresh dashboard counters permanently
      fetchAssets();
    } catch (err: any) {
      console.error('Error deleting asset:', err);
    } finally {
      setAssetToDelete(null);
    }
  };

  const handleExport = () => {
    const headers = ['Asset ID', 'Asset Name', 'Category', 'Location', 'Status', 'Assigned Employee'];
    const csvContent = [
      headers.join(','),
      ...filteredAssets.map((a, index) => [
        `"${a.asset_id ? `AST-${String(a.asset_id).padStart(4, '0')}` : `AST-${String(index + 1).padStart(4, '0')}`}"`,
        `"${a.asset_name || ''}"`,
        `"${a.category || ''}"`,
        `"${a.location || ''}"`,
        `"${a.status || ''}"`,
        `"${a.assigned_employee || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `asset_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewDetails = async (asset: any) => {
    console.log('Opening asset details for:', asset.asset_id || asset.id);
    setIsViewModalOpen(true);
    setViewAssetId(asset.asset_id);
    setViewAssetLoading(true);
    setViewAssetError(null);
    
    // Set initial data so the modal opens immediately
    setViewAssetData(asset);
    
    try {
      const table = getTableForAsset(asset);
      const { id: dbId, column: idColumn } = getDbIdAndColumn(asset);
      
      if (!dbId) {
        console.log('No database ID found for asset, skipping fetch.');
        return;
      }

      console.log(`Fetching fresh image_urls from table: ${table} for ID: ${dbId}`);
      const { data, error } = await supabase
        .from(table)
        .select('image_urls')
        .eq(idColumn, dbId)
        .single();

      if (error) {
        console.error('Failed to fetch latest image_urls:', error);
      } else if (data) {
        // Update the modal data with the fresh image_urls
        let fetchedUrls = data.image_urls || [];
        if (typeof fetchedUrls === 'string') {
          try { fetchedUrls = JSON.parse(fetchedUrls); } catch (e) { fetchedUrls = [fetchedUrls]; }
        }
        fetchedUrls = Array.isArray(fetchedUrls) ? fetchedUrls : [];
        
        console.log('Fresh image_urls fetched successfully:', fetchedUrls);
        
        setViewAssetData((prev: any) => prev ? { ...prev, image_urls: fetchedUrls } : prev);
        
        // Also update the main list in memory
        setSupabaseAssets(prevAssets => prevAssets.map(a => {
          const aId = a.id || a.ID || a['S.No'] || a['S.No.'];
          if (aId === dbId && (a.table_source === table || (!a.table_source && table === 'assets'))) {
            return { ...a, image_urls: fetchedUrls };
          }
          return a;
        }));
      }
    } catch (err: any) {
      console.error('Error fetching image_urls:', err);
    } finally {
      setViewAssetLoading(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Asset Master Dashboard</h2>
        <div className="flex gap-4 items-center">
          <select 
            value={role} 
            onChange={(e) => setRole(e.target.value as Role)}
            className="bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="Admin">Role: Admin</option>
            <option value="Manager">Role: Manager</option>
            <option value="Employee">Role: Employee</option>
          </select>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm"
          >
            <Download className="w-4 h-4" /> Export Report
          </button>
          {role === 'Admin' && (
            <>
              <button 
                onClick={() => setView('import')}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
              >
                <Upload className="w-4 h-4" /> Import Data
              </button>
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                <Plus className="w-4 h-4" /> Add Asset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Smart Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-4">
            <div className="text-secondary text-sm">Total Assets</div>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center"><FileText className="w-4 h-4 text-blue-400" /></div>
          </div>
          <div className="text-3xl font-bold">{totalAssets}</div>
          <div className="text-sm text-secondary mt-2">Total records in database</div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-4">
            <div className="text-secondary text-sm">Assigned Assets</div>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-emerald-400" /></div>
          </div>
          <div className="text-3xl font-bold text-emerald-400">{assignedAssets}</div>
          <div className="text-sm text-secondary mt-2">Currently in use</div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-4">
            <div className="text-secondary text-sm">Available Assets</div>
            <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center"><Monitor className="w-4 h-4 text-yellow-400" /></div>
          </div>
          <div className="text-3xl font-bold text-yellow-400">{availableAssets}</div>
          <div className="text-sm text-secondary mt-2">Ready for assignment</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-border bg-surface/80 backdrop-blur-xl shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <PieChart className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold">Assets by Category</h3>
            </div>
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <MoreHorizontal className="w-5 h-5 text-secondary" />
            </button>
          </div>
          <div className="h-[300px] relative">
            <Doughnut data={categoryChartData} options={categoryChartOptions} />
          </div>
          <div className="flex justify-center flex-wrap gap-4 mt-6">
            {categoryData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-secondary font-medium">{entry.name} <span className="text-white ml-1">{entry.value}</span></span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface/80 backdrop-blur-xl shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <BarChart className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold">Assets by Location</h3>
            </div>
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <MoreHorizontal className="w-5 h-5 text-secondary" />
            </button>
          </div>
          <div className="h-[300px]">
            <Bar data={locationChartData} options={locationChartOptions} />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="p-6 rounded-2xl border border-border bg-surface">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold">Asset Master Database</h3>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input 
                type="text" 
                placeholder="Search assets..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background border border-border rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-blue-500 w-full md:w-48"
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="All">All Categories</option>
              {categoryData.map(c => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
            <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="All">All Locations</option>
              {locationData.map(l => (
                <option key={l.name} value={l.name}>{l.name}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="All">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="Available">Available</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-secondary">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
            <p>Loading assets from database...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 text-red-400 bg-red-500/10 rounded-lg">
            <AlertTriangle className="w-8 h-8 mb-4" />
            <p>Error loading data: {error}</p>
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="text-center py-12 text-secondary">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No assets found matching your criteria.</p>
            {supabaseAssets.length === 0 && (
              <div className="mt-4 p-4 bg-blue-500/10 text-blue-400 rounded-lg max-w-md mx-auto text-sm">
                <p className="font-semibold mb-1">Database might be empty or restricted</p>
                <p>If you expect to see data here, please check your Supabase Row Level Security (RLS) policies. You may need to add a policy to allow anonymous SELECT access to the "assets" table.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-12">
            {(Object.entries(groupedAssets) as [string, any[]][]).map(([category, categoryAssets]) => {
              // Only render sections that have data, or show a message if it's a primary category
              const isPrimaryCategory = ['IT Equipment', 'Land', 'Vehicle', 'Trademark'].includes(category);
              
              if (categoryAssets.length === 0) {
                if ((isPrimaryCategory && categoryFilter === 'All') || categoryFilter === category) {
                  return (
                    <div key={category} className="space-y-4">
                      <h4 className="text-xl font-bold text-primary border-b border-border pb-2">{category === 'Land' ? 'Land Records' : category}</h4>
                      <div className="text-center py-8 text-secondary border border-dashed border-border rounded-lg">
                        <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p>No {category === 'Land' ? 'Land Records' : category} Available</p>
                      </div>
                    </div>
                  );
                }
                return null;
              }

              return (
                <div key={category} className="space-y-4">
                  <h4 className="text-xl font-bold text-primary border-b border-border pb-2">{category === 'Land' ? 'Land Records' : category}</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border text-secondary text-sm">
                          {category === 'Land' ? (
                            <>
                              <th className="pb-4 font-medium">Asset ID</th>
                              <th className="pb-4 font-medium">Owner Name</th>
                              <th className="pb-4 font-medium">Aadharam Number</th>
                              <th className="pb-4 font-medium">Building Tax</th>
                              <th className="pb-4 font-medium">Land Tax</th>
                              <th className="pb-4 font-medium">State</th>
                              <th className="pb-4 font-medium">District</th>
                              <th className="pb-4 font-medium text-right">Actions</th>
                            </>
                          ) : category === 'Trademark' ? (
                            <>
                              <th className="pb-4 font-medium">Asset ID</th>
                              <th className="pb-4 font-medium">Mark Name</th>
                              <th className="pb-4 font-medium">Registration No</th>
                              <th className="pb-4 font-medium">Product Type</th>
                              <th className="pb-4 font-medium">Renewal Date</th>
                              <th className="pb-4 font-medium">Status</th>
                              <th className="pb-4 font-medium text-right">Actions</th>
                            </>
                          ) : category === 'Vehicle' ? (
                            <>
                              <th className="pb-4 font-medium">Asset ID</th>
                              <th className="pb-4 font-medium">Asset Name</th>
                              <th className="pb-4 font-medium">Vehicle Number</th>
                              <th className="pb-4 font-medium">Location</th>
                              <th className="pb-4 font-medium">Status</th>
                              <th className="pb-4 font-medium">Assigned Employee</th>
                              <th className="pb-4 font-medium text-right">Actions</th>
                            </>
                          ) : (
                            <>
                              <th className="pb-4 font-medium">Asset ID</th>
                              <th className="pb-4 font-medium">Asset Name</th>
                              <th className="pb-4 font-medium">Location</th>
                              <th className="pb-4 font-medium">Status</th>
                              <th className="pb-4 font-medium">Assigned Employee</th>
                              <th className="pb-4 font-medium text-right">Actions</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {categoryAssets.map((asset, index) => (
                          <tr 
                            key={asset.id || asset.asset_id || index} 
                            className="border-b border-border transition-colors cursor-pointer hover:bg-surface-hover"
                            onClick={() => {
                              if (asset.asset_id) {
                                handleViewDetails(asset);
                              }
                            }}
                          >
                            {category === 'Land' ? (
                              <>
                                <td className="py-4 font-medium text-blue-400">
                                  {asset.asset_id || `AST-L${String(index + 1).padStart(3, '0')}`}
                                </td>
                                <td className="py-4 font-medium">{asset.original_land_data?.owner_name || asset.original_land_data?.ownership || asset.original_land_data?.['Owner Name'] || asset.original_land_data?.['Ownership'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_land_data?.aadharam_number || asset.original_land_data?.['Aadharam Number'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_land_data?.building_tax || asset.original_land_data?.['Building Tax'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_land_data?.land_tax || asset.original_land_data?.['Land Tax'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_land_data?.state || asset.original_land_data?.['State'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_land_data?.district || asset.original_land_data?.['District'] || '-'}</td>
                              </>
                            ) : category === 'Trademark' ? (
                              <>
                                <td className="py-4 font-medium text-blue-400">
                                  {asset.asset_id || `AST-TM${String(index + 1).padStart(3, '0')}`}
                                </td>
                                <td className="py-4 font-medium text-white">{asset.asset_name || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_trademark_data?.reg_no || asset.original_trademark_data?.registration_no || asset.original_trademark_data?.['Registration No'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_trademark_data?.product_type || asset.original_trademark_data?.['Product Type'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_trademark_data?.renewal_date || asset.original_trademark_data?.['Renewal Date'] || '-'}</td>
                                <td className="py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    asset.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 
                                    asset.status === 'Expired' ? 'bg-red-500/10 text-red-400' : 
                                    asset.status === 'Expiring Soon' ? 'bg-orange-500/10 text-orange-400' : 
                                    'bg-gray-500/10 text-gray-400'
                                  }`}>
                                    {asset.status || 'Pending'}
                                  </span>
                                </td>
                              </>
                            ) : category === 'Vehicle' ? (
                              <>
                                <td className="py-4 font-medium text-blue-400">
                                  {asset.asset_id || `AST-${String(index + 43).padStart(4, '0')}`}
                                </td>
                                <td className="py-4 font-medium text-white">{asset.asset_name || '-'}</td>
                                <td className="py-4 text-secondary">{asset.original_vehicle_data?.vehicle_number || asset.original_vehicle_data?.['Vehicle Number'] || '-'}</td>
                                <td className="py-4 text-secondary">{asset.location || '-'}</td>
                                <td className="py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    asset.status === 'Available' ? 'bg-emerald-500/10 text-emerald-400' : 
                                    asset.status === 'Assigned' ? 'bg-blue-500/10 text-blue-400' : 
                                    'bg-gray-500/10 text-gray-400'
                                  }`}>
                                    {asset.status || 'Unknown'}
                                  </span>
                                </td>
                                <td className="py-4 text-secondary">{asset.assigned_employee || 'Unassigned'}</td>
                              </>
                            ) : (
                              <>
                                <td className="py-4 font-medium text-blue-400">
                                  {asset.asset_id ? (String(asset.asset_id).startsWith('AST-') ? asset.asset_id : `AST-${String(asset.asset_id).padStart(4, '0')}`) : `AST-${String(index + 1).padStart(4, '0')}`}
                                </td>
                                <td className="py-4 font-medium">{asset.asset_name || '-'}</td>
                                <td className="py-4">{asset.location || '-'}</td>
                                <td className="py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    asset.status === 'Available' || asset.status === 'Owned' ? 'bg-emerald-500/10 text-emerald-400' : 
                                    asset.status === 'Assigned' ? 'bg-blue-500/10 text-blue-400' : 
                                    'bg-gray-500/10 text-gray-400'
                                  }`}>
                                    {asset.status || 'Unknown'}
                                  </span>
                                </td>
                                <td className="py-4 text-secondary">{asset.assigned_employee || 'Unassigned'}</td>
                              </>
                            )}
                            <td className="py-4 text-right">
                              {asset.asset_id && (
                                <div className="flex justify-end gap-2">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleViewDetails(asset);
                                    }}
                                    className="p-2 text-secondary hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                    title="View Details"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(asset);
                                    }}
                                    className="p-2 text-secondary hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                    title="Delete Asset"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderAddAsset = () => {
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      const newAsset: Asset = {
        id: `AST-${Math.floor(1000 + Math.random() * 9000)}`,
        name: formData.get('name') as string,
        category: formData.get('category') as AssetCategory,
        location: formData.get('location') as AssetLocation,
        status: formData.get('status') as AssetStatus,
        purchaseDate: formData.get('purchaseDate') as string,
        purchaseCost: Number(formData.get('purchaseCost')),
        vendor: formData.get('vendor') as string,
        warrantyExpiry: formData.get('warrantyExpiry') as string,
        assignedDepartment: formData.get('assignedDepartment') as string,
        assignedEmployee: formData.get('assignedEmployee') as string,
        condition: formData.get('condition') as string,
        notes: formData.get('notes') as string,
        image: imagePreview || undefined,
        movements: [],
        maintenanceRecords: []
      };
      setAssets([newAsset, ...assets]);
      setView('dashboard');
    };

    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setView('dashboard')} className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
            <ArrowLeft className="w-5 h-5 text-secondary" />
          </button>
          <h2 className="text-2xl font-bold">Register New Asset</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-2xl p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Asset Name *</label>
              <input required name="name" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="e.g. Delivery Van Model X" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Category *</label>
              <select required name="category" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500">
                <option value="Vehicle">Vehicle</option>
                <option value="Machinery">Machinery</option>
                <option value="IT Equipment">IT Equipment</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Location *</label>
              <select required name="location" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500">
                <option value="Central Warehouse">Central Warehouse</option>
                <option value="Distribution Center">Distribution Center</option>
                <option value="Branch">Branch</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Initial Status *</label>
              <select required name="status" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500">
                <option value="Active">Active</option>
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Purchase Date *</label>
              <input required name="purchaseDate" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Purchase Cost ($) *</label>
              <input required name="purchaseCost" type="number" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Vendor / Supplier *</label>
              <input required name="vendor" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="Vendor Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Warranty Expiry Date *</label>
              <input required name="warrantyExpiry" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Assigned Department</label>
              <input name="assignedDepartment" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="e.g. Logistics" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Assigned Employee</label>
              <input name="assignedEmployee" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="Employee Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Asset Condition</label>
              <select name="condition" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500">
                <option value="New">New</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Upload Image</label>
              <input type="file" accept="image/*" onChange={handleImageChange} className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-500/10 file:text-blue-400 hover:file:bg-blue-500/20" />
              {imagePreview && (
                <div className="mt-2">
                  <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded-lg border border-border" />
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-secondary">Notes / Description</label>
            <textarea name="notes" rows={3} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="Additional details about the asset..."></textarea>
          </div>
          <div className="flex justify-end gap-4 pt-4 border-t border-border">
            <button type="button" onClick={() => setView('dashboard')} className="px-6 py-2.5 rounded-lg border border-border hover:bg-surface-hover transition-colors font-medium">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium">Register Asset</button>
          </div>
        </form>
      </div>
    );
  };

  const renderAssetDetail = () => {
    if (!selectedAsset) return null;
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setView('dashboard')} className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
              <ArrowLeft className="w-5 h-5 text-secondary" />
            </button>
            <h2 className="text-2xl font-bold">{selectedAsset.name}</h2>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              selectedAsset.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 
              selectedAsset.status === 'Under Maintenance' ? 'bg-yellow-500/10 text-yellow-400' : 
              'bg-red-500/10 text-red-400'
            }`}>
              {selectedAsset.status}
            </span>
          </div>
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm">
              <Edit className="w-4 h-4" /> Edit
            </button>
            {role === 'Admin' && (
              <button onClick={() => setView('transfer')} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                <ArrowRightLeft className="w-4 h-4" /> Transfer
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Asset Information</h3>
              <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                <div><div className="text-sm text-secondary mb-1">Asset ID</div><div className="font-mono text-blue-400">{selectedAsset.id}</div></div>
                <div><div className="text-sm text-secondary mb-1">Category</div><div className="font-medium">{selectedAsset.category}</div></div>
                <div><div className="text-sm text-secondary mb-1">Purchase Date</div><div className="font-medium">{selectedAsset.purchaseDate}</div></div>
                <div><div className="text-sm text-secondary mb-1">Purchase Cost</div><div className="font-medium">${selectedAsset.purchaseCost.toLocaleString()}</div></div>
                <div><div className="text-sm text-secondary mb-1">Vendor</div><div className="font-medium">{selectedAsset.vendor}</div></div>
                <div><div className="text-sm text-secondary mb-1">Warranty Expiry</div><div className="font-medium">{selectedAsset.warrantyExpiry}</div></div>
                <div className="col-span-2"><div className="text-sm text-secondary mb-1">Notes</div><div className="text-sm">{selectedAsset.notes || 'No notes provided.'}</div></div>
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Movement History</h3>
              {selectedAsset.movements.length > 0 ? (
                <div className="space-y-4">
                  {selectedAsset.movements.map((mov, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-background border border-border">
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                        <ArrowRightLeft className="w-5 h-5 text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <span className="font-medium">Transferred to {mov.toLocation}</span>
                          <span className="text-sm text-secondary">{mov.date}</span>
                        </div>
                        <div className="text-sm text-secondary mb-2">From: {mov.fromLocation}</div>
                        <div className="text-sm bg-surface p-2 rounded border border-border">Reason: {mov.reason}</div>
                        <div className="text-xs text-secondary mt-2">Approved by: {mov.approvedBy}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-secondary">No movement history recorded.</div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Current Assignment</h3>
              <div className="space-y-4">
                <div><div className="text-sm text-secondary mb-1">Location</div><div className="font-medium flex items-center gap-2"><Building2 className="w-4 h-4 text-secondary" /> {selectedAsset.location}</div></div>
                <div><div className="text-sm text-secondary mb-1">Department</div><div className="font-medium">{selectedAsset.assignedDepartment}</div></div>
                <div><div className="text-sm text-secondary mb-1">Assigned Employee</div><div className="font-medium">{selectedAsset.assignedEmployee}</div></div>
                <div><div className="text-sm text-secondary mb-1">Condition</div><div className="font-medium">{selectedAsset.condition}</div></div>
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface-hover transition-colors text-sm font-medium">
                  <span className="flex items-center gap-2"><Wrench className="w-4 h-4 text-secondary" /> Request Maintenance</span>
                  <ArrowLeft className="w-4 h-4 rotate-180 text-secondary" />
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface-hover transition-colors text-sm font-medium">
                  <span className="flex items-center gap-2"><ClipboardList className="w-4 h-4 text-secondary" /> View Work Orders</span>
                  <ArrowLeft className="w-4 h-4 rotate-180 text-secondary" />
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface-hover transition-colors text-sm font-medium">
                  <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-secondary" /> Print QR Code</span>
                  <ArrowLeft className="w-4 h-4 rotate-180 text-secondary" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTransferAsset = () => {
    if (!selectedAsset) return null;

    const handleTransfer = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      const toLocation = formData.get('toLocation') as AssetLocation;
      
      const newMovement = {
        id: `MOV-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toISOString().split('T')[0],
        fromLocation: selectedAsset.location,
        toLocation: toLocation,
        approvedBy: role,
        reason: formData.get('reason') as string,
      };

      const updatedAssets = assets.map(a => {
        if (a.id === selectedAsset.id) {
          return {
            ...a,
            location: toLocation,
            assignedDepartment: formData.get('department') as string,
            assignedEmployee: formData.get('employee') as string,
            movements: [newMovement, ...a.movements]
          };
        }
        return a;
      });

      setAssets(updatedAssets);
      setSelectedAsset(updatedAssets.find(a => a.id === selectedAsset.id) || null);
      setView('detail');
    };

    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setView('detail')} className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
            <ArrowLeft className="w-5 h-5 text-secondary" />
          </button>
          <h2 className="text-2xl font-bold">Transfer Asset: {selectedAsset.id}</h2>
        </div>

        <form onSubmit={handleTransfer} className="bg-surface border border-border rounded-2xl p-8 space-y-6">
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 mb-6">
            <h4 className="font-semibold text-blue-400 mb-2">Current Assignment</h4>
            <div className="text-sm space-y-1">
              <div>Location: <span className="text-white">{selectedAsset.location}</span></div>
              <div>Department: <span className="text-white">{selectedAsset.assignedDepartment}</span></div>
              <div>Employee: <span className="text-white">{selectedAsset.assignedEmployee}</span></div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold border-b border-border pb-2">New Assignment</h4>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">New Location *</label>
              <select required name="toLocation" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500">
                <option value="Central Warehouse">Central Warehouse</option>
                <option value="Distribution Center">Distribution Center</option>
                <option value="Branch">Branch</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">New Department</label>
              <input required name="department" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="e.g. Sales" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">New Assigned Employee</label>
              <input required name="employee" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="Employee Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Reason for Transfer *</label>
              <textarea required name="reason" rows={3} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500" placeholder="Explain why this asset is being moved..."></textarea>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-border">
            <button type="button" onClick={() => setView('detail')} className="px-6 py-2.5 rounded-lg border border-border hover:bg-surface-hover transition-colors font-medium">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium">Confirm Transfer</button>
          </div>
        </form>
      </div>
    );
  };

  return (
    <div className="w-full">
      {view === 'dashboard' && renderDashboard()}
      {view === 'add' && renderAddAsset()}
      {view === 'detail' && renderAssetDetail()}
      {view === 'transfer' && renderTransferAsset()}
      {view === 'import' && (
        <ImportAssets 
          onBack={() => setView('dashboard')} 
          onImport={(newAssets, updatedAssets) => {
            const updatedIds = new Set(updatedAssets.map(a => a.id));
            const remainingAssets = assets.filter(a => !updatedIds.has(a.id));
            setAssets([...newAssets, ...updatedAssets, ...remainingAssets]);
          }} 
          existingAssets={assets} 
        />
      )}

      {/* Delete Confirmation Modal */}
      {assetToDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold mb-2">Confirm Deletion</h3>
            <p className="text-secondary mb-6">Are you sure you want to delete this asset? This action cannot be undone.</p>
            <div className="flex justify-end gap-4">
              <button 
                onClick={() => setAssetToDelete(null)}
                className="px-4 py-2 rounded-lg border border-border hover:bg-surface-hover transition-colors font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors font-medium"
              >
                Delete Asset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Asset Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsAddModalOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface border border-border rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="flex justify-between items-center p-6 border-b border-border">
                <h3 className="text-xl font-bold">Add New Asset</h3>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-secondary" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto flex-1">
                {addAssetError && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                    {addAssetError}
                  </div>
                )}

                <form id="addAssetForm" onSubmit={saveNewAsset} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-secondary mb-2">Category</label>
                    <select 
                      value={newAssetCategory}
                      onChange={(e) => {
                        setNewAssetCategory(e.target.value);
                        setNewAssetData({}); // Reset fields on category change
                      }}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="IT Equipment">IT Equipment</option>
                      <option value="Vehicle">Vehicle</option>
                      <option value="Land">Land</option>
                      <option value="Trademark">Trademark</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {newAssetCategory === 'IT Equipment' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Asset Name</label>
                          <input required type="text" value={newAssetData.name || ''} onChange={e => setNewAssetData({...newAssetData, name: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Mobile Number</label>
                          <input type="text" value={newAssetData.number || ''} onChange={e => setNewAssetData({...newAssetData, number: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Serial Number</label>
                          <input type="text" value={newAssetData.serial_number || ''} onChange={e => setNewAssetData({...newAssetData, serial_number: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">IMEI</label>
                          <input type="text" value={newAssetData.imei || ''} onChange={e => setNewAssetData({...newAssetData, imei: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Billing Printer</label>
                          <input type="text" value={newAssetData.billing_printer || ''} onChange={e => setNewAssetData({...newAssetData, billing_printer: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Location</label>
                          <input type="text" value={newAssetData.location || ''} onChange={e => setNewAssetData({...newAssetData, location: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Status</label>
                          <select value={newAssetData.status || 'Active'} onChange={e => setNewAssetData({...newAssetData, status: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Maintenance">Maintenance</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Assigned To</label>
                          <input type="text" value={newAssetData.assigned_employee || ''} onChange={e => setNewAssetData({...newAssetData, assigned_employee: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                      </>
                    )}

                    {newAssetCategory === 'Vehicle' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Asset Name</label>
                          <input required type="text" value={newAssetData.name || ''} onChange={e => setNewAssetData({...newAssetData, name: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Vehicle Number</label>
                          <input type="text" value={newAssetData.vehicle_number || ''} onChange={e => setNewAssetData({...newAssetData, vehicle_number: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Location</label>
                          <input type="text" value={newAssetData.location || ''} onChange={e => setNewAssetData({...newAssetData, location: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Status</label>
                          <select value={newAssetData.status || 'Active'} onChange={e => setNewAssetData({...newAssetData, status: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Maintenance">Maintenance</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Assigned Employee</label>
                          <input type="text" value={newAssetData.assigned_employee || ''} onChange={e => setNewAssetData({...newAssetData, assigned_employee: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-secondary mb-2">Notes</label>
                          <textarea rows={3} value={newAssetData.notes || ''} onChange={e => setNewAssetData({...newAssetData, notes: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                      </>
                    )}

                    {newAssetCategory === 'Land' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Owner Name</label>
                          <input required type="text" value={newAssetData.owner_name || ''} onChange={e => setNewAssetData({...newAssetData, owner_name: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Aadharam Number</label>
                          <input type="text" value={newAssetData.aadharam_number || ''} onChange={e => setNewAssetData({...newAssetData, aadharam_number: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-secondary mb-2">Building/Land Tax Info</label>
                          <input type="text" value={newAssetData.tax_info || ''} onChange={e => setNewAssetData({...newAssetData, tax_info: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-secondary mb-2">Location Details</label>
                          <textarea rows={3} value={newAssetData.location || ''} onChange={e => setNewAssetData({...newAssetData, location: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                      </>
                    )}

                    {newAssetCategory === 'Trademark' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Mark Name</label>
                          <input required type="text" value={newAssetData.mark_name || ''} onChange={e => setNewAssetData({...newAssetData, mark_name: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Registration No</label>
                          <input type="text" value={newAssetData.reg_no || ''} onChange={e => setNewAssetData({...newAssetData, reg_no: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Product Type</label>
                          <input type="text" value={newAssetData.product_type || ''} onChange={e => setNewAssetData({...newAssetData, product_type: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary mb-2">Dates</label>
                          <input type="text" value={newAssetData.dates || ''} onChange={e => setNewAssetData({...newAssetData, dates: e.target.value})} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Image Upload */}
                  <div className="pt-4 border-t border-border">
                    <label className="block text-sm font-medium text-secondary mb-2">Initial Photos</label>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg hover:bg-white/5 transition-colors cursor-pointer text-sm">
                        <Upload className="w-4 h-4" />
                        <span>Select Images</span>
                        <input 
                          type="file" 
                          multiple 
                          accept="image/*" 
                          className="hidden" 
                          onChange={(e) => {
                            if (e.target.files) {
                              setNewAssetImages(Array.from(e.target.files));
                            }
                          }}
                        />
                      </label>
                      {newAssetImages.length > 0 && (
                        <span className="text-sm text-secondary">{newAssetImages.length} file(s) selected</span>
                      )}
                    </div>
                  </div>
                </form>
              </div>
              
              <div className="p-6 border-t border-border bg-surface flex justify-end gap-3">
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-transparent border border-border rounded-lg hover:bg-white/5 transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  form="addAssetForm"
                  disabled={isSavingAsset}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingAsset ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                  ) : (
                    'Save Asset'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View Asset Modal */}
      <AnimatePresence>
        {isViewModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsViewModalOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[85vh] overflow-hidden"
            >
              <div className="flex justify-between items-center p-5 border-b border-border shrink-0">
                <h3 className="text-xl font-bold">Asset Details</h3>
                <button 
                  onClick={() => setIsViewModalOpen(false)}
                  className="p-2 text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-5 overflow-y-auto">
                {viewAssetLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 text-secondary">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
                    <p>Loading asset details...</p>
                  </div>
                ) : viewAssetError ? (
                  <div className="flex flex-col items-center justify-center py-12 text-red-400 bg-red-500/10 rounded-lg">
                    <AlertTriangle className="w-8 h-8 mb-4" />
                    <p>{viewAssetError}</p>
                  </div>
                ) : viewAssetData ? (
                  <div className="space-y-4">
                    {/* Image Section */}
                    <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between mb-3 border-b border-border/50 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-blue-500/10 rounded-lg">
                            <Upload className="w-4 h-4 text-blue-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Asset Image</h4>
                        </div>
                        <div className="flex items-center gap-2">
                          <input 
                            type="file" 
                            id="asset-image-upload" 
                            className="hidden" 
                            accept="image/*"
                            multiple
                            onChange={handleImageUpload}
                            disabled={isUploadingImage}
                          />
                          <label 
                            htmlFor="asset-image-upload"
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                              isUploadingImage 
                                ? 'bg-blue-500/20 text-blue-400 cursor-not-allowed' 
                                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20'
                            }`}
                          >
                            {isUploadingImage ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                Upload Images
                              </>
                            )}
                          </label>
                        </div>
                      </div>
                      
                      <div className="relative group">
                        {viewAssetData.image_urls && viewAssetData.image_urls.length > 0 ? (
                          <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                            {viewAssetData.image_urls.map((url: string, index: number) => (
                              <div key={index} className="relative flex-shrink-0 w-64 h-48 snap-center">
                                <img 
                                  src={url} 
                                  alt={`Asset ${index + 1}`} 
                                  crossOrigin="anonymous"
                                  className="w-full h-full object-contain bg-black rounded-lg border border-border/50 cursor-pointer hover:opacity-90 transition-opacity"
                                  referrerPolicy="no-referrer"
                                  onClick={() => setLightboxImage(url)}
                                />
                                <button
                                  onClick={() => handleDeleteImage(url)}
                                  disabled={isUploadingImage}
                                  className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-600 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Delete image"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="w-full h-[150px] bg-surface-hover rounded-lg border-2 border-dashed border-border/50 flex flex-col items-center justify-center text-secondary">
                            <Upload className="w-8 h-8 mb-2 opacity-20" />
                            <p className="text-xs">No images uploaded yet</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {viewAssetData.is_land_record ? (
                    <div className="space-y-3">
                      {/* Section 1: Ownership Details */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-blue-500/10 rounded-lg">
                            <User className="w-4 h-4 text-blue-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Ownership Details</h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset ID</span>
                            <span className="text-white font-bold text-[13px]">{String(viewAssetData.asset_id).startsWith('AST-') ? viewAssetData.asset_id : `AST-${viewAssetData.asset_id}`}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Category</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.category}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Owner Name</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.owner_name || viewAssetData.original_land_data?.ownership || viewAssetData.original_land_data?.['Owner Name'] || viewAssetData.original_land_data?.['Ownership'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Aadharam Number</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.aadharam_number || viewAssetData.original_land_data?.['Aadharam Number'] || '-'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Section 2: Property Location */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-emerald-500/10 rounded-lg">
                            <MapPin className="w-4 h-4 text-emerald-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Property Location</h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">State</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.state || viewAssetData.original_land_data?.['State'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">District</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.district || viewAssetData.original_land_data?.['District'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Taluk</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.taluk || viewAssetData.original_land_data?.['Taluk'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Village</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.village || viewAssetData.original_land_data?.['Village'] || '-'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Section 3: Tax & Registration */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-purple-500/10 rounded-lg">
                            <Receipt className="w-4 h-4 text-purple-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Tax & Registration</h4>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Building Tax Sub-card */}
                          <div className="bg-surface rounded-lg p-3 border border-border/30">
                            <h5 className="text-[13px] font-medium text-purple-400 mb-3 flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5" /> Building Tax Details
                            </h5>
                            <div className="grid grid-cols-3 gap-x-3 gap-y-3">
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Building Tax</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.building_tax || viewAssetData.original_land_data?.['Building Tax'] || '-'}</span>
                              </div>
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Expiry Date</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.building_tax_expiry || viewAssetData.original_land_data?.building_expiry_date || viewAssetData.original_land_data?.['Building Expiry Date'] || '-'}</span>
                              </div>
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Reg Date</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.building_reg_date || viewAssetData.original_land_data?.['Building Reg Date'] || '-'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Land Tax Sub-card */}
                          <div className="bg-surface rounded-lg p-3 border border-border/30">
                            <h5 className="text-[13px] font-medium text-emerald-400 mb-3 flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5" /> Land Tax Details
                            </h5>
                            <div className="grid grid-cols-3 gap-x-3 gap-y-3">
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Land Tax</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.land_tax || viewAssetData.original_land_data?.['Land Tax'] || '-'}</span>
                              </div>
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Expiry Date</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.land_tax_expiry || viewAssetData.original_land_data?.land_expiry_date || viewAssetData.original_land_data?.['Land Expiry Date'] || '-'}</span>
                              </div>
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Reg Date</span>
                                <span className="text-white font-bold text-[13px]">{viewAssetData.original_land_data?.land_reg_date || viewAssetData.original_land_data?.registration_date || viewAssetData.original_land_data?.['Registration Date'] || '-'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : viewAssetData.is_trademark_record ? (
                    <div className="space-y-3">
                      {/* Trademark Overview */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-blue-500/10 rounded-lg">
                            <FileText className="w-4 h-4 text-blue-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Trademark Overview</h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset ID</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.asset_id}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Mark Name</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.asset_name}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Registration No</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_trademark_data?.reg_no || viewAssetData.original_trademark_data?.registration_no || viewAssetData.original_trademark_data?.['Registration No'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Status</span>
                            <span className="text-white font-bold text-[13px]">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] ${
                                viewAssetData.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 
                                viewAssetData.status === 'Expired' ? 'bg-red-500/10 text-red-400' : 
                                viewAssetData.status === 'Expiring Soon' ? 'bg-orange-500/10 text-orange-400' : 
                                'bg-gray-500/10 text-gray-400'
                              }`}>
                                {viewAssetData.status || 'Pending'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Registration Details */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-purple-500/10 rounded-lg">
                            <Settings className="w-4 h-4 text-purple-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Registration Details</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Product Type</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_trademark_data?.product_type || viewAssetData.original_trademark_data?.['Product Type'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Renewal Date</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_trademark_data?.renewal_date || viewAssetData.original_trademark_data?.['Renewal Date'] || '-'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : viewAssetData.is_vehicle_record ? (
                    <div className="space-y-3">
                      {/* Section 1: Vehicle Overview */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-blue-500/10 rounded-lg">
                            <Monitor className="w-4 h-4 text-blue-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Vehicle Overview</h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset ID</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.asset_id}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset Name</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.asset_name || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Vehicle Number</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.original_vehicle_data?.vehicle_number || viewAssetData.original_vehicle_data?.['Vehicle Number'] || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Status</span>
                            <span className="text-white font-bold text-[13px]">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] ${
                                viewAssetData.status === 'Available' ? 'bg-emerald-500/10 text-emerald-400' : 
                                viewAssetData.status === 'Assigned' ? 'bg-blue-500/10 text-blue-400' : 
                                'bg-gray-500/10 text-gray-400'
                              }`}>
                                {viewAssetData.status || 'Unknown'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Section 2: Assignment & Location */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-emerald-500/10 rounded-lg">
                            <User className="w-4 h-4 text-emerald-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Assignment & Location</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Assigned Employee</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.assigned_employee || 'Unassigned'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Location</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.location || '-'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Section 3: Vehicle Usage/Description */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-purple-500/10 rounded-lg">
                            <FileText className="w-4 h-4 text-purple-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Vehicle Usage/Description</h4>
                        </div>
                        <div className="flex flex-col space-y-0.5">
                          <span className="text-white text-[13px] leading-relaxed">
                            {viewAssetData.original_vehicle_data?.notes || viewAssetData.original_vehicle_data?.['Notes'] || 'No additional notes provided.'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Section 1: Device Overview */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-blue-500/10 rounded-lg">
                            <Monitor className="w-4 h-4 text-blue-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Device Overview</h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset ID</span>
                            <span className="text-white font-bold text-[13px]">{String(viewAssetData.asset_id).startsWith('AST-') ? viewAssetData.asset_id : `AST-${String(viewAssetData.asset_id).padStart(4, '0')}`}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Asset Name</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.asset_name || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Category</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.category || '-'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Status</span>
                            <span className="text-white font-bold text-[13px]">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] ${
                                viewAssetData.status === 'Available' || viewAssetData.status === 'Owned' ? 'bg-emerald-500/10 text-emerald-400' : 
                                viewAssetData.status === 'Assigned' ? 'bg-blue-500/10 text-blue-400' : 
                                'bg-gray-500/10 text-gray-400'
                              }`}>
                                {viewAssetData.status || 'Unknown'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Section 2: Technical Specifications */}
                      {(!(viewAssetData.asset_id >= 50 && viewAssetData.asset_id <= 58) || viewAssetData['NUMBER'] || viewAssetData.number) && (
                        <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                          <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                            <div className="p-1.5 bg-purple-500/10 rounded-lg">
                              <Settings className="w-4 h-4 text-purple-400" />
                            </div>
                            <h4 className="text-base font-semibold text-white">Technical Specifications</h4>
                          </div>
                          <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                            <div className="flex flex-col space-y-0.5">
                              <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Mobile Number</span>
                              <span className="text-white font-bold text-[13px]">{viewAssetData['NUMBER'] || viewAssetData.number || '-'}</span>
                            </div>
                            {!(viewAssetData.asset_id >= 50 && viewAssetData.asset_id <= 58) && (
                              <>
                                <div className="flex flex-col space-y-0.5">
                                  <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Serial Number</span>
                                  <span className="text-white font-bold text-[13px]">{viewAssetData['SERIAL NUMBER'] || viewAssetData.serial_number || '-'}</span>
                                </div>
                                <div className="flex flex-col space-y-0.5">
                                  <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">IMEI Number</span>
                                  <span className="text-white font-bold text-[13px] break-all">
                                    {(() => {
                                      const numId = getNumericAssetId(viewAssetData.asset_id);
                                      const actualImei = viewAssetData.imei || viewAssetData.imei_number;
                                      const is1To41 = numId >= 1 && numId <= 41;
                                      
                                      if (is1To41 && !actualImei && viewAssetData.notes && /\d/.test(viewAssetData.notes)) {
                                        return viewAssetData.notes;
                                      }
                                      return actualImei || '-';
                                    })()}
                                  </span>
                                </div>
                                <div className="flex flex-col space-y-0.5">
                                  <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Billing Printer</span>
                                  <span className="text-white font-bold text-[13px]">{viewAssetData['BILLING PRINTER'] || viewAssetData.billing_printer || '-'}</span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Section 3: Assignment & Location */}
                      <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                        <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                          <div className="p-1.5 bg-emerald-500/10 rounded-lg">
                            <User className="w-4 h-4 text-emerald-400" />
                          </div>
                          <h4 className="text-base font-semibold text-white">Assignment & Location</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Assigned Employee</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.assigned_employee || 'Unassigned'}</span>
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[11px] uppercase text-[#999] tracking-wider font-semibold">Location</span>
                            <span className="text-white font-bold text-[13px]">{viewAssetData.location || '-'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Section 4: Notes */}
                      {(() => {
                        const numId = getNumericAssetId(viewAssetData.asset_id);
                        const actualImei = viewAssetData.imei || viewAssetData.imei_number;
                        const is1To41 = numId >= 1 && numId <= 41;
                        const usedNotesForImei = is1To41 && !actualImei && viewAssetData.notes && /\d/.test(viewAssetData.notes);
                        
                        if (usedNotesForImei) return null;
                        
                        return (viewAssetData.notes || (viewAssetData.asset_id >= 50 && viewAssetData.asset_id <= 58)) ? (
                          <div className="bg-[#1e1e1e] rounded-xl p-4 border border-border/50 shadow-sm">
                            <div className="flex items-center gap-2 mb-3 border-b border-border/50 pb-2">
                              <div className="p-1.5 bg-amber-500/10 rounded-lg">
                                <FileText className="w-4 h-4 text-amber-400" />
                              </div>
                              <h4 className="text-base font-semibold text-white">Notes</h4>
                            </div>
                            <div className="flex flex-col space-y-0.5">
                              <span className="text-white text-[13px] leading-relaxed">{viewAssetData.notes || '-'}</span>
                            </div>
                          </div>
                        ) : null;
                      })()}
                    </div>
                    )}
                  </div>
                ) : null}
              </div>
              
              <div className="p-5 border-t border-border flex justify-end shrink-0">
                <button 
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 bg-surface border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox Overlay */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
            onClick={() => setLightboxImage(null)}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxImage(null);
              }}
              className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Clear View"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
