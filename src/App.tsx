import { useState, useRef, useCallback, useEffect } from "react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import JSZip from "jszip";
import {
  Upload,
  Download,
  FileSpreadsheet,
  Type,
  AlertTriangle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Plus,
  GripVertical,
  Settings,
  X,
  Archive,
  CloudUpload,
  FolderOpen,
  LogIn,
  LogOut,
  Loader2,
  Check,
} from "lucide-react";
import "./App.css";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const SCOPES = "https://www.googleapis.com/auth/drive.file";

interface TextBoxConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  fontStyle: string;
  color: string;
  textAlign: CanvasTextAlign;
}

interface NameEntry {
  name: string;
  hasWarning: boolean;
}

const DEFAULT_FONTS = [
  "Arial",
  "Times New Roman",
  "Georgia",
  "Verdana",
  "Courier New",
  "Trebuchet MS",
  "Palatino Linotype",
  "Garamond",
  "Comic Sans MS",
  "Impact",
  "Lucida Sans Unicode",
  "Tahoma",
  "Century Gothic",
  "Bookman Old Style",
  "Cambria",
];

function App() {
  const [templateImage, setTemplateImage] = useState<HTMLImageElement | null>(null);
  const [textBox, setTextBox] = useState<TextBoxConfig>({
    x: 200,
    y: 300,
    width: 400,
    height: 60,
    fontSize: 32,
    fontFamily: "Arial",
    fontWeight: "bold",
    fontStyle: "normal",
    color: "#000000",
    textAlign: "center",
  });
  const [names, setNames] = useState<NameEntry[]>([]);
  const [customFonts, setCustomFonts] = useState<string[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState<string | false>(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showSettings, setShowSettings] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [canvasScale, setCanvasScale] = useState(1);
  const [singleNameInput, setSingleNameInput] = useState("");
  const [fontSearch, setFontSearch] = useState("");
  const [driveConnected, setDriveConnected] = useState(false);
  const [driveToken, setDriveToken] = useState<string>("");
  const [driveFolderId, setDriveFolderId] = useState<string>("");
  const [driveFolderName, setDriveFolderName] = useState<string>("");
  const [driveUploading, setDriveUploading] = useState(false);
  const [driveUploadProgress, setDriveUploadProgress] = useState(0);
  const [showDriveConfig, setShowDriveConfig] = useState(false);
  const [driveFolders, setDriveFolders] = useState<{id: string; name: string}[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [driveConfigured, setDriveConfigured] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement>(null);

  const allFonts = [...DEFAULT_FONTS, ...customFonts];
  const filteredFonts = allFonts.filter((f) =>
    f.toLowerCase().includes(fontSearch.toLowerCase())
  );

  const checkOverflow = useCallback(
    (name: string): boolean => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.font = `${textBox.fontStyle} ${textBox.fontWeight} ${textBox.fontSize}px "${textBox.fontFamily}"`;
      const metrics = ctx.measureText(name);
      return metrics.width > textBox.width;
    },
    [textBox.fontStyle, textBox.fontWeight, textBox.fontSize, textBox.fontFamily, textBox.width]
  );

  useEffect(() => {
    setNames((prev) =>
      prev.map((entry) => ({
        ...entry,
        hasWarning: checkOverflow(entry.name),
      }))
    );
  }, [checkOverflow]);

  const drawCanvas = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      nameText: string,
      scale: number = 1,
      showBox: boolean = true
    ) => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      ctx.canvas.width = w * scale;
      ctx.canvas.height = h * scale;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);

      if (showBox) {
        ctx.strokeStyle = "rgba(59, 130, 246, 0.8)";
        ctx.lineWidth = 2 / scale;
        ctx.setLineDash([6 / scale, 4 / scale]);
        ctx.strokeRect(textBox.x, textBox.y, textBox.width, textBox.height);
        ctx.setLineDash([]);

        const handleSize = 8 / scale;
        const handles = [
          { x: textBox.x + textBox.width, y: textBox.y + textBox.height / 2 },
          { x: textBox.x, y: textBox.y + textBox.height / 2 },
          { x: textBox.x + textBox.width / 2, y: textBox.y + textBox.height },
          { x: textBox.x + textBox.width / 2, y: textBox.y },
        ];
        ctx.fillStyle = "rgba(59, 130, 246, 1)";
        handles.forEach((handle) => {
          ctx.fillRect(
            handle.x - handleSize / 2,
            handle.y - handleSize / 2,
            handleSize,
            handleSize
          );
        });
      }

      if (nameText) {
        ctx.font = `${textBox.fontStyle} ${textBox.fontWeight} ${textBox.fontSize}px "${textBox.fontFamily}"`;
        ctx.fillStyle = textBox.color;
        ctx.textBaseline = "middle";
        ctx.textAlign = textBox.textAlign;

        let textX = textBox.x;
        if (textBox.textAlign === "center") {
          textX = textBox.x + textBox.width / 2;
        } else if (textBox.textAlign === "right") {
          textX = textBox.x + textBox.width;
        }
        const textY = textBox.y + textBox.height / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(textBox.x, textBox.y, textBox.width, textBox.height);
        ctx.clip();
        ctx.fillText(nameText, textX, textY);
        ctx.restore();
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
    [textBox]
  );

  useEffect(() => {
    if (!templateImage || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const container = containerRef.current;
    if (container) {
      const maxW = container.clientWidth - 16;
      const maxH = 600;
      const scaleX = maxW / templateImage.naturalWidth;
      const scaleY = maxH / templateImage.naturalHeight;
      const s = Math.min(scaleX, scaleY, 1);
      setCanvasScale(s);
    }

    const currentName = names.length > 0 ? names[previewIndex]?.name || "" : "Sample Name";
    drawCanvas(ctx, templateImage, currentName, canvasScale, true);
  }, [templateImage, textBox, names, previewIndex, canvasScale, drawCanvas]);

  useEffect(() => {
    const handleResize = () => {
      if (!templateImage || !containerRef.current) return;
      const maxW = containerRef.current.clientWidth - 16;
      const maxH = 600;
      const scaleX = maxW / templateImage.naturalWidth;
      const scaleY = maxH / templateImage.naturalHeight;
      setCanvasScale(Math.min(scaleX, scaleY, 1));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [templateImage]);

  const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        setTemplateImage(img);
        setTextBox((prev) => ({
          ...prev,
          x: (img.naturalWidth - prev.width) / 2,
          y: img.naturalHeight * 0.55,
        }));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { header: 1 });

      const extractedNames: string[] = [];
      json.forEach((row) => {
        if (Array.isArray(row) && row.length > 0) {
          const val = String(row[0]).trim();
          if (val && val !== "undefined" && val !== "null") {
            extractedNames.push(val);
          }
        }
      });

      const entries: NameEntry[] = extractedNames.map((name) => ({
        name,
        hasWarning: checkOverflow(name),
      }));
      setNames(entries);
      setPreviewIndex(0);
    };
    reader.readAsArrayBuffer(file);
    if (excelInputRef.current) excelInputRef.current.value = "";
  };

  const handleFontImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fontName = file.name.replace(/\.[^/.]+$/, "");
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const fontFace = new FontFace(fontName, `url(${ev.target?.result})`);
      try {
        const loaded = await fontFace.load();
        document.fonts.add(loaded);
        setCustomFonts((prev) => [...prev, fontName]);
        setTextBox((prev) => ({ ...prev, fontFamily: fontName }));
      } catch (err) {
        alert("Failed to load font: " + (err as Error).message);
      }
    };
    reader.readAsDataURL(file);
    if (fontInputRef.current) fontInputRef.current.value = "";
  };

  const getCanvasCoords = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / canvasScale;
    const y = (e.clientY - rect.top) / canvasScale;
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const { x, y } = getCanvasCoords(e);
    const handleSize = 12 / canvasScale;

    const rightHandle = { x: textBox.x + textBox.width, y: textBox.y + textBox.height / 2 };
    const leftHandle = { x: textBox.x, y: textBox.y + textBox.height / 2 };
    const bottomHandle = { x: textBox.x + textBox.width / 2, y: textBox.y + textBox.height };
    const topHandle = { x: textBox.x + textBox.width / 2, y: textBox.y };

    if (Math.abs(x - rightHandle.x) < handleSize && Math.abs(y - rightHandle.y) < handleSize) {
      setIsResizing("right");
      return;
    }
    if (Math.abs(x - leftHandle.x) < handleSize && Math.abs(y - leftHandle.y) < handleSize) {
      setIsResizing("left");
      return;
    }
    if (Math.abs(x - bottomHandle.x) < handleSize && Math.abs(y - bottomHandle.y) < handleSize) {
      setIsResizing("bottom");
      return;
    }
    if (Math.abs(x - topHandle.x) < handleSize && Math.abs(y - topHandle.y) < handleSize) {
      setIsResizing("top");
      return;
    }

    if (
      x >= textBox.x &&
      x <= textBox.x + textBox.width &&
      y >= textBox.y &&
      y <= textBox.y + textBox.height
    ) {
      setIsDragging(true);
      setDragOffset({ x: x - textBox.x, y: y - textBox.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!templateImage) return;
    const { x, y } = getCanvasCoords(e);

    if (isDragging) {
      setTextBox((prev) => ({
        ...prev,
        x: Math.max(0, Math.min(x - dragOffset.x, templateImage.naturalWidth - prev.width)),
        y: Math.max(0, Math.min(y - dragOffset.y, templateImage.naturalHeight - prev.height)),
      }));
    } else if (isResizing === "right") {
      setTextBox((prev) => ({ ...prev, width: Math.max(50, x - prev.x) }));
    } else if (isResizing === "left") {
      setTextBox((prev) => {
        const newWidth = prev.x + prev.width - x;
        return { ...prev, x: Math.min(x, prev.x + prev.width - 50), width: Math.max(50, newWidth) };
      });
    } else if (isResizing === "bottom") {
      setTextBox((prev) => ({ ...prev, height: Math.max(20, y - prev.y) }));
    } else if (isResizing === "top") {
      setTextBox((prev) => {
        const newHeight = prev.y + prev.height - y;
        return { ...prev, y: Math.min(y, prev.y + prev.height - 20), height: Math.max(20, newHeight) };
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  const addName = () => {
    if (!singleNameInput.trim()) return;
    const newEntry: NameEntry = {
      name: singleNameInput.trim(),
      hasWarning: checkOverflow(singleNameInput.trim()),
    };
    setNames((prev) => [...prev, newEntry]);
    setSingleNameInput("");
  };

  const removeName = (index: number) => {
    setNames((prev) => prev.filter((_, i) => i !== index));
    if (previewIndex >= names.length - 1) {
      setPreviewIndex(Math.max(0, names.length - 2));
    }
  };

  const exportCertificate = async (index: number) => {
    if (!templateImage) return;
    const canvas = exportCanvasRef.current || document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawCanvas(ctx, templateImage, names[index].name, 1, false);
    canvas.toBlob((blob) => {
      if (blob) {
        saveAs(blob, `certificate_${names[index].name.replace(/\s+/g, "_")}.png`);
      }
    }, "image/png");
  };

  const exportAllCertificates = async () => {
    if (!templateImage || names.length === 0) return;
    setExporting(true);
    setExportProgress(0);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    for (let i = 0; i < names.length; i++) {
      drawCanvas(ctx, templateImage, names[i].name, 1, false);
      await new Promise<void>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            saveAs(blob, `certificate_${names[i].name.replace(/\s+/g, "_")}.png`);
          }
          resolve();
        }, "image/png");
      });
      setExportProgress(Math.round(((i + 1) / names.length) * 100));
      await new Promise((r) => setTimeout(r, 300));
    }
    setExporting(false);
  };

  // Export all as ZIP
  const exportAllAsZip = async () => {
    if (!templateImage || names.length === 0) return;
    setExporting(true);
    setExportProgress(0);

    const zip = new JSZip();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    for (let i = 0; i < names.length; i++) {
      drawCanvas(ctx, templateImage, names[i].name, 1, false);
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/png");
      });
      if (blob) {
        zip.file(`certificate_${names[i].name.replace(/\s+/g, "_")}.png`, blob);
      }
      setExportProgress(Math.round(((i + 1) / names.length) * 80));
    }

    setExportProgress(90);
    const zipBlob = await zip.generateAsync({ type: "blob" });
    saveAs(zipBlob, "certificates.zip");
    setExportProgress(100);
    setExporting(false);
  };

  // Google Drive: connect
  const connectGoogleDrive = () => {
    if (!GOOGLE_CLIENT_ID) {
      alert("Google Drive API belum dikonfigurasi. Silakan set VITE_GOOGLE_CLIENT_ID dan VITE_GOOGLE_API_KEY di file .env");
      return;
    }
    const redirectUri = window.location.origin;
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(SCOPES)}&prompt=consent`;
    window.location.href = authUrl;
  };

  // Check for OAuth token in URL hash on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("access_token")) {
      const params = new URLSearchParams(hash.substring(1));
      const token = params.get("access_token");
      if (token) {
        setDriveToken(token);
        setDriveConnected(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    }
  }, []);

  // Fetch Drive folders
  const fetchDriveFolders = async () => {
    if (!driveToken) return;
    setLoadingFolders(true);
    try {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.folder'+and+trashed=false&fields=files(id,name)&orderBy=name&pageSize=50`,
        { headers: { Authorization: `Bearer ${driveToken}` } }
      );
      const data = await res.json();
      setDriveFolders(data.files || []);
    } catch (err) {
      console.error("Failed to fetch folders:", err);
    }
    setLoadingFolders(false);
  };

  // Upload to Google Drive
  const uploadToDrive = async () => {
    if (!templateImage || names.length === 0 || !driveToken || !driveFolderId) return;
    setDriveUploading(true);
    setDriveUploadProgress(0);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    for (let i = 0; i < names.length; i++) {
      drawCanvas(ctx, templateImage, names[i].name, 1, false);
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/png");
      });
      if (!blob) continue;

      const metadata = {
        name: `certificate_${names[i].name.replace(/\s+/g, "_")}.png`,
        mimeType: "image/png",
        parents: [driveFolderId],
      };

      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
      form.append("file", blob);

      try {
        await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
          method: "POST",
          headers: { Authorization: `Bearer ${driveToken}` },
          body: form,
        });
      } catch (err) {
        console.error(`Failed to upload certificate for ${names[i].name}:`, err);
      }

      setDriveUploadProgress(Math.round(((i + 1) / names.length) * 100));
    }
    setDriveUploading(false);
    alert(`${names.length} sertifikat berhasil di-upload ke Google Drive!`);
  };

  const disconnectDrive = () => {
    setDriveToken("");
    setDriveConnected(false);
    setDriveFolderId("");
    setDriveFolderName("");
    setDriveConfigured(false);
    setShowDriveConfig(false);
  };

  const warningCount = names.filter((n) => n.hasWarning).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Type className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Certificate Generator</h1>
              <p className="text-xs text-gray-500">Upload template, add names, export certificates</p>
            </div>
          </div>
          {templateImage && (
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              <Settings className="w-4 h-4" />
              {showSettings ? "Hide" : "Show"} Settings
            </button>
          )}
        </div>
      </header>

      <div className="max-w-screen-2xl mx-auto p-4">
        {!templateImage ? (
          <div className="flex items-center justify-center min-h-[70vh]">
            <div
              className="w-full max-w-lg border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h2 className="text-xl font-semibold text-gray-700 mb-2">
                Upload Certificate Template
              </h2>
              <p className="text-gray-500 mb-4">
                Upload a JPG or PNG image as your certificate template
              </p>
              <div className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                <Upload className="w-4 h-4" />
                Choose File
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleTemplateUpload}
              />
            </div>
          </div>
        ) : (
          <div className="flex gap-4">
            {showSettings && (
              <div className="w-80 flex-shrink-0 space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Template
                  </h3>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Change Template
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleTemplateUpload}
                  />
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <GripVertical className="w-4 h-4" />
                    Text Box Settings
                  </h3>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-500">X Position</label>
                        <input
                          type="number"
                          value={Math.round(textBox.x)}
                          onChange={(e) =>
                            setTextBox((prev) => ({ ...prev, x: Number(e.target.value) }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Y Position</label>
                        <input
                          type="number"
                          value={Math.round(textBox.y)}
                          onChange={(e) =>
                            setTextBox((prev) => ({ ...prev, y: Number(e.target.value) }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-500">Width</label>
                        <input
                          type="number"
                          value={Math.round(textBox.width)}
                          onChange={(e) =>
                            setTextBox((prev) => ({
                              ...prev,
                              width: Math.max(50, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Height</label>
                        <input
                          type="number"
                          value={Math.round(textBox.height)}
                          onChange={(e) =>
                            setTextBox((prev) => ({
                              ...prev,
                              height: Math.max(20, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Type className="w-4 h-4" />
                    Font Settings
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-500">Font Family</label>
                      <input
                        type="text"
                        placeholder="Search fonts..."
                        value={fontSearch}
                        onChange={(e) => setFontSearch(e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg mb-1"
                      />
                      <select
                        value={textBox.fontFamily}
                        onChange={(e) =>
                          setTextBox((prev) => ({ ...prev, fontFamily: e.target.value }))
                        }
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        size={4}
                      >
                        {filteredFonts.map((font) => (
                          <option key={font} value={font} style={{ fontFamily: font }}>
                            {font}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-gray-500">Import Custom Font (.ttf, .otf, .woff)</label>
                      <button
                        onClick={() => fontInputRef.current?.click()}
                        className="w-full px-3 py-1.5 text-sm border border-dashed border-gray-300 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors flex items-center gap-2 justify-center"
                      >
                        <Plus className="w-3 h-3" />
                        Import Font
                      </button>
                      <input
                        ref={fontInputRef}
                        type="file"
                        accept=".ttf,.otf,.woff,.woff2"
                        className="hidden"
                        onChange={handleFontImport}
                      />
                      {customFonts.length > 0 && (
                        <div className="mt-1 text-xs text-gray-500">
                          Custom: {customFonts.join(", ")}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-xs text-gray-500">Font Size: {textBox.fontSize}px</label>
                      <input
                        type="range"
                        min="8"
                        max="120"
                        value={textBox.fontSize}
                        onChange={(e) =>
                          setTextBox((prev) => ({ ...prev, fontSize: Number(e.target.value) }))
                        }
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-500">Weight</label>
                        <select
                          value={textBox.fontWeight}
                          onChange={(e) =>
                            setTextBox((prev) => ({ ...prev, fontWeight: e.target.value }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        >
                          <option value="normal">Normal</option>
                          <option value="bold">Bold</option>
                          <option value="lighter">Light</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Style</label>
                        <select
                          value={textBox.fontStyle}
                          onChange={(e) =>
                            setTextBox((prev) => ({ ...prev, fontStyle: e.target.value }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        >
                          <option value="normal">Normal</option>
                          <option value="italic">Italic</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-500">Color</label>
                        <input
                          type="color"
                          value={textBox.color}
                          onChange={(e) =>
                            setTextBox((prev) => ({ ...prev, color: e.target.value }))
                          }
                          className="w-full h-8 border border-gray-300 rounded-lg cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Alignment</label>
                        <select
                          value={textBox.textAlign}
                          onChange={(e) =>
                            setTextBox((prev) => ({
                              ...prev,
                              textAlign: e.target.value as CanvasTextAlign,
                            }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 min-w-0">
              {warningCount > 0 && (
                <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <span className="text-sm text-amber-800">
                    <strong>{warningCount}</strong> name(s) exceed the text box width and may be
                    clipped. Consider increasing the text box width or reducing font size.
                  </span>
                </div>
              )}

              <div
                ref={containerRef}
                className="bg-white rounded-xl border border-gray-200 p-2 overflow-auto relative"
                style={{ maxHeight: "70vh" }}
              >
                <canvas
                  ref={canvasRef}
                  className="mx-auto block"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  style={{
                    cursor: isDragging ? "grabbing" : isResizing ? "col-resize" : "default",
                  }}
                />
              </div>

              {names.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-4">
                  <button
                    onClick={() => setPreviewIndex(Math.max(0, previewIndex - 1))}
                    disabled={previewIndex === 0}
                    className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-gray-600">
                    <Eye className="w-4 h-4 inline mr-1" />
                    Preview: <strong>{names[previewIndex]?.name}</strong> ({previewIndex + 1} / {names.length})
                  </span>
                  <button
                    onClick={() => setPreviewIndex(Math.min(names.length - 1, previewIndex + 1))}
                    disabled={previewIndex === names.length - 1}
                    className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="w-80 flex-shrink-0 space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4" />
                  Import Names
                </h3>
                <button
                  onClick={() => excelInputRef.current?.click()}
                  className="w-full px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 justify-center font-medium"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Import from Excel
                </button>
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleExcelImport}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Upload .xlsx, .xls, or .csv file. Names are read from the first column.
                </p>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Add name manually..."
                    value={singleNameInput}
                    onChange={(e) => setSingleNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addName()}
                    className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                  />
                  <button
                    onClick={addName}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-700">Names ({names.length})</h3>
                  {names.length > 0 && (
                    <button
                      onClick={() => {
                        setNames([]);
                        setPreviewIndex(0);
                      }}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {names.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">
                      No names added yet. Import from Excel or add manually.
                    </p>
                  ) : (
                    names.map((entry, i) => (
                      <div
                        key={i}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm cursor-pointer transition-colors ${
                          i === previewIndex
                            ? "bg-blue-50 border border-blue-200"
                            : "hover:bg-gray-50"
                        } ${entry.hasWarning ? "border border-amber-200 bg-amber-50" : ""}`}
                        onClick={() => setPreviewIndex(i)}
                      >
                        <span className="text-xs text-gray-400 w-6">{i + 1}</span>
                        <span className="flex-1 truncate">{entry.name}</span>
                        {entry.hasWarning && (
                          <span title="Name exceeds text box width">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-amber-500 flex-shrink-0"
                            />
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            exportCertificate(i);
                          }}
                          className="p-1 hover:bg-blue-100 rounded transition-colors"
                          title="Export this certificate"
                        >
                          <Download className="w-3.5 h-3.5 text-blue-600" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeName(i);
                          }}
                          className="p-1 hover:bg-red-100 rounded transition-colors"
                          title="Remove"
                        >
                          <X className="w-3.5 h-3.5 text-red-500" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {names.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Export
                  </h3>
                  <div className="space-y-2">
                    <button
                      onClick={exportAllCertificates}
                      disabled={exporting}
                      className="w-full px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors flex items-center gap-2 justify-center font-medium"
                    >
                      <Download className="w-4 h-4" />
                      {exporting
                        ? `Exporting... ${exportProgress}%`
                        : `Export All (${names.length})`}
                    </button>
                    <button
                      onClick={exportAllAsZip}
                      disabled={exporting}
                      className="w-full px-3 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-purple-400 transition-colors flex items-center gap-2 justify-center font-medium"
                    >
                      <Archive className="w-4 h-4" />
                      {exporting ? `Creating ZIP... ${exportProgress}%` : "Download as ZIP"}
                    </button>
                  </div>
                  {exporting && (
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${exportProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Google Drive Upload */}
              {names.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <CloudUpload className="w-4 h-4" />
                    Google Drive
                  </h3>

                  {!driveConnected ? (
                    <button
                      onClick={connectGoogleDrive}
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 justify-center font-medium"
                    >
                      <LogIn className="w-4 h-4" />
                      Connect Google Drive
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-green-600 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Connected
                        </span>
                        <button
                          onClick={disconnectDrive}
                          className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                        >
                          <LogOut className="w-3 h-3" /> Disconnect
                        </button>
                      </div>

                      {!driveConfigured ? (
                        <div>
                          <button
                            onClick={() => { setShowDriveConfig(true); fetchDriveFolders(); }}
                            className="w-full px-3 py-2 text-sm border border-dashed border-gray-300 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors flex items-center gap-2 justify-center"
                          >
                            <FolderOpen className="w-4 h-4" />
                            Choose Destination Folder
                          </button>

                          {showDriveConfig && (
                            <div className="mt-2 space-y-2">
                              {loadingFolders ? (
                                <div className="flex items-center justify-center py-3">
                                  <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                  <span className="text-xs text-gray-500 ml-2">Loading folders...</span>
                                </div>
                              ) : (
                                <>
                                  <select
                                    value={driveFolderId}
                                    onChange={(e) => {
                                      setDriveFolderId(e.target.value);
                                      const folder = driveFolders.find(f => f.id === e.target.value);
                                      setDriveFolderName(folder?.name || "");
                                    }}
                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                                    size={Math.min(driveFolders.length + 1, 5)}
                                  >
                                    <option value="">-- Select folder --</option>
                                    {driveFolders.map((f) => (
                                      <option key={f.id} value={f.id}>{f.name}</option>
                                    ))}
                                  </select>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => {
                                        if (driveFolderId) {
                                          setDriveConfigured(true);
                                          setShowDriveConfig(false);
                                        }
                                      }}
                                      disabled={!driveFolderId}
                                      className="flex-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 transition-colors"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      onClick={() => setShowDriveConfig(false)}
                                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="text-xs text-gray-600 bg-gray-50 px-2 py-1.5 rounded flex items-center gap-1">
                            <FolderOpen className="w-3 h-3" />
                            Folder: <strong>{driveFolderName}</strong>
                            <button
                              onClick={() => { setDriveConfigured(false); setShowDriveConfig(true); fetchDriveFolders(); }}
                              className="ml-auto text-blue-500 hover:text-blue-700 text-xs"
                            >
                              Change
                            </button>
                          </div>
                          <button
                            onClick={uploadToDrive}
                            disabled={driveUploading}
                            className="w-full px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 transition-colors flex items-center gap-2 justify-center font-medium"
                          >
                            {driveUploading ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Uploading... {driveUploadProgress}%</>
                            ) : (
                              <><CloudUpload className="w-4 h-4" /> Upload to Drive ({names.length})</>
                            )}
                          </button>
                          {driveUploading && (
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-green-600 h-2 rounded-full transition-all"
                                style={{ width: `${driveUploadProgress}%` }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <canvas ref={exportCanvasRef} className="hidden" />
    </div>
  );
}

export default App
