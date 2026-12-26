'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  GraduationCap,
  LayoutGrid,
  Menu,
  Search,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { CATEGORIES, TOOL_MAP, TOOLS, ToolCategoryId, ToolId } from './types';
import { TOOLKIT_API_BASE, ToolHeader } from './shared/ToolkitUI';
import {
  AddPageNumbersTool,
  CompressPdfTool,
  HeaderFooterWatermarkTool,
  MergePdfsTool,
  PdfPageSizeTool,
  ProtectPdfTool,
  RotateReorderPdfTool,
  SplitPdfTool,
  UnlockPdfTool,
} from './tools/PdfCoreTools';
import {
  BulkRenamerTool,
  ExtractPdfTextTool,
  ImagesToPdfTool,
  OcrTraditionalTool,
  PdfToImagesTool,
  PdfToWordTool,
  WordToPdfTool,
} from './tools/DocConvertOcrTools';
import {
  CitationFormatterTool,
  GpaCalculatorTool,
  GradeCalculatorTool,
  ReferenceCleanerTool,
  TocGeneratorTool,
  WeightedGradeCalculatorTool,
  WordCounterTool,
} from './tools/AcademicTools';
import {
  AttendanceSheetTool,
  CertificateGeneratorTool,
  GroupMakerTool,
  NamePickerTool,
  QrCodeGeneratorTool,
  SeatingChartTool,
} from './tools/ClassroomToolsA';
import {
  AssignmentTrackerTool,
  ExamTimerTool,
  GradingTimerTool,
  ReadingListTool,
  SyllabusBuilderTool,
} from './tools/ClassroomToolsB';
import {
  FileFormatConvertersTool,
  FormTemplateFillersTool,
  ImageCompressorTool,
} from './tools/OtherUtilityTools';

const CATEGORY_ICONS: Record<ToolCategoryId, React.ReactNode> = {
  'document-surgeon': <FileText size={16} />,
  'academic-utilities': <BookOpen size={16} />,
  'classroom-tools': <Users size={16} />,
  'other-utilities': <Wrench size={16} />,
};

export function ProfessorsToolkitApp() {
  // Spec Section 4.1: "Left sidebar shows four main categories (collapsed by default except the first)."
  const [openCategories, setOpenCategories] = useState<Record<ToolCategoryId, boolean>>({
    'document-surgeon': true,
    'academic-utilities': false,
    'classroom-tools': false,
    'other-utilities': false,
  });
  const [activeToolId, setActiveToolId] = useState<ToolId | 'overview'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<'checking' | 'online' | 'offline'>('checking');

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${TOOLKIT_API_BASE}/health`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(() => {
        if (active) setBackendOnline('online');
      })
      .catch(() => {
        if (active) setBackendOnline('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleCategory = (catId: ToolCategoryId) => {
    setOpenCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const selectTool = (toolId: ToolId | 'overview') => {
    setActiveToolId(toolId);
    if (toolId !== 'overview') {
      const cat = TOOL_MAP[toolId].category;
      setOpenCategories((prev) => ({ ...prev, [cat]: true }));
    }
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredByCat = useMemo(() => {
    const map: Record<ToolCategoryId, typeof TOOLS> = {
      'document-surgeon': [],
      'academic-utilities': [],
      'classroom-tools': [],
      'other-utilities': [],
    };
    TOOLS.forEach((t) => {
      if (
        !normalizedQuery ||
        t.name.toLowerCase().includes(normalizedQuery) ||
        t.shortDesc.toLowerCase().includes(normalizedQuery) ||
        t.keywords.some((k) => k.includes(normalizedQuery))
      ) {
        map[t.category].push(t);
      }
    });
    return map;
  }, [normalizedQuery]);

  const activeTool = activeToolId === 'overview' ? null : TOOL_MAP[activeToolId];

  const renderActiveTool = () => {
    if (!activeTool) return null;
    switch (activeTool.id) {
      // Document Surgeon (16)
      case 'word-to-pdf':
        return <WordToPdfTool onNotify={notify} />;
      case 'pdf-to-word':
        return <PdfToWordTool onNotify={notify} />;
      case 'merge-pdfs':
        return <MergePdfsTool onNotify={notify} />;
      case 'split-pdf':
        return <SplitPdfTool onNotify={notify} />;
      case 'compress-pdf':
        return <CompressPdfTool onNotify={notify} />;
      case 'rotate-reorder-pdf':
        return <RotateReorderPdfTool onNotify={notify} />;
      case 'add-page-numbers':
        return <AddPageNumbersTool onNotify={notify} />;
      case 'header-footer-watermark':
        return <HeaderFooterWatermarkTool onNotify={notify} />;
      case 'protect-pdf':
        return <ProtectPdfTool onNotify={notify} />;
      case 'unlock-pdf':
        return <UnlockPdfTool onNotify={notify} />;
      case 'images-to-pdf':
        return <ImagesToPdfTool onNotify={notify} defaultLayout="1-per-page" />;
      case 'pdf-to-images':
        return <PdfToImagesTool onNotify={notify} />;
      case 'ocr-traditional':
        return <OcrTraditionalTool onNotify={notify} />;
      case 'extract-pdf-text':
        return <ExtractPdfTextTool onNotify={notify} />;
      case 'bulk-renamer':
        return <BulkRenamerTool onNotify={notify} />;
      case 'pdf-page-size':
        return <PdfPageSizeTool onNotify={notify} />;

      // Academic Utilities (7)
      case 'citation-formatter':
        return <CitationFormatterTool onNotify={notify} />;
      case 'reference-cleaner':
        return <ReferenceCleanerTool onNotify={notify} />;
      case 'word-counter':
        return <WordCounterTool onNotify={notify} />;
      case 'toc-generator':
        return <TocGeneratorTool onNotify={notify} />;
      case 'grade-calculator':
        return <GradeCalculatorTool onNotify={notify} />;
      case 'weighted-grade-calculator':
        return <WeightedGradeCalculatorTool onNotify={notify} />;
      case 'gpa-calculator':
        return <GpaCalculatorTool onNotify={notify} />;

      // Classroom Tools (11)
      case 'group-maker':
        return <GroupMakerTool onNotify={notify} />;
      case 'name-picker':
        return <NamePickerTool onNotify={notify} />;
      case 'seating-chart':
        return <SeatingChartTool onNotify={notify} />;
      case 'attendance-sheet':
        return <AttendanceSheetTool onNotify={notify} />;
      case 'certificate-generator':
        return <CertificateGeneratorTool onNotify={notify} />;
      case 'qr-code-generator':
        return <QrCodeGeneratorTool onNotify={notify} />;
      case 'syllabus-builder':
        return <SyllabusBuilderTool onNotify={notify} />;
      case 'assignment-tracker':
        return <AssignmentTrackerTool onNotify={notify} />;
      case 'reading-list':
        return <ReadingListTool onNotify={notify} />;
      case 'grading-timer':
        return <GradingTimerTool onNotify={notify} />;
      case 'exam-timer':
        return <ExamTimerTool onNotify={notify} />;

      // Other Utilities (4)
      case 'image-compressor':
        return <ImageCompressorTool onNotify={notify} />;
      case 'combine-images-pdf':
        return <ImagesToPdfTool onNotify={notify} defaultLayout="2-up" />;
      case 'file-format-converters':
        return <FileFormatConvertersTool onNotify={notify} />;
      case 'form-template-fillers':
        return <FormTemplateFillersTool onNotify={notify} />;
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`ptk-drawer-backdrop ${mobileOpen ? 'is-visible' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Persistent Left Collapsible Dark Sidebar */}
      <aside className={`ptk-sidebar ${mobileOpen ? 'is-mobile-open' : ''}`} aria-label="Professors ToolKit Navigation">
        <div className="ptk-sidebar-top">
          <div className="ptk-brand-row">
            <button type="button" className="ptk-brand-btn" onClick={() => selectTool('overview')}>
              <span className="ptk-brand-mark">
                <GraduationCap size={20} />
              </span>
              <span>
                <div className="ptk-brand-title">Professors ToolKit</div>
                <div className="ptk-brand-sub">DAOZ360 Academic Suite</div>
              </span>
            </button>
            <button
              type="button"
              className="ptk-drawer-close"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="ptk-search-wrap">
            <Search size={15} className="ptk-search-icon" />
            <input
              type="search"
              className="ptk-search-input"
              placeholder="Search 38 academic tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <nav className="ptk-sidebar-nav">
          <button
            type="button"
            className={`ptk-overview-btn ${activeToolId === 'overview' ? 'is-active' : ''}`}
            onClick={() => selectTool('overview')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <LayoutGrid size={16} color={activeToolId === 'overview' ? '#FF5A00' : '#A1A1AA'} />
              <span>All Tools Overview</span>
            </span>
            <span className="ptk-cat-count">{TOOLS.length}</span>
          </button>

          {CATEGORIES.map((cat) => {
            const catTools = filteredByCat[cat.id];
            if (normalizedQuery && catTools.length === 0) return null;
            const isOpen = normalizedQuery ? true : openCategories[cat.id];

            return (
              <div key={cat.id} className="ptk-cat-group">
                <button
                  type="button"
                  className={`ptk-cat-trigger ${isOpen ? 'is-open' : ''}`}
                  aria-expanded={isOpen}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <span className="ptk-cat-left">
                    <span style={{ color: isOpen ? '#FF5A00' : '#A1A1AA', display: 'inline-flex' }}>
                      {CATEGORY_ICONS[cat.id]}
                    </span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {cat.name}
                    </span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="ptk-cat-count">{catTools.length}</span>
                    <ChevronRight size={15} className="ptk-cat-arrow" />
                  </span>
                </button>

                {isOpen && (
                  <ul className="ptk-submenu">
                    {catTools.map((tool) => (
                      <li key={tool.id}>
                        <button
                          type="button"
                          className={`ptk-tool-btn ${activeToolId === tool.id ? 'is-active' : ''}`}
                          onClick={() => selectTool(tool.id)}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {tool.name}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="ptk-sidebar-footer">
          <Link href="/" className="ptk-back-link">
            <ArrowLeft size={14} />
            <span>Back to daoz360.ai</span>
          </Link>
          <span className="ptk-py-pill" title="Python FastAPI + React">
            {backendOnline === 'online' ? 'Python API Live' : backendOnline === 'checking' ? 'Connecting...' : 'Local React Mode'}
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="ptk-main">
        <header className="ptk-topbar">
          <div className="ptk-topbar-left">
            <button
              type="button"
              className="ptk-hamburger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open toolkit menu"
            >
              <Menu size={20} />
            </button>
            <div className="ptk-breadcrumb">
              <button
                type="button"
                onClick={() => selectTool('overview')}
                style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', fontWeight: 600 }}
              >
                Professors ToolKit
              </button>
              {activeTool && (
                <>
                  <span>/</span>
                  <strong>{activeTool.name}</strong>
                </>
              )}
            </div>
          </div>

          <div className="ptk-topbar-right">
            <span className="ptk-badge ptk-hide-mobile">
              <Sparkles size={13} /> Zero AI Cost &bull; Python + React
            </span>
            {activeTool && (
              <button type="button" className="ptk-btn-secondary" style={{ padding: '7px 14px', fontSize: '0.8rem' }} onClick={() => selectTool('overview')}>
                All 38 Tools
              </button>
            )}
          </div>
        </header>

        <main className="ptk-content">
          {activeTool ? (
            <>
              <ToolHeader tool={activeTool} />
              {renderActiveTool()}
            </>
          ) : (
            <>
              <section className="ptk-hero-banner">
                <span className="ptk-badge" style={{ background: 'rgba(255, 90, 0, 0.2)', color: '#FFB088', borderColor: 'rgba(255, 90, 0, 0.4)' }}>
                  DAOZ360 Academic Utilities Platform
                </span>
                <h1>Professors ToolKit</h1>
                <p>
                  38 fast, reliable, privacy-first tools built for daily teaching, grading, PDF surgery, and classroom organization — powered by Python FastAPI &amp; React with zero external AI API costs.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                  <button type="button" className="ptk-btn-primary" onClick={() => selectTool('merge-pdfs')}>
                    Open Merge PDFs
                  </button>
                  <button
                    type="button"
                    className="ptk-btn-secondary"
                    style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.22)' }}
                    onClick={() => selectTool('grade-calculator')}
                  >
                    Grade Calculator
                  </button>
                  <button
                    type="button"
                    className="ptk-btn-secondary"
                    style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.22)' }}
                    onClick={() => selectTool('exam-timer')}
                  >
                    Exam Projector Timer
                  </button>
                </div>
              </section>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {CATEGORIES.map((cat) => {
                  const catTools = filteredByCat[cat.id];
                  if (catTools.length === 0) return null;
                  return (
                    <section key={cat.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                        <div>
                          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: '#FF5A00', display: 'inline-flex' }}>{CATEGORY_ICONS[cat.id]}</span>
                            <span>{cat.name}</span>
                          </h2>
                          <p style={{ fontSize: '0.88rem', color: '#52525B', marginTop: 2 }}>{cat.tagline}</p>
                        </div>
                        <span className="ptk-badge">{catTools.length} tools</span>
                      </div>

                      <div className="ptk-grid-3">
                        {catTools.map((tool) => (
                          <button
                            key={tool.id}
                            type="button"
                            className="ptk-card ptk-card-hover"
                            onClick={() => selectTool(tool.id)}
                            style={{ textAlign: 'left', cursor: 'pointer', padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%' }}>
                              <span style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 800, fontSize: '0.95rem', color: '#171717' }}>
                                {tool.name}
                              </span>
                              <ChevronRight size={16} color="#FF5A00" style={{ flexShrink: 0 }} />
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#52525B', lineHeight: 1.5 }}>
                              {tool.shortDesc}
                            </div>
                            <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  color: '#B93D00',
                                  background: '#FFF4EB',
                                  padding: '3px 9px',
                                  borderRadius: 9999,
                                }}
                              >
                                {tool.engine}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>

      {toast && (
        <div className="ptk-toast" role="status">
          <CheckCircle2 size={16} color="#FF5A00" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
