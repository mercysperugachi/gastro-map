// Tipado estricto según especificación del proyecto (agent.md)
export type Dish = {
  id: string;
  user_id: string;
  name: string;
  photo_uri: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};
