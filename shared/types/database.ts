export type SagaProfileRow = {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
};

export type SagaProfileInsert = {
  id: string;
  display_name?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type SagaProfileUpdate = {
  display_name?: string | null;
  updated_at?: string;
};

export type SagaDatabase = {
  public: {
    Tables: {
      profiles: {
        Row: SagaProfileRow;
        Insert: SagaProfileInsert;
        Update: SagaProfileUpdate;
        Relationships: [];
      };
    };
  };
};
