import { Client, Project, Activity } from './types';

export function getClientHealth(client: Client, projects: Project[]): 'green' | 'yellow' | 'red' {
  const now = Date.now();
  const daysSinceContact = (now - client.lastContact) / (1000 * 60 * 60 * 24);
  
  const hasActiveProject = projects.some(p => p.clientId === client.id && p.status === 'Active');
  
  if (hasActiveProject || daysSinceContact < 30) return 'green';
  if (daysSinceContact < 60) return 'yellow';
  return 'red';
}

export function getClientRevenue(clientId: string, activities: Activity[]): number {
  return activities
    .filter(a => a.clientId === clientId && a.type === 'Got paid' && a.value)
    .reduce((sum, a) => sum + (a.value || 0), 0);
}

export function getClientProjectCount(clientId: string, projects: Project[]): number {
  return projects.filter(p => p.clientId === clientId && p.status === 'Completed').length;
}

export function getRevenueThisMonth(activities: Activity[]): number {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  
  return activities
    .filter(a => a.type === 'Got paid' && a.timestamp >= startOfMonth && a.value)
    .reduce((sum, a) => sum + (a.value || 0), 0);
}

export function getTotalRevenue(activities: Activity[]): number {
  return activities
    .filter(a => a.type === 'Got paid' && a.value)
    .reduce((sum, a) => sum + (a.value || 0), 0);
}

export function getPipelineValueByStatus(projects: Project[], status: Project['status']): number {
  return projects
    .filter(p => p.status === status)
    .reduce((sum, p) => sum + p.value, 0);
}

export function getClientsNeedingAttention(clients: Client[], projects: Project[]): Client[] {
  return clients.filter(c => {
    const health = getClientHealth(c, projects);
    return health === 'yellow' || health === 'red';
  });
}

export function getFollowUpClients(clients: Client[], projects: Project[]): Array<Client & { daysSince: number }> {
  const now = Date.now();
  return clients
    .filter(c => {
      const hasActiveProject = projects.some(p => p.clientId === c.id && p.status === 'Active');
      const daysSince = (now - c.lastContact) / (1000 * 60 * 60 * 24);
      return hasActiveProject && daysSince >= 14;
    })
    .map(c => ({
      ...c,
      daysSince: Math.floor((now - c.lastContact) / (1000 * 60 * 60 * 24))
    }))
    .sort((a, b) => b.daysSince - a.daysSince);
}

export function getFollowUpEmailBody(client: Client, daysSince: number): string {
  if (daysSince < 30) {
    return `Hi ${client.name},\n\nJust wanted to check in and see how things are going with the project. Let me know if you need anything!\n\nBest,`;
  } else if (daysSince < 60) {
    return `Hi ${client.name},\n\nHope you're doing well! I wanted to touch base about the project and see if there's anything I can help with.\n\nLooking forward to hearing from you.\n\nBest,`;
  } else {
    return `Hi ${client.name},\n\nIt's been a while! I hope everything is going great on your end. I'd love to reconnect and hear what you're working on.\n\nBest,`;
  }
}

export function getRevenueByMonth(activities: Activity[], months: number = 6): Array<{ month: string; revenue: number }> {
  const now = new Date();
  const data: Array<{ month: string; revenue: number }> = [];
  
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const startOfMonth = date.getTime();
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getTime();
    
    const revenue = activities
      .filter(a => a.type === 'Got paid' && a.timestamp >= startOfMonth && a.timestamp <= endOfMonth && a.value)
      .reduce((sum, a) => sum + (a.value || 0), 0);
    
    data.push({
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      revenue
    });
  }
  
  return data;
}

export function getDailyInsight(clients: Client[], activities: Activity[], projects: Project[]): string {
  if (clients.length === 0) return "Add your first client to start tracking!";
  
  const topClient = clients
    .map(c => ({ client: c, revenue: getClientRevenue(c.id, activities) }))
    .sort((a, b) => b.revenue - a.revenue)[0];
  
  if (topClient && topClient.revenue > 0) {
    return `Your top client is ${topClient.client.name} at $${topClient.revenue.toLocaleString()} total revenue`;
  }
  
  const needingAttention = getClientsNeedingAttention(clients, projects);
  if (needingAttention.length > 0) {
    return `You have ${needingAttention.length} client${needingAttention.length === 1 ? '' : 's'} needing follow-up`;
  }
  
  const activeProjects = projects.filter(p => p.status === 'Active').length;
  if (activeProjects > 0) {
    return `You have ${activeProjects} active project${activeProjects === 1 ? '' : 's'} in progress`;
  }
  
  return "Great job staying on top of your clients!";
}
