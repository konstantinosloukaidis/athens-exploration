export type Account = {
  id: number;
  email: string;
  username: string | null;
};

export type AccountSummary = Account & {
  role: string;
};
