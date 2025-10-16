export interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  color: string;
  fuelType: 'Gasoline' | 'Diesel' | 'Electric' | 'Hybrid';
  transmission: 'Manual' | 'Automatic';
  condition: 'New' | 'Used' | 'Certified Pre-Owned';
  description: string;
  images: string[];
  features: string[];
  saleStatus: 'available' | 'pending' | 'sold';
  createdAt: Date;
  updatedAt: Date;
  isAvailable: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin';
  createdAt: Date;
}

export interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface CarContextType {
  cars: Car[];
  addCar: (car: Omit<Car, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCar: (id: string, updates: Partial<Car>) => Promise<void>;
  deleteCar: (id: string) => Promise<void>;
  getCarById: (id: string) => Car | undefined;
  searchCars: (query: string) => Car[];
  filterCars: (filters: CarFilters) => Car[];
  getAvailableCars: () => Car[];
  getAllCars: () => Car[];
  loading: boolean;
}

export interface CarFilters {
  make?: string;
  model?: string;
  yearRange?: [number, number];
  priceRange?: [number, number];
  mileageRange?: [number, number];
  fuelType?: string;
  transmission?: string;
  condition?: string;
  color?: string;
}

export interface CarFormData {
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  color: string;
  fuelType: Car['fuelType'];
  transmission: Car['transmission'];
  condition: Car['condition'];
  description: string;
  images: string[];
  features: string[];
  saleStatus: Car['saleStatus'];
}