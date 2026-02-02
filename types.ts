
export enum AlertStatus {
  PENDING = 'PENDING',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED'
}

export interface DatabaseConfig {
  host: string;
  port: string;
  user: string;
  password?: string;
  database: string;
  isConnected: boolean;
}

export interface TerminalIdentity {
  id: string;
  name: string;
  lastSeen: number;
  type: 'PC' | 'MOBILE';
}

export interface TerminalConfig {
  floor: string;
  area: string;
}

export interface MedicalAlert {
  id: string;
  floor: string;
  area: string;
  message: string;
  timestamp: number;
  status: AlertStatus;
  severity: 'CRITICAL' | 'HIGH';
  protocol?: string;
}

export type Role = 'DISPATCHER' | 'DOCTOR';

export const INITIAL_HOSPITAL_AREAS = [
  'Urgencias',
  'UCI',
  'Quirófano 1',
  'Traumatología',
  'Shock Trauma'
];

export const HOSPITAL_FLOORS = [
  'Piso 1',
  'Piso 2',
  'Piso 3',
  'Piso 4',
  'Sótano'
];
