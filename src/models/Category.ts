export interface Category {
  id: string;
  userId: string;
  name: string;
  isCustom: boolean;
}

export interface CategoryInput {
  name: string;
  isCustom: boolean;
}
