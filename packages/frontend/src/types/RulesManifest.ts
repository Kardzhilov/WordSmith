export interface RulesManifestEntry {
  label: string;
  path?: string;
  title?: string;
  searchText?: string;
  children?: RulesManifestEntry[];
}

export interface RulesManifest {
  generatedAt: string;
  sidebar: RulesManifestEntry[];
}
