import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AbilityModal from './AbilityModal';

const renderModal = () =>
  render(
    <AbilityModal
      open
      ability={null}
      onClose={vi.fn()}
      onSave={vi.fn()}
      isEditing={false}
      characterWords={['Fire', 'Ice']}
    />,
  );

describe('AbilityModal component tabs', () => {
  it('renders the ability component tabs as a scrollable variant with mobile scroll buttons', () => {
    renderModal();

    const tablist = screen.getByRole('tablist', { name: /ability component tabs/i });
    const tabsRoot = tablist.closest('.MuiTabs-root');
    expect(tabsRoot).not.toBeNull();

    // variant="scrollable" adds the scrollableX class to the scroller so the
    // tabs can scroll horizontally instead of being clipped on narrow viewports.
    expect(tabsRoot?.querySelector('.MuiTabs-scrollableX')).not.toBeNull();

    // All three tabs remain present/reachable.
    expect(screen.getByRole('tab', { name: /damage/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /effect/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /movement/i })).toBeInTheDocument();
  });
});
