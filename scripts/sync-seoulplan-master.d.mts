export function mapSclasToLawMeta(sclas: string): {
  projectLaw: string;
  subType: string;
  isRetention: boolean;
  dataset: string;
};

export function mapPropelCodeToStage(propelCode: string): {
  currentStage: string;
  lifecycle: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};
