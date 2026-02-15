export interface Client {
  id: string;
  name: string;
  email: string;
  company: string;
  notes: string;
  howMet: string;
  createdAt: number;
  lastContact: number;
}

export interface Project {
  id: string;
  clientId: string;
  name: string;
  status: 'Lead' | 'Proposal' | 'Active' | 'Completed' | 'Cancelled';
  value: number;
  startDate: number;
  endDate: number | null;
  createdAt: number;
}

export interface Activity {
  id: string;
  clientId: string;
  projectId?: string;
  type: 'Sent proposal' | 'Had call' | 'Delivered work' | 'Sent invoice' | 'Got paid';
  timestamp: number;
  value?: number;
}

export interface AppData {
  clients: Client[];
  projects: Project[];
  activities: Activity[];
  settings: {
    soundEnabled: boolean;
  };
  progress: {
    milestones: string[];
    streak: number;
    lastVisit: number;
  };
}
