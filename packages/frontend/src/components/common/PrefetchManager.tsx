import { usePrefetchData } from '../../hooks/usePrefetchData';

/**
 * Invisible component that triggers background data prefetching
 * after the user logs in. Renders nothing — exists solely to host
 * the prefetch hook within the provider tree.
 */
const PrefetchManager: React.FC = () => {
  usePrefetchData();
  return null;
};

export default PrefetchManager;
