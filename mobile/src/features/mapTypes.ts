import type { Issue } from '@civictrace/contracts';
export interface MapProps {
  issues: Issue[];
  center?: [number, number];
  showUser?: boolean;
  onBounds: (bounds: string) => void;
  onSelect: (issue: Issue) => void;
}
