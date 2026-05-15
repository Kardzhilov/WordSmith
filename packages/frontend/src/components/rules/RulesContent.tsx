import { useState, useEffect, useMemo, useRef, type ComponentPropsWithoutRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Link as MuiLink,
  Box,
  Alert,
  AlertTitle,
  Divider,
  CircularProgress,
  Tabs,
  Tab,
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { UserPreferencesContext } from '../contexts/UserPreferencesContext';
import type { RulesFont } from '../../types/UserPreferences';

interface RulesContentProps {
  pagePath: string;
  searchHighlight?: string;
  highlightKey?: number;
}

/** Fetch raw markdown for a given docs-relative path. */
async function fetchMarkdown(pagePath: string): Promise<string> {
  const filePath = pagePath === '' ? 'README.md' : `${pagePath}.md`;
  const resp = await fetch(`/docs-processed/${filePath}`);
  if (!resp.ok) throw new Error(`Failed to load ${filePath}: ${resp.status}`);
  return resp.text();
}

/** Parse docsify-style tab blocks into structured data. */
interface TabBlock {
  label: string;
  content: string;
}

function parseTabBlocks(markdown: string): { before: string; tabs: TabBlock[]; after: string } | null {
  const startTag = '<!-- tabs:start -->';
  const endTag = '<!-- tabs:end -->';

  const startIdx = markdown.indexOf(startTag);
  if (startIdx === -1) return null;

  // Find matching end tag (handle nesting by counting)
  let depth = 1;
  let searchFrom = startIdx + startTag.length;
  let endIdx = -1;

  while (depth > 0 && searchFrom < markdown.length) {
    const nextStart = markdown.indexOf(startTag, searchFrom);
    const nextEnd = markdown.indexOf(endTag, searchFrom);

    if (nextEnd === -1) break;

    if (nextStart !== -1 && nextStart < nextEnd) {
      depth++;
      searchFrom = nextStart + startTag.length;
    } else {
      depth--;
      if (depth === 0) {
        endIdx = nextEnd;
      }
      searchFrom = nextEnd + endTag.length;
    }
  }

  if (endIdx === -1) return null;

  const before = markdown.slice(0, startIdx);
  const inner = markdown.slice(startIdx + startTag.length, endIdx);
  const after = markdown.slice(endIdx + endTag.length);

  // Split by tab headers: #### **TabName**
  const tabRegex = /^####\s+\*\*([^*]+)\*\*\s*$/gm;
  const tabs: TabBlock[] = [];
  let match: RegExpExecArray | null;

  const matches: { label: string; index: number }[] = [];
  while ((match = tabRegex.exec(inner)) !== null) {
    matches.push({ label: match[1], index: match.index + match[0].length });
  }

  for (let i = 0; i < matches.length; i++) {
    const end = i + 1 < matches.length ? matches[i + 1].index - matches[i + 1].label.length - 9 : inner.length;
    tabs.push({
      label: matches[i].label,
      content: inner.slice(matches[i].index, end).trim(),
    });
  }

  if (tabs.length === 0) return null;

  return { before, tabs, after };
}

/** Recursively render markdown, converting tab blocks into MUI Tabs. */
function MarkdownWithTabs({ content }: { content: string }) {
  const parsed = useMemo(() => parseTabBlocks(content), [content]);

  if (!parsed) {
    return <MarkdownRenderer content={content} />;
  }

  return (
    <>
      {parsed.before.trim() && <MarkdownRenderer content={parsed.before} />}
      <TabsBlock tabs={parsed.tabs} />
      {parsed.after.trim() && <MarkdownWithTabs content={parsed.after} />}
    </>
  );
}

function TabsBlock({ tabs }: { tabs: TabBlock[] }) {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <Box sx={{ mb: 2 }}>
      <Tabs
        value={activeTab}
        onChange={(_e, v: number) => setActiveTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          minHeight: 48,
          '& .MuiTabScrollButton-root.Mui-disabled': {
            visibility: 'hidden',
            pointerEvents: 'none',
          },
        }}
      >
        {tabs.map((tab, i) => (
          <Tab key={i} label={tab.label} id={`rules-tab-${i}`} aria-controls={`rules-tabpanel-${i}`} />
        ))}
      </Tabs>
      {tabs.map((tab, i) => (
        <Box
          key={i}
          role="tabpanel"
          hidden={activeTab !== i}
          id={`rules-tabpanel-${i}`}
          aria-labelledby={`rules-tab-${i}`}
          sx={{ pt: 2 }}
        >
          {activeTab === i && <MarkdownWithTabs content={tab.content} />}
        </Box>
      ))}
    </Box>
  );
}

/** Parse GFM-style alerts: > [!NOTE] etc. */
function processAlerts(content: string): string {
  // Convert > [!TYPE] lines to HTML that rehype-raw can process
  return content.replace(
    /^(>\s*)\[!(NOTE|TIP|WARNING|ATTENTION|CAUTION|IMPORTANT)\]([^\n]*)\n((?:>.*\n?)*)/gm,
    (_match, _prefix, type, title, body) => {
      const cleanBody = body
        .split('\n')
        .map((line: string) => line.replace(/^>\s?/, ''))
        .join('\n')
        .trim();
      const alertType = type.toLowerCase();
      const severity = alertType === 'note' ? 'info'
        : alertType === 'tip' ? 'success'
        : alertType === 'warning' || alertType === 'caution' ? 'warning'
        : alertType === 'attention' || alertType === 'important' ? 'error'
        : 'info';
      const titleText = title.trim() || type.charAt(0) + type.slice(1).toLowerCase();
      return `<div data-alert="${severity}" data-alert-title="${titleText}">\n\n${cleanBody}\n\n</div>\n`;
    },
  );
}

/** MUI component overrides for react-markdown. */
function useMarkdownComponents() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return useMemo(() => ({
    h1: (props: ComponentPropsWithoutRef<'h1'>) => (
      <Typography variant="h4" component="h1" gutterBottom sx={{ mt: 3, mb: 1 }} {...props} />
    ),
    h2: (props: ComponentPropsWithoutRef<'h2'>) => (
      <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 3, mb: 1 }} {...props} />
    ),
    h3: (props: ComponentPropsWithoutRef<'h3'>) => (
      <Typography variant="h6" component="h3" gutterBottom sx={{ mt: 2, mb: 1 }} {...props} />
    ),
    h4: (props: ComponentPropsWithoutRef<'h4'>) => (
      <Typography variant="subtitle1" component="h4" gutterBottom sx={{ mt: 2, fontWeight: 600 }} {...props} />
    ),
    h5: (props: ComponentPropsWithoutRef<'h5'>) => (
      <Typography variant="subtitle2" component="h5" gutterBottom sx={{ mt: 1.5, fontWeight: 600 }} {...props} />
    ),
    h6: (props: ComponentPropsWithoutRef<'h6'>) => (
      <Typography variant="subtitle2" component="h6" gutterBottom sx={{ mt: 1, fontWeight: 500 }} {...props} />
    ),
    p: ({ children, ...props }: ComponentPropsWithoutRef<'p'>) => (
      <Typography variant="body1" component="p" sx={{ lineHeight: 1.7, mb: 2 }} {...props}>{children}</Typography>
    ),
    a: ({ href, children, ...props }: ComponentPropsWithoutRef<'a'>) => {
      const isInternal = href && !href.startsWith('http') && !href.startsWith('mailto:');
      if (isInternal && href) {
        const handleClick = (e: React.MouseEvent) => {
          e.preventDefault();
          // Convert doc-relative links to app routes
          const route = href
            .replace(/\.md$/, '')
            .replace(/^\//, '');
          // Handle anchor links
          if (route.startsWith('#')) {
            const el = document.getElementById(route.slice(1));
            if (el) el.scrollIntoView({ behavior: 'smooth' });
            return;
          }
          navigate(`/rules/${route}`);
        };
        return <MuiLink href={href} onClick={handleClick} {...props}>{children}</MuiLink>;
      }
      return <MuiLink href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</MuiLink>;
    },
    table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
      <TableContainer component={Paper} variant="outlined" sx={{ my: 2, overflowX: 'auto' }}>
        <Table size="small" {...props}>{children}</Table>
      </TableContainer>
    ),
    thead: ({ children, ...props }: ComponentPropsWithoutRef<'thead'>) => (
      <TableHead {...props}>{children}</TableHead>
    ),
    tbody: ({ children, ...props }: ComponentPropsWithoutRef<'tbody'>) => (
      <TableBody {...props}>{children}</TableBody>
    ),
    tr: ({ children, ...props }: ComponentPropsWithoutRef<'tr'>) => (
      <TableRow {...props}>{children}</TableRow>
    ),
    th: ({ children, style: _style, align: _align, ...props }: ComponentPropsWithoutRef<'th'>) => (
      <TableCell
        component="th"
        sx={{ fontWeight: 600, bgcolor: 'action.hover' }}
        {...props}
      >
        {children}
      </TableCell>
    ),
    td: ({ children, style: _style, align: _align, ...props }: ComponentPropsWithoutRef<'td'>) => (
      <TableCell {...props}>{children}</TableCell>
    ),
    hr: () => <Divider sx={{ my: 3 }} />,
    blockquote: ({ children, ...props }: ComponentPropsWithoutRef<'blockquote'>) => (
      <Box
        component="blockquote"
        sx={{
          borderLeft: 4,
          borderColor: 'primary.main',
          pl: 2,
          py: 0.5,
          my: 2,
          color: 'text.secondary',
          bgcolor: 'action.hover',
          borderRadius: 1,
        }}
        {...props}
      >
        {children}
      </Box>
    ),
    img: ({ src, alt, ...props }: ComponentPropsWithoutRef<'img'>) => {
      const isSmallIcon = props.width && Number(props.width) <= 24;
      const isSvg = src?.endsWith('.svg');
      return (
        <Box
          component="img"
          src={src}
          alt={alt ?? ''}
          sx={{
            maxWidth: '100%',
            height: 'auto',
            verticalAlign: 'middle',
            ...(isSmallIcon ? { display: 'inline', mx: 0.3 } : {}),
            // Invert black SVG icons in dark mode for proper contrast
            ...(isSvg && isSmallIcon && isDark ? {
              filter: 'invert(1) brightness(2)',
            } : {}),
          }}
          {...props}
        />
      );
    },
    // Custom alert divs from processAlerts
    div: ({ children, node, ...props }: ComponentPropsWithoutRef<'div'> & { node?: { properties?: Record<string, string> } }) => {
      const alertSeverity = node?.properties?.['dataAlert'] as 'info' | 'success' | 'warning' | 'error' | undefined;
      const alertTitle = node?.properties?.['dataAlertTitle'] as string | undefined;

      if (alertSeverity) {
        return (
          <Alert severity={alertSeverity} sx={{ my: 2 }}>
            {alertTitle && <AlertTitle>{alertTitle}</AlertTitle>}
            {children}
          </Alert>
        );
      }

      return <div {...props}>{children}</div>;
    },
    code: ({ children, className, ...props }: ComponentPropsWithoutRef<'code'> & { className?: string }) => {
      const isBlock = className?.startsWith('language-');
      if (isBlock) {
        return (
          <Box
            component="pre"
            sx={{
              bgcolor: 'action.hover',
              p: 2,
              borderRadius: 1,
              overflow: 'auto',
              my: 2,
              '& code': { bgcolor: 'transparent', p: 0 },
            }}
          >
            <code className={className} {...props}>{children}</code>
          </Box>
        );
      }
      return (
        <Box
          component="code"
          sx={{
            bgcolor: 'action.hover',
            px: 0.5,
            py: 0.25,
            borderRadius: 0.5,
            fontSize: '0.875em',
          }}
          {...props}
        >
          {children}
        </Box>
      );
    },
  }), [navigate, isDark]);
}

function MarkdownRenderer({ content }: { content: string }) {
  const components = useMarkdownComponents();
  const processed = useMemo(() => processAlerts(content), [content]);

  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={components as Record<string, React.ComponentType>}
    >
      {processed}
    </Markdown>
  );
}

const RULES_FONT_MAP: Record<RulesFont, string> = {
  default: 'inherit',
  serif: 'Georgia, "Times New Roman", serif',
  'sans-serif': '"Helvetica Neue", Arial, sans-serif',
  monospace: '"Fira Code", "Courier New", monospace',
  alegreya: '"Alegreya", serif',
  cinzel: '"Cinzel", serif',
};

export default function RulesContent({ pagePath, searchHighlight, highlightKey }: RulesContentProps) {
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const loading = loadedPath !== pagePath;

  const { preferences } = useContext(UserPreferencesContext);
  const textAlign = preferences.rulesTextAlign ?? 'left';
  const fontFamily = RULES_FONT_MAP[preferences.rulesFont ?? 'default'];

  useEffect(() => {
    const controller = new AbortController();
    fetchMarkdown(pagePath).then(
      (content) => {
        if (!controller.signal.aborted) {
          setMarkdown(content);
          setError(null);
          setLoadedPath(pagePath);
        }
      },
      (err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load page');
          setLoadedPath(pagePath);
        }
      },
    );
    return () => controller.abort();
  }, [pagePath]);

  // Scroll to top on page change (only when no search highlight)
  useEffect(() => {
    if (!searchHighlight) {
      const scrollParent = contentRef.current?.closest('[style*="overflow"], .MuiBox-root') as HTMLElement | null;
      if (scrollParent) scrollParent.scrollTop = 0;
    }
  }, [pagePath, searchHighlight]);

  // Highlight and scroll to search match after content loads
  useEffect(() => {
    if (!searchHighlight || loading || !contentRef.current) return;

    const container = contentRef.current;
    const terms = searchHighlight.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return;

    // Clean up any leftover marks from previous highlights
    container.querySelectorAll('mark.search-highlight').forEach((old) => {
      const parent = old.parentNode;
      if (parent) {
        while (old.firstChild) parent.insertBefore(old.firstChild, old);
        parent.removeChild(old);
        (parent as HTMLElement).normalize?.();
      }
    });

    // Find the first text node containing the search terms
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let targetNode: Text | null = null;
    const phraseToFind = terms.join(' ');

    // First try exact phrase match
    while (walker.nextNode()) {
      const textNode = walker.currentNode as Text;
      if (textNode.textContent?.toLowerCase().includes(phraseToFind)) {
        targetNode = textNode;
        break;
      }
    }

    // Fallback: find first occurrence of any term
    if (!targetNode) {
      const walker2 = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      while (walker2.nextNode()) {
        const textNode = walker2.currentNode as Text;
        const text = textNode.textContent?.toLowerCase() ?? '';
        if (terms.some(term => text.includes(term))) {
          targetNode = textNode;
          break;
        }
      }
    }

    if (!targetNode?.parentElement) return;

    // Wrap the matched text in a highlight <mark> element
    const textContent = targetNode.textContent ?? '';
    const lowerContent = textContent.toLowerCase();
    const matchStart = lowerContent.indexOf(phraseToFind) !== -1
      ? lowerContent.indexOf(phraseToFind)
      : terms.reduce((best, term) => {
          const idx = lowerContent.indexOf(term);
          return idx !== -1 && (best === -1 || idx < best) ? idx : best;
        }, -1);

    if (matchStart === -1) return;

    const matchLen = lowerContent.indexOf(phraseToFind) !== -1
      ? phraseToFind.length
      : terms.reduce((best, term) => {
          const idx = lowerContent.indexOf(term, matchStart);
          if (idx !== -1) return Math.max(best, idx + term.length - matchStart);
          return best;
        }, terms[0].length);

    const range = document.createRange();
    range.setStart(targetNode, matchStart);
    range.setEnd(targetNode, Math.min(matchStart + matchLen, textContent.length));

    const mark = document.createElement('mark');
    mark.className = 'search-highlight';
    mark.style.borderRadius = '3px';
    mark.style.padding = '1px 2px';
    mark.style.color = 'inherit';
    // Start with the highlight color at zero opacity, then fade in
    const highlightColor = isDarkMode ? 'rgba(187, 134, 0,' : 'rgba(255, 235, 59,';
    mark.style.backgroundColor = `${highlightColor} 0)`;

    try {
      range.surroundContents(mark);
    } catch {
      // surroundContents can fail if range crosses element boundaries
      return;
    }

    // Scroll the mark into view
    const scrollParent = container.closest('section') ?? container.parentElement;
    if (scrollParent && mark) {
      requestAnimationFrame(() => {
        mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    // Animate the highlight: fade in
    requestAnimationFrame(() => {
      mark.style.transition = 'background-color 0.3s ease-in';
      mark.style.backgroundColor = `${highlightColor} 1)`;
    });

    // Remove highlight after 3 seconds: fade out then unwrap
    let cleanupTimeout: ReturnType<typeof setTimeout>;
    const fadeTimeout = setTimeout(() => {
      mark.style.transition = 'background-color 1s ease-out';
      mark.style.backgroundColor = `${highlightColor} 0)`;
      cleanupTimeout = setTimeout(() => {
        if (mark.parentNode) {
          const parent = mark.parentNode;
          while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
          parent.removeChild(mark);
          (parent as HTMLElement).normalize?.();
        }
      }, 1200);
    }, 3000);

    return () => {
      clearTimeout(fadeTimeout);
      clearTimeout(cleanupTimeout);
    };
  }, [searchHighlight, highlightKey, loading, loadedPath, isDarkMode]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        <AlertTitle>Error Loading Page</AlertTitle>
        {error}
      </Alert>
    );
  }

  if (!markdown) return null;

  return (
    <Box
      ref={contentRef}
      sx={{
        maxWidth: 900,
        mx: 'auto',
        px: { xs: 2, md: 4 },
        py: 3,
        textAlign,
        fontFamily,
      }}
    >
      <MarkdownWithTabs content={markdown} />
    </Box>
  );
}
