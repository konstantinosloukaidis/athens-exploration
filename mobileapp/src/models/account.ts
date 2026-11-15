export type Account = {
  id: number;
  email: string;
};

export type AccountSummary = Account & {
  role: string;
};
