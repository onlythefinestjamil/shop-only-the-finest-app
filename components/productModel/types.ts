export type ProductModelViewerProps = {
  stageId: string;
  glbUrl: string;
  usdzUrl?: string;
  title: string;
  autoSpin: boolean;
  background: string;
  onError: () => void;
  onReady: () => void;
};
