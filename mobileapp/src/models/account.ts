export type Account = {
  id: string;
  email: string;
};

export type AccountSummary = Account & {
  role: string;
};
