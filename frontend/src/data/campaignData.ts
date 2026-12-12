export type Chapter = { id: number; title: string; description: string; status: "In progress" | "Planned" | "Complete"; notes: string; };

export type Campaign = { id: number; name: string; description: string; lastSession: string; partySize: number; nextSession: string; chapters: Chapter[]; };

export const campaignData = [ ] satisfies Campaign[];
