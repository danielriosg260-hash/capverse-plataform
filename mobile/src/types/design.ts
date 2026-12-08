export interface DesignFinish {
  id: string;
  name: string;
  hex: string;
  tintOpacity: number;
}

export interface SavedDesign {
  id: string;
  capSlug: string;
  capName: string;
  finishId: string;
  finishName: string;
  finishHex: string;
  embroidery: string;
  embroideryColor: string;
  patch: boolean;
  createdAt: string;
  updatedAt: string;
  designName?: string;
  remoteId?: string;
  remoteRevision?: number;
  remoteUpdatedAt?: string;
}
