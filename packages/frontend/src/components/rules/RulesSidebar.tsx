import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Collapse,
  Typography,
  Box,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { MdExpandLess, MdExpandMore, MdMenu } from 'react-icons/md';
import type { RulesManifestEntry } from '../../types/RulesManifest';
import RulesSearch from './RulesSearch';

interface RulesSidebarProps {
  sidebar: RulesManifestEntry[];
  activePath: string;
  open: boolean;
  onToggle: () => void;
  onNavigate: (path: string, searchQuery?: string) => void;
}

const DRAWER_WIDTH = 280;

function isActiveOrAncestor(entry: RulesManifestEntry, activePath: string): boolean {
  if (entry.path !== undefined && entry.path === activePath) return true;
  if (entry.children) {
    return entry.children.some(child => isActiveOrAncestor(child, activePath));
  }
  return false;
}

function SidebarItem({
  entry,
  activePath,
  depth,
  onNavigate,
}: {
  entry: RulesManifestEntry;
  activePath: string;
  depth: number;
  onNavigate: (path: string) => void;
}) {
  const isAncestor = isActiveOrAncestor(entry, activePath);
  const [open, setOpen] = useState(isAncestor);
  const isActive = entry.path !== undefined && entry.path === activePath;
  const hasChildren = entry.children && entry.children.length > 0;
  const isSection = !entry.path && hasChildren;

  // Auto-expand when ancestor becomes active (e.g. navigated to child)
  if (isAncestor && !open) {
    setOpen(true);
  }

  const handleClick = useCallback(() => {
    if (entry.path !== undefined) {
      onNavigate(entry.path);
    }
    // Only toggle expand if the entry has no navigable page
    if (hasChildren && entry.path === undefined) {
      setOpen(prev => !prev);
    }
  }, [entry.path, hasChildren, onNavigate]);

  const handleToggleExpand = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(prev => !prev);
  }, []);

  if (isSection) {
    return (
      <>
        <Typography
          variant="overline"
          sx={{
            pl: 2 + depth * 1.5,
            pt: depth === 0 ? 2.5 : 1.5,
            pb: 0.5,
            display: 'block',
            color: 'text.secondary',
            fontWeight: 700,
            letterSpacing: '0.06em',
            fontSize: '0.8rem',
          }}
        >
          {entry.label}
        </Typography>
        {entry.children!.map((child, i) => (
          <SidebarItem
            key={child.path ?? `${entry.label}-${i}`}
            entry={child}
            activePath={activePath}
            depth={depth}
            onNavigate={onNavigate}
          />
        ))}
      </>
    );
  }

  return (
    <>
      <ListItemButton
        onClick={handleClick}
        selected={isActive}
        sx={{
          pl: 2 + depth * 1.5,
          py: 0.5,
          borderLeft: isActive ? 3 : 0,
          borderColor: 'primary.main',
          '&.Mui-selected': {
            bgcolor: 'action.selected',
          },
        }}
      >
        <ListItemText
          primary={entry.label}
          slotProps={{
            primary: {
              variant: 'body2',
              sx: { fontWeight: isActive ? 600 : 400 },
              noWrap: true,
            },
          }}
        />
        {hasChildren && (
          <IconButton
            size="small"
            onClick={handleToggleExpand}
            aria-label={open ? 'Collapse section' : 'Expand section'}
            sx={{
              p: 0.25,
              color: 'text.primary',
              opacity: 0.8,
              '&:hover': { opacity: 1, bgcolor: 'action.hover' },
            }}
          >
            {open ? <MdExpandLess size={20} /> : <MdExpandMore size={20} />}
          </IconButton>
        )}
      </ListItemButton>
      {hasChildren && (
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List disablePadding>
            {entry.children!.map((child, i) => (
              <SidebarItem
                key={child.path ?? `${entry.label}-child-${i}`}
                entry={child}
                activePath={activePath}
                depth={depth + 1}
                onNavigate={onNavigate}
              />
            ))}
          </List>
        </Collapse>
      )}
    </>
  );
}

export default function RulesSidebar({ sidebar, activePath, open, onToggle, onNavigate }: RulesSidebarProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const handleNavigate = useCallback(
    (path: string) => {
      const route = path === '' ? '/rules' : `/rules/${path}`;
      navigate(route);
      if (isMobile) onToggle();
    },
    [navigate, isMobile, onToggle],
  );

  const drawerContent = (
    <Box sx={{ overflow: 'auto', pt: 1, pb: 4 }}>
      <Box sx={{ px: 1.5, pb: 1 }}>
        <RulesSearch sidebar={sidebar} onNavigate={onNavigate} />
      </Box>
      <List disablePadding>
        {sidebar.map((entry, i) => (
          <SidebarItem
            key={entry.path ?? `section-${i}`}
            entry={entry}
            activePath={activePath}
            depth={0}
            onNavigate={handleNavigate}
          />
        ))}
      </List>
    </Box>
  );

  return (
    <>
      {isMobile && (
        <IconButton
          onClick={onToggle}
          aria-label="Toggle rules sidebar"
          sx={{
            position: 'fixed',
            bottom: 24,
            left: 16,
            zIndex: theme.zIndex.drawer + 1,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            boxShadow: 3,
            '&:hover': {
              bgcolor: 'primary.dark',
            },
            width: 48,
            height: 48,
          }}
        >
          <MdMenu size={24} />
        </IconButton>
      )}
      <Drawer
        variant={isMobile ? 'temporary' : 'persistent'}
        open={open}
        onClose={onToggle}
        sx={{
          width: open ? DRAWER_WIDTH : 0,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            top: '64px',
            height: 'calc(100vh - 64px)',
          },
        }}
      >
        {drawerContent}
      </Drawer>
    </>
  );
}

export { DRAWER_WIDTH };
