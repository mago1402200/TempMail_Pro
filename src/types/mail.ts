export interface Domain {
  id: string;
  domain: string;
  isActive: boolean;
}

export interface Account {
  id: string;
  address: string;
  password?: string;
  token?: string;
}

export interface Message {
  id: string;
  accountId: string;
  msgid: string;
  from: {
    address: string;
    name: string;
  };
  to: {
    address: string;
    name: string;
  }[];
  subject: string;
  intro: string;
  seen: boolean;
  isDeleted: boolean;
  hasAttachments: boolean;
  size: number;
  downloadUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDetail extends Message {
  text: string;
  html: string[];
}

export interface HistoryAccount extends Account {
  token: string;
  createdAt: number;
  deletedAt?: number;
  trashDuration?: number;
  expiresAt?: number;
  messages?: Message[];
  pinnedIds?: string[];
}
