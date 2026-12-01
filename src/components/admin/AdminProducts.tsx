import React, { useState, useEffect, useMemo } from "react";
import {
  Package,
  Plus,
  Minus,
  Search,
  Filter,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  RefreshCw,
  Boxes,
  ArrowUpDown,
  X,
  Save,
  Check,
  Tag,
  ExternalLink,
  Layers,
  History,
  Upload,
  Trash2,
} from "lucide-react";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  updateProductStock,
  getInventoryHistory,
  subscribeToProductsRealtime,
} from "../../lib/productService";
import type { DbProduct, InventoryHistoryItem } from "../../types";
import {
  getBrandModels,
  getTyreModelCategory,
  TYRE_BRAND_TAXONOMY,
  TYRE_BRANDS,
  TYRE_CATEGORIES,
  normalizeTyreBrand,
  normalizeTyreCategory,
} from "../../data/tyreCatalogueTaxonomy";
import { getTyreModelImage } from "../../lib/assetHelper";
import { supabase } from "../../lib/supabase";

const normalizeCatalogueLabel = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

export function AdminProducts() {
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [rangeFilter, setRangeFilter] = useState<string>("All");
  const [positionFilter, setPositionFilter] = useState<string>("All");
  const [stockStatusFilter, setStockStatusFilter] = useState<string>("All");

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DbProduct | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);

  // Dedicated Change Quantity Modal state
  const [isQuantityModalOpen, setIsQuantityModalOpen] = useState(false);
  const [productForQuantity, setProductForQuantity] = useState<DbProduct | null>(null);
  const [modalQuantityVal, setModalQuantityVal] = useState<string>("0");
  const [modalStockVerified, setModalStockVerified] = useState<boolean>(true);
  const [modalQuantityNotes, setModalQuantityNotes] = useState<string>("");
  const [savingQuantity, setSavingQuantity] = useState<boolean>(false);

  // Form Fields
  const [formData, setFormData] = useState({
    name: "",
    brand: "Vredestein",
    range: "ST",
    category: "",
    subcategory: "",
    product_type: "tyre",
    position: "",
    width: "",
    profile: "",
    rim: "",
    tyre_type: "",
    price: "",
    stock_quantity: "",
    stock_verified: false,
    description: "",
    image_url: "",
    active: true,
  });
  const automaticImagePreview = useMemo(
    () => getTyreModelImage(formData.brand, formData.name),
    [formData.brand, formData.name]
  );
  const displayedImagePreview = imagePreview || automaticImagePreview || null;

  // Inline Quick Stock Edit state
  const [quickStockId, setQuickStockId] = useState<string | null>(null);
  const [quickStockVal, setQuickStockVal] = useState<string>("");
  const [quickStockVerified, setQuickStockVerified] = useState<boolean>(true);

  // Audit History drawer
  const [historyDrawerProductId, setHistoryDrawerProductId] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<InventoryHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load products from Supabase
  const loadProducts = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await getAdminProducts();
      setProducts(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load products from Supabase.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    const unsubscribe = subscribeToProductsRealtime(() => {
      getAdminProducts()
        .then(setProducts)
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : "Failed to refresh products from Supabase.";
          setErrorMessage(msg);
        });
    });

    return unsubscribe;
  }, []);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3500);
  };

  const handleProductImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage("Image file exceeds 8MB. Please choose a smaller file.");
      return;
    }

    setImageProcessing(true);
    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setImageProcessing(false);
        setErrorMessage("Could not read the selected image.");
        return;
      }

      const image = new window.Image();
      image.onload = () => {
        const maxDimension = 800;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          setImageProcessing(false);
          setErrorMessage("Image processing is unavailable in this browser.");
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressedImage = canvas.toDataURL("image/jpeg", 0.84);
        setImagePreview(compressedImage);
        setFormData((current) => ({ ...current, image_url: compressedImage }));
        setImageProcessing(false);
      };
      image.onerror = () => {
        setImageProcessing(false);
        setErrorMessage("Could not process the selected image.");
      };
      image.src = reader.result;
    };
    reader.onerror = () => {
      setImageProcessing(false);
      setErrorMessage("Could not read the selected image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleArchiveProduct = async (product: DbProduct) => {
    if (!window.confirm(`Archive "${product.name}"? It will be unpublished but retained for order and inventory history.`)) {
      return;
    }

    try {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        console.info("[ProductArchive] Authentication context", {
          sessionExists: Boolean(session),
          accessTokenPresent: Boolean(session?.access_token),
          userId: session?.user.id ?? null,
        });
        if (sessionError) {
          console.error("[ProductArchive] Failed to read authentication session", {
            code: sessionError.code,
            message: sessionError.message,
          });
        }
      } catch (sessionError: unknown) {
        console.error("[ProductArchive] Failed to read authentication session", {
          sessionExists: false,
          accessTokenPresent: false,
          userId: null,
          message: sessionError instanceof Error ? sessionError.message : String(sessionError),
        });
      }

      const archived = await updateProduct(product.id, { active: false });
      setProducts((current) => current.map((item) => (item.id === archived.id ? archived : item)));
      showSuccess(`"${product.name}" was unpublished and retained in product history.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to archive product.";
      setErrorMessage(msg);
    }
  };

  // Open modal for Create
  const handleOpenCreate = (preset?: { brand: string; category: string; model: string }) => {
    setEditingProduct(null);
    setImagePreview(null);
    setFormData({
      name: preset?.model || "",
      brand: preset?.brand || "Vredestein",
      range: preset
        ? preset.brand === "Vredestein" && preset.model.toLowerCase().includes("ns")
          ? "NS"
          : preset.brand === "Vredestein"
            ? "ST"
            : ""
        : "ST",
      category: preset?.category || "",
      subcategory: "",
      product_type: "tyre",
      position: "",
      width: "",
      profile: "",
      rim: "",
      tyre_type: "",
      price: "",
      stock_quantity: "",
      stock_verified: false,
      description: "",
      image_url: "",
      active: true,
    });
    setIsModalOpen(true);
    setErrorMessage(null);
  };

  // Open modal for Edit
  const handleOpenEdit = (p: DbProduct) => {
    setEditingProduct(p);
    setImagePreview(p.image_url || null);
    setFormData({
      name: p.name,
      brand: normalizeTyreBrand(p.brand) || "Vredestein",
      range: p.range || "ST",
      category:
        getTyreModelCategory(p.brand || "Vredestein", p.name) ||
        normalizeTyreCategory(p.category && p.category !== "Tyres" ? p.category : null) ||
        "",
      subcategory: p.subcategory || "",
      product_type: p.product_type || "tyre",
      position: p.position || "",
      width: p.width ? String(p.width) : "",
      profile: p.profile ? String(p.profile) : "",
      rim: p.rim ? String(p.rim) : "",
      tyre_type: p.tyre_type || "",
      price: String(p.price),
      stock_quantity: p.stock_quantity !== null && p.stock_quantity !== undefined ? String(p.stock_quantity) : "",
      stock_verified: Boolean(p.stock_verified),
      description: p.description || "",
      image_url: p.image_url || "",
      active: p.active !== false,
    });
    setIsModalOpen(true);
    setErrorMessage(null);
  };

  // Save Modal Form (Insert or Update)
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMessage("Product name is required.");
      return;
    }
    if (!formData.brand.trim()) {
      setErrorMessage("Product brand is required.");
      return;
    }
    if (!formData.category.trim()) {
      setErrorMessage("Product category is required.");
      return;
    }
    if (
      formData.price.trim() === "" ||
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      setErrorMessage("Please enter a valid selling price.");
      return;
    }
    if (formData.image_url.trim()) {
      try {
        new URL(formData.image_url.trim());
      } catch {
        setErrorMessage("Product image URL must be a valid URL.");
        return;
      }
    }

    const stockText = formData.stock_quantity.trim();
    const dimensionValues = [formData.width, formData.profile, formData.rim]
      .filter((value) => value.trim() !== "");
    if (dimensionValues.some((value) => !/^\d+$/.test(value) || Number(value) <= 0)) {
      setErrorMessage("Width, profile, and rim must be positive whole numbers.");
      return;
    }
    if (stockText && (!/^\d+$/.test(stockText) || Number(stockText) < 0)) {
      setErrorMessage("Stock quantity must be a non-negative whole number.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const stockVal = stockText === "" ? null : Number(stockText);
      const payload = {
        name: formData.name,
        brand: formData.brand,
        range: formData.brand.trim().toLowerCase() === "vredestein" ? formData.range || null : null,
        category: formData.category.trim() || "Tyres",
        subcategory: formData.subcategory.trim() || null,
        product_type: formData.product_type,
        position: formData.position || null,
        width: formData.width ? Number(formData.width) : null,
        profile: formData.profile ? Number(formData.profile) : null,
        rim: formData.rim ? Number(formData.rim) : null,
        tyre_type: formData.tyre_type,
        price: parseFloat(formData.price),
        stock_quantity: stockVal,
        stock_verified: formData.stock_verified,
        description: formData.description,
        image_url: formData.image_url.trim() || null,
        active: formData.active,
      };

      if (editingProduct) {
        // UPDATE
        const updated = await updateProduct(editingProduct.id, payload, editingProduct.stock_quantity);
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showSuccess(`Product "${updated.name}" updated successfully.`);
      } else {
        // INSERT
        const created = await createProduct(payload);
        setProducts((prev) => [...prev, created]);
        showSuccess(`New product "${created.name}" created in Supabase.`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save product to Supabase.";
      setErrorMessage(msg);
    } finally {
      setSaving(false);
    }
  };

  // Quick Stock Edit save
  const handleSaveQuickStock = async (product: DbProduct) => {
    setSaving(true);
    setErrorMessage(null);
    try {
      const parsedStock = quickStockVal.trim() === "" ? null : parseInt(quickStockVal, 10);
      if (parsedStock !== null && (isNaN(parsedStock) || parsedStock < 0)) {
        throw new Error("Stock quantity must be a non-negative number.");
      }

      const updated = await updateProduct(
        product.id,
        {
          stock_quantity: parsedStock,
          stock_verified: quickStockVerified,
        },
        product.stock_quantity
      );

      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setQuickStockId(null);
      showSuccess(`Stock for "${product.name}" updated to ${updated.stock_quantity ?? "null"} (${quickStockVerified ? "Verified" : "Unverified"}).`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update stock in Supabase.";
      setErrorMessage(msg);
    } finally {
      setSaving(false);
    }
  };

  // Open Dedicated Change Quantity Modal
  const handleOpenQuantityModal = (product: DbProduct) => {
    setProductForQuantity(product);
    setModalQuantityVal(
      product.stock_quantity !== null && product.stock_quantity !== undefined
        ? String(product.stock_quantity)
        : "0"
    );
    setModalStockVerified(Boolean(product.stock_verified || (product.stock_quantity !== null && product.stock_quantity !== undefined)));
    setModalQuantityNotes("");
    setIsQuantityModalOpen(true);
    setErrorMessage(null);
  };

  // Save Dedicated Change Quantity Modal
  const handleSaveQuantityModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForQuantity) return;
    setSavingQuantity(true);
    setErrorMessage(null);
    try {
      const parsed = modalQuantityVal.trim() === "" ? null : parseInt(modalQuantityVal, 10);
      if (parsed !== null && (isNaN(parsed) || parsed < 0)) {
        throw new Error("Quantity must be a valid non-negative number.");
      }

      const updated = await updateProductStock(
        productForQuantity.id,
        parsed,
        modalStockVerified,
        modalQuantityNotes.trim() || undefined
      );

      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setIsQuantityModalOpen(false);
      showSuccess(
        `Quantity for "${productForQuantity.name}" updated to ${updated.stock_quantity ?? "null"} units (${modalStockVerified ? "Verified" : "Unverified"}).`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update quantity in database.";
      setErrorMessage(msg);
    } finally {
      setSavingQuantity(false);
    }
  };

  // Quick Inline Quantity Stepper (+1 / -1)
  const handleQuickStepQuantity = async (product: DbProduct, delta: number) => {
    const current = product.stock_quantity ?? 0;
    const next = Math.max(0, current + delta);
    try {
      const updated = await updateProductStock(
        product.id,
        next,
        true,
        `Quick adjustment: ${delta > 0 ? `+${delta}` : delta} unit(s)`
      );
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showSuccess(`Quantity for "${product.name}" set to ${next}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to adjust quantity.";
      setErrorMessage(msg);
    }
  };

  // Toggle active/inactive directly
  const handleToggleActive = async (p: DbProduct) => {
    try {
      const updated = await updateProduct(p.id, { active: !p.active });
      setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showSuccess(`Product "${p.name}" marked ${updated.active ? "Active" : "Inactive"}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update product status.";
      setErrorMessage(msg);
    }
  };

  // Open History Drawer
  const handleViewHistory = async (productId: string) => {
    setHistoryDrawerProductId(productId);
    setLoadingHistory(true);
    try {
      const history = await getInventoryHistory(productId);
      setHistoryItems(history);
    } catch (err) {
      console.warn("Could not load history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Search
      const searchMatch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.brand && p.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.width && String(p.width).includes(searchQuery)) ||
        (p.range && p.range.toLowerCase().includes(searchQuery.toLowerCase()));

      // Range
      const rangeMatch = rangeFilter === "All" || p.range === rangeFilter;

      // Position
      const posMatch = positionFilter === "All" || p.position === positionFilter;

      // Stock status
      let stockMatch = true;
      if (stockStatusFilter === "in_stock") {
        stockMatch = Boolean(p.stock_verified && p.stock_quantity !== null && p.stock_quantity > 0);
      } else if (stockStatusFilter === "out_of_stock") {
        stockMatch = Boolean(p.stock_verified && p.stock_quantity === 0);
      } else if (stockStatusFilter === "unverified") {
        stockMatch = !p.stock_verified;
      }

      return searchMatch && rangeMatch && posMatch && stockMatch;
    });
  }, [products, searchQuery, rangeFilter, positionFilter, stockStatusFilter]);

  // Compute summary stats
  const totalVerifiedStock = products.reduce((acc, p) => (p.stock_verified ? acc + (p.stock_quantity || 0) : acc), 0);
  const unverifiedCount = products.filter((p) => !p.stock_verified).length;
  const outOfStockCount = products.filter((p) => p.stock_verified && p.stock_quantity === 0).length;
  const missingCatalogueModels = useMemo(() => {
    const listedModels = new Set<string>();

    products.forEach((product) => {
      const brand = normalizeTyreBrand(product.brand);
      if (!brand) return;

      const productName = normalizeCatalogueLabel(product.name);
      const matchingModel = getBrandModels(brand)
        .filter((model) => productName.includes(normalizeCatalogueLabel(model)))
        .sort(
          (left, right) =>
            normalizeCatalogueLabel(right).length - normalizeCatalogueLabel(left).length
        )[0];

      if (matchingModel) {
        listedModels.add(`${brand}|${normalizeCatalogueLabel(matchingModel)}`);
      }
    });

    return Object.entries(TYRE_BRAND_TAXONOMY).flatMap(([brand, groups]) =>
      groups.flatMap((group) =>
        group.models
          .filter(
            (model) =>
              !listedModels.has(`${brand}|${normalizeCatalogueLabel(model)}`)
          )
          .map((model) => ({ brand, category: group.category, model }))
      )
    );
  }, [products]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-neutral-800">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
            <Package size={13} /> Supabase Realtime Connected
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl uppercase tracking-tight text-white">
            Product &amp; Inventory Management
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-400">
            Source of truth for the R&amp;C customer catalogue and Selby warehouse tyre stock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadProducts}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-neutral-300 hover:text-white hover:border-neutral-700 transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-primary" : ""} />
            Sync
          </button>
          <button
            onClick={() => handleOpenCreate()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-primary-hover shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* Status Toasts */}
      {successMessage && (
        <div className="rounded-lg bg-emerald-950/80 border border-emerald-500/50 p-4 text-sm text-emerald-200 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-lg bg-red-950/90 border border-red-500/60 p-4 text-sm text-red-200 shadow-xl space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-red-100">Operation Error</span>
                <div className="whitespace-pre-wrap font-mono text-xs text-red-200/90 leading-relaxed bg-black/40 p-3 rounded border border-red-900/50">
                  {errorMessage}
                </div>
              </div>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-white shrink-0 p-1 rounded hover:bg-red-900/50 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs font-semibold uppercase">
            <span>Catalogue Total</span>
            <Package size={16} className="text-primary" />
          </div>
          <p className="mt-2 font-display text-2xl font-black text-white">{products.length}</p>
          <span className="text-[11px] text-neutral-400">Products in Supabase</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs font-semibold uppercase">
            <span>Confirmed Stock</span>
            <Boxes size={16} className="text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-black text-emerald-400">{totalVerifiedStock}</p>
          <span className="text-[11px] text-neutral-400">Total units verified</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs font-semibold uppercase">
            <span>Unverified Stock</span>
            <HelpCircle size={16} className="text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-black text-amber-400">{unverifiedCount}</p>
          <span className="text-[11px] text-neutral-400">Awaiting stock audit</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs font-semibold uppercase">
            <span>Out of Stock</span>
            <XCircle size={16} className="text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-black text-red-400">{outOfStockCount}</p>
          <span className="text-[11px] text-neutral-400">Zero stock verified</span>
        </div>
      </div>

      <details className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/90">
        <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-white marker:text-primary">
          Catalogue models without an inventory record
          <span className="ml-2 text-xs font-semibold text-amber-300">
            {missingCatalogueModels.length} models
          </span>
        </summary>
        <div className="border-t border-neutral-800 p-4">
          <p className="mb-4 text-xs leading-relaxed text-neutral-400">
            These are catalogue references only, not products or stock. Select a model to prepare an
            inventory record, then enter its verified fitment, price, stock and availability before saving.
          </p>
          {missingCatalogueModels.length === 0 ? (
            <p className="text-sm text-emerald-300">Every taxonomy model has at least one product record.</p>
          ) : (
            <div className="grid max-h-[28rem] gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
              {missingCatalogueModels.map((item) => {
                const image = getTyreModelImage(item.brand, item.model);
                return (
                  <div
                    key={`${item.brand}-${item.category}-${item.model}`}
                    className="flex min-w-0 items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-950/70 p-2.5"
                  >
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        className="size-12 shrink-0 rounded-md bg-neutral-900 object-contain p-1"
                      />
                    ) : (
                      <div className="size-12 shrink-0 rounded-md bg-neutral-900" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">{item.model}</p>
                      <p className="truncate text-[10px] text-neutral-400">{item.brand} · {item.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenCreate(item)}
                      className="shrink-0 rounded-md border border-primary/40 px-2 py-1.5 text-[10px] font-bold text-primary hover:bg-primary/10"
                    >
                      Set up
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </details>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm p-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Search by name, brand, range, or size (e.g. 190, ST)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-neutral-800 bg-neutral-950/80 pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none focus:border-primary transition-colors"
          />
        </div>

        {/* Range filter */}
        <select
          value={rangeFilter}
          onChange={(e) => setRangeFilter(e.target.value)}
          aria-label="Filter by Range"
          className="rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 py-2 text-xs font-semibold text-neutral-300 outline-none focus:border-primary"
        >
          <option value="All">All Ranges</option>
          <option value="ST">ST (Sport Touring)</option>
          <option value="NS">NS (Super Sport)</option>
        </select>

        {/* Position filter */}
        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          aria-label="Filter by Position"
          className="rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 py-2 text-xs font-semibold text-neutral-300 outline-none focus:border-primary"
        >
          <option value="All">All Positions</option>
          <option value="Front">Front</option>
          <option value="Rear">Rear</option>
          <option value="Both">Both</option>
        </select>

        {/* Stock status filter */}
        <select
          value={stockStatusFilter}
          onChange={(e) => setStockStatusFilter(e.target.value)}
          aria-label="Filter by Stock Status"
          className="rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 py-2 text-xs font-semibold text-neutral-300 outline-none focus:border-primary"
        >
          <option value="All">All Stock Statuses</option>
          <option value="in_stock">In Stock (&gt;0)</option>
          <option value="out_of_stock">Out of Stock (=0)</option>
          <option value="unverified">Stock Not Verified</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/90 backdrop-blur-sm shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-800 bg-neutral-950/90 text-neutral-400 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Product Details</th>
                <th className="py-3.5 px-4">Type / Range</th>
                <th className="py-3.5 px-4">Size Specs</th>
                <th className="py-3.5 px-4">Selling Price</th>
                <th className="py-3.5 px-4">Authoritative Stock</th>
                <th className="py-3.5 px-4">Availability</th>
                <th className="py-3.5 px-4">Storefront Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800 text-neutral-300">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-neutral-500">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-primary" />
                    Loading tyre catalogue from Supabase...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">
                    No products matched your search or filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isQuickEditing = quickStockId === p.id;
                  const productImage = p.image_url || getTyreModelImage(p.brand, p.name);
                  const sizeType =
                    p.brand?.toLowerCase() === "vredestein"
                      ? "ZR "
                      : p.tyre_type && !["ST", "NS"].includes(p.tyre_type.toUpperCase())
                      ? `${p.tyre_type} `
                      : "";
                  const sizeLabel =
                    p.width && p.profile && p.rim
                      ? `${p.width}/${p.profile} ${sizeType}${p.rim}`
                      : "N/A";

                  // Authoritative stock rendering according to prompt rules
                  let stockStatusBadge;
                  if (
                    !p.stock_verified ||
                    p.stock_quantity === null ||
                    p.stock_quantity === undefined
                  ) {
                    stockStatusBadge = (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                        <HelpCircle size={12} /> Stock Not Verified
                      </span>
                    );
                  } else if (p.stock_quantity !== null && p.stock_quantity > 0) {
                    stockStatusBadge = (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                        <CheckCircle2 size={12} /> In Stock ({p.stock_quantity})
                      </span>
                    );
                  } else {
                    stockStatusBadge = (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 text-[11px] font-bold text-red-400">
                        <XCircle size={12} /> Out of Stock
                      </span>
                    );
                  }

                  return (
                    <tr key={p.id} className="hover:bg-neutral-800/40 transition-colors">
                      {/* Name & Brand */}
                      <td className="py-3.5 px-4 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          {productImage && (
                            <img
                              src={productImage}
                              alt=""
                              className="size-10 shrink-0 rounded-md bg-neutral-950 object-contain p-1"
                            />
                          )}
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                              p.range === "NS" ? "bg-primary text-white" : "bg-neutral-700 text-white"
                            }`}
                          >
                            {p.range || "TYRE"}
                          </span>
                          <div>
                            <div className="font-bold text-white text-sm">{p.name}</div>
                            <div className="text-[11px] text-neutral-400 font-normal">
                              {p.brand} {p.position ? `· ${p.position} Tyre` : ""}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Type / Range */}
                      <td className="py-3.5 px-4 uppercase text-neutral-300">
                        <div>{p.product_type}</div>
                        <div className="text-[11px] text-neutral-500">{p.range ? `Centauro ${p.range}` : ""}</div>
                      </td>

                      {/* Size Specs */}
                      <td className="py-3.5 px-4 font-mono font-semibold text-white">
                        <div>{sizeLabel}</div>
                        <div className="text-[11px] text-neutral-500 font-sans font-normal">
                          {p.position || "Fitment"}
                        </div>
                      </td>

                      {/* Selling Price */}
                      <td className="py-3.5 px-4 font-mono font-bold text-sm text-primary">
                        R{Number(p.price).toLocaleString("en-ZA")}.00
                      </td>

                      {/* Authoritative Stock & Quick Edit */}
                      <td className="py-3.5 px-4">
                        {isQuickEditing ? (
                          <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-neutral-950 border border-primary/50 shadow-lg min-w-[140px]">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                value={quickStockVal}
                                onChange={(e) => setQuickStockVal(e.target.value)}
                                placeholder="Qty"
                                className="w-16 rounded bg-neutral-900 border border-neutral-700 px-2 py-1 text-xs text-white outline-none font-bold"
                              />
                              <label className="flex items-center gap-1 text-[10px] text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={quickStockVerified}
                                  onChange={(e) => setQuickStockVerified(e.target.checked)}
                                  className="accent-primary"
                                />
                                Verified
                              </label>
                            </div>
                            <div className="flex items-center gap-1 pt-1 border-t border-neutral-800">
                              <button
                                onClick={() => handleSaveQuickStock(p)}
                                disabled={saving}
                                className="flex-1 rounded bg-primary py-1 text-[10px] font-bold uppercase text-white hover:bg-primary-hover cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setQuickStockId(null)}
                                className="rounded bg-neutral-800 px-2 py-1 text-[10px] text-neutral-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleQuickStepQuantity(p, -1)}
                              disabled={p.stock_quantity === null || p.stock_quantity <= 0}
                              title="Decrease quantity by 1"
                              className="size-6 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-25 disabled:pointer-events-none text-neutral-300 hover:text-white grid place-items-center transition cursor-pointer text-xs font-bold"
                            >
                              <Minus size={11} />
                            </button>
                            <button
                              onClick={() => handleOpenQuantityModal(p)}
                              title="Click to change product quantity"
                              className="px-2 py-0.5 rounded hover:bg-neutral-800 font-mono text-sm font-bold text-white transition cursor-pointer border border-transparent hover:border-neutral-700"
                            >
                              {p.stock_quantity !== null && p.stock_quantity !== undefined ? p.stock_quantity : "—"}
                            </button>
                            <button
                              onClick={() => handleQuickStepQuantity(p, 1)}
                              title="Increase quantity by 1"
                              className="size-6 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white grid place-items-center transition cursor-pointer text-xs font-bold"
                            >
                              <Plus size={11} />
                            </button>
                            <button
                              onClick={() => handleOpenQuantityModal(p)}
                              className="text-neutral-500 hover:text-primary transition-colors p-1 cursor-pointer"
                              title="Change Product Quantity"
                            >
                              <Boxes size={14} />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Availability status badge */}
                      <td className="py-3.5 px-4">{stockStatusBadge}</td>

                      {/* Storefront Active / Inactive switch */}
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleActive(p)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
                            p.active
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                              : "bg-neutral-800 text-neutral-400 border border-neutral-700 hover:bg-neutral-700"
                          }`}
                        >
                          <span className={`size-1.5 rounded-full ${p.active ? "bg-emerald-400" : "bg-neutral-500"}`} />
                          {p.active ? "Active" : "Inactive"}
                        </button>
                      </td>

                      {/* Edit actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenQuantityModal(p)}
                            title="Change Quantity of this Product"
                            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1.5 text-xs font-bold text-amber-300 transition-colors cursor-pointer"
                          >
                            <Boxes size={13} />
                            <span>Change Qty</span>
                          </button>
                          <button
                            onClick={() => handleViewHistory(p.id)}
                            title="View Inventory History"
                            className="rounded-md border border-neutral-800 bg-neutral-900 p-2 text-neutral-400 hover:text-white hover:border-neutral-700 transition-colors cursor-pointer"
                          >
                            <History size={14} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(p)}
                            title="Edit Product"
                            className="inline-flex items-center gap-1 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-semibold text-neutral-200 hover:text-white hover:border-neutral-700 transition-colors cursor-pointer"
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          {p.active && (
                            <button
                              onClick={() => handleArchiveProduct(p)}
                              title="Unpublish and retain the product for history"
                              className="rounded-md border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={() => {
            if (!saving) setIsModalOpen(false);
          }}
        >
          <div
            className="admin-modal-panel relative w-full max-w-xl rounded-2xl border border-neutral-800 bg-neutral-900 p-4 sm:p-5 shadow-2xl animate-in fade-in duration-150"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div>
                <h2 className="font-display text-xl uppercase tracking-tight text-white">
                  {editingProduct ? "Edit Product" : "Add New Tyre Product"}
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Direct database update to Supabase <code className="font-mono text-primary">public.products</code>.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-500/50 bg-red-950/70 px-4 py-3 text-sm text-red-200"
              >
                <p className="font-bold">Product was not saved</p>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{errorMessage}</p>
              </div>
            )}

            <form noValidate onSubmit={handleSaveModal} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="e.g. Centauro ST Sport Touring"
                    list="admin-product-models"
                  />
                  <datalist id="admin-product-models">
                    {Array.from(new Set([
                      ...getBrandModels(formData.brand),
                      ...products
                        .filter((product) => product.brand?.toLowerCase() === formData.brand.trim().toLowerCase())
                        .map((product) => product.name),
                    ])).map((model) => <option key={model} value={model} />)}
                  </datalist>
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="Vredestein"
                    list="admin-product-brands"
                  />
                  <datalist id="admin-product-brands">
                    {Array.from(new Set([
                      ...TYRE_BRANDS,
                      ...products.map((product) => normalizeTyreBrand(product.brand)).filter((brand): brand is string => Boolean(brand)),
                    ]))
                      .sort()
                      .map((brand) => <option key={brand} value={brand} />)}
                  </datalist>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="e.g. Sport & Road"
                    list="admin-product-categories"
                  />
                  <datalist id="admin-product-categories">
                    {Array.from(new Set([
                      ...TYRE_CATEGORIES,
                      ...products
                        .map((product) => normalizeTyreCategory(product.category))
                        .filter((category): category is string => Boolean(category)),
                    ])).sort().map((category) => <option key={category} value={category} />)}
                  </datalist>
                </div>

                {formData.brand.trim().toLowerCase() === "vredestein" && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                      Vredestein Range
                    </label>
                    <select
                      value={formData.range}
                      onChange={(e) => setFormData({ ...formData, range: e.target.value })}
                      className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    >
                      <option value="ST">Centauro ST (Sport Touring)</option>
                      <option value="NS">Centauro NS (Super Sport)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Subcategory (optional)
                  </label>
                  <input
                    type="text"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="Optional classification"
                  />
                </div>

                {/* Product Type */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Product Type
                  </label>
                  <input
                    type="text"
                    value={formData.product_type}
                    onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="tyre"
                  />
                </div>

                {/* Position */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Position
                  </label>
                  <select
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                  >
                    <option value="">Not specified / not applicable</option>
                    <option value="Front">Front</option>
                    <option value="Rear">Rear</option>
                    <option value="Both">Both</option>
                  </select>
                </div>

                {/* Tyre Specifics: Width, Profile, Rim, Tyre Type */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Width (mm)
                  </label>
                  <input
                    type="number"
                    value={formData.width}
                    onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-mono"
                    placeholder="120"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Profile (%)
                  </label>
                  <input
                    type="number"
                    value={formData.profile}
                    onChange={(e) => setFormData({ ...formData, profile: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-mono"
                    placeholder="70"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Rim Diameter (inches)
                  </label>
                  <input
                    type="number"
                    value={formData.rim}
                    onChange={(e) => setFormData({ ...formData, rim: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-mono"
                    placeholder="17"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Tyre Type Code
                  </label>
                  <input
                    type="text"
                    value={formData.tyre_type}
                    onChange={(e) => setFormData({ ...formData, tyre_type: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary font-medium"
                    placeholder="ST or NS"
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Selling Price (ZAR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-primary font-mono font-bold outline-none focus:border-primary"
                    placeholder="1350"
                  />
                </div>

                {/* Stock Quantity */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white font-mono font-bold outline-none focus:border-primary"
                    placeholder="Leave empty for unverified"
                  />
                </div>

                {/* Stock Verified Checkbox */}
                <div className="flex items-center gap-3 pt-3">
                  <input
                    type="checkbox"
                    id="stock_verified_checkbox"
                    checked={formData.stock_verified}
                    onChange={(e) => setFormData({ ...formData, stock_verified: e.target.checked })}
                    className="size-4 rounded accent-primary cursor-pointer"
                  />
                  <label htmlFor="stock_verified_checkbox" className="text-xs font-bold uppercase tracking-wider text-neutral-300 cursor-pointer">
                    Stock Verified &amp; Confirmed
                  </label>
                </div>

                {/* Active Checkbox */}
                <div className="flex items-center gap-3 pt-3">
                  <input
                    type="checkbox"
                    id="active_checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                    className="size-4 rounded accent-primary cursor-pointer"
                  />
                  <label htmlFor="active_checkbox" className="text-xs font-bold uppercase tracking-wider text-neutral-300 cursor-pointer">
                    Active on Storefront Catalogue
                  </label>
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Description &amp; Key Features
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
                    placeholder="Linear progressive turn-in. Exceptional wet evacuation. Long-haul touring comfort."
                  />
                </div>

                {/* Product image */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                    Product Image (Optional)
                  </label>
                  {displayedImagePreview && (
                    <div className="mb-3 flex items-center gap-3">
                      <img
                        src={displayedImagePreview}
                        alt="Product preview"
                        className="size-20 rounded-lg border border-neutral-700 bg-neutral-950 object-contain p-1"
                      />
                      {imagePreview ? (
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview(null);
                            setFormData((current) => ({ ...current, image_url: "" }));
                          }}
                          className="rounded-md border border-neutral-700 px-3 py-2 text-xs font-semibold text-neutral-300 hover:text-white"
                        >
                          Remove image
                        </button>
                      ) : (
                        <span className="text-xs text-neutral-400">
                          Automatically matched from the bundled tyre image by model name.
                        </span>
                      )}
                    </div>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-3 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:border-primary">
                      <Upload size={15} />
                      {imageProcessing ? "Processing image..." : "Upload image"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={imageProcessing}
                        onChange={handleProductImageUpload}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="url"
                      value={formData.image_url.startsWith("data:") ? "" : formData.image_url}
                      onChange={(event) => {
                        const imageUrl = event.target.value;
                        setFormData((current) => ({ ...current, image_url: imageUrl }));
                        setImagePreview(imageUrl || null);
                      }}
                      className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
                      placeholder="Or paste an image URL"
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] text-neutral-500">
                    Images are resized and saved in the existing image_url field. Maximum upload size: 8MB.
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-primary-hover shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Save size={16} />
                  {saving ? "Saving to Supabase..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEDICATED CHANGE QUANTITY MODAL */}
      {isQuantityModalOpen && productForQuantity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-quantity-modal-title"
          className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setIsQuantityModalOpen(false)}
        >
          <div
            className="admin-modal-panel relative w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-4 sm:p-5 shadow-2xl animate-in fade-in duration-150 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <Boxes size={22} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                    Inventory &amp; Stock Control
                  </span>
                  <h2 id="change-quantity-modal-title" className="font-display text-xl uppercase tracking-tight text-white mt-0.5">
                    Change Product Quantity
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuantityModalOpen(false)}
                className="grid size-9 place-items-center rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Product summary card */}
            <div className="mt-5 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                      {productForQuantity.range || "TYRE"}
                    </span>
                    <h3 className="font-bold text-white text-sm">{productForQuantity.name}</h3>
                  </div>
                  <p className="text-xs text-neutral-400 mt-1">
                    {productForQuantity.brand} · {productForQuantity.width}/{productForQuantity.profile} ZR {productForQuantity.rim || 17} ({productForQuantity.position})
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold uppercase text-neutral-500 block">Current Stock</span>
                  <span className="font-mono text-lg font-bold text-primary">
                    {productForQuantity.stock_quantity !== null && productForQuantity.stock_quantity !== undefined
                      ? `${productForQuantity.stock_quantity} units`
                      : "Unverified"}
                  </span>
                </div>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveQuantityModal} className="mt-5 space-y-5">
              {/* Stepper Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                  New Quantity in Stock
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = parseInt(modalQuantityVal, 10) || 0;
                      setModalQuantityVal(String(Math.max(0, cur - 1)));
                    }}
                    className="grid size-12 place-items-center rounded-xl bg-neutral-950 border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-800 text-white font-bold text-lg transition active:scale-95 cursor-pointer shrink-0"
                    title="Decrease by 1"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    type="number"
                    min="0"
                    required
                    value={modalQuantityVal}
                    onChange={(e) => setModalQuantityVal(e.target.value)}
                    className="flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-center text-2xl font-mono font-black text-white outline-none focus:border-primary shadow-inner"
                    placeholder="0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cur = parseInt(modalQuantityVal, 10) || 0;
                      setModalQuantityVal(String(cur + 1));
                    }}
                    className="grid size-12 place-items-center rounded-xl bg-neutral-950 border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-800 text-white font-bold text-lg transition active:scale-95 cursor-pointer shrink-0"
                    title="Increase by 1"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
                  Quick Adjust Presets
                </span>
                <div className="grid grid-cols-6 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalQuantityVal("0")}
                    className="rounded-lg border border-red-500/30 bg-red-950/40 hover:bg-red-900/60 py-2 text-[11px] font-bold text-red-300 transition cursor-pointer"
                  >
                    Out (0)
                  </button>
                  {[1, 2, 5, 10, 20].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        const cur = parseInt(modalQuantityVal, 10) || 0;
                        setModalQuantityVal(String(cur + delta));
                      }}
                      className="rounded-lg border border-neutral-800 bg-neutral-950 hover:bg-neutral-800 hover:border-neutral-700 py-2 text-[11px] font-bold text-neutral-200 transition cursor-pointer"
                    >
                      +{delta}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock Verified Checkbox */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={modalStockVerified}
                    onChange={(e) => setModalStockVerified(e.target.checked)}
                    className="size-4.5 rounded accent-primary mt-0.5 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-white block">
                      Mark as Verified &amp; Confirmed Stock
                    </span>
                    <span className="text-[11px] text-neutral-400 leading-normal block mt-0.5">
                      When checked, customer storefront will allow direct online checkout for up to this quantity.
                    </span>
                  </div>
                </label>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                  Audit Notes / Reason (Optional)
                </label>
                <input
                  type="text"
                  value={modalQuantityNotes}
                  onChange={(e) => setModalQuantityNotes(e.target.value)}
                  placeholder="e.g. Warehouse count verified, container shipment received"
                  className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-primary"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsQuantityModalOpen(false)}
                  className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingQuantity}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-primary-hover shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Save size={15} />
                  <span>{savingQuantity ? "Saving Quantity..." : "Save Quantity"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVENTORY HISTORY AUDIT DRAWER */}
      {historyDrawerProductId && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-950/70 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg bg-neutral-900 border-l border-neutral-800 p-6 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-lg bg-primary/20 text-primary">
                  <History size={18} />
                </div>
                <div>
                  <h3 className="font-display text-lg uppercase tracking-tight text-white">Inventory Audit Trail</h3>
                  <p className="text-xs text-neutral-400 font-mono">public.inventory_history</p>
                </div>
              </div>
              <button
                onClick={() => setHistoryDrawerProductId(null)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {loadingHistory ? (
                <div className="py-12 text-center text-neutral-500">
                  <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
                  Loading history log...
                </div>
              ) : historyItems.length === 0 ? (
                <div className="py-12 text-center text-neutral-400 text-xs">
                  No stock adjustments recorded yet for this product.
                </div>
              ) : (
                historyItems.map((item) => (
                  <div key={item.id} className="rounded-lg border border-neutral-800 bg-neutral-950 p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-wider text-amber-400">
                        {item.change_type.replace("_", " ")}
                      </span>
                      <span className="text-[11px] text-neutral-500 font-mono">
                        {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-300">
                        Quantity change:{" "}
                        <strong className={item.quantity_change >= 0 ? "text-emerald-400" : "text-red-400"}>
                          {item.quantity_change > 0 ? `+${item.quantity_change}` : item.quantity_change}
                        </strong>
                      </span>
                      <span className="text-xs text-neutral-400">
                        Stock after: <strong className="text-white">{item.quantity_after}</strong>
                      </span>
                    </div>
                    {item.notes && <p className="text-[11px] text-neutral-400 pt-1 italic">{item.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
