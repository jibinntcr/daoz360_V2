export type ToolCategoryId =
  | 'document-surgeon'
  | 'academic-utilities'
  | 'classroom-tools'
  | 'other-utilities';

export type ToolId =
  // Document Surgeon (16)
  | 'word-to-pdf'
  | 'pdf-to-word'
  | 'merge-pdfs'
  | 'split-pdf'
  | 'compress-pdf'
  | 'rotate-reorder-pdf'
  | 'add-page-numbers'
  | 'header-footer-watermark'
  | 'protect-pdf'
  | 'unlock-pdf'
  | 'images-to-pdf'
  | 'pdf-to-images'
  | 'ocr-traditional'
  | 'extract-pdf-text'
  | 'bulk-renamer'
  | 'pdf-page-size'
  // Academic Utilities (7)
  | 'citation-formatter'
  | 'reference-cleaner'
  | 'word-counter'
  | 'toc-generator'
  | 'grade-calculator'
  | 'weighted-grade-calculator'
  | 'gpa-calculator'
  // Classroom Tools (11)
  | 'group-maker'
  | 'name-picker'
  | 'seating-chart'
  | 'attendance-sheet'
  | 'certificate-generator'
  | 'qr-code-generator'
  | 'syllabus-builder'
  | 'assignment-tracker'
  | 'reading-list'
  | 'grading-timer'
  | 'exam-timer'
  // Other Utilities (4)
  | 'image-compressor'
  | 'combine-images-pdf'
  | 'file-format-converters'
  | 'form-template-fillers';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortDesc: string;
  category: ToolCategoryId;
  engine: 'Python' | 'React' | 'React + Python';
  keywords: string[];
}

export interface CategoryDefinition {
  id: ToolCategoryId;
  name: string;
  tagline: string;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'document-surgeon',
    name: 'Document Surgeon',
    tagline: 'PDF, Word, OCR & batch document processing powered by Python.',
  },
  {
    id: 'academic-utilities',
    name: 'Academic Utilities',
    tagline: 'Citations, references, word counts, TOC, and grading calculators.',
  },
  {
    id: 'classroom-tools',
    name: 'Classroom Tools',
    tagline: 'Groups, seating charts, attendance, certificates, syllabi & timers.',
  },
  {
    id: 'other-utilities',
    name: 'Other Utilities',
    tagline: 'Image optimization, PDF bundling, format converters & template fillers.',
  },
];

export const TOOLS: ToolDefinition[] = [
  // ---- 1. Document Surgeon (16) ----
  {
    id: 'word-to-pdf',
    name: 'Word / Docs → PDF',
    shortDesc: 'Convert .docx, .md, .html, or .txt documents into clean print-ready PDFs.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['docx', 'word', 'convert', 'pdf', 'markdown'],
  },
  {
    id: 'pdf-to-word',
    name: 'PDF → Word / Text',
    shortDesc: 'Extract structured text from any PDF into an editable .docx or .txt file.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['pdf', 'docx', 'word', 'text', 'convert'],
  },
  {
    id: 'merge-pdfs',
    name: 'Merge PDFs',
    shortDesc: 'Upload multiple PDFs, reorder them, and download one combined PDF.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['combine', 'join', 'merge', 'pdf'],
  },
  {
    id: 'split-pdf',
    name: 'Split PDF / Extract pages',
    shortDesc: 'Extract custom page ranges or split every N pages into a ZIP archive.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['split', 'extract', 'range', 'pages', 'pdf'],
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    shortDesc: 'Reduce PDF file size with Lossless, Balanced, or Compact presets.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['shrink', 'reduce', 'optimize', 'compress', 'pdf'],
  },
  {
    id: 'rotate-reorder-pdf',
    name: 'Rotate & reorder pages',
    shortDesc: 'Preview thumbnails, rotate individual pages, reorder or delete, and export.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['rotate', 'reorder', 'organize', 'thumbnails', 'pdf'],
  },
  {
    id: 'add-page-numbers',
    name: 'Add page numbers',
    shortDesc: 'Stamp custom page numbers in any corner or center with format control.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['pagination', 'numbers', 'footer', 'pdf'],
  },
  {
    id: 'header-footer-watermark',
    name: 'Add header, footer, or watermark',
    shortDesc: 'Add course headers, footers, or angled semi-transparent watermarks.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['watermark', 'header', 'footer', 'stamp', 'draft', 'confidential'],
  },
  {
    id: 'protect-pdf',
    name: 'Password protect PDF',
    shortDesc: 'Lock exams or answer keys with AES-256 encryption and print/copy controls.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['encrypt', 'lock', 'password', 'security', 'exam'],
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock PDF',
    shortDesc: 'Decrypt a password-protected PDF using its password to save an open copy.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['decrypt', 'unlock', 'remove password', 'pdf'],
  },
  {
    id: 'images-to-pdf',
    name: 'Images → PDF',
    shortDesc: 'Turn scanned notes, whiteboard photos, or slides (JPG/PNG/WebP) into a PDF.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['jpg', 'png', 'image', 'photo', 'pdf'],
  },
  {
    id: 'pdf-to-images',
    name: 'PDF → Images',
    shortDesc: 'Render PDF pages at up to 300 DPI as PNG or JPEG images (ZIP download).',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['render', 'png', 'jpeg', 'export', 'slides'],
  },
  {
    id: 'ocr-traditional',
    name: 'OCR (traditional)',
    shortDesc: 'Extract text from scanned images or PDFs locally with zero AI APIs.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['ocr', 'scan', 'recognize', 'optical', 'text'],
  },
  {
    id: 'extract-pdf-text',
    name: 'Extract text from PDF',
    shortDesc: 'Pull clean searchable plain text page-by-page with instant copy & download.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['extract', 'copy', 'text', 'pdf'],
  },
  {
    id: 'bulk-renamer',
    name: 'Bulk file renamer',
    shortDesc: 'Apply prefix, suffix, regex replace, numbering & case rules to batches of files.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['rename', 'batch', 'zip', 'submissions', 'files'],
  },
  {
    id: 'pdf-page-size',
    name: 'PDF page size converter',
    shortDesc: 'Convert PDF pages to A4, Letter, Legal, A3, A5, or B5 with fit/center scaling.',
    category: 'document-surgeon',
    engine: 'Python',
    keywords: ['a4', 'letter', 'resize', 'scale', 'paper'],
  },

  // ---- 2. Academic Utilities (7) ----
  {
    id: 'citation-formatter',
    name: 'Citation formatter',
    shortDesc: 'Generate APA, MLA, Chicago, IEEE, Harvard citations & BibTeX instantly.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['apa', 'mla', 'chicago', 'ieee', 'harvard', 'bibtex', 'cite'],
  },
  {
    id: 'reference-cleaner',
    name: 'Reference list sorter & cleaner',
    shortDesc: 'Sort A–Z, deduplicate, strip messy bullets, and format bibliographies cleanly.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['bibliography', 'sort', 'dedupe', 'clean', 'references'],
  },
  {
    id: 'word-counter',
    name: 'Word counter + character count',
    shortDesc: 'Count words, chars, sentences, pages, lecture speaking time & readability.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['words', 'characters', 'readability', 'essay', 'abstract'],
  },
  {
    id: 'toc-generator',
    name: 'Table of contents generator',
    shortDesc: 'Build clean Markdown, Dotted-Leader Plain Text, HTML, or LaTeX TOCs.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['toc', 'headings', 'outline', 'latex', 'contents'],
  },
  {
    id: 'grade-calculator',
    name: 'Grade calculator',
    shortDesc: 'Calculate letter grades, percentage scores & final exam targets on US or 10-pt scales.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['grade', 'score', 'marks', 'percentage', 'scale'],
  },
  {
    id: 'weighted-grade-calculator',
    name: 'Weighted grade calculator',
    shortDesc: 'Compute weighted course averages & target score needed on remaining weight.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['weighted', 'midterm', 'final', 'rubric', 'average'],
  },
  {
    id: 'gpa-calculator',
    name: 'GPA calculator',
    shortDesc: 'Calculate Semester GPA & Cumulative CGPA on both 4.0 and 10.0 scales.',
    category: 'academic-utilities',
    engine: 'React',
    keywords: ['gpa', 'cgpa', 'credits', 'semester', 'transcript'],
  },

  // ---- 3. Classroom Tools (11) ----
  {
    id: 'group-maker',
    name: 'Student group maker / randomizer',
    shortDesc: 'Split student rosters into balanced randomized groups with CSV/Copy export.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['groups', 'teams', 'random', 'students', 'labs'],
  },
  {
    id: 'name-picker',
    name: 'Name picker / random selector',
    shortDesc: 'Animated spotlight cold-call selector with no-repeat pool & history log.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['picker', 'wheel', 'random', 'cold call', 'volunteer'],
  },
  {
    id: 'seating-chart',
    name: 'Seating chart generator',
    shortDesc: 'Create random, alphabetical, or exam-spaced seating maps with click-to-swap.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['seating', 'classroom', 'exam', 'layout', 'desks'],
  },
  {
    id: 'attendance-sheet',
    name: 'Attendance sheet generator',
    shortDesc: 'Build interactive attendance sheets and export printable PDF or Excel (.xlsx).',
    category: 'classroom-tools',
    engine: 'React + Python',
    keywords: ['attendance', 'roll', 'excel', 'xlsx', 'pdf'],
  },
  {
    id: 'certificate-generator',
    name: 'Certificate generator',
    shortDesc: 'Design single or bulk-class certificates and download vector PDFs or ZIP.',
    category: 'classroom-tools',
    engine: 'React + Python',
    keywords: ['certificate', 'award', 'completion', 'batch', 'pdf'],
  },
  {
    id: 'qr-code-generator',
    name: 'QR code generator',
    shortDesc: 'Generate high-res PNG or SVG QR codes for slides, links, Wi-Fi & polls.',
    category: 'classroom-tools',
    engine: 'Python',
    keywords: ['qr', 'link', 'scan', 'svg', 'png', 'wifi'],
  },
  {
    id: 'syllabus-builder',
    name: 'Syllabus template builder',
    shortDesc: 'Draft structured course syllabi with outcomes, grading & schedule; export PDF/DOCX.',
    category: 'classroom-tools',
    engine: 'React + Python',
    keywords: ['syllabus', 'course', 'schedule', 'docx', 'pdf'],
  },
  {
    id: 'assignment-tracker',
    name: 'Assignment / deadline tracker',
    shortDesc: 'Track coursework & grading deadlines locally with countdowns & .ics calendar export.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['deadlines', 'assignments', 'calendar', 'ics', 'tracker'],
  },
  {
    id: 'reading-list',
    name: 'Reading list organizer',
    shortDesc: 'Organize required & recommended course readings by week with Markdown/CSV export.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['readings', 'books', 'papers', 'modules', 'syllabus'],
  },
  {
    id: 'grading-timer',
    name: 'Grading timer / Pomodoro',
    shortDesc: 'Focus timer with paper-grading counter, pace calculator & ETA tracker.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['pomodoro', 'timer', 'grading', 'focus', 'pace'],
  },
  {
    id: 'exam-timer',
    name: 'Exam timer',
    shortDesc: 'Fullscreen projector countdown timer with live clock, exam notice & warning alerts.',
    category: 'classroom-tools',
    engine: 'React',
    keywords: ['exam', 'countdown', 'projector', 'fullscreen', 'clock'],
  },

  // ---- 4. Other Utilities (4) ----
  {
    id: 'image-compressor',
    name: 'Image compressor / resizer',
    shortDesc: 'Resize and compress PNG/JPG/WebP images in Python with exact size savings.',
    category: 'other-utilities',
    engine: 'Python',
    keywords: ['image', 'compress', 'resize', 'webp', 'jpeg'],
  },
  {
    id: 'combine-images-pdf',
    name: 'Combine multiple images into one PDF',
    shortDesc: 'Bundle multiple photos or handouts into 1-up, 2-up, or 4-up PDF sheets.',
    category: 'other-utilities',
    engine: 'Python',
    keywords: ['combine', 'images', 'pdf', 'contact sheet', 'handout'],
  },
  {
    id: 'file-format-converters',
    name: 'Basic file format converters',
    shortDesc: 'Convert CSV, JSON, TSV, XLSX, Markdown, HTML, TXT & Image formats cleanly.',
    category: 'other-utilities',
    engine: 'Python',
    keywords: ['csv', 'json', 'xlsx', 'html', 'markdown', 'webp', 'convert'],
  },
  {
    id: 'form-template-fillers',
    name: 'Simple form / template fillers',
    shortDesc: 'Fill academic letters & forms using {{placeholders}} or batch CSV; export PDF/DOCX.',
    category: 'other-utilities',
    engine: 'React + Python',
    keywords: ['template', 'form', 'recommendation', 'mail merge', 'docx', 'pdf'],
  },
];

export const TOOL_MAP: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>
);
