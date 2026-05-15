import { useState, useMemo, useCallback } from 'react';
import {
  TextField,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  InputAdornment,
  Box,
  Typography,
  Popper,
  ClickAwayListener,
} from '@mui/material';
import { MdSearch } from 'react-icons/md';
import MiniSearch from 'minisearch';
import type { RulesManifestEntry } from '../../types/RulesManifest';

interface RulesSearchProps {
  sidebar: RulesManifestEntry[];
  onNavigate: (path: string, searchQuery?: string) => void;
}

interface SearchDoc {
  id: string;
  path: string;
  title: string;
  text: string;
}

function flattenEntries(entries: RulesManifestEntry[], docs: SearchDoc[] = []): SearchDoc[] {
  for (const entry of entries) {
    if (entry.path !== undefined && entry.title) {
      docs.push({
        id: entry.path || '_root',
        path: entry.path,
        title: entry.title,
        text: entry.searchText ?? '',
      });
    }
    if (entry.children) {
      flattenEntries(entry.children, docs);
    }
  }
  return docs;
}

/** Build a Map from path → full text so we can extract context snippets. */
function buildTextMap(entries: RulesManifestEntry[], map: Map<string, string> = new Map()): Map<string, string> {
  for (const entry of entries) {
    if (entry.path !== undefined && entry.searchText) {
      map.set(entry.path, entry.searchText);
    }
    if (entry.children) buildTextMap(entry.children, map);
  }
  return map;
}

/** Extract a context snippet around the first occurrence of query terms in text. */
function getContextSnippet(text: string, query: string, maxLen = 120): { snippet: string; heading: string | null } | null {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0 || !text) return null;

  // Strip heading markers for search matching
  const plainText = text.replace(/§H\d§[^§]*§/g, ' ');
  const lowerText = plainText.toLowerCase();

  // Try to find the full phrase first
  const phraseIdx = lowerText.indexOf(terms.join(' '));
  const matchIdx = phraseIdx !== -1
    ? phraseIdx
    : terms.reduce((best, term) => {
        const idx = lowerText.indexOf(term);
        return idx !== -1 && (best === -1 || idx < best) ? idx : best;
      }, -1);

  if (matchIdx === -1) return null;

  // Find the nearest heading before this match position in the original text
  const heading = findNearestHeading(text, query);

  const halfWindow = Math.floor(maxLen / 2);
  const start = Math.max(0, matchIdx - halfWindow);
  const end = Math.min(plainText.length, matchIdx + halfWindow);

  let snippet = plainText.slice(start, end).trim();
  if (start > 0) snippet = '…' + snippet;
  if (end < plainText.length) snippet = snippet + '…';

  return { snippet, heading };
}

/**
 * Find the nearest heading before the first occurrence of the query terms
 * in the structured search text (which has §H{level}§Title§ markers).
 */
function findNearestHeading(text: string, query: string): string | null {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return null;

  // Split text into segments by heading markers
  // Each segment: the heading title and the text that follows it
  const segments: { level: number; title: string; text: string }[] = [];
  const parts = text.split(/§H(\d)§([^§]*)§/);
  // parts: [before, level1, title1, text1, level2, title2, text2, ...]

  for (let i = 1; i + 2 < parts.length; i += 3) {
    segments.push({
      level: Number(parts[i]),
      title: parts[i + 1],
      text: parts[i + 2],
    });
  }

  // Find the first segment where all terms appear in the title+text.
  // Check H1 (intro) segments too — if the match is there, no sub-heading applies.
  for (const seg of segments) {
    const lower = (seg.title + ' ' + seg.text).toLowerCase();
    if (terms.every(t => lower.includes(t))) {
      return seg.level > 1 ? seg.title : null;
    }
  }

  // Fallback: find any-term match, still preferring intro over sub-headings
  for (const seg of segments) {
    const lower = (seg.title + ' ' + seg.text).toLowerCase();
    if (terms.some(t => lower.includes(t))) {
      return seg.level > 1 ? seg.title : null;
    }
  }

  return null;
}

interface RankedResult {
  id: string;
  path: string;
  title: string;
  score: number;
}

export default function RulesSearch({ sidebar, onNavigate }: RulesSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);

  const docs = useMemo(() => flattenEntries(sidebar), [sidebar]);
  const textMap = useMemo(() => buildTextMap(sidebar), [sidebar]);

  const miniSearch = useMemo(() => {
    const ms = new MiniSearch<SearchDoc>({
      fields: ['title', 'text'],
      storeFields: ['path', 'title'],
      searchOptions: {
        boost: { title: 3 },
        fuzzy: 0.2,
        prefix: true,
        combineWith: 'AND',
      },
      // Strip heading markers from text before indexing
      extractField: (doc, fieldName) => {
        const value = doc[fieldName as keyof SearchDoc] as string;
        if (fieldName === 'text') {
          return value.replace(/§H\d§[^§]*§/g, ' ');
        }
        return value;
      },
    });
    ms.addAll(docs);
    return ms;
  }, [docs]);

  const results = useMemo((): RankedResult[] => {
    if (!query.trim()) return [];

    // Primary search: AND-combined (all terms must match)
    let hits = miniSearch.search(query);

    // Fallback: if AND yields nothing, try OR
    if (hits.length === 0) {
      hits = miniSearch.search(query, { combineWith: 'OR' });
    }

    // Re-rank: boost exact phrase matches in text
    const lowerQuery = query.toLowerCase().trim();
    const reranked: RankedResult[] = hits.map(hit => {
      const id = String(hit.id);
      const path = (hit as unknown as Record<string, string>).path ?? id;
      const title = (hit as unknown as Record<string, string>).title ?? '';
      const fullText = (textMap.get(id) ?? '').replace(/§H\d§[^§]*§/g, ' ');
      const lowerText = fullText.toLowerCase();
      const lowerTitle = title.toLowerCase();

      let bonus = 0;
      // Big bonus for exact phrase in title
      if (lowerTitle.includes(lowerQuery)) bonus += 20;
      // Medium bonus for exact phrase in text
      if (lowerText.includes(lowerQuery)) bonus += 10;

      return { id, path, title, score: hit.score + bonus };
    });

    reranked.sort((a, b) => b.score - a.score);
    return reranked.slice(0, 15);
  }, [miniSearch, query, textMap]);

  const handleSelect = useCallback(
    (path: string) => {
      const q = query.trim();
      setQuery('');
      setOpen(false);
      onNavigate(path, q);
    },
    [onNavigate, query],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      } else if (e.key === 'Enter' && results.length > 0) {
        handleSelect(results[0].path);
      }
    },
    [results, handleSelect],
  );

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box ref={setAnchorEl} sx={{ position: 'relative', width: '100%' }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search rules..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(e.target.value.trim().length > 0);
          }}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          onKeyDown={handleKeyDown}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <MdSearch size={20} />
                </InputAdornment>
              ),
            },
          }}
          aria-label="Search rules"
          sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
        />
        <Popper
          open={open && results.length > 0}
          anchorEl={anchorEl}
          placement="bottom-start"
          sx={{ zIndex: 1300, width: anchorEl?.offsetWidth }}
        >
          <Paper elevation={4} sx={{ maxHeight: 400, overflow: 'auto', mt: 0.5 }}>
            <List dense disablePadding>
              {results.map((result) => {
                const lowerTitle = result.title.toLowerCase();
                const lowerQuery = query.toLowerCase().trim();
                const titleContainsQuery = lowerTitle.includes(lowerQuery);
                const context = titleContainsQuery
                  ? null
                  : getContextSnippet(textMap.get(result.id) ?? '', query);

                const displayTitle = context?.heading
                  ? `${result.title} › ${context.heading}`
                  : result.title;

                return (
                  <ListItemButton
                    key={result.id}
                    onClick={() => handleSelect(result.path)}
                  >
                    <ListItemText
                      primary={displayTitle}
                      slotProps={{
                        primary: {
                          variant: 'body2',
                          noWrap: true,
                        },
                      }}
                      secondary={
                        context?.snippet ? (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {context.snippet}
                          </Typography>
                        ) : (
                          <Typography variant="caption" color="text.secondary" noWrap>
                            /rules/{result.path || ''}
                          </Typography>
                        )
                      }
                    />
                  </ListItemButton>
                );
              })}
            </List>
          </Paper>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
}
