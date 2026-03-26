export interface User {
  uid: string;
  email: string;
  displayName?: string;
  role: 'chv' | 'official';
  district?: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  name: string;
  age: string;
  gender: string;
  village: string;
  chvId: string;
  createdAt: string;
}

export interface Diagnostic {
  id: string;
  patientId: string;
  chvId: string;
  symptoms: string[];
  diagnosis: string;
  malnutritionStatus: string;
  malnutritionAnalysis?: string;
  location: {
    latitude: number;
    longitude: number;
  };
  createdAt: string;
}

export interface Outbreak {
  id: string;
  disease: string;
  location: {
    latitude: number;
    longitude: number;
    village: string;
    district: string;
  };
  count: number;
  status: 'active' | 'contained' | 'resolved';
  createdAt: string;
  updatedAt: string;
}
